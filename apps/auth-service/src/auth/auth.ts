import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin, anonymous, username } from 'better-auth/plugins';
import { prisma } from '../database/prisma.service.js';

const webUrl = process.env.WEB_URL || 'http://localhost:5173';
export const auth: any = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  session: {
    deferSessionRefresh: true,
  },
  trustedOrigins: [webUrl],
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  advanced: {
    defaultCookieAttributes: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  plugins: [
    anonymous({
      emailDomainName: 'any.com',
    }),
    username(),
    admin(),
  ],
});
