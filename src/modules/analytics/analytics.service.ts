import { Injectable, NotFoundException } from '@nestjs/common';
import {
  FineStatus,
  ItemCopyStatus,
  LoanStatus,
  type ReaderCategory,
} from '@prisma/client';
import { AnalyticsSqlRepository } from './analytics.sql-repository';
import { PrismaService } from '../prisma/prisma.service';
import type {
  BookArrivalsLossesQuery,
  BookAvailabilityQuery,
  BookAvailabilityView,
  BookCopiesQuery,
  BookCopiesView,
  BookHolderView,
  CommonAnalyticsFilters,
  CountResponse,
  DebtorsQuery,
  DebtorView,
  InterlibraryOrdersQuery,
  InterlibraryOrderView,
  LibraryPointExtreme,
  LibraryPointExtremesView,
  LoanLookup,
  PopularBooksQuery,
  PopularBookView,
  ReaderBooksQuery,
  ReaderBooksView,
  ReaderLookup,
  ReaderMovementView,
  ReaderMovementsQuery,
  ReadersQuery,
  ReaderView,
  SuspendedReaderView,
  SuspendedReadersQuery,
  TimeRangeFilters,
  TimeRangePreset,
} from './analytics.types';
import { ConfigService } from '@nestjs/config';

const readerInclude = {
  studentProfile: {
    include: {
      group: {
        include: {
          faculty: true,
        },
      },
    },
  },
  teacherProfile: {
    include: {
      department: {
        include: {
          faculty: true,
        },
      },
    },
  },
  staffProfile: {
    include: {
      department: {
        include: {
          faculty: true,
        },
      },
    },
  },
  temporaryProfile: true,
} as const;

@Injectable()
export class AnalyticsService {
  private sql_enabled = false;
  constructor(
    private readonly prisma: PrismaService,
    private readonly analyticsSqlRepository: AnalyticsSqlRepository,
    private readonly configService: ConfigService,
  ) {
    this.sql_enabled = configService.get('ANALYTICS_SQL_ENABLED') ?? false;
  }

  private isSqlEnabled(): boolean {
    return this.sql_enabled;
  }

  async getReaders(query: ReadersQuery): Promise<CountResponse<ReaderView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getReaders(query);
    }

    const readers = (await this.prisma.reader.findMany({
      where: query.includeInactive ? undefined : { isActive: true },
      include: {
        ...readerInclude,
        readerRegistrations: {
          where: query.libraryPointId
            ? {
                libraryPointId: query.libraryPointId,
                isActive: true,
              }
            : {
                isActive: true,
              },
        },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    })) as Array<
      ReaderLookup & {
        readerRegistrations: Array<{
          libraryPointId: string;
          isActive: boolean;
        }>;
      }
    >;

    const items = readers
      .filter((reader) => this.matchesCommonFilters(reader, query))
      .filter(
        (reader) =>
          !query.libraryPointId || reader.readerRegistrations.length > 0,
      )
      .map((reader) => this.toReaderView(reader));

    return { items, total: items.length };
  }

  async getDebtors(query: DebtorsQuery): Promise<CountResponse<DebtorView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getDebtors(query);
    }

    const now = new Date();
    const minOverdueDays = query.minOverdueDays ?? 0;

    const loans = (await this.prisma.loan.findMany({
      where: {
        returnedAt: null,
        dueAt: {
          lt: now,
        },
        ...(query.libraryPointId
          ? { libraryPointId: query.libraryPointId }
          : {}),
      },
      include: {
        reader: {
          include: readerInclude,
        },
        libraryPoint: true,
        itemCopy: {
          include: {
            publication: true,
          },
        },
        fines: true,
      },
    })) as unknown as LoanLookup[];

    const grouped = new Map<string, DebtorView>();

    for (const loan of loans) {
      const overdueDays = this.calculateOverdueDays(loan.dueAt, now);
      if (overdueDays <= minOverdueDays) {
        continue;
      }
      if (!this.matchesCommonFilters(loan.reader, query)) {
        continue;
      }

      const existing = grouped.get(loan.readerId) ?? {
        ...this.toReaderView(loan.reader),
        overdueLoanCount: 0,
        maxOverdueDays: 0,
        totalFineAmount: 0,
      };

      existing.overdueLoanCount += 1;
      existing.maxOverdueDays = Math.max(existing.maxOverdueDays, overdueDays);
      existing.totalFineAmount += loan.fines
        .filter(
          (fine) =>
            fine.status !== FineStatus.PAID &&
            fine.status !== FineStatus.CANCELLED,
        )
        .reduce((sum, fine) => sum + fine.amount, 0);

      grouped.set(loan.readerId, existing);
    }

    const items = Array.from(grouped.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );

    return { items, total: items.length };
  }

  async getPopularBooks(
    query: PopularBooksQuery,
  ): Promise<CountResponse<PopularBookView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getPopularBooks(query);
    }

    const limit = query.limit ?? 20;

    const loans = (await this.prisma.loan.findMany({
      where: query.libraryPointId
        ? { libraryPointId: query.libraryPointId }
        : undefined,
      include: {
        reader: {
          include: readerInclude,
        },
        itemCopy: {
          include: {
            publication: true,
          },
        },
      },
    })) as unknown as LoanLookup[];

    const counts = new Map<string, PopularBookView>();

    for (const loan of loans) {
      if (
        query.facultyId &&
        this.getReaderContext(loan.reader).facultyId !== query.facultyId
      ) {
        continue;
      }

      const publication = loan.itemCopy.publication;
      const existing = counts.get(publication.id) ?? {
        publicationId: publication.id,
        title: publication.title,
        orderCount: 0,
      };

      existing.orderCount += 1;
      counts.set(publication.id, existing);
    }

    const items = Array.from(counts.values())
      .sort(
        (a, b) => b.orderCount - a.orderCount || a.title.localeCompare(b.title),
      )
      .slice(0, limit);

    return { items, total: items.length };
  }

  async getBookArrivalsAndLosses(query: BookArrivalsLossesQuery) {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getBookArrivalsAndLosses(query);
    }

    const range = this.resolveDateRange(query, 'year');
    const itemCopies = await this.prisma.itemCopy.findMany({
      where: {
        ...(query.libraryPointId
          ? { libraryPointId: query.libraryPointId }
          : {}),
        ...(typeof query.publishYear === 'number'
          ? { publication: { publishYear: query.publishYear } }
          : {}),
        ...(typeof query.receivedYear === 'number'
          ? {
              receivedAt: {
                gte: new Date(query.receivedYear, 0, 1),
                lt: new Date(query.receivedYear + 1, 0, 1),
              },
            }
          : {}),
        ...(query.authorId
          ? {
              publication: {
                publicationAuthors: {
                  some: {
                    authorId: query.authorId,
                  },
                },
              },
            }
          : {}),
      },
      include: {
        libraryPoint: true,
        publication: {
          include: {
            publicationAuthors: {
              include: {
                author: true,
              },
            },
          },
        },
      },
      orderBy: {
        receivedAt: 'desc',
      },
    });

    const arrivals = itemCopies
      .filter((itemCopy) => this.isWithinRange(itemCopy.receivedAt, range))
      .map((itemCopy) =>
        this.toBookLifecycleView(itemCopy, itemCopy.receivedAt),
      );

    const losses = itemCopies
      .filter(
        (itemCopy) =>
          itemCopy.lostAt && this.isWithinRange(itemCopy.lostAt, range),
      )
      .map((itemCopy) =>
        this.toBookLifecycleView(itemCopy, itemCopy.lostAt as Date),
      );

    return {
      arrivals: {
        items: arrivals,
        total: arrivals.length,
      },
      losses: {
        items: losses,
        total: losses.length,
      },
    };
  }

  async getLibraryPointExtremes(): Promise<LibraryPointExtremesView> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getLibraryPointExtremes();
    }

    const [points, registrations, overdueLoans] = await Promise.all([
      this.prisma.libraryPoint.findMany({
        orderBy: {
          name: 'asc',
        },
      }),
      this.prisma.readerRegistration.findMany({
        where: {
          isActive: true,
        },
      }),
      this.prisma.loan.findMany({
        where: {
          returnedAt: null,
          dueAt: {
            lt: new Date(),
          },
        },
        include: {
          fines: true,
        },
      }),
    ]);

    const readerCounts = new Map<string, number>();
    const debtorCounts = new Map<string, Set<string>>();
    const debtAmounts = new Map<string, number>();

    for (const point of points) {
      readerCounts.set(point.id, 0);
      debtorCounts.set(point.id, new Set());
      debtAmounts.set(point.id, 0);
    }

    for (const registration of registrations) {
      readerCounts.set(
        registration.libraryPointId,
        (readerCounts.get(registration.libraryPointId) ?? 0) + 1,
      );
    }

    for (const loan of overdueLoans) {
      debtorCounts.get(loan.libraryPointId)?.add(loan.readerId);
      const pendingAmount = loan.fines
        .filter(
          (fine) =>
            fine.status !== FineStatus.PAID &&
            fine.status !== FineStatus.CANCELLED,
        )
        .reduce((sum, fine) => sum + fine.amount, 0);
      debtAmounts.set(
        loan.libraryPointId,
        (debtAmounts.get(loan.libraryPointId) ?? 0) + pendingAmount,
      );
    }

    return {
      readers: {
        max: this.pickExtreme(points, readerCounts, 'max'),
        min: this.pickExtreme(points, readerCounts, 'min'),
      },
      debtors: {
        max: this.pickExtremeFromSets(points, debtorCounts, 'max'),
        min: this.pickExtremeFromSets(points, debtorCounts, 'min'),
      },
      debtAmount: {
        max: this.pickExtreme(points, debtAmounts, 'max'),
        min: this.pickExtreme(points, debtAmounts, 'min'),
      },
    };
  }

  async getInterlibraryOrders(
    query: InterlibraryOrdersQuery,
  ): Promise<CountResponse<InterlibraryOrderView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getInterlibraryOrders(query);
    }
    const range = this.resolveDateRange(query, 'year');

    const orders = await this.prisma.interlibraryOrder.findMany({
      where: {
        orderedAt: {
          gte: range.start,
          lte: range.end,
        },
      },
      include: {
        reader: true,
      },
      orderBy: {
        orderedAt: 'desc',
      },
    });

    const items = orders.map((order) => ({
      id: order.id,
      readerId: order.readerId,
      readerName: this.formatFullName(
        order.reader.lastName,
        order.reader.firstName,
        order.reader.middleName,
      ),
      title: order.requestedTitle,
      requestedAuthor: order.requestedAuthor,
      status: order.status,
      orderedAt: order.orderedAt,
    }));

    return { items, total: items.length };
  }

  async getBookCopies(
    query: BookCopiesQuery,
  ): Promise<CountResponse<BookCopiesView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getBookCopies(query);
    }

    const publications = await this.prisma.publication.findMany({
      where: {
        ...(query.publicationId ? { id: query.publicationId } : {}),
        ...(query.title
          ? {
              title: {
                contains: query.title,
                mode: 'insensitive',
              },
            }
          : {}),
      },
      include: {
        itemCopies: {
          include: {
            libraryPoint: true,
          },
        },
      },
      orderBy: {
        title: 'asc',
      },
    });

    const items: BookCopiesView[] = [];

    for (const publication of publications) {
      const filteredCopies = query.libraryPointId
        ? publication.itemCopies.filter(
            (itemCopy) => itemCopy.libraryPointId === query.libraryPointId,
          )
        : publication.itemCopies;

      if (query.libraryPointId) {
        const point = filteredCopies[0]?.libraryPoint;
        items.push({
          publicationId: publication.id,
          title: publication.title,
          libraryPointId: query.libraryPointId,
          libraryPointName: point?.name,
          totalCopies: filteredCopies.length,
          availableCopies: filteredCopies.filter(
            (itemCopy) => itemCopy.status === ItemCopyStatus.AVAILABLE,
          ).length,
        });
        continue;
      }

      items.push({
        publicationId: publication.id,
        title: publication.title,
        totalCopies: filteredCopies.length,
        availableCopies: filteredCopies.filter(
          (itemCopy) => itemCopy.status === ItemCopyStatus.AVAILABLE,
        ).length,
      });
    }

    return { items, total: items.length };
  }

  async getSuspendedReaders(
    query: SuspendedReadersQuery,
  ): Promise<CountResponse<SuspendedReaderView>> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getSuspendedReaders(query);
    }

    const now = new Date();
    const minDurationDays = query.minDurationDays ?? 60;
    const suspensions = await this.prisma.suspension.findMany({
      where: {
        startDate: {
          lte: now,
        },
        endDate: {
          gte: now,
        },
      },
      include: {
        reader: {
          include: readerInclude,
        },
      },
      orderBy: {
        endDate: 'desc',
      },
    });

    const items = suspensions
      .filter((suspension) =>
        this.matchesCommonFilters(suspension.reader as ReaderLookup, query),
      )
      .map((suspension) => {
        const durationDays = this.calculateDurationDays(
          suspension.startDate,
          suspension.endDate,
        );
        return {
          ...this.toReaderView(suspension.reader as ReaderLookup),
          suspensionId: suspension.id,
          reason: suspension.reason,
          startDate: suspension.startDate,
          endDate: suspension.endDate,
          durationDays,
        };
      })
      .filter((item) => item.durationDays > minDurationDays);

    return { items, total: items.length };
  }

  async getReaderMovements(query: ReaderMovementsQuery) {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getReaderMovements(query);
    }

    const range = this.resolveDateRange(query, 'year');
    const readers = (await this.prisma.reader.findMany({
      include: {
        ...readerInclude,
        readerRegistrations: query.libraryPointId
          ? {
              where: {
                libraryPointId: query.libraryPointId,
              },
            }
          : true,
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    })) as Array<
      ReaderLookup & {
        readerRegistrations: Array<{
          registeredAt: Date;
          libraryPointId: string;
        }>;
      }
    >;

    const newReaders: ReaderMovementView[] = [];
    const leftReaders: ReaderMovementView[] = [];

    for (const reader of readers) {
      if (!this.matchesCommonFilters(reader, query)) {
        continue;
      }

      const registrationDate = query.libraryPointId
        ? reader.readerRegistrations[0]?.registeredAt
        : reader.registeredAt;

      if (registrationDate && this.isWithinRange(registrationDate, range)) {
        newReaders.push({
          ...this.toReaderView(reader),
          date: registrationDate,
        });
      }

      if (
        reader.leftAt &&
        this.isWithinRange(reader.leftAt, range) &&
        (!query.libraryPointId || reader.readerRegistrations.length > 0)
      ) {
        leftReaders.push({
          ...this.toReaderView(reader),
          date: reader.leftAt,
        });
      }
    }

    return {
      newReaders: {
        items: newReaders,
        total: newReaders.length,
      },
      leftReaders: {
        items: leftReaders,
        total: leftReaders.length,
      },
    };
  }

  async getReaderBooks(
    readerId: string,
    query: ReaderBooksQuery,
  ): Promise<ReaderBooksView> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getReaderBooks(readerId, query);
    }

    const range = this.resolveDateRange(query, 'year');
    const reader = await this.prisma.reader.findUnique({
      where: { id: readerId },
    });

    if (!reader) {
      throw new NotFoundException(`Reader with id "${readerId}" was not found`);
    }

    const [loans, interlibraryOrders] = await Promise.all([
      this.prisma.loan.findMany({
        where: {
          readerId,
          issuedAt: {
            gte: range.start,
            lte: range.end,
          },
        },
        include: {
          itemCopy: {
            include: {
              publication: true,
            },
          },
        },
        orderBy: {
          issuedAt: 'desc',
        },
      }),
      this.prisma.interlibraryOrder.findMany({
        where: {
          readerId,
          orderedAt: {
            gte: range.start,
            lte: range.end,
          },
        },
        orderBy: {
          orderedAt: 'desc',
        },
      }),
    ]);

    const loanedBooks = loans.map((loan) => ({
      loanId: loan.id,
      publicationId: loan.itemCopy.publicationId,
      title: loan.itemCopy.publication.title,
      issuedAt: loan.issuedAt,
      dueAt: loan.dueAt,
      status: loan.status,
    }));

    const onHands = loans
      .filter(
        (loan) =>
          loan.returnedAt === null && loan.status !== LoanStatus.RETURNED,
      )
      .map((loan) => ({
        loanId: loan.id,
        publicationId: loan.itemCopy.publicationId,
        title: loan.itemCopy.publication.title,
        dueAt: loan.dueAt,
        status: loan.status,
      }));

    const orders = interlibraryOrders.map((order) => ({
      id: order.id,
      title: order.requestedTitle,
      status: order.status,
      orderedAt: order.orderedAt,
    }));

    return {
      readerId: reader.id,
      readerName: this.formatFullName(
        reader.lastName,
        reader.firstName,
        reader.middleName,
      ),
      loanedBooks: {
        items: loanedBooks,
        total: loanedBooks.length,
      },
      interlibraryOrders: {
        items: orders,
        total: orders.length,
      },
      onHands: {
        items: onHands,
        total: onHands.length,
      },
    };
  }

  async getBookAvailability(
    query: BookAvailabilityQuery,
  ): Promise<BookAvailabilityView> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getBookAvailability(query);
    }

    const publication = await this.prisma.publication.findFirst({
      where: {
        ...(query.publicationId ? { id: query.publicationId } : {}),
        ...(query.title
          ? {
              title: {
                contains: query.title,
                mode: 'insensitive',
              },
            }
          : {}),
      },
      include: {
        itemCopies: {
          include: {
            libraryPoint: true,
          },
        },
      },
    });

    if (!publication) {
      throw new NotFoundException('Publication was not found');
    }

    const subscriptions = publication.itemCopies
      .filter(
        (itemCopy) =>
          itemCopy.libraryPoint.type === 'SUBSCRIPTION' &&
          itemCopy.status === ItemCopyStatus.AVAILABLE,
      )
      .reduce<BookAvailabilityView['subscriptions']>((acc, itemCopy) => {
        const existing = acc.find(
          (entry) => entry.libraryPointId === itemCopy.libraryPointId,
        );
        if (existing) {
          existing.availableCopies += 1;
        } else {
          acc.push({
            libraryPointId: itemCopy.libraryPointId,
            libraryPointName: itemCopy.libraryPoint.name,
            availableCopies: 1,
          });
        }
        return acc;
      }, []);

    return {
      publicationId: publication.id,
      title: publication.title,
      subscriptions,
      totalAvailable: subscriptions.reduce(
        (sum, entry) => sum + entry.availableCopies,
        0,
      ),
    };
  }

  async getBookHolders(publicationId: string): Promise<BookHolderView> {
    if (this.isSqlEnabled()) {
      return await this.analyticsSqlRepository.getBookHolders(publicationId);
    }

    const publication = await this.prisma.publication.findUnique({
      where: {
        id: publicationId,
      },
    });

    if (!publication) {
      throw new NotFoundException(
        `Publication with id "${publicationId}" was not found`,
      );
    }

    const loans = await this.prisma.loan.findMany({
      where: {
        returnedAt: null,
        itemCopy: {
          publicationId,
        },
      },
      include: {
        reader: true,
      },
      orderBy: {
        dueAt: 'asc',
      },
    });

    const holders = loans.map((loan) => ({
      readerId: loan.readerId,
      readerName: this.formatFullName(
        loan.reader.lastName,
        loan.reader.firstName,
        loan.reader.middleName,
      ),
      libraryCardNumber: loan.reader.libraryCardNumber,
      loanId: loan.id,
      dueAt: loan.dueAt,
    }));

    const earliestDueReader = holders[0]
      ? {
          readerId: holders[0].readerId,
          readerName: holders[0].readerName,
          loanId: holders[0].loanId,
          dueAt: holders[0].dueAt,
        }
      : null;

    return {
      publicationId: publication.id,
      title: publication.title,
      holders,
      total: holders.length,
      earliestDueReader,
    };
  }

  private resolveDateRange(
    filters: TimeRangeFilters,
    defaultPreset: TimeRangePreset,
  ) {
    if (filters.startDate || filters.endDate) {
      return {
        start: filters.startDate ? new Date(filters.startDate) : new Date(0),
        end: filters.endDate ? new Date(filters.endDate) : new Date(),
      };
    }

    const preset = filters.preset ?? defaultPreset;
    const end = new Date();
    const start = new Date(end);

    if (preset === 'month') {
      start.setMonth(start.getMonth() - 1);
    } else if (preset === 'semester') {
      start.setMonth(start.getMonth() - 6);
    } else {
      start.setFullYear(start.getFullYear() - 1);
    }

    return { start, end };
  }

  private isWithinRange(date: Date, range: { start: Date; end: Date }) {
    return date >= range.start && date <= range.end;
  }

  private calculateOverdueDays(dueAt: Date, now: Date) {
    return Math.max(
      0,
      Math.floor((now.getTime() - dueAt.getTime()) / 86_400_000),
    );
  }

  private calculateDurationDays(startDate: Date, endDate: Date) {
    return Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000);
  }

  private matchesCommonFilters(
    reader: ReaderLookup,
    filters: CommonAnalyticsFilters,
  ) {
    const context = this.getReaderContext(reader);

    if (filters.category && reader.category !== filters.category) {
      return false;
    }

    if (filters.facultyId && context.facultyId !== filters.facultyId) {
      return false;
    }

    if (filters.departmentId && context.departmentId !== filters.departmentId) {
      return false;
    }

    if (filters.groupId && context.groupId !== filters.groupId) {
      return false;
    }

    if (
      typeof filters.courseNumber === 'number' &&
      context.courseNumber !== filters.courseNumber
    ) {
      return false;
    }

    return true;
  }

  private getReaderContext(reader: ReaderLookup) {
    if (reader.studentProfile) {
      return {
        facultyId: reader.studentProfile.group.faculty.id,
        facultyName: reader.studentProfile.group.faculty.name,
        departmentId: undefined,
        departmentName: undefined,
        groupId: reader.studentProfile.group.id,
        groupName: reader.studentProfile.group.name,
        courseNumber: reader.studentProfile.group.courseNumber,
      };
    }

    if (reader.teacherProfile) {
      return {
        facultyId: reader.teacherProfile.department.faculty.id,
        facultyName: reader.teacherProfile.department.faculty.name,
        departmentId: reader.teacherProfile.department.id,
        departmentName: reader.teacherProfile.department.name,
        groupId: undefined,
        groupName: undefined,
        courseNumber: undefined,
      };
    }

    if (reader.staffProfile) {
      return {
        facultyId: reader.staffProfile.department.faculty.id,
        facultyName: reader.staffProfile.department.faculty.name,
        departmentId: reader.staffProfile.department.id,
        departmentName: reader.staffProfile.department.name,
        groupId: undefined,
        groupName: undefined,
        courseNumber: undefined,
      };
    }

    return {
      facultyId: undefined,
      facultyName: undefined,
      departmentId: undefined,
      departmentName: undefined,
      groupId: undefined,
      groupName: undefined,
      courseNumber: undefined,
    };
  }

  private toReaderView(reader: ReaderLookup): ReaderView {
    const context = this.getReaderContext(reader);

    return {
      id: reader.id,
      libraryCardNumber: reader.libraryCardNumber,
      fullName: this.formatFullName(
        reader.lastName,
        reader.firstName,
        reader.middleName,
      ),
      category: reader.category,
      faculty: context.facultyName,
      department: context.departmentName,
      group: context.groupName,
      courseNumber: context.courseNumber,
    };
  }

  private toBookLifecycleView(itemCopy: any, eventDate: Date) {
    return {
      publicationId: itemCopy.publicationId,
      title: itemCopy.publication.title,
      inventoryNumber: itemCopy.inventoryNumber,
      libraryPointId: itemCopy.libraryPointId,
      libraryPointName: itemCopy.libraryPoint.name,
      publishYear: itemCopy.publication.publishYear,
      eventDate,
      authorNames: itemCopy.publication.publicationAuthors.map(
        (entry: any) => entry.author.fullName,
      ),
    };
  }

  private pickExtreme(
    points: Array<{ id: string; name: string }>,
    values: Map<string, number>,
    direction: 'max' | 'min',
  ): LibraryPointExtreme | null {
    if (points.length === 0) {
      return null;
    }

    const sorted = [...points].sort((a, b) => {
      const aValue = values.get(a.id) ?? 0;
      const bValue = values.get(b.id) ?? 0;
      return direction === 'max' ? bValue - aValue : aValue - bValue;
    });

    const point = sorted[0];
    return {
      libraryPointId: point.id,
      name: point.name,
      value: values.get(point.id) ?? 0,
    };
  }

  private pickExtremeFromSets(
    points: Array<{ id: string; name: string }>,
    values: Map<string, Set<string>>,
    direction: 'max' | 'min',
  ): LibraryPointExtreme | null {
    if (points.length === 0) {
      return null;
    }

    const sorted = [...points].sort((a, b) => {
      const aValue = values.get(a.id)?.size ?? 0;
      const bValue = values.get(b.id)?.size ?? 0;
      return direction === 'max' ? bValue - aValue : aValue - bValue;
    });

    const point = sorted[0];
    return {
      libraryPointId: point.id,
      name: point.name,
      value: values.get(point.id)?.size ?? 0,
    };
  }

  private formatFullName(
    lastName: string,
    firstName: string,
    middleName?: string | null,
  ) {
    return [lastName, firstName, middleName].filter(Boolean).join(' ');
  }
}
