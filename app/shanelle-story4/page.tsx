import type { Metadata } from 'next';
import { StorySlides } from '../shanelle-story/slides';
import '../shanelle-story/story.css';

export const metadata: Metadata = {
  title: 'Employment after incarceration',
  robots: { index: false, follow: false },
};

export default function ShanelleStoryPage() {
  return <StorySlides slide={4} />;
}
