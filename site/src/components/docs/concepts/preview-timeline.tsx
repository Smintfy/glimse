import { Figure } from '@/components/docs/figure';
import { previewStory } from './preview-story';

/** Placeholder. The timeline of a preview comes here. */
export function PreviewTimeline() {
  return (
    <Figure className="p-8 text-center text-xs text-muted-foreground">
      {previewStory.title}
    </Figure>
  );
}
