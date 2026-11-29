import { SignIn } from '@clerk/nextjs';

export const dynamic = 'force-dynamic';

export default function AdminLoginPage() {
  const ready = process.env.NODE_ENV !== 'production'
    && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_')
    && process.env.CLERK_SECRET_KEY?.startsWith('sk_test_');
  return <main id="main" className="admin-shell"><div className="admin-login"><p className="admin-eyebrow">Pondroot team</p><h1>Welcome back.</h1><p>Sign in to the private workspace. This area is for authorized Pondroot administrators.</p>{ready ? <SignIn routing="hash" withSignUp={false} forceRedirectUrl="/admin" appearance={{ variables: { colorPrimary: '#38583b', colorBackground: '#fffdf8', borderRadius: '10px' } }} /> : <p className="admin-notice" role="status">Administrator sign-in is not available in this environment.</p>}</div></main>;
}
