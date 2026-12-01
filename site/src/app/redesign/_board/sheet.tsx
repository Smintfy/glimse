'use client';

import { ArrowDownLeftIcon, ArrowDownRightIcon, ArrowUpLeftIcon, ArrowUpRightIcon, RotateCcwIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Candidate, Token } from '@/app/redesign/_board/candidate';
import { quietScene } from '@/app/redesign/_board/data';
import { DemoApp } from '@/app/redesign/_board/demo-app';
import { useLive } from '@/app/redesign/_board/live';
import { lineup } from '@/app/redesign/_board/lineup';
import { noActions, type Corner, type View } from '@/app/redesign/_board/scene';
import { groups, heroScene, heroView, specimens, type SpecimenGroup } from '@/app/redesign/_board/specimens';
import { Stage } from '@/app/redesign/_board/stage';
import { stressCases } from '@/app/redesign/_board/stress';

const corners = [
  { corner: 'top-left', label: 'Top left', Icon: ArrowUpLeftIcon },
  { corner: 'top-right', label: 'Top right', Icon: ArrowUpRightIcon },
  { corner: 'bottom-left', label: 'Bottom left', Icon: ArrowDownLeftIcon },
  { corner: 'bottom-right', label: 'Bottom right', Icon: ArrowDownRightIcon },
] as const satisfies readonly { corner: Corner; label: string; Icon: typeof ArrowUpLeftIcon }[];

function sectionsOf(candidate: Candidate) {
  return [
    { id: 'live', title: 'Live' },
    ...groups.map(({ id, nav }) => ({ id, title: nav })),
    { id: 'layout', title: 'Layout' },
    ...(candidate.stress ? [{ id: 'stress', title: 'Stress test' }] : []),
    { id: 'parts', title: 'Parts' },
    { id: 'spec', title: 'Spec' },
  ];
}

/** The full state sheet of one candidate. */
export function Sheet({ candidate }: { candidate: Candidate }) {
  return (
    <>
      <nav
        aria-label="Sections"
        className="sticky top-bar z-10 flex h-10 items-center gap-1 overflow-x-auto border-b bg-background/85 px-8 text-[13px] backdrop-blur max-md:px-4"
      >
        {sectionsOf(candidate).map(({ id, title }) => (
          <a key={id} href={`#${id}`} className="rounded-md px-2 py-1 whitespace-nowrap text-muted-foreground hover:bg-hover hover:text-foreground">
            {title}
          </a>
        ))}
      </nav>
      <main className="mx-auto max-w-[1560px] px-8 pb-32 max-md:px-4">
        <Intro candidate={candidate} />
        <LiveDemo candidate={candidate} />
        {groups.map((group) => (
          <Specimens key={group.id} candidate={candidate} group={group} />
        ))}
        <Layout candidate={candidate} />
        {candidate.stress && <Stress candidate={candidate} />}
        <section id="parts" className="scroll-mt-28">
          <Heading title="Parts" blurb="The small parts, each in all of its states." />
          <candidate.Parts />
        </section>
        <SpecTables candidate={candidate} />
      </main>
    </>
  );
}

function Heading({ title, blurb }: { title: string; blurb: string }) {
  return (
    <>
      <h2 className="mt-20 mb-1 text-xl">{title}</h2>
      <p className="mt-0 mb-6 max-w-[70ch] text-muted-foreground">{blurb}</p>
    </>
  );
}

function Intro({ candidate }: { candidate: Candidate }) {
  const { entry } = candidate;

  return (
    <header className="grid gap-x-12 gap-y-8 pt-12 pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <p className="m-0 text-sm text-muted-foreground">
          Candidate {entry.index} of {lineup.length}
        </p>
        <h1 className="mt-2">{entry.name}</h1>
        <p className="mt-4 mb-0 max-w-[58ch] text-base">{candidate.pitch}</p>
      </div>
      <div className="grid content-start gap-x-10 gap-y-6 sm:grid-cols-2">
        <Points title="What it changes" points={candidate.changes} />
        <Points title="What it costs" points={candidate.costs} />
      </div>
    </header>
  );
}

function Points({ title, points }: { title: string; points: readonly string[] }) {
  return (
    <div>
      <h3 className="m-0 text-sm text-muted-foreground">{title}</h3>
      <ul className="mt-2 grid list-none gap-2 p-0 text-[13px] leading-relaxed">
        {points.map((point) => (
          <li key={point} className="relative pl-4 before:absolute before:top-[0.65em] before:left-0 before:size-1 before:rounded-full before:bg-muted-foreground/60">
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LiveDemo({ candidate }: { candidate: Candidate }) {
  const store = useLive({ scene: heroScene, view: heroView });
  const { act, view } = store;

  useEffect(() => {
    // The toggle shortcut of the overlay, so that the demo opens and closes as on a page.
    function onKeyDown(event: KeyboardEvent): void {
      if (event.code !== 'KeyS' || !event.altKey || event.metaKey || event.ctrlKey || event.repeat) return;
      event.preventDefault();
      act.setOpen(!view.open);
    }

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act, view.open]);

  return (
    <section id="live" className="scroll-mt-28">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 max-w-[70ch] text-[13px] text-muted-foreground">
          This one works. Select a state in the panel, then use the app: the panel lists the events that the preview blocked.
          Release the preview, and the app runs again.
        </p>
        <div className="flex items-center gap-1">
          {corners.map(({ corner, label, Icon }) => (
            <Button
              key={corner}
              variant={view.corner === corner ? 'secondary' : 'ghost'}
              size="icon-sm"
              aria-label={`Move to the ${label.toLowerCase()} corner`}
              aria-pressed={view.corner === corner}
              onClick={() => store.setCorner(corner)}
            >
              <Icon aria-hidden />
            </Button>
          ))}
          <Button variant="ghost" size="sm" className="ml-2" onClick={store.reset}>
            <RotateCcwIcon data-icon="inline-start" aria-hidden />
            Reset
          </Button>
        </div>
      </div>
      <Stage id="live" live height={680}>
        <div className="absolute inset-0 grid place-items-center p-6 max-lg:place-items-start">
          <DemoApp scene={store.scene} send={store.send} />
        </div>
        <candidate.Overlay scene={store.scene} view={view} act={act} layout="corner" />
      </Stage>
    </section>
  );
}

function Specimens({ candidate, group }: { candidate: Candidate; group: SpecimenGroup }) {
  const least = group.size === 'small' ? (candidate.launcherStageWidth ?? 220) : candidate.stageWidth;

  return (
    <section id={group.id} className="scroll-mt-28">
      <Heading title={group.title} blurb={group.blurb} />
      <div className="grid gap-x-5 gap-y-8" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${least}px, 100%), 1fr))` }}>
        {specimens
          .filter((specimen) => specimen.group === group.id)
          .map((specimen) => (
            <Stage key={specimen.id} id={specimen.id} title={specimen.title} note={specimen.note} className={group.size === 'small' ? 'min-h-28' : undefined}>
              <candidate.Overlay scene={specimen.scene} view={specimen.view} act={noActions} layout="flow" />
            </Stage>
          ))}
      </div>
    </section>
  );
}

const listOpen: View = { open: true, page: { kind: 'machines' }, corner: 'bottom-right', collapsed: [], openEntries: [] };

function Layout({ candidate }: { candidate: Candidate }) {
  const least = candidate.stageWidth;

  return (
    <section id="layout" className="scroll-mt-28">
      <Heading
        title="Layout"
        blurb="The panel opens from the corner of the launcher. In a short or narrow window, it stays inside the window and scrolls."
      />
      <div className="grid gap-x-5 gap-y-8" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${least}px, 100%), 1fr))` }}>
        {corners.map(({ corner, label }) => (
          <Stage key={corner} id={`corner-${corner}`} title={label} note="The machine list." height={360}>
            <candidate.Overlay scene={quietScene} view={{ ...listOpen, corner }} act={noActions} layout="corner" />
          </Stage>
        ))}
        <Stage id="short-window" title="Short window" note="The window is 400px high. The page scrolls inside the panel." height={400}>
          <candidate.Overlay scene={heroScene} view={heroView} act={noActions} layout="corner" />
        </Stage>
        <div className="w-[320px] max-w-full">
          <Stage id="narrow-window" title="Narrow window" note="The window is 320px wide." height={560}>
            <candidate.Overlay scene={heroScene} view={heroView} act={noActions} layout="corner" />
          </Stage>
        </div>
      </div>
    </section>
  );
}

function Stress({ candidate }: { candidate: Candidate }) {
  const least = candidate.stageWidth;

  return (
    <section id="stress" className="scroll-mt-28">
      <Heading
        title="Stress test"
        blurb="Data that tries to break the layout: long names with no place to break, deep trees, large numbers, a large context, twelve thousand events. These stages take the pointer, so their lists scroll and a cut name shows its full text. Their buttons do nothing."
      />
      <div className="grid gap-x-5 gap-y-8" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${least}px, 100%), 1fr))` }}>
        {stressCases.map((item) =>
          item.narrow ? (
            <div key={item.id} className="w-[320px] max-w-full">
              <Stage id={item.id} title={item.title} note={item.note} height={560} live>
                <candidate.Overlay scene={item.scene} view={item.view} act={noActions} layout="corner" />
              </Stage>
            </div>
          ) : (
            <Stage key={item.id} id={item.id} title={item.title} note={item.note} live>
              <candidate.Overlay scene={item.scene} view={item.view} act={noActions} layout="flow" />
            </Stage>
          ),
        )}
      </div>
    </section>
  );
}

function SpecTables({ candidate }: { candidate: Candidate }) {
  const { spec } = candidate;

  return (
    <section id="spec" className="scroll-mt-28">
      <Heading title="Spec" blurb="The values that the real panel takes when this candidate is built." />
      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-2">
        <Tokens title="Color" tokens={spec.colors} swatch />
        <Tokens title="Type" tokens={spec.type} />
        <Tokens title="Form" tokens={spec.form} />
        <Tokens title="Motion" tokens={spec.motion} />
      </div>
    </section>
  );
}

function Tokens({ title, tokens, swatch = false }: { title: string; tokens: readonly Token[]; swatch?: boolean }) {
  return (
    <div className="min-w-0">
      <h3 className="mt-0 mb-2 text-sm text-muted-foreground">{title}</h3>
      <Table className="text-[13px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[26%]">Name</TableHead>
            <TableHead className="w-[34%]">Value</TableHead>
            <TableHead>Use</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tokens.map(({ name, value, use }) => (
            <TableRow key={name}>
              <TableCell className="font-medium text-foreground">{name}</TableCell>
              <TableCell className="font-mono text-xs whitespace-normal">
                <span className="flex items-center gap-2">
                  {swatch && <span className="size-4 flex-none rounded-[5px] shadow-hairline" style={{ background: value }} />}
                  {value}
                </span>
              </TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">{use}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
