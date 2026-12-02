import { agentFileResponse } from '@/content/current-origin';
import { draftInstallMarkdown } from '@/content/draft-agent-files';

export const dynamic = 'force-static';

export async function GET() {
  return agentFileResponse(await draftInstallMarkdown());
}
