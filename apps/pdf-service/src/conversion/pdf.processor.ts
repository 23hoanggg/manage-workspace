import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { PdfConverterService } from './pdf-converter.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { QUEUE } from '../queues.js';
import { pdfFolder, S3Service, thumbKey } from '../storage/s3.service.js';

type PdfJob = Job<{ conversionId: string }>;

// pdf_queue: pdf (s3) -> anh tung trang -> s3 -> db
@Processor(QUEUE.PDF, { concurrency: 3 }) // toi da 3 pdf
export class PdfProcessor extends WorkerHost {
  constructor(
    private readonly pdfConverter: PdfConverterService,
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
  ) {
    super();
  }

  // pdf job bullmq
  async process(job: PdfJob) {
    const { conversionId } = job.data;

    const conversion = await this.prisma.pdfConversion.findUnique({
      where: { id: conversionId },
    });
    if (!conversion) return;

    // cap nhat status -> PROCESSING (FE)
    await this.prisma.pdfConversion.update({
      where: { id: conversionId },
      data: { status: 'PROCESSING', error: null },
    });

    // extract pdf -> img (s3)
    const buffer = await this.s3.getObject(conversion.fileKey);
    const images = await this.pdfConverter
      .convertPdfToImages(buffer)
      .catch((error: Error) => {
        throw new UnrecoverableError(error.message);
      });

    // upload img s3
    const pages: { pageNumber: number; key: string; size: number }[] = [];
    for (const { pageNumber, image } of images) {
      const key = `${pdfFolder(conversionId)}page-${pageNumber}.jpg`;
      await this.s3.putObject(key, image, 'image/jpeg');

      // thumbnail: page-N-thumb.jpg
      const thumbnail = await this.pdfConverter.createThumbnail(image);
      console.log(thumbnail);
      await this.s3.putObject(thumbKey(key), thumbnail, 'image/jpeg');
      pages.push({ pageNumber, key, size: image.length });
    }

    // save db
    await this.prisma.pdfConversion.update({
      where: { id: conversionId },
      data: {
        status: 'COMPLETED',
        totalPages: pages.length,
        pages: { deleteMany: {}, create: pages },
      },
    });
  }

  @OnWorkerEvent('active')
  onActive(job: PdfJob) {
    console.log(`[pdf_queue] file ${job.id}: converting`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: PdfJob) {
    console.log(`[pdf_queue] file ${job.id}: converted`);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: PdfJob, error: Error) {
    console.error(
      `[pdf_queue] file ${job.id}: convert failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`,
    );
    if (!job.finishedOn) return;

    await this.prisma.pdfConversion.updateMany({
      where: { id: job.data.conversionId },
      data: { status: 'FAILED', error: error.message },
    });
  }
}
