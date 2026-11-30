import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { adminAuthConfigured } from './lib/rn5-release';

const clerk = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return adminAuthConfigured(process.env) ? clerk(request, event) : NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
