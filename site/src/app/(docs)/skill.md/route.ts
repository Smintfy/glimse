import { agentFileResponse } from '@/content/current-origin';
import { skillMarkdown } from '@/content/markdown';

export const dynamic = 'force-static';

export async function GET() {
  return agentFileResponse(await skillMarkdown());
}
