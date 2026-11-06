import { Injectable } from '@nestjs/common';
import type { ValidateSessionResponse } from '../../../../proto/generated/auth.js';
import { auth } from '../auth/auth.js';

@Injectable()
export class AuthGrpcService {
  async validateSession(cookie: string): Promise<ValidateSessionResponse> {
    const session = await auth.api.getSession({
      headers: new Headers({ cookie }),
    });

    if (!session) return { valid: false };

    return {
      valid: true,
      user: {
        id: session.user.id,
        username: session.user.username ?? '',
        role: session.user.role ?? 'user',
        banned: session.user.banned ?? false,
        isAnonymous: session.user.isAnonymous ?? false,
      },
    };
  }
}
