import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Controller('pdf')
export class PdfController {
  constructor(@InjectQueue('pdf_queue') private readonly pdfQueue: Queue) {}

  @Post('to-images')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      dest: 'storage/uploads',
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
  async convertToImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('khong co file');

    const jobs = await this.pdfQueue.addBulk(
      files.map((file) => ({
        name: 'process-pdf',
        data: { filePath: file.path },
      })),
    );
    return { jobIds: jobs.map((job) => job.id) };
  }

  // get state job
  @Get('jobs/:id')
  async getJob(@Param('id') id: string) {
    const job = await this.pdfQueue.getJob(id);
    if (!job) throw new NotFoundException();

    return {
      state: await job.getState(),
      result: job.returnvalue,
      error: job.failedReason,
    };
  }
}
