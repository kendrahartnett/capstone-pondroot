import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';

const clerk = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (request.nextUrl.pathname === '/admin/login') return NextResponse.next();
  const developmentKeys = process.env.NODE_ENV !== 'production'
    && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_')
    && process.env.CLERK_SECRET_KEY?.startsWith('sk_test_');
  return developmentKeys ? clerk(request, event) : NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
