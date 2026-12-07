import { createContext, useContext } from 'react';
import { getPageRegistry } from '../core/registry';
import type { Registry } from '../types';

/**
 * The registry that the development hooks below it register in, in place of the page registry.
 * GlimseFigure sets it, so the app of a docs figure shows in the panel of that figure only.
 * No public entry exports it.
 */
export const RegistryScope = /* @__PURE__ */ createContext<Registry | undefined>(undefined);

export function useScopedRegistry(): Registry {
  return useContext(RegistryScope) ?? getPageRegistry();
}
