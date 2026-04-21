import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { ReaderCategory } from '@prisma/client';
import { AnalyticsService } from './analytics.service';
import {
  BookArrivalsLossesQueryDto,
  BookAvailabilityQueryDto,
  BookCopiesQueryDto,
  CommonAnalyticsQueryDto,
  DebtorsQueryDto,
  PopularBooksQueryDto,
  ReaderMovementsQueryDto,
  ReadersQueryDto,
  SuspendedReadersQueryDto,
  TimeRangeQueryDto,
} from './dto/analytics-query.dto';
import type {
  CommonAnalyticsFilters,
  TimeRangeFilters,
  TimeRangePreset,
} from './analytics.types';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('readers')
  getReaders(@Query() query: ReadersQueryDto) {
    return this.analyticsService.getReaders({
      ...this.parseCommonFilters(query),
      includeInactive: this.parseBoolean(query.includeInactive),
    });
  }

  @Get('debtors')
  getDebtors(@Query() query: DebtorsQueryDto) {
    return this.analyticsService.getDebtors({
      ...this.parseCommonFilters(query),
      minOverdueDays: this.parseNumber(query.minOverdueDays, 'minOverdueDays'),
    });
  }

  @Get('popular-books')
  getPopularBooks(@Query() query: PopularBooksQueryDto) {
    return this.analyticsService.getPopularBooks({
      libraryPointId: query.libraryPointId,
      facultyId: query.facultyId,
      limit: this.parseNumber(query.limit, 'limit'),
    });
  }

  @Get('book-arrivals-losses')
  getBookArrivalsLosses(@Query() query: BookArrivalsLossesQueryDto) {
    return this.analyticsService.getBookArrivalsAndLosses({
      libraryPointId: query.libraryPointId,
      authorId: query.authorId,
      publishYear: this.parseNumber(query.publishYear, 'publishYear'),
      receivedYear: this.parseNumber(query.receivedYear, 'receivedYear'),
      ...this.parseTimeRange(query),
    });
  }

  @Get('library-points/extremes')
  getLibraryPointExtremes() {
    return this.analyticsService.getLibraryPointExtremes();
  }

  @Get('interlibrary-orders')
  getInterlibraryOrders(@Query() query: TimeRangeQueryDto) {
    return this.analyticsService.getInterlibraryOrders(this.parseTimeRange(query));
  }

  @Get('book-copies')
  getBookCopies(@Query() query: BookCopiesQueryDto) {
    return this.analyticsService.getBookCopies({
      publicationId: query.publicationId,
      title: query.title,
      libraryPointId: query.libraryPointId,
    });
  }

  @Get('suspended-readers')
  getSuspendedReaders(@Query() query: SuspendedReadersQueryDto) {
    return this.analyticsService.getSuspendedReaders({
      ...this.parseCommonFilters(query),
      minDurationDays: this.parseNumber(query.minDurationDays, 'minDurationDays'),
    });
  }

  @Get('reader-movements')
  getReaderMovements(@Query() query: ReaderMovementsQueryDto) {
    return this.analyticsService.getReaderMovements({
      ...this.parseCommonFilters(query),
      ...this.parseTimeRange(query),
    });
  }

  @Get('readers/:readerId/books')
  getReaderBooks(@Param('readerId') readerId: string, @Query() query: TimeRangeQueryDto) {
    return this.analyticsService.getReaderBooks(readerId, this.parseTimeRange(query));
  }

  @Get('books/availability')
  getBookAvailability(@Query() query: BookAvailabilityQueryDto) {
    if (!query.publicationId && !query.title) {
      throw new BadRequestException('publicationId or title is required');
    }

    return this.analyticsService.getBookAvailability({
      publicationId: query.publicationId,
      title: query.title,
    });
  }

  @Get('books/:publicationId/holders')
  getBookHolders(@Param('publicationId') publicationId: string) {
    return this.analyticsService.getBookHolders(publicationId);
  }

  private parseCommonFilters(query: CommonAnalyticsQueryDto): CommonAnalyticsFilters {
    return {
      libraryPointId: query.libraryPointId,
      facultyId: query.facultyId,
      departmentId: query.departmentId,
      groupId: query.groupId,
      courseNumber: this.parseNumber(query.courseNumber, 'courseNumber'),
      category: this.parseCategory(query.category),
    };
  }

  private parseTimeRange(query: TimeRangeQueryDto): TimeRangeFilters {
    return {
      preset: this.parsePreset(query.preset),
      startDate: query.startDate,
      endDate: query.endDate,
    };
  }

  private parseNumber(value: string | undefined, fieldName: string) {
    if (value === undefined || value === '') {
      return undefined;
    }

    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      throw new BadRequestException(`${fieldName} must be a number`);
    }

    return parsed;
  }

  private parseBoolean(value: string | undefined) {
    if (value === undefined || value === '') {
      return undefined;
    }

    if (value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }

    throw new BadRequestException('Boolean query values must be "true" or "false"');
  }

  private parseCategory(value: string | undefined) {
    if (!value) {
      return undefined;
    }

    if (Object.values(ReaderCategory).includes(value as ReaderCategory)) {
      return value as ReaderCategory;
    }

    throw new BadRequestException(`Unknown reader category "${value}"`);
  }

  private parsePreset(value: string | undefined) {
    if (!value) {
      return undefined;
    }

    const allowed: TimeRangePreset[] = ['month', 'semester', 'year'];
    if (allowed.includes(value as TimeRangePreset)) {
      return value as TimeRangePreset;
    }

    throw new BadRequestException('preset must be one of: month, semester, year');
  }
}
