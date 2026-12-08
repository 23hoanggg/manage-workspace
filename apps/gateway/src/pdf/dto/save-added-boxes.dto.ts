import { Type } from 'class-transformer';
import { IsArray, IsDefined, IsString, ValidateNested } from 'class-validator';
import { BoxDto } from './update-detail.dto.js';

// 1 box them tay
class AddedBoxDto {
  @IsString()
  outputKey!: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => BoxDto)
  box!: BoxDto;
}

export class SaveAddedBoxesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddedBoxDto)
  addedBoxes!: AddedBoxDto[];
}
