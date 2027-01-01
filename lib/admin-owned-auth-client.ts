'use client';
import { createAuthClient } from 'better-auth/react';
import { twoFactorClient } from 'better-auth/client/plugins';

export const ownedAdminAuthClient = createAuthClient({
  basePath: '/api/admin-auth',
  plugins: [twoFactorClient()],
});
