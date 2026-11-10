import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Delete,
  HttpCode,
  Get,
  Inject,
  OnModuleInit,
  Param,
  ParseIntPipe,
  Post,
  Query,
  StreamableFile,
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
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
    @Query('status') status: string | undefined,
    @Query('search') search: string | undefined,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.pdfService.listConversions(
        { page, pageSize, status: status || undefined, search },
        metadata,
      ),
    );
  }

  @Delete(':id')
  @Roles(['admin'])
  @HttpCode(204)
  async remove(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    await firstValueFrom(this.pdfService.deleteConversion({ id }, metadata));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.pdfService.getConversion({ id }, metadata));
  }

  @Get(':id/pages/:page')
  async pageImage(
    @Param('id') id: string,
    @Param('page', ParseIntPipe) page: number,
    @UserMetadata() metadata: Metadata,
  ) {
    const image = await firstValueFrom(
      this.pdfService.getPageImage(
        { conversionId: id, pageNumber: page },
        metadata,
      ),
    );
    return new StreamableFile(Buffer.from(image.content), {
      type: image.contentType,
      disposition: `inline; filename="page-${page}.jpg"`,
    });
  }
}
