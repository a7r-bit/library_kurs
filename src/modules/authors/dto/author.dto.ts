import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAuthorDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;
}

export class UpdateAuthorDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  fullName?: string;
}
