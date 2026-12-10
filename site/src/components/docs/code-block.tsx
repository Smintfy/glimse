import { codeToTokens, isSupportedLanguage } from '@pierre/highlights';
import type { Lang, ThemedToken } from '@pierre/highlights';
import { cn } from '@/lib/utils';
import { Fragment, isValidElement } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { CopyButton, CopyCodeButton } from '@/components/copy-button';
import { codeTheme } from '@/components/docs/code-theme';
import { codeSurface } from '@/components/docs/code-surface';
import { CollapsibleCode } from '@/components/docs/collapsible-code';
import { FileIcon } from '@/components/docs/file-icon';
import { ScrollArea } from '@/components/ui/scroll-area';

const collapseLineThreshold = 15;

type FencedCode = { className?: string; children: string };

function readCode(children: ReactNode) {
  if (!isValidElement<FencedCode>(children)) {
    throw new Error('A <pre> in the docs is not a fenced code block.');
  }

  const { className = '', children: text } = children.props;
  const lang = /language-(\S+)/.exec(className)?.[1] ?? 'plain';

  if (!isSupportedLanguage(lang)) {
    throw new Error(`A code block in the docs has the language "${lang}", which Highlights does not support.`);
  }

  return { lang, text: text.replace(/\n$/, '') };
}

function tokenStyle({ color, fontStyle = 0 }: ThemedToken) {
  return { color, fontStyle: fontStyle & 1 ? 'italic' : undefined };
}

export function HighlightedCode({ text, lang }: { text: string; lang: Lang }) {
  const { tokens } = codeToTokens(text, { lang, theme: codeTheme });

  return tokens.map((line, row) => (
    <Fragment key={row}>
      {row > 0 && '\n'}
      <span className="line">
        {line.map((token, column) => (
          <span key={column} style={tokenStyle(token)}>
            {token.content}
          </span>
        ))}
      </span>
    </Fragment>
  ));
}

export function HighlightedPre({ text, lang, className }: { text: string; lang: Lang; className?: string }) {
  return (
    <pre
      data-line-numbers={(lang !== 'plain' && text.includes('\n')) || undefined}
      className={cn('m-0 w-max min-w-full p-(--code-padding) text-ui leading-body', className)}
    >
      <code>
        <HighlightedCode text={text} lang={lang} />
      </code>
    </pre>
  );
}

/** A first line such as `// src/app/layout.tsx` names the file. The header shows the name, and the code starts at the next line. */
function splitFileName(text: string): { fileName?: string; code: string } {
  const [first = '', ...rest] = text.split('\n');
  const fileName = /^\/\/ ?([\w./@-]+\.[a-z]{1,5})$/.exec(first)?.[1];

  return fileName === undefined ? { code: text } : { fileName, code: rest.join('\n') };
}

export function CodeBlock({ children }: ComponentProps<'pre'>) {
  const { lang, text } = readCode(children);
  const { fileName, code: shown } = splitFileName(text);
  const collapsible = shown.split('\n').length > collapseLineThreshold;

  const code = (
    <ScrollArea
      scrollbars="none"
      className={cn('overflow-clip', fileName ? 'rounded-b-xl' : cn('rounded-xl', codeSurface))}
      viewportClassName="overflow-y-hidden! overscroll-x-none focus-visible:ring-inset data-has-overflow-x:scroll-fade-x"
    >
      {/* On a touch screen the copy button is always on the code. The padding lets a long first line scroll out from below it. */}
      <HighlightedPre text={shown} lang={lang} className={fileName ? undefined : '[@media(hover:none)]:pr-12'} />
    </ScrollArea>
  );

  if (fileName) {
    return (
      <figure className={cn('my-block-gap rounded-xl', codeSurface)}>
        <figcaption className="flex items-center gap-2 p-2">
          <span className="flex min-w-0 items-center gap-2 pl-2 text-ui text-muted-foreground">
            <FileIcon name={fileName} className="size-3" />
            {/* A long name wraps, so its end is never cut. */}
            <span className="wrap-anywhere">{fileName}</span>
          </span>
          <CopyButton text={shown} label={`Copy ${fileName.split('/').at(-1)}`} className="ml-auto" />
        </figcaption>
        {collapsible ? <CollapsibleCode>{code}</CollapsibleCode> : code}
      </figure>
    );
  }

  return (
    <figure className="group relative my-block-gap">
      {collapsible ? <CollapsibleCode>{code}</CollapsibleCode> : code}
      <CopyCodeButton />
    </figure>
  );
}
