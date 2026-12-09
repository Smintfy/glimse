import type { Metadata } from 'next';
import { DocsArticle } from '@/components/docs-article';
import { examplesPage } from '@/site';

export const metadata: Metadata = { title: examplesPage.title, description: examplesPage.description };

export default function ExamplesPage() {
  return <DocsArticle page={examplesPage} />;
}
