import { Controller } from '@nestjs/common';
import {
  type AuthServiceController,
  AuthServiceControllerMethods,
  type ValidateSessionRequest,
} from '../../../../proto/generated/auth.js';
import { AuthGrpcService } from './auth-grpc.service.js';

@Controller()
@AuthServiceControllerMethods()
export class AuthGrpcController implements AuthServiceController {
  constructor(private readonly authGrpcService: AuthGrpcService) {}

  validateSession(data: ValidateSessionRequest) {
    return this.authGrpcService.validateSession(data.cookie);
  }
}
