import type { Metadata } from 'next';
import { StorySlides } from '../shanelle-story/slides';
import '../shanelle-story/story.css';

export const metadata: Metadata = {
  title: 'Shanelle has skills',
  robots: { index: false, follow: false },
};

export default function ShanelleStoryPage() {
  return <StorySlides slide={3} />;
}
