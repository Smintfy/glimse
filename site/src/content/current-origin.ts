import 'server-only';
import { siteOrigin } from '@/content/agent-prompt';

/**
 * The dev server in development, so that an agent test gets the local install.md and skill. It reads the port, because
 * a `force-static` route gets no request headers, even on the dev server.
 */
export function currentOrigin(): string {
  const port = process.env.PORT;

  return process.env.NODE_ENV === 'development' && port ? `http://localhost:${port}` : siteOrigin;
}

/** The agent files link to each other and to the docs, so on the dev server they link to the dev server. */
export function agentFileResponse(markdown: string): Response {
  return new Response(markdown.replaceAll(siteOrigin, currentOrigin()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
