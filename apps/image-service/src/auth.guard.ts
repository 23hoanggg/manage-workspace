import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

// Chặn request chưa đăng nhập.
// image-service không có bảng user: nó gửi cookie của request sang auth-service để hỏi "đây là ai?"
@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();

    const url = `${process.env.AUTH_SERVICE_URL}/api/auth/get-session`;

    let response: Response;
    try {
      response = await fetch(url, {
        headers: { cookie: request.headers.cookie ?? '' },
      });
    } catch {
      // auth-service chưa chạy / sai AUTH_SERVICE_URL
      throw new ServiceUnavailableException(
        `Không kết nối được auth-service (${url})`,
      );
    }
    const session = response.ok ? await response.json() : null;

    // auth-service trả về null nếu cookie không hợp lệ / chưa đăng nhập
    if (!session) throw new UnauthorizedException();
    return true;
  }
}
