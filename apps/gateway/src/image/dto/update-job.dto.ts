import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateJobDto {
  @IsString()
  @Length(1, 120)
  name!: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;
}
