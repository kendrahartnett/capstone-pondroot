import { SignIn } from '@clerk/nextjs';
import { adminAuthConfigured, adminAuthProvider } from '../../../lib/rn5-release';
import OwnedAdminLogin from './owned-login';

export const dynamic = 'force-dynamic';

export default function AdminLoginPage() {
  const ready = adminAuthConfigured(process.env);
  return <main id="main" className="admin-shell"><div className="admin-login"><p className="admin-eyebrow">Pondroot team</p><h1>Welcome back.</h1><p>Sign in to the private workspace. This area is for authorized Pondroot administrators.</p>{ready ? adminAuthProvider(process.env) === 'owned' ? <OwnedAdminLogin /> : <SignIn routing="hash" withSignUp={false} forceRedirectUrl="/admin" appearance={{ variables: { colorPrimary: '#38583b', colorBackground: '#fffdf8', borderRadius: '10px' } }} /> : <p className="admin-notice" role="status">Administrator sign-in is not available in this environment.</p>}</div></main>;
}
