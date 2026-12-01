import type { Metadata } from 'next';
import { CapsuleSheet } from '@/app/redesign/_candidates/capsule';

export const metadata: Metadata = { title: 'Capsule' };

export default function CapsulePage() {
  return <CapsuleSheet />;
}
