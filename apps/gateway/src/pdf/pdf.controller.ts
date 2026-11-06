import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';
import type { PdfServiceClient } from '../../../../proto/generated/pdf.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserMetadata } from '../auth/user.decorator.js';

@Controller('pdf')
export class PdfController implements OnModuleInit {
  private pdfService!: PdfServiceClient;

  constructor(@Inject('PDF_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.pdfService = this.client.getService<PdfServiceClient>('PdfService');
  }

  @Post('to-images')
  @Roles(['admin'])
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 20 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (file.mimetype !== 'application/pdf') {
          return cb(
            new BadRequestException(`${file.originalname} is not PDF`),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  convertToImages(
    @UploadedFiles() files: Express.Multer.File[],
    @UserMetadata() metadata: Metadata,
  ) {
    if (!files?.length) throw new BadRequestException('khong co file');

    const request = {
      files: files.map((file) => ({
        originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
        content: file.buffer,
      })),
    };
    return firstValueFrom(this.pdfService.createConversions(request, metadata));
  }

  @Get()
  async findAll(@UserMetadata() metadata: Metadata) {
    const { conversions } = await firstValueFrom(
      this.pdfService.listConversions({}, metadata),
    );
    return conversions;
  }

  @Get(':id')
  findOne(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.pdfService.getConversion({ id }, metadata));
  }
}
