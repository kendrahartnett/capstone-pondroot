import { createAuthClient } from 'better-auth/react';

export const candidateAuthClient = createAuthClient({ basePath: '/api/candidate-auth' });
