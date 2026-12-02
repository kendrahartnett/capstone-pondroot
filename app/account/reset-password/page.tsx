import {Suspense} from 'react';
import ResetPasswordForm from './reset-password-form';

export default function ResetPasswordPage(){return <Suspense fallback={<main id="main" className="tool-page">Loading…</main>}><ResetPasswordForm/></Suspense>;}
