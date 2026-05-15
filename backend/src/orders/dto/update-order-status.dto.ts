import {
  IsIn,
  IsString,
} from 'class-validator';

export class UpdateOrderStatusDto {
  @IsString()

  @IsIn([
    'PENDING',
    'PREPARING',
    'ON_THE_WAY',
    'DELIVERED',
    'CANCELLED',
  ])
  status: string;
}
