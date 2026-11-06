import { IsOptional, IsString, Length } from 'class-validator';
import type { CreateJobRequest } from '../../../../../proto/generated/image.js';

export class CreateJobDto implements CreateJobRequest {
  @IsString()
  @Length(1, 120)
  name!: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;
}
