import { adapters } from '@/content/adapters';
import type { Adapter } from '@/content/adapters';

/** The deployed site. Pages and the agent files get the origin to show from `currentOrigin`, which is the dev server in development. */
export const siteOrigin = 'https://glimse.smintfy.com';

/**
 * People paste this prompt and cannot get later changes, so the steps stay in install.md, which it points to.
 * The adapter is for the machines that the agent writes. install.md connects the machines of the app with their own adapter.
 */
export function agentPrompt(adapter: Adapter, origin: string): string {
  const { entry } = adapters.find(({ id }) => id === adapter) ?? adapters[0];

  return `Read ${origin}/install.md and follow it to set up glimse in this project with the ${entry} adapter.`;
}

export function skillInstallCommand(origin: string): string {
  return `curl -fsSL ${origin}/skill.md --create-dirs -o .claude/skills/glimse/SKILL.md`;
}
