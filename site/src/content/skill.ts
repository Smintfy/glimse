/** The frontmatter of the SKILL.md that the Copy skill button copies. The docs page shows only the body. */
export const skill = {
  name: 'glimse',
  description:
    'Sets up and uses glimse, the React development overlay that lists every state of every state machine on the page and previews any state in place. Use when a project depends on glimse or imports glimse, glimse/reducer or glimse/xstate, when code calls useMachineReducer, defineReducerMachine, defineFixtures or connect from glimse, when the user asks to add glimse, to preview or debug the states of an XState v5 or useReducer machine, to turn a useReducer reducer into a machine, or to write fixtures, and when a [glimse] console message shows or a machine is missing from the glimse panel.',
} as const;
