import { Type } from 'class-transformer';
import { IsArray, IsDefined, IsString, ValidateNested } from 'class-validator';
import { BoxDto } from './update-detail.dto.js';

// 1 box them tay: key ngan do FE tao
class AddedBoxDto {
  @IsString()
  outputKey!: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => BoxDto)
  box!: BoxDto;
}

// body luu box them tay (toan bo danh sach)
export class SaveAddedBoxesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddedBoxDto)
  addedBoxes!: AddedBoxDto[];
}
