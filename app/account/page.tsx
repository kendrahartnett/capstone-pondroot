import { candidateAuthConfigured } from '../../lib/candidate-auth';
import AccountForm from './account-form';

export const dynamic = 'force-dynamic';
export default function AccountPage() { return <AccountForm enabled={candidateAuthConfigured(process.env)} verificationRequired={process.env.NODE_ENV==='production'} />; }
