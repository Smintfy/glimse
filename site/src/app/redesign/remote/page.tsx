import type { Metadata } from 'next';
import { RemoteSheet } from '@/app/redesign/_candidates/remote';

export const metadata: Metadata = { title: 'Remote' };

export default function RemotePage() {
  return <RemoteSheet />;
}
