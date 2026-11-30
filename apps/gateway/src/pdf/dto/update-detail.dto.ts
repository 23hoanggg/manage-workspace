import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

class BoxDto {
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @IsNumber({}, { each: true })
  @Min(0, { each: true })
  @Max(1, { each: true })
  coord!: number[];

  @Min(0)
  @IsInt()
  page_id!: number;
}

export class UpdateDetailDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BoxDto)
  boxes!: BoxDto[];
}
