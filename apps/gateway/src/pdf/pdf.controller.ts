import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Inject,
  OnModuleInit,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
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
import { UserMetadata } from '../auth/user.decorator.js';
import { SaveAddedBoxesDto } from './dto/save-added-boxes.dto.js';
import { UpdateDetailDto } from './dto/update-detail.dto.js';

const MAX_FILES = 10;
const MAX_FILE_SIZE_MB = 20;

const VALID_STATUSES: ConversionStatus[] = Object.values(
  ConversionStatus,
).filter((value) => value !== ConversionStatus.UNRECOGNIZED);

// ten file latin1 -> utf8
function decodeUploadedFilename(rawName: string): string {
  return Buffer.from(rawName, 'latin1').toString('utf8');
}

// REST /pdf -> gRPC pdf-service
@Controller('pdf')
export class PdfController implements OnModuleInit {
  private pdfService!: PdfServiceClient;

  constructor(@Inject('PDF_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit(): void {
    this.pdfService = this.client.getService<PdfServiceClient>('PdfService');
  }

  @Post('to-images')
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, {
      limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
      fileFilter: (_req, file, callback) => {
        if (file.mimetype !== 'application/pdf') {
          callback(
            new BadRequestException(`${file.originalname} is not a PDF file`),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  // upload pdf
  convertToImages(
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @UserMetadata() metadata: Metadata,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No PDF files uploaded');
    }

    const request = {
      files: files.map((file) => ({
        originalName: decodeUploadedFilename(file.originalname),
        content: file.buffer,
      })),
    };

    return firstValueFrom(this.pdfService.createConversions(request, metadata));
  }

  // gioi han upload + danh sach status
  @Get('config')
  getConfig() {
    return {
      maxFiles: MAX_FILES,
      maxFileSizeMb: MAX_FILE_SIZE_MB,
      statuses: VALID_STATUSES,
    };
  }

  // danh sach file
  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
    @Query('status') status: ConversionStatus | undefined,
    @Query('search') search: string | undefined,
    @UserMetadata() metadata: Metadata,
  ) {
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      throw new BadRequestException(`Invalid status: ${status}`);
    }

    return firstValueFrom(
      this.pdfService.listConversions(
        { page, pageSize, status, search },
        metadata,
      ),
    );
  }

  // xoa file
  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('id') id: string,
    @UserMetadata() metadata: Metadata,
  ): Promise<void> {
    await firstValueFrom(this.pdfService.deleteConversion({ id }, metadata));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.pdfService.getConversion({ id }, metadata));
  }

  // lay anh
  @Get(':id/pages/:page')
  @Redirect()
  async pageImage(
    @Param('id') id: string,
    @Param('page', ParseIntPipe) page: number,
    @Query('download') download: string | undefined,
    @Query('thumb') thumb: string | undefined,
    @UserMetadata() metadata: Metadata,
  ) {
    const isDownload = download === 'true';
    const isThumb = thumb === 'true';
    const response = await firstValueFrom(
      this.pdfService.getPageImageUrl(
        {
          conversionId: id,
          pageNumber: page,
          download: isDownload,
          thumb: isThumb,
        },
        metadata,
      ),
    );
    return { url: response.url };
  }

  // tai pdf da ve box
  @Get(':id/annotated')
  @Redirect()
  async annotatedPdf(
    @Param('id') id: string,
    @UserMetadata() metadata: Metadata,
  ) {
    const response = await firstValueFrom(
      this.pdfService.exportAnnotatedPdf({ id }, metadata),
    );
    return { url: response.url };
  }

  // sua box
  @Patch(':id/details/:outputKey')
  updateDetail(
    @Param('id') id: string,
    @Param('outputKey') outputKey: string,
    @Body() dto: UpdateDetailDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.pdfService.updateDetail(
        { conversionId: id, outputKey, boxes: dto.boxes },
        metadata,
      ),
    );
  }

  // luu box them tay
  @Put(':id/added-boxes')
  saveAddedBoxes(
    @Param('id') id: string,
    @Body() dto: SaveAddedBoxesDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.pdfService.saveAddedBoxes(
        { conversionId: id, addedBoxes: dto.addedBoxes },
        metadata,
      ),
    );
  }
}
