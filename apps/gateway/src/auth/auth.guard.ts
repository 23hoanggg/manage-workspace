import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { AuthServiceClient } from '../../../../proto/generated/auth.js';

@Injectable()
export class AuthGuard implements CanActivate, OnModuleInit {
  private authService!: AuthServiceClient;

  constructor(@Inject('AUTH_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.authService = this.client.getService<AuthServiceClient>('AuthService');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const { valid, user } = await firstValueFrom(
      this.authService.validateSession({
        cookie: request.headers.cookie ?? '',
      }),
    );
    if (!valid || !user || user.banned) {
      throw new UnauthorizedException();
    }

    request.user = user;
    return true;
  }
}
