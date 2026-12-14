import Image from 'next/image';
import Link from 'next/link';
import openingImage from '../../docs/images/demo/job-search-pathway.png';
import shanelleImage from '../../docs/images/demo/meet-shanelle.png';

export function StorySlides({ second = false }: { second?: boolean }) {
  return (
    <main id="main" className={second ? 'shanelle-story' : 'shanelle-story story-opening'} lang="en">
      {second ? (
        <div className="story-transcript">
          <h1>Finding work after prison</h1>
          <p>Finding a job now means navigating an unfamiliar online system.</p>
          <h2>Meet Shanelle.</h2>
          <p>She’s 28, home after five years, and needs work now.</p>
          <p>Kids to care for. Bills piling up. She worries a violation could send her back.</p>
          <p>Which job listings are real? Ads and advice make it hard to know where to apply.</p>
          <p>Applications ask for a résumé. She needs help putting her kitchen experience into words.</p>
          <p>More than 1 in 4 formerly incarcerated people were unemployed. Prison Policy Initiative, 2018.</p>
        </div>
      ) : (
        <div className="story-transcript">
          <h1>Rebuilding your life after incarceration</h1>
          <p>A changed job market. Then: paper applications. Now: online hiring.</p>
          <ul>
            <li>Sort through listings and ads</li>
            <li>Find real jobs you can apply for</li>
            <li>Gather and upload documents</li>
            <li>Navigate automated screening</li>
          </ul>
        </div>
      )}
      <div className="story-slide-image">
        <Image
          src={second ? shanelleImage : openingImage}
          alt=""
          fill
          sizes="100vw"
          unoptimized
          preload
        />
      </div>
      <div className="story-actions">
        <Link className="button primary" href={second ? '/' : '/shanelle-story2'}>
          {second ? 'Pondroot' : 'Next'}
        </Link>
      </div>
    </main>
  );
}
