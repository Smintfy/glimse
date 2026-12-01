import type { Metadata } from 'next';
import { DockSheet } from '@/app/redesign/_candidates/dock';

export const metadata: Metadata = { title: 'Dock' };

export default function DockPage() {
  return <DockSheet />;
}
