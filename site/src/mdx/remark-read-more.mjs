import path from 'node:path';

/** A list with more items than this shows only its first PREVIEW items until the reader selects Read more. */
const LIMIT = 10;
const PREVIEW = 5;

/**
 * Puts each long list of the changelog in a <ReadMore> element. The source stays plain markdown,
 * because scripts/release.mjs and the .md pages read it.
 */
export default function remarkChangelog() {
  return (tree, file) => {
    if (!file.path?.endsWith(path.join('content', 'docs', 'changelog.mdx'))) {
      return;
    }

    tree.children = tree.children.flatMap((node) => {
      if (node.type !== 'list' || node.children.length <= LIMIT) {
        return [node];
      }

      const preview = { ...node, children: node.children.slice(0, PREVIEW) };
      const rest = { ...node, start: node.ordered ? (node.start ?? 1) + PREVIEW : node.start, children: node.children.slice(PREVIEW) };

      return [jsx('ReadMore', [preview, jsx('ReadMoreRest', [rest])])];
    });
  };
}

function jsx(name, children) {
  return { type: 'mdxJsxFlowElement', name, attributes: [], children };
}
