import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module.js';
import { ImageModule } from './image/image.module.js';
import { PdfModule } from './pdf/pdf.module.js';

@Module({
  imports: [AuthModule, ImageModule, PdfModule],
})
export class AppModule {}
