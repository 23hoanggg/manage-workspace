import { Controller, Get } from '@nestjs/common';
import type { User } from '../../../../proto/generated/auth.js';
import { CurrentUser } from './user.decorator.js';

@Controller()
export class MeController {
  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }
}
