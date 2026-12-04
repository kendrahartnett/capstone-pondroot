import {neonAuthConfigured} from '../../lib/neon-auth-server';
import AccountForm from './account-form';
import {ManagedAccount} from './neon/signup';
export const dynamic='force-dynamic';
export default function AccountPage(){return neonAuthConfigured()?<ManagedAccount enabled/>:<AccountForm enabled={false} verificationRequired/>;}
