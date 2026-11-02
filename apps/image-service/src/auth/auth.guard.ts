import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthClient } from './auth.client.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authClient: AuthClient) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const { valid, user } = await this.authClient.validateSession(
      request.headers.cookie ?? '',
    );

    if (!valid || !user || user.banned) {
      throw new UnauthorizedException();
    }

    request.user = user;
    return true;
  }
}
