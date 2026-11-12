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
  Redirect,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';
import {
  ConversionStatus,
  type PdfServiceClient,
} from '../../../../proto/generated/pdf.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserMetadata } from '../auth/user.decorator.js';

const MAX_FILES = 10;
const MAX_FILE_SIZE_MB = 20;

const STATUSES = Object.values(ConversionStatus).filter(
  (value) => value !== ConversionStatus.UNRECOGNIZED,
);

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
    FilesInterceptor('files', MAX_FILES, {
      limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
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

  @Get('config')
  getConfig() {
    return {
      maxFiles: MAX_FILES,
      maxFileSizeMb: MAX_FILE_SIZE_MB,
      statuses: STATUSES,
    };
  }

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
    @Query('status') status: ConversionStatus | undefined,
    @Query('search') search: string | undefined,
    @UserMetadata() metadata: Metadata,
  ) {
    if (status && !STATUSES.some((validStatus) => validStatus === status)) {
      throw new BadRequestException(`Invalid status: ${status}`);
    }

    return firstValueFrom(
      this.pdfService.listConversions(
        { page, pageSize, status, search },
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

  // Kiểm tra đăng nhập xong thì chuyển trình duyệt sang link S3 (presigned URL):
  // ảnh tải thẳng từ S3, không đi qua gateway / pdf-service
  @Get(':id/pages/:page')
  @Redirect()
  async pageImage(
    @Param('id') id: string,
    @Param('page', ParseIntPipe) page: number,
    @UserMetadata() metadata: Metadata,
  ) {
    const { url } = await firstValueFrom(
      this.pdfService.getPageImageUrl(
        { conversionId: id, pageNumber: page },
        metadata,
      ),
    );
    return { url };
  }
}
