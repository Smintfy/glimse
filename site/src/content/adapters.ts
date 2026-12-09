export const adapters = [
  { id: 'reducer', label: 'useReducer', entry: 'glimse/reducer' },
  { id: 'xstate', label: 'XState', entry: 'glimse/xstate' },
] as const;

export type Adapter = (typeof adapters)[number]['id'];
