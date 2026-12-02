import { agentFileResponse } from '@/content/current-origin';
import { draftSkillMarkdown } from '@/content/draft-agent-files';

export const dynamic = 'force-static';

export async function GET() {
  return agentFileResponse(await draftSkillMarkdown());
}
