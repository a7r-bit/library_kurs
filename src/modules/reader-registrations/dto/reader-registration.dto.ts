import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class CreateReaderRegistrationDto {
  @IsUUID()
  readerId!: string;

  @IsUUID()
  libraryPointId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  registeredAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  reRegisteredAt?: Date;
}

export class UpdateReaderRegistrationDto {
  @IsOptional()
  @IsUUID()
  readerId?: string;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  registeredAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  reRegisteredAt?: Date;
}
