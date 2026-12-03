import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { Kbd } from '@/components/ui/kbd';

/** Shows `apple` on Apple devices and `other` elsewhere. The `data-platform` attribute is set before the first paint. */
export function ForPlatform({ apple, other }: { apple: ReactNode; other: ReactNode }) {
  return (
    <>
      <span className="apple:hidden">{other}</span>
      <span className="hidden apple:inline">{apple}</span>
    </>
  );
}

export function Shortcut({ mac, other }: { mac: string; other: Array<string> }) {
  return (
    <ForPlatform
      apple={<Kbd>{mac}</Kbd>}
      other={other.map((key, index) => (
        <Fragment key={key}>
          {index > 0 && '+'}
          <Kbd>{key}</Kbd>
        </Fragment>
      ))}
    />
  );
}
