import Image from 'next/image';
import Link from 'next/link';
import { ClerkProvider } from '@clerk/nextjs';
import './admin.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const content = <div className="admin-root"><a className="skip" href="#main">Skip to main content</a><header className="admin-header"><Link href="/" aria-label="Pondroot home"><Image src="/brand/pondroot-wordmark.png" width={2172} height={724} alt="Pondroot" /></Link><span>Private workspace</span></header>{children}</div>;
  const developmentKeys = process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_') && process.env.CLERK_SECRET_KEY?.startsWith('sk_test_');
  return developmentKeys ? <ClerkProvider>{content}</ClerkProvider> : content;
}
