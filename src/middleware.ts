import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from './auth.config';

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const session = req.auth;

  if (pathname.startsWith('/campus')) {
    if (!session?.user) {
      const loginUrl = new URL('/login', req.nextUrl);
      loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith('/admin')) {
    if (!session?.user) {
      const loginUrl = new URL('/login', req.nextUrl);
      loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/campus', req.nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/campus/:path*', '/admin/:path*'],
};

