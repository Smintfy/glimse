import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { warnOnce } from '../core/warn-once';
import { useInputKind } from '../hooks/use-input-kind';
import { useLatest } from '../hooks/use-latest';
import { useLayoutPosition } from '../hooks/use-layout-position';
import { usePresence } from '../hooks/use-presence';
import { useRegistrySnapshot } from '../hooks/use-registry-snapshot';
import { useToolbarDrag } from '../hooks/use-toolbar-drag';
import { useSystemTheme } from '../hooks/use-system-theme';
import { useTooltips } from '../hooks/use-tooltips';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import type { GlimseProps, Registry } from '../types';
import type { PanelAnchor } from '../utils/beside';
import type { OverlayHost } from '../utils/host';
import { findInstance, groupMachines, isPick, NEXT_SHELL, panelOf, pickToolShell, showsBeside } from '../utils/model';
import type { Control, InstanceEntry, MachineGroup, PanelPage, PickShell, Shell, Tab } from '../utils/model';
import { isPosition, isSlot, layoutOf } from '../utils/position';
import type { FreeSpot, Placement } from '../utils/position';
import { resolvePlacement } from '../utils/settings';
import type { Settings, SettingsStore } from '../utils/settings';
import { eventOrigin, formatShortcut, isHTMLElement, isShortcutText, isTyping, matchesShortcut, parseShortcut } from '../utils/shortcut';
import { anchorOf, Beside } from './beside';
import { MachineList } from './machine-list';
import { MachinePage } from './machine-page';
import { ListHeader, MachineHeader, Panel, SettingsHeader, ShortcutsHeader } from './panel';
import { PickLayer } from './pick-layer';
import { SettingsPage, ShortcutsPage } from './settings-page';
import { TipProvider } from './tip';
import { Toolbar } from './toolbar';

interface OverlayProps extends GlimseProps {
  registry: Registry;
  host: OverlayHost;
  settings: SettingsStore;
  /** Opens the panel on this page instead of the machine list or the stored machine. */
  defaultSubpage?: 'settings';
  /** The tab that a machine page shows first, instead of the states. */
  defaultTab?: Tab;
}

export function Overlay(props: OverlayProps) {
  const { registry, host } = props;
  const defaultPosition = isPosition(props.position) ? props.position : 'bottom-right';
  const shortcut = useShortcut(props.shortcut);
  const snapshot = useRegistrySnapshot(registry);
  const panelId = useId();

  const [settings, update] = useStoredSettings(props.settings);
  const [unstored, setUnstored] = useState<Unstored | undefined>(props.defaultSubpage);
  const shell = shellOf(settings.open ?? props.defaultOpen === true, settings, unstored);
  const panel = panelOf(shell);
  const rootRef = useRef<HTMLDivElement>(null);
  const placement = resolvePlacement(settings, defaultPosition);
  const position = useLayoutPosition(rootRef, placement);
  // The stored placement applies while the prop stays the one that the user moved away from.
  const moveTo = (next: Placement): void => update({ position: next, positionDefault: defaultPosition });
  const pick = settings.pick ?? 'beside';
  const theme = settings.theme ?? 'system';
  const systemTheme = useSystemTheme();

  const groups = useMemo(() => groupMachines(snapshot.machines), [snapshot.machines]);

  const byInstanceId = useMemo(
    () => new Map(groups.flatMap((group) => group.instances.map((entry) => [entry.handle.instanceId, entry] as const))),
    [groups],
  );

  const [instanceKey, setInstanceKey] = useState<string>();
  const [tab, setTab] = useState<Tab>(props.defaultTab ?? 'states');

  // A panel compares the page with the page that it keeps for its exit, so the page keeps its identity until it changes.
  const machinesPage = useMemo(
    () => machinesPageOf(groups, { machineId: settings.machine, instanceKey, tab }),
    [groups, settings.machine, instanceKey, tab],
  );

  const [anchor, setAnchor] = useState<PanelAnchor>();
  const anchored = anchor !== undefined && showsBeside(shell, machinesPage, anchor.key);

  if (anchor !== undefined && !anchored) {
    setAnchor(undefined);
  }

  // Like the machine page, the shortcuts page stays when the panel closes, until the page of the app reloads.
  const [settingsKind, setSettingsKind] = useState<'settings' | 'shortcuts'>('settings');
  const settingsPage: PanelPage = { kind: settingsKind };
  // Focus goes into the page of the panel that shows.
  const page = panel === 'settings' ? settingsPage : machinesPage;

  const tips = useTooltips();
  useInputKind(rootRef);

  const drag = useToolbarDrag({
    rootRef,
    placement,
    onMove: moveTo,
  });

  // A panel at the toolbar goes away while the toolbar moves, and comes back from the new position.
  // A change between the toolbar and the component is the exit of one machines panel and the entrance of the other.
  const machinesPresence = usePresence(panel === 'machines' && !anchored && !drag.moving, machinesPage);
  const settingsPresence = usePresence(panel === 'settings' && !drag.moving, settingsKind);
  const { onPanel, focusWithPage } = usePanelFocus(panelId, host, page);

  function openMachine(machineId: string): void {
    focusWithPage();
    update({ machine: machineId });
    setInstanceKey(undefined);
  }

  function back(): void {
    focusWithPage();
    update({ machine: undefined });
  }

  function showSettingsPage(kind: 'settings' | 'shortcuts'): void {
    focusWithPage();
    setSettingsKind(kind);
  }

  function pickInstance(key: string): void {
    const entry = findInstance(groups, key);

    if (!entry) {
      return;
    }

    // Another instance moves the panel from the component to the toolbar, so focus goes with it.
    if (anchored) {
      focusWithPage();
    }

    if (entry.handle.machineId !== settings.machine) {
      update({ machine: entry.handle.machineId });
    }

    setInstanceKey(key);
  }

  // Unlike the Instance picker, a Children button doesn't stay on the page, so focus follows to the child's tree.
  function openInstance(key: string): void {
    focusWithPage();
    pickInstance(key);
  }

  // Release all and Clear all leave the page when they act. Focus on one of them goes to the page first, not to <body>.
  function leaveFooter(): void {
    if (host.shadow.activeElement?.closest('footer')) {
      focusWithPage();
    }
  }

  function releaseAll(): void {
    leaveFooter();
    registry.release();
  }

  function clearLog(): void {
    leaveFooter();
    registry.clearLog();
  }

  function cycleMachine(step: 1 | -1): void {
    if (machinesPage.kind !== 'machine' || groups.length < 2) {
      return;
    }

    const index = groups.indexOf(machinesPage.group);
    openMachine(groups[(index + step + groups.length) % groups.length].machineId);
  }

  function press(control: Exclude<Control, 'pick'>, from: Origin = control): void {
    go(NEXT_SHELL[shell][control], from);
  }

  // A pick is not stored, so a reload during a pick shows the shell that it started from.
  function go(next: Shell, from: Origin, patch?: Settings): void {
    const shows = panelOf(next) !== undefined;

    if (shows !== (panel !== undefined)) {
      onPanel(shows, from);
    } else {
      focusWithPage();
    }

    if (isPick(next)) {
      setUnstored(next);

      if (patch) {
        update(patch);
      }

      return;
    }

    setUnstored(next === 'settings' ? 'settings' : undefined);
    update({ open: next !== 'tile', panel: next === 'toolbar' ? false : undefined, ...patch });
  }

  function pickMachine(entry: InstanceEntry, nodes: () => ReadonlyArray<Element>): void {
    setTab('states');
    setInstanceKey(entry.key);

    // The same instance again keeps its anchor, so its panel does not close and open again.
    if (!(anchored && anchor.key === entry.key)) {
      setAnchor(pick === 'beside' ? anchorOf(rootRef.current, entry.key, nodes) : undefined);
    }

    go('picked', 'pick', { machine: entry.handle.machineId });
    // A click on the pick layer takes focus from the panel, so each pick of a machine moves focus into its page, as when the panel shows.
    onPanel(true, 'pick');
  }

  // Machines shows the panel again, so focus goes to it.
  const closeSidePanel = (): void => go('toolbar', 'machines');

  const toggle = useLatest(() => press('corner', 'shortcut'));
  useEffect(() => {
    if (!shortcut) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.repeat || event.isComposing) {
        return;
      }

      if (!matchesShortcut(shortcut.parsed, event) || isTyping(eventOrigin(event))) {
        return;
      }

      event.preventDefault();
      toggle.current();
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut, toggle]);

  function onKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
    if (event.key !== 'Escape' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (isTyping(event.target)) {
      return;
    }

    event.preventDefault();
    releaseAll();
  }

  function pageView(page: PanelPage, onClose: (() => void) | undefined): PageView {
    switch (page.kind) {
      case 'machines':
        return {
          header: <ListHeader machines={groups.length} />,
          body: (
            <MachineList
              groups={groups}
              snapshot={snapshot}
              onOpen={(machineId) => {
                // A machine page opens on its states. A tab of the last machine does not stay.
                setTab('states');
                openMachine(machineId);
              }}
              onReleaseAll={releaseAll}
            />
          ),
        };
      case 'settings':
        return {
          header: <SettingsHeader />,
          body: (
            <SettingsPage
              placement={placement}
              onPosition={moveTo}
              onDock={drag.redock}
              pick={pick}
              onPick={(next) => update({ pick: next })}
              theme={theme}
              onTheme={(next) => update({ theme: next })}
              onShortcuts={() => showSettingsPage('shortcuts')}
            />
          ),
        };
      case 'shortcuts':
        return {
          header: <ShortcutsHeader onBack={() => showSettingsPage('settings')} />,
          body: <ShortcutsPage shortcutLabel={shortcut?.label} />,
        };
      case 'machine':
        return {
          header: (
            <MachineHeader
              group={page.group}
              instance={page.instance}
              overrides={snapshot.overrides}
              onBack={back}
              onPickInstance={pickInstance}
              onClose={onClose}
            />
          ),
          body: (
            <MachinePage
              registry={registry}
              snapshot={snapshot}
              groups={groups}
              instance={page.instance}
              tab={page.tab}
              onTab={setTab}
              onOpenInstance={openInstance}
              onCycleMachine={cycleMachine}
              onReleaseAll={releaseAll}
              onClearLog={clearLog}
            />
          ),
        };
    }
  }

  function renderPanel(
    page: PanelPage,
    { ref, closing }: Pick<ReturnType<typeof usePresence>, 'ref' | 'closing'>,
    onClose?: () => void,
  ): ReactNode {
    const view = pageView(page, onClose);

    return (
      <Panel id={closing ? undefined : panelId} panelRef={ref} page={page.kind} closing={closing} header={view.header}>
        {view.body}
      </Panel>
    );
  }

  return (
    <div
      ref={rootRef}
      className="root"
      data-position={position}
      data-bar={layoutOf(position).bar}
      data-dock={isSlot(placement) ? undefined : 'free'}
      data-theme={theme === 'system' ? systemTheme : theme}
      data-tips={tips.instant ? 'instant' : undefined}
      style={isSlot(placement) ? undefined : freeOffsets(placement)}
      onKeyDown={onKeyDown}
      {...tips.handlers}
    >
      {isPick(shell) && (
        <PickLayer
          host={host}
          find={(instanceId) => byInstanceId.get(instanceId)}
          onPick={pickMachine}
          onEnd={(end) => go(NEXT_SHELL[shell][end], 'pick')}
        />
      )}
      <TipProvider value={tips.shown}>
        <div className="stack">
          <Toolbar
            shell={shell}
            position={position}
            previews={Object.keys(snapshot.overrides).length}
            shortcutLabel={shortcut?.label}
            panelId={panel ? panelId : undefined}
            dragging={drag.dragging}
            moving={drag.moving}
            handlers={drag.handlers}
            onPress={press}
            onPick={shell === 'tile' ? undefined : () => go(pickToolShell(shell, anchored), 'pick')}
          />
          <div className="panels">
            {machinesPresence.shown && renderPanel(machinesPresence.shown, machinesPresence)}
            {settingsPresence.shown && renderPanel({ kind: settingsPresence.shown }, settingsPresence)}
          </div>
        </div>
        <Beside
          anchor={anchored ? anchor : undefined}
          page={machinesPage}
          render={(shown, presence) => renderPanel(shown, presence, closeSidePanel)}
        />
      </TipProvider>
    </div>
  );
}

interface PageView {
  header: ReactNode;
  body: ReactNode;
}

type FreeOffsets = CSSProperties & Partial<Record<'--free-x' | '--free-top' | '--free-bottom', string>>;

/** The offsets of a free spot from the two edges of its corner, for the CSS of a free stack. */
function freeOffsets({ corner, x, y }: FreeSpot): FreeOffsets {
  const fromEdge = layoutOf(corner).vertical === 'top' ? { '--free-top': `${y}px` } : { '--free-bottom': `${y}px` };

  return { '--free-x': `${x}px`, ...fromEdge };
}

/** The part of the shell that is not stored: the settings page, and a pick. */
type Unstored = 'settings' | PickShell;

function shellOf(open: boolean, settings: Settings, unstored: Unstored | undefined): Shell {
  if (!open) {
    return 'tile';
  }

  if (unstored !== undefined && unstored !== 'settings') {
    return unstored;
  }

  if (settings.panel === false) {
    return 'toolbar';
  }

  return unstored === 'settings' ? 'settings' : 'panel';
}

/** The machine page that the machines panel is on: the stored machine, and what the user picked on it since the page loaded. */
interface MachineChoice {
  machineId: string | undefined;
  instanceKey: string | undefined;
  tab: Tab;
}

/** The page of the machines panel: the page of the chosen machine while it is registered, or else the machine list. */
function machinesPageOf(groups: ReadonlyArray<MachineGroup>, choice: MachineChoice): PanelPage {
  const group = groups.find((candidate) => candidate.machineId === choice.machineId);

  if (!group) {
    return { kind: 'machines' };
  }

  const instance = group.instances.find((entry) => entry.key === choice.instanceKey) ?? group.instances[0];

  return { kind: 'machine', group, instance, tab: choice.tab };
}

/** The panel settings. They are read once, and written only when the user changes something. */
function useStoredSettings(store: SettingsStore) {
  const [settings, setSettings] = useState(() => store.read());
  const initialSettings = useRef(settings);
  useEffect(() => {
    if (settings !== initialSettings.current) {
      store.write(settings);
    }
  }, [settings, store]);
  const update = (patch: Settings) => setSettings((current) => ({ ...current, ...patch }));

  return [settings, update] as const;
}

/** What showed or hid the panel: a control of the toolbar, or the shortcut. */
type Origin = Control | 'shortcut';

/**
 * Moves focus into the panel when it shows, so the panel's keys work at once.
 * When the corner button or the shortcut hides the panel, it gives focus back to where the shortcut was pressed, or to the corner button.
 * When a tool hides the panel, it gives focus to that tool.
 * When a click or a key in the panel goes to another page, focus goes into the new page.
 * Call onPanel() before the panel shows or hides, and focusWithPage() before the page changes.
 * Only the panel that shows has the id `panelId`.
 */
function usePanelFocus(panelId: string, host: OverlayHost, page: PanelPage) {
  const returnFocus = useRef<HTMLElement | null>(null);
  // Set until the next commit, which shows the new page. `from` is the page before it, or undefined when the panel shows.
  const moveFocus = useRef<{ from: PanelPage | undefined } | null>(null);
  const shownPanel = () => host.shadow.getElementById(panelId);

  useIsomorphicLayoutEffect(() => {
    const request = moveFocus.current;
    moveFocus.current = null;
    const panel = request && shownPanel();

    if (panel) {
      focusTarget(panel, page, request.from).focus();
    }
  });

  function onPanel(next: boolean, from: Origin): void {
    if (next) {
      const active = document.activeElement;
      const outside = isHTMLElement(active) && active !== host.host;
      returnFocus.current = from === 'shortcut' && outside ? active : null;
      moveFocus.current = { from: undefined };

      return;
    }

    if (shownPanel()?.contains(host.shadow.activeElement)) {
      const closes = from === 'corner' || from === 'shortcut';
      const back = closes ? returnFocus.current : null;

      if (back?.isConnected) {
        back.focus();
      } else {
        host.shadow.querySelector<HTMLElement>(`[data-tool="${closes ? 'corner' : from}"]`)?.focus();
      }
    }

    returnFocus.current = null;
  }

  // Only when focus is in the panel: a page that changes on its own, such as when its machine registers, keeps it.
  function focusWithPage(): void {
    if (shownPanel()?.contains(host.shadow.activeElement)) {
      moveFocus.current = { from: page };
    }
  }

  return { onPanel, focusWithPage };
}

function focusTarget(panel: HTMLElement, page: PanelPage, from: PanelPage | undefined): HTMLElement {
  switch (page.kind) {
    case 'machine':
      // A hidden tree takes no focus, so the selected tab takes it.
      return (
        panel.querySelector<HTMLElement>(page.tab === 'states' ? '[role="treeitem"][tabindex="0"]' : '[role="tab"][aria-selected="true"]') ??
        panel.querySelector<HTMLElement>('[data-instance]') ??
        panel
      );
    case 'settings': {
      // Back from the shortcuts puts focus on the row that opened them.
      const cameFrom = from?.kind === 'shortcuts' ? panel.querySelector<HTMLElement>('[data-part="shortcuts"]') : null;

      return cameFrom ?? panel;
    }

    case 'shortcuts':
      return panel;
    case 'machines': {
      const rows = [...panel.querySelectorAll<HTMLElement>('[data-row]')];

      const cameFrom =
        from?.kind === 'machine' ? rows.find((row) => row.dataset.machine === from.group.machineId) : undefined;

      return cameFrom ?? rows[0] ?? panel;
    }
  }
}

function useShortcut(value: string | false | undefined) {
  const source = value === undefined ? 'alt+s' : value;

  return useMemo(() => {
    if (source === false) {
      return undefined;
    }

    const parsed = isShortcutText(source) ? parseShortcut(source) : undefined;

    if (!parsed) {
      warnOnce(
        `shortcut:${String(source)}`,
        `[glimse] Ignoring the shortcut "${String(source)}": expected something like "alt+s".`,
      );

      return undefined;
    }

    return { parsed, label: formatShortcut(parsed) };
  }, [source]);
}
