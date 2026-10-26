import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import {
  AllowAnonymous,
  Roles,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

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
