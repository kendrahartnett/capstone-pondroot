'use client';
import { usePathname, useRouter } from 'next/navigation';
import { ownedAdminAuthClient } from '../../lib/admin-owned-auth-client';

export default function OwnedAdminSignOut() {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = ownedAdminAuthClient.useSession();
  if (pathname === '/admin/login' || !data?.user) return null;
  return <button className="admin-sign-out" type="button" onClick={() => { void ownedAdminAuthClient.signOut().finally(() => { router.replace('/admin/login'); router.refresh(); }); }}>Sign out</button>;
}
