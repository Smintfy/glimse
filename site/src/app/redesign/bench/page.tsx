import type { Metadata } from 'next';
import { BenchSheet } from '@/app/redesign/_candidates/bench';

export const metadata: Metadata = { title: 'Bench' };

export default function BenchPage() {
  return <BenchSheet />;
}
