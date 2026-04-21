import { IsOptional, IsString } from 'class-validator';

export class CommonAnalyticsQueryDto {
  @IsOptional()
  @IsString()
  libraryPointId?: string;

  @IsOptional()
  @IsString()
  facultyId?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  courseNumber?: string;

  @IsOptional()
  @IsString()
  category?: string;
}

export class ReadersQueryDto extends CommonAnalyticsQueryDto {
  @IsOptional()
  @IsString()
  includeInactive?: string;
}

export class DebtorsQueryDto extends CommonAnalyticsQueryDto {
  @IsOptional()
  @IsString()
  minOverdueDays?: string;
}

export class PopularBooksQueryDto {
  @IsOptional()
  @IsString()
  libraryPointId?: string;

  @IsOptional()
  @IsString()
  facultyId?: string;

  @IsOptional()
  @IsString()
  limit?: string;
}

export class BookArrivalsLossesQueryDto {
  @IsOptional()
  @IsString()
  libraryPointId?: string;

  @IsOptional()
  @IsString()
  authorId?: string;

  @IsOptional()
  @IsString()
  publishYear?: string;

  @IsOptional()
  @IsString()
  receivedYear?: string;

  @IsOptional()
  @IsString()
  preset?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

export class TimeRangeQueryDto {
  @IsOptional()
  @IsString()
  preset?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

export class BookCopiesQueryDto {
  @IsOptional()
  @IsString()
  publicationId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  libraryPointId?: string;
}

export class SuspendedReadersQueryDto extends CommonAnalyticsQueryDto {
  @IsOptional()
  @IsString()
  minDurationDays?: string;
}

export class ReaderMovementsQueryDto extends CommonAnalyticsQueryDto {
  @IsOptional()
  @IsString()
  preset?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

export class BookAvailabilityQueryDto {
  @IsOptional()
  @IsString()
  publicationId?: string;

  @IsOptional()
  @IsString()
  title?: string;
}
