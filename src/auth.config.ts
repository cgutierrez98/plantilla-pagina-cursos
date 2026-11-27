import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

/**
 * Configuración compatible con Edge Runtime para middleware.ts.
 * NO importar Prisma ni bcryptjs en este archivo.
 */
export const authConfig = {
  trustHost: true,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user.role as Role) || 'STUDENT';
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) || '';
        session.user.role = (token.role as Role) || 'STUDENT';
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

