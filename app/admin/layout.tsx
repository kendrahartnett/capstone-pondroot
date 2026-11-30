import Image from 'next/image';
import Link from 'next/link';
import { ClerkProvider } from '@clerk/nextjs';
import { adminAuthConfigured } from '../../lib/rn5-release';
import './admin.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const content = <div className="admin-root"><a className="skip" href="#main">Skip to main content</a><header className="admin-header"><Link href="/" aria-label="Pondroot home"><Image src="/brand/pondroot-wordmark.png" width={2172} height={724} alt="Pondroot" /></Link><span>Private workspace</span></header>{children}</div>;
  return adminAuthConfigured(process.env) ? <ClerkProvider>{content}</ClerkProvider> : content;
}
