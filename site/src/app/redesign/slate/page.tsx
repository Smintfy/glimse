import type { Metadata } from 'next';
import { SlateSheet } from '@/app/redesign/_candidates/slate';

export const metadata: Metadata = { title: 'Slate' };

export default function SlatePage() {
  return <SlateSheet />;
}
