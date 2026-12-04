import {AsyncLocalStorage} from 'node:async_hooks';

// Request-scoped delivery acknowledgment, never a verification token or identity store.
export const candidateEmailDispatch=new AsyncLocalStorage<{attempted:boolean;accepted:boolean}>();
