import type { Metadata } from 'next';
import { HairlineSheet } from '@/app/redesign/_candidates/hairline';

export const metadata: Metadata = { title: 'Hairline' };

export default function HairlinePage() {
  return <HairlineSheet />;
}
