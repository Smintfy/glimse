import { isId } from '../core/ids';
import type { Position } from '../types';
import { isPickPlace } from './beside';
import type { PickPlace } from './beside';
import { isFreeSpot, isPosition } from './position';
import type { Placement } from './position';
import { isTheme } from './theme';
import type { Theme } from './theme';

const SETTINGS_KEY = 'glimse:ui';

export interface Settings {
  /** The toolbar is open. Closed, the overlay is a tile. */
  open?: boolean;
  /** False while the open toolbar hides the panel. Unset shows the panel. */
  panel?: false;
  /** A slot in Snap dock, or a spot in Free dock. */
  position?: Placement;
  /**
   * The `position` prop the user moved away from. The stored position or spot applies only while the prop stays the
   * same, so an app that changes its default isn't overruled by a choice made against the old one.
   */
  positionDefault?: Position;
  /** Unset opens the panel beside the component, as `beside` does. */
  pick?: PickPlace;
  /** Unset follows the operating system, as `system` does. */
  theme?: Theme;
  /**
   * Unset shows the machine list.
   * An instance id is valid only during one page load, so the settings don't keep it.
   */
  machine?: string;
}

interface StoredSettings {
  v: 1;
  open?: unknown;
  panel?: unknown;
  position?: unknown;
  positionDefault?: unknown;
  pick?: unknown;
  theme?: unknown;
  machine?: unknown;
}

function isStoredSettings(value: unknown): value is StoredSettings {
  return typeof value === 'object' && value !== null && 'v' in value && value.v === 1;
}

function defaultStorage(): Storage | null {
  try {
    // Throws a SecurityError in sandboxed frames and when site data is blocked.
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readSettings(): Settings {
  const storage = defaultStorage();

  if (!storage) {
    return {};
  }

  let payload: unknown;

  try {
    const raw = storage.getItem(SETTINGS_KEY);

    if (raw === null) {
      return {};
    }

    payload = JSON.parse(raw);
  } catch {
    return {};
  }

  if (!isStoredSettings(payload)) {
    return {};
  }

  const { open, panel, position, positionDefault, pick, theme, machine } = payload;
  const settings: Settings = {};

  if (open === true || open === false) {
    settings.open = open;
  }

  if (panel === false) {
    settings.panel = false;
  }

  if ((isPosition(position) || isFreeSpot(position)) && isPosition(positionDefault)) {
    // Only the fields of a spot, so other fields in the storage are not written back.
    settings.position = isPosition(position) ? position : { corner: position.corner, x: position.x, y: position.y };
    settings.positionDefault = positionDefault;
  }

  if (isPickPlace(pick)) {
    settings.pick = pick;
  }

  if (isTheme(theme)) {
    settings.theme = theme;
  }

  if (isId(machine)) {
    settings.machine = machine;
  }

  return settings;
}

function writeSettings(settings: Settings): void {
  const storage = defaultStorage();

  if (!storage) {
    return;
  }

  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, ...settings }));
  } catch {
    // Full or blocked storage; the app's own data matters more.
  }
}

/** Where the overlay reads its settings when it mounts, and writes them when the user changes something. */
export interface SettingsStore {
  read(): Settings;
  write(settings: Settings): void;
}

/** The settings in localStorage `glimse:ui`, which last across reloads. */
export const storedSettings: SettingsStore = { read: readSettings, write: writeSettings };

/** The placement to use: the stored one while the app's default is still the one it was chosen over. */
export function resolvePlacement(settings: Settings, fallback: Position): Placement {
  return settings.position !== undefined && settings.positionDefault === fallback ? settings.position : fallback;
}
