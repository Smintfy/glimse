import type { Candidate } from '@/app/redesign/_board/candidate';
import { bench } from '@/app/redesign/_candidates/bench';
import { capsule } from '@/app/redesign/_candidates/capsule';
import { dock } from '@/app/redesign/_candidates/dock';
import { hairline } from '@/app/redesign/_candidates/hairline';
import { remote } from '@/app/redesign/_candidates/remote';
import { slate } from '@/app/redesign/_candidates/slate';

/** In the order of the lineup. */
export const candidates: readonly Candidate[] = [hairline, slate, capsule, bench, remote, dock];
