import Image from 'next/image';
import Link from 'next/link';
import openingImage from '../../docs/images/demo/job-search-pathway.png';
import lookingForWork from '../../docs/images/demo/looking-for-work.png';
import kitchenLeadership from '../../docs/images/demo/kitchen-leadership.png';
import employmentStatistic from '../../docs/images/demo/employment-statistic.png';

const slides = {
  1: {
    image: openingImage,
    title: 'Rebuilding your life after incarceration',
    transcript: 'A changed job market. Then: paper applications. Now: online hiring. Sort through listings and ads. Find real jobs you can apply for. Gather and upload documents. Navigate automated screening.',
    href: '/shanelle-story2',
    label: 'Next',
  },
  2: {
    image: lookingForWork,
    title: 'Meet Shanelle',
    transcript: '28. Home after five years. Family. Bills. Looking for work.',
    href: '/shanelle-story3',
    label: 'Next',
  },
  3: {
    image: kitchenLeadership,
    title: 'Shanelle has skills',
    transcript: '“I helped in the kitchen.” Responsibility. Teamwork. Leadership.',
    href: '/shanelle-story4',
    label: 'Next',
  },
  4: {
    image: employmentStatistic,
    title: 'More than 1 in 4',
    transcript: 'More than 1 in 4 formerly incarcerated people in the U.S. were unemployed. Prison Policy Initiative, 2018. Based on 2008 data.',
    href: '/',
    label: 'Pondroot',
  },
};

export function StorySlides({ slide = 1 }: { slide?: keyof typeof slides }) {
  const { image, title, transcript, href, label } = slides[slide];
  return (
    <main id="main" className={slide === 1 ? 'shanelle-story' : 'shanelle-story story-followup'} lang="en">
      <div className="story-transcript">
        <h1>{title}</h1>
        <p>{transcript}</p>
      </div>
      <div className="story-slide-image">
        <Image src={image} alt="" fill sizes="100vw" unoptimized preload />
      </div>
      <div className="story-actions">
        <Link className="button primary" href={href}>{label}</Link>
      </div>
    </main>
  );
}
