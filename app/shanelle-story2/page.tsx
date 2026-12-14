import type { Metadata } from 'next';
import { StorySlides } from '../shanelle-story/slides';
import '../shanelle-story/story.css';

export const metadata: Metadata = {
  title: 'Meet Shanelle',
  robots: { index: false, follow: false },
};

export default function ShanelleStoryPage() {
  return <StorySlides slide={2} />;
}
