import type { Metadata } from 'next';
import { StorySlides } from '../shanelle-story/slides';
import '../shanelle-story/story.css';

export const metadata: Metadata = {
  title: 'Shanelle’s journey to finding work',
  robots: { index: false, follow: false },
};

export default function ShanelleStoryTwoPage() {
  return <StorySlides second />;
}
