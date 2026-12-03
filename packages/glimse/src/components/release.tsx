import type { RegistrySnapshot } from '../types';
import { Count } from './kit';
import { Hinted } from './tip';

interface ReleaseFooterProps {
  overrides: RegistrySnapshot['overrides'];
  onReleaseAll: () => void;
}

/** The row at the bottom of a page while a preview is on. Its count is the number of previewed states, in all the machines. */
export function ReleaseFooter({ overrides, onReleaseAll }: ReleaseFooterProps) {
  const count = Object.values(overrides).reduce((sum, override) => sum + override.requested.length, 0);

  if (count === 0) {
    return null;
  }

  return (
    <footer className="footer">
      <Hinted target="release-all" label="Release every preview" keys="Esc" side="above" align="start" className="footer-host">
        <button type="button" className="footer-row" data-row="release" onClick={onReleaseAll}>
          <span data-part="row-label">Release all</span>{' '}
          <Count value={count} label={count === 1 ? 'previewed state' : 'previewed states'} />
        </button>
      </Hinted>
    </footer>
  );
}
