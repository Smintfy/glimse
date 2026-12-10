// A build step that puts the development code of an entry into one function.
//
// Each entry selects its development code with `process.env.NODE_ENV !== "production" ? development : production`.
// The bundler of an app replaces the condition, and then it must remove each declaration that only the development
// value uses. The minifier of Next.js 15 removes only a part of them, and the rest stays in the production build.
// With this step, those declarations are in one function that only the development side of the condition calls.
// A production build then has one unused function to remove.
//
// The code of a moved declaration runs when the first guard runs, and only in development.
// The package has `sideEffects: false` in package.json, so a bundler can also remove a declaration that has an effect.

import ts from 'typescript';

/** The condition as rolldown writes it. An entry must have it at the top level, as `const name = condition ? a : b`. */
const DEV_CONDITION = 'process.env.NODE_ENV !== "production"';

interface Statement {
  readonly node: ts.Statement;
  /** The names that the statement declares at the top level. */
  readonly declares: ReadonlyArray<string>;
  /** The names that the statement uses. For a guard, the development value is not in this set. */
  readonly references: ReadonlySet<string>;
  /** The development value of a guard, which is one name. */
  readonly development?: ts.Identifier;
  /** True for a declaration that the step can move into the function. */
  readonly movable: boolean;
}

/** True when the identifier is the name of a property or of an export, and not a reference to a binding. */
function isNameOnly(node: ts.Identifier): boolean {
  const { parent } = node;

  if (ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent) || ts.isMethodDeclaration(parent)) {
    return parent.name === node;
  }

  if (ts.isBindingElement(parent)) {
    return parent.propertyName === node;
  }

  return ts.isExportSpecifier(parent) && parent.propertyName !== undefined && parent.name === node;
}

/**
 * Adds each name that `node` can refer to, but nothing in `skip`.
 * A name of an inner scope is also in the result. So the result can have too many names, and never too few.
 */
function addReferences(node: ts.Node, skip: ts.Node | undefined, names: Set<string>): void {
  if (node === skip) {
    return;
  }

  if (ts.isIdentifier(node) && !isNameOnly(node)) {
    names.add(node.text);
  }

  ts.forEachChild(node, (child) => addReferences(child, skip, names));
}

/** Adds the names that the left side of a declaration binds. */
function addBindings(name: ts.BindingName, names: Array<string>): void {
  if (ts.isIdentifier(name)) {
    names.push(name.text);

    return;
  }

  for (const element of name.elements) {
    if (ts.isBindingElement(element)) {
      addBindings(element.name, names);
    }
  }
}

/** True for a statement with the `export` keyword. An app can import its names, so it stays at the top level. */
function isExported(node: ts.Statement): boolean {
  const modifiers = ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : [];

  return modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
}

/** The conditional expression of a declaration, when its test is the development condition. */
function guardOf(declaration: ts.VariableDeclaration, source: ts.SourceFile): ts.ConditionalExpression | undefined {
  const { initializer } = declaration;

  if (initializer === undefined || !ts.isConditionalExpression(initializer)) {
    return undefined;
  }

  const condition = initializer.condition.getText(source);

  // Without this error, a condition in a different form turns the step off, and the build shows nothing.
  if (condition !== DEV_CONDITION && condition.includes('process.env.NODE_ENV')) {
    throw new Error(`${source.fileName}: the build knows a guard only by the condition ${DEV_CONDITION}, and not by: ${condition}`);
  }

  return condition === DEV_CONDITION ? initializer : undefined;
}

function readStatement(node: ts.Statement, source: ts.SourceFile): Statement {
  const references = new Set<string>();
  const declares: Array<string> = [];

  if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
    if (node.name !== undefined) {
      declares.push(node.name.text);
    }

    addReferences(node, undefined, references);

    return { node, declares, references, movable: !isExported(node) };
  }

  if (!ts.isVariableStatement(node)) {
    if (!ts.isImportDeclaration(node)) {
      addReferences(node, undefined, references);
    }

    return { node, declares, references, movable: false };
  }

  const { declarations } = node.declarationList;
  const [guard] = declarations.flatMap((declaration) => guardOf(declaration, source) ?? []);

  for (const declaration of declarations) {
    addBindings(declaration.name, declares);
  }

  if (guard === undefined) {
    addReferences(node, undefined, references);

    return { node, declares, references, movable: !isExported(node) };
  }

  const development = guard.whenTrue;

  if (declarations.length !== 1 || !ts.isIdentifier(development)) {
    throw new Error(
      `${source.fileName}: write the development value of this guard as one name, in a declaration of its own, such as ` +
        `"const name = ${DEV_CONDITION} ? development : production". The build cannot move the code of:\n` +
        node.getText(source),
    );
  }

  addReferences(node, development, references);

  return { node, declares, references, development, movable: false };
}

/**
 * The statements that the production side needs: the statements that the step cannot move, and all that they use.
 * Each one has the statement that uses it as its value. A statement that the step cannot move has itself.
 */
function productionStatements(
  statements: ReadonlyArray<Statement>,
  owners: ReadonlyMap<string, Statement>,
): Map<Statement, Statement> {
  const used = new Set<Statement>();

  for (const statement of statements) {
    for (const name of [...statement.references, ...(statement.development ? [statement.development.text] : [])]) {
      const owner = owners.get(name);

      if (owner !== undefined && owner !== statement) {
        used.add(owner);
      }
    }
  }

  // A function declaration has no effect. An unused variable or class stays in the bundle only for the effect of its code.
  const hasEffect = (statement: Statement) => !ts.isFunctionDeclaration(statement.node) && !used.has(statement);
  const pending = statements.filter((statement) => !statement.movable || hasEffect(statement));
  const needed = new Map(pending.map((statement) => [statement, statement]));

  for (let statement = pending.pop(); statement !== undefined; statement = pending.pop()) {
    for (const name of statement.references) {
      const owner = owners.get(name);

      if (owner !== undefined && !needed.has(owner)) {
        needed.set(owner, statement);
        pending.push(owner);
      }
    }
  }

  return needed;
}

/** A name that the code does not have, made from `base`. */
function freeName(base: string, taken: ReadonlySet<string>): string {
  let name = base;

  while (taken.has(name)) {
    name += '$';
  }

  return name;
}

/**
 * Moves the declarations that only the development values of the guards use into one function.
 * Returns the new code, or `undefined` when the code has no guard with such declarations.
 */
export function devCodeInFunction(code: string, file: string): string | undefined {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const statements = source.statements.map((node) => readStatement(node, source));
  const firstGuard = statements.find((statement) => statement.development !== undefined);

  if (firstGuard === undefined) {
    return undefined;
  }

  const owners = new Map<string, Statement>();

  for (const statement of statements) {
    for (const name of statement.declares) {
      owners.set(name, statement);
    }
  }

  const needed = productionStatements(statements, owners);
  const moved = new Set(statements.filter((statement) => statement.movable && !needed.has(statement)));

  const isMoved = (name: string) => {
    const owner = owners.get(name);

    return owner !== undefined && moved.has(owner);
  };

  for (const { development } of statements) {
    const owner = development === undefined ? undefined : owners.get(development.text);
    const user = owner === undefined ? undefined : needed.get(owner);

    // Without this error, the development code of the guard stays at the top level, and the build shows nothing.
    if (development !== undefined && user !== undefined) {
      throw new Error(
        `${file}: the production code uses "${development.text}", which is the development value of a guard, ` +
          `so the build cannot move it. The statement that uses it or has a name equal to it starts with:\n` +
          user.node.getText(source).slice(0, 300),
      );
    }
  }

  const values = [...new Set(statements.flatMap((statement) => statement.development?.text ?? []))].filter(isMoved);

  if (values.length === 0) {
    return undefined;
  }

  const firstGuardStart = firstGuard.node.getStart(source);
  const late = [...moved].find((statement) => statement.node.getStart(source) > firstGuardStart);

  if (late !== undefined) {
    // The function runs at the first guard. A declaration after it has code that ran later before this step.
    throw new Error(`${file}: development code is after the first guard: ${late.declares.join(', ')}. Put the guards last.`);
  }

  const taken = new Set<string>();

  addReferences(source, undefined, taken);

  const create = freeName('createDevCode', taken);
  const dev = freeName('devCode', taken);
  let output = '';
  let body = '';
  let cursor = 0;

  for (const statement of statements) {
    const { node, development } = statement;
    const start = cursor;

    cursor = node.end;

    // The comments before a statement go with it.
    if (moved.has(statement)) {
      body += code.slice(start, node.end);
      continue;
    }

    if (statement === firstGuard) {
      output += `\nfunction ${create}() {${body}\nreturn { ${values.join(', ')} };\n}`;
      output += `\nconst ${dev} = ${DEV_CONDITION} ? ${create}() : void 0;`;
    }

    if (development !== undefined && isMoved(development.text)) {
      const before = code.slice(start, development.getStart(source));

      output += `${before}${dev}.${development.text}${code.slice(development.end, node.end)}`;
    } else {
      output += code.slice(start, node.end);
    }
  }

  return output + code.slice(cursor);
}

/** The rolldown plugin for the step. It changes the JavaScript files of a build, and not the type declarations. */
export const devFunction = {
  name: 'dev-function',
  renderChunk(code: string, chunk: { readonly fileName: string }) {
    if (!chunk.fileName.endsWith('.js')) {
      return null;
    }

    const result = devCodeInFunction(code, chunk.fileName);

    return result === undefined ? null : { code: result, map: null };
  },
};
