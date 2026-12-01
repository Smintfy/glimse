'use client';

import Link from 'next/link';
import { noActions } from '@/app/redesign/_board/scene';
import { heroScene, heroView } from '@/app/redesign/_board/specimens';
import { Stage } from '@/app/redesign/_board/stage';
import { Today } from '@/app/redesign/_board/today';
import { candidates } from '@/app/redesign/_candidates/registry';

/** The height of a window in which each panel shows at its full size. */
const WINDOW_HEIGHT = 700;

/** The panel of today and each candidate, in one state and in windows of one height. */
export function Compare() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-10">
      <div className="min-w-0 grow basis-[380px]">
        <Stage id="today" height={WINDOW_HEIGHT}>
          <Today />
        </Stage>
        <Caption index={0} name="Today" tagline="The panel as it ships in kotick 0.1.0" />
      </div>
      {candidates.map(({ entry, stageWidth, Overlay }) => (
        <div key={entry.id} className="min-w-0 grow" style={{ flexBasis: stageWidth }}>
          <Stage id={entry.id} height={WINDOW_HEIGHT}>
            <Overlay scene={heroScene} view={heroView} act={noActions} layout="corner" />
          </Stage>
          <Caption index={entry.index} name={entry.name} tagline={entry.tagline} href={`/redesign/${entry.id}`} />
        </div>
      ))}
    </div>
  );
}

function Caption({ index, name, tagline, href }: { index: number; name: string; tagline: string; href?: string }) {
  return (
    <p className="mt-2.5 mb-0 px-0.5 text-xs leading-relaxed text-muted-foreground">
      <span className="block text-[13px] font-medium text-foreground">
        {href === undefined ? (
          name
        ) : (
          <Link href={href} className="underline decoration-input underline-offset-4 hover:decoration-foreground">
            {index}. {name}
          </Link>
        )}
      </span>
      {tagline}
    </p>
  );
}
