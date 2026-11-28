import { agentFileResponse } from '@/content/current-origin';
import { agentInstallMarkdown } from '@/content/markdown';

export const dynamic = 'force-static';

export async function GET() {
  return agentFileResponse(await agentInstallMarkdown());
}
