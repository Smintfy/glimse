import 'server-only';
import { siteOrigin } from '@/content/agent-prompt';
import { agentInstallMarkdown, skillMarkdown } from '@/content/markdown';

/**
 * A draft of install.md and the skill, from the copies in src/content/draft-install, to measure before it replaces them.
 * The two draft files link to each other, so an agent that reads the draft install.md also saves the draft skill.
 * The SkillSection names of the draft install.md are checked against the headings of the real skill page.
 */
function draftLinks(markdown: string): string {
  return markdown
    .replaceAll(`${siteOrigin}/install.md`, `${siteOrigin}/draft-install/install.md`)
    .replaceAll(`${siteOrigin}/skill.md`, `${siteOrigin}/draft-install/skill.md`);
}

export async function draftInstallMarkdown(): Promise<string> {
  return draftLinks(await agentInstallMarkdown('src/content/draft-install/agent-install.mdx'));
}

export async function draftSkillMarkdown(): Promise<string> {
  return draftLinks(await skillMarkdown('src/content/draft-install/agent-skill.mdx'));
}
