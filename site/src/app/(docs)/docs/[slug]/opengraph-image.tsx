import { notFound } from 'next/navigation';
import { titleCard } from '@/og';
import { findPage, pages } from '@/site';

export { contentType, size } from '@/og';

export const dynamicParams = false;

export function generateStaticParams() {
  return pages.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = findPage((await params).slug);

  if (!page) {
    notFound();
  }

  return titleCard(page.title);
}
