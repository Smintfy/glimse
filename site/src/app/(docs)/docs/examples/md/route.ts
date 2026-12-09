import { pageMarkdown } from '@/content/markdown';
import { examplesPage } from '@/site';

export const dynamic = 'force-static';

export async function GET() {
  return new Response(await pageMarkdown(examplesPage), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
