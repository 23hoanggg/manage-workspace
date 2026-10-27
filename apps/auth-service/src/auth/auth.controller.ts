import { Controller, Get } from '@nestjs/common';
import {
  AllowAnonymous,
  Roles,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';

@Controller()
export class AuthController {
  @Get('/me')
  me(@Session() session: UserSession) {
    return session;
  }

  @AllowAnonymous()
  @Get('/public')
  publicRoute() {
    return { message: 'allow anonymous !' };
  }

  @Roles(['admin'])
  @Get('/dashboard')
  dashboard() {
    return { message: 'admin page' };
  }
}
