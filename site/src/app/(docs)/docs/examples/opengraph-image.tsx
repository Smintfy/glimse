import { titleCard } from '@/og';
import { examplesPage } from '@/site';

export { contentType, size } from '@/og';

export const alt = examplesPage.title;

export default function Image() {
  return titleCard(examplesPage.title);
}
