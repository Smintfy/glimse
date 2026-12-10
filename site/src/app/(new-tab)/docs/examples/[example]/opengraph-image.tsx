import { notFound } from 'next/navigation';
import { titleCard } from '@/og';
import { demos, demoTitle, findDemo } from '@/site';

export { contentType, size } from '@/og';

export const dynamicParams = false;

export function generateStaticParams() {
  return demos.map(({ id }) => ({ example: id }));
}

export default async function Image({ params }: { params: Promise<{ example: string }> }) {
  const demo = findDemo((await params).example);

  if (!demo) {
    notFound();
  }

  return titleCard(demoTitle(demo));
}
