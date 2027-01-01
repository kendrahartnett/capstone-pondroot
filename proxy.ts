import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { adminAuthConfigured, adminAuthProvider } from './lib/rn5-release';

const clerk = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return adminAuthConfigured(process.env) && adminAuthProvider(process.env) === 'clerk'
    ? clerk(request, event)
    : NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
