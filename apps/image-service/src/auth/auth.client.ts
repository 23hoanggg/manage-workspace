import {
  Inject,
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  AUTH_PACKAGE_NAME,
  AUTH_SERVICE_NAME,
  type AuthServiceClient,
} from '../../../proto/generated/auth.js';

@Injectable()
export class AuthClient implements OnModuleInit {
  private authService!: AuthServiceClient;

  constructor(@Inject(AUTH_PACKAGE_NAME) private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.authService =
      this.client.getService<AuthServiceClient>(AUTH_SERVICE_NAME);
  }

  async validateSession(cookie: string) {
    try {
      return await firstValueFrom(this.authService.validateSession({ cookie }));
    } catch {
      throw new ServiceUnavailableException('Không kết nối được auth-service');
    }
  }
}
