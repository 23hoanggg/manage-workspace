import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import type {
  Point,
  UpdateItemRequest,
} from '../../../../../proto/generated/image.js';

class PointDto implements Point {
  @IsNumber()
  x!: number;

  @IsNumber()
  y!: number;
}

export class UpdateItemDto implements Partial<UpdateItemRequest> {
  @IsOptional()
  @IsString()
  @Length(1, 255)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(0, 50)
  shelfDigit?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => PointDto)
  polygon?: PointDto[];
}
