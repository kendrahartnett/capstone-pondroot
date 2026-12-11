import type { Metadata } from 'next';
import { StorySlides } from './slides';
import './story.css';

export const metadata: Metadata = {
  title: 'Rebuilding your life after incarceration',
  robots: { index: false, follow: false },
};

export default function ShanelleStoryPage() {
  return <StorySlides />;
}
