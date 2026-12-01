import Link from 'next/link';
import { Kbd } from '@/components/ui/kbd';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Compare } from '@/app/redesign/_board/compare';
import { lineup } from '@/app/redesign/_board/lineup';

const problems = [
  'It has one flat border and no shadow, so it does not lift off the page.',
  'The text is 12px on 24px rows, and the marks are 9px. One gray serves titles, hints, counts and buttons.',
  'The tree does not show the state that the machine is in.',
  'A preview is a mode, and only a small count and a gray row show it.',
  'The marks R, F and the dashed box need the docs.',
  'The header cuts its own title to make room for the page path.',
  'Two full rows hold the copy actions, and one full row holds Settings.',
  'The panel grows from the bottom. A click on a state changes the height of the context, and the tree moves under the pointer.',
  'It has one enter animation, native tooltips, and no pressed states.',
];

const shared = [
  'A dot for the state that the machine is in, and a different sign for the state that a preview shows.',
  'One color for all that a preview adds, so the mode is clear in the launcher, the header and the tree.',
  'A tree that stays in place. No row moves when a preview starts, changes or ends.',
  'Larger text and rows, three tiers of text, and controls with hover, pressed, focus and disabled looks.',
  'A rim and a shadow that hold on a white page and on a black page.',
  'Tooltips with the shortcut, warnings with an icon, and transitions that stop under reduced motion.',
];

const grafts = [
  'From Bench: a closed group names the live leaf that it holds, so a collapsed tree still shows where the machine is.',
  'From Remote: the left and right arrow keys preview the previous and the next state, so the developer keeps the pointer on the app.',
  'From Capsule: a release button on the launcher during a preview, so a release does not need the panel.',
];

export default function RedesignOverview() {
  return (
    <main className="mx-auto max-w-[1560px] px-8 pb-32 max-md:px-4">
      <header className="max-w-[72ch] pt-12 pb-10">
        <h1>Panel redesign</h1>
        <p className="mt-4 mb-0 text-base">
          Six candidates for the panel of kotick. Each candidate renders the same mock machines in the same states, so the design is the
          only difference between two of them. Each candidate has its own page with a working demo, every state of the panel, the small
          parts in each of their states, and the values that a build needs.
        </p>
        <p className="mt-3 mb-0 text-muted-foreground">
          The keys <Kbd>1</Kbd> to <Kbd>6</Kbd> open a candidate, and <Kbd>0</Kbd> comes back here. The theme switch at the top right
          changes the page under the panels from dark to light.
        </p>
      </header>

      <section id="compare">
        <h2 className="mt-0 mb-1 text-xl">Side by side</h2>
        <p className="mt-0 mb-6 max-w-[70ch] text-muted-foreground">
          The checkout machine during a preview of payment.error, in a window that is 700px high. The first one is the real panel of
          today.
        </p>
        <Compare />
      </section>

      <div className="grid gap-x-16 lg:grid-cols-2">
        <section>
          <h2 className="mt-20 mb-4 text-xl">What is wrong today</h2>
          <List items={problems} />
        </section>
        <section>
          <h2 className="mt-20 mb-4 text-xl">What every candidate does</h2>
          <List items={shared} />
        </section>
      </div>

      <section className="max-w-[72ch]">
        <h2 className="mt-20 mb-4 text-xl">Which one I would build</h2>
        <p className="mt-0 mb-3">
          <Link href="/redesign/slate" className="font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">
            Slate
          </Link>
          , in its dark theme first. It solves the problems of the structure, and it keeps the model that the docs teach: a small launcher, a
          machine list, and a machine page. The page has one size, so nothing moves. The status line says in words what the app shows.
          The marks have a legend. The launcher names the previewed state while the panel is closed. Its light theme can come later, because it is a
          second set of tokens and a rule for when to use it.
        </p>
        <p className="mt-0 mb-3">Three parts of the other candidates fit into it:</p>
        <List items={grafts} />
        <p className="mt-4 mb-0 text-muted-foreground">
          <Link href="/redesign/hairline" className="underline decoration-input underline-offset-4 hover:decoration-foreground">
            Hairline
          </Link>{' '}
          is the choice if the build must be small, because it keeps each page and section of today.{' '}
          <Link href="/redesign/bench" className="underline decoration-input underline-offset-4 hover:decoration-foreground">
            Bench
          </Link>{' '}
          and{' '}
          <Link href="/redesign/remote" className="underline decoration-input underline-offset-4 hover:decoration-foreground">
            Remote
          </Link>{' '}
          are the strongest as designs of their own, and each one replaces the panel and the docs page about it. This is a judgment about fit, not
          a measurement.
        </p>
        <p className="mt-4 mb-0">
          <Link href="/redesign/dock" className="font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground">
            Dock
          </Link>{' '}
          came later. It is the sketch of the owner: the toolbar of Remote, the pages of Slate with less on each, a flat look, and the drag to a
          corner that the bubble of today has. If the sketch is the direction, Dock is the one to build, and its Pick tool can come after the
          rest because it needs a link from an element to its machine.
        </p>
        <p className="mt-3 mb-0 text-muted-foreground">
          Every check of this board ran in Chrome. Slate draws its scroll thumbs with scroll-driven animations and animates its height with
          interpolate-size. A browser without those shows the scrollbar of the system and no height animation. Nobody has looked at a candidate
          in Firefox or Safari yet.
        </p>
      </section>

      <section>
        <h2 className="mt-20 mb-4 text-xl">Where they differ</h2>
        <Table className="text-[13px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[11%]">Candidate</TableHead>
              <TableHead className="w-[17%]">Closed</TableHead>
              <TableHead className="w-[22%]">Navigation</TableHead>
              <TableHead className="w-[19%]">Size</TableHead>
              <TableHead className="w-[12%]">Theme</TableHead>
              <TableHead>What a build changes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineup.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="align-top font-medium text-foreground">
                  <Link href={`/redesign/${entry.id}`} className="underline decoration-input underline-offset-4 hover:decoration-foreground">
                    {entry.index}. {entry.name}
                  </Link>
                </TableCell>
                {[entry.launcher, entry.navigation, entry.size, entry.theme, entry.build].map((fact) => (
                  <TableCell key={fact} className="align-top whitespace-normal">
                    {fact}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </main>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 grid list-none gap-2.5 p-0 leading-relaxed">
      {items.map((item) => (
        <li key={item} className="relative pl-4 before:absolute before:top-[0.7em] before:left-0 before:size-1 before:rounded-full before:bg-muted-foreground/60">
          {item}
        </li>
      ))}
    </ul>
  );
}
