// The machine of each row of the uploads sketch. Three rows make three instances of one machine.

import { defineFixtures, defineReducerMachine } from 'glimse/reducer';
import type { CompleteFixtures } from 'glimse/reducer';
import { uploadId } from './demos';

export type UploadState = { status: 'uploading'; progress: number } | { status: 'done' } | { status: 'failed'; message: string };

type UploadEvent = { type: 'DONE' } | { type: 'FAIL'; message: string } | { type: 'RETRY' };

export const uploadMachine = defineReducerMachine<UploadState, UploadEvent>()({
  id: uploadId,
  discriminant: 'status',
  states: {
    uploading: {
      on: {
        DONE: () => ({ status: 'done' }),
        FAIL: (_state, event) => ({ status: 'failed', message: event.message }),
      },
    },
    done: {},
    failed: { on: { RETRY: () => ({ status: 'uploading', progress: 0 }) } },
  },
});

export const initialUpload: UploadState = { status: 'done' };

export const uploadFixtures = [
  defineFixtures(uploadMachine, {
    uploading: { status: 'uploading', progress: 0.4 },
    done: initialUpload,
    failed: { status: 'failed', message: 'The connection closed' },
  } satisfies CompleteFixtures<typeof uploadMachine>),
];
