import { Injectable } from '@nestjs/common';

@Injectable()
export class PdfServiceService {
  getHello(): string {
    return 'this is pdf service!';
  }
}
