import { Injectable, NotFoundException } from '@nestjs/common';
import { LoanStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  BookArrivalsLossesQuery,
  BookAvailabilityQuery,
  BookCopiesQuery,
  BookCopiesView,
  BookHolderView,
  CommonAnalyticsFilters,
  CountResponse,
  DebtorsQuery,
  DebtorView,
  InterlibraryOrdersQuery,
  InterlibraryOrderView,
  LibraryPointExtremesView,
  PopularBooksQuery,
  PopularBookView,
  ReaderBooksQuery,
  ReaderBooksView,
  ReaderMovementView,
  ReaderMovementsQuery,
  ReadersQuery,
  ReaderView,
  SuspendedReaderView,
  SuspendedReadersQuery,
  TimeRangeFilters,
  TimeRangePreset,
} from './analytics.types';

type DateRange = { start: Date; end: Date };

type InterlibraryOrderRow = {
  id: string;
  readerId: string;
  readerName: string;
  title: string;
  requestedAuthor: string | null;
  status: string;
  orderedAt: Date;
};

type BookHolderRow = {
  readerId: string;
  readerName: string;
  libraryCardNumber: string;
  loanId: string;
  dueAt: Date;
};

type ReaderRow = ReaderView & {
  readerIdForSort: string;
};

type BookLifecycleRow = {
  publicationId: string;
  title: string;
  inventoryNumber: string;
  libraryPointId: string;
  libraryPointName: string;
  publishYear: number | null;
  eventDate: Date;
  authorNames: string[];
};

type ExtremeAggregateRow = {
  libraryPointId: string;
  value: number;
};

@Injectable()
export class AnalyticsSqlRepository {
  constructor(private readonly prisma: PrismaService) {}

  private resolveDateRange(
    filters: TimeRangeFilters,
    defaultPreset: TimeRangePreset,
  ): DateRange {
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

  private buildCommonReaderConditions(
    filters: CommonAnalyticsFilters,
  ): Prisma.Sql[] {
    const conditions: Prisma.Sql[] = [];
    if (filters.category) {
      conditions.push(Prisma.sql`r."category" = ${filters.category}`);
    }
    if (filters.facultyId) {
      conditions.push(Prisma.sql`(
        EXISTS (
          SELECT 1
          FROM "StudentProfile" sp
          JOIN "StudyGroup" sg ON sg.id = sp."groupId"
          WHERE sp."readerId" = r.id AND sg."facultyId" = ${filters.facultyId}
        )
        OR EXISTS (
          SELECT 1
          FROM "TeacherProfile" tp
          JOIN "Department" d ON d.id = tp."departmentId"
          WHERE tp."readerId" = r.id AND d."facultyId" = ${filters.facultyId}
        )
        OR EXISTS (
          SELECT 1
          FROM "StaffProfile" st
          JOIN "Department" d ON d.id = st."departmentId"
          WHERE st."readerId" = r.id AND d."facultyId" = ${filters.facultyId}
        )
      )`);
    }
    if (filters.departmentId) {
      conditions.push(Prisma.sql`(
        EXISTS (
          SELECT 1 FROM "TeacherProfile" tp
          WHERE tp."readerId" = r.id AND tp."departmentId" = ${filters.departmentId}
        )
        OR EXISTS (
          SELECT 1 FROM "StaffProfile" st
          WHERE st."readerId" = r.id AND st."departmentId" = ${filters.departmentId}
        )
      )`);
    }
    if (filters.groupId) {
      conditions.push(Prisma.sql`EXISTS (
        SELECT 1 FROM "StudentProfile" sp
        WHERE sp."readerId" = r.id AND sp."groupId" = ${filters.groupId}
      )`);
    }
    if (typeof filters.courseNumber === 'number') {
      conditions.push(Prisma.sql`EXISTS (
        SELECT 1
        FROM "StudentProfile" sp
        JOIN "StudyGroup" sg ON sg.id = sp."groupId"
        WHERE sp."readerId" = r.id AND sg."courseNumber" = ${filters.courseNumber}
      )`);
    }

    return conditions;
  }

  private buildWhere(conditions: Prisma.Sql[]) {
    if (conditions.length === 0) {
      return Prisma.empty;
    }
    return Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
  }

  /**
   * ТЗ п.6.
   * Получить перечень и общее число книг, заказанных на межбиблиотечном абонементе
   * за последний месяц / семестр / год (или произвольный диапазон startDate/endDate).
   */
  async getInterlibraryOrders(
    query: InterlibraryOrdersQuery,
  ): Promise<CountResponse<InterlibraryOrderView>> {
    const range = this.resolveDateRange(query, 'year');
    const rows = await this.prisma.$queryRaw<InterlibraryOrderRow[]>(Prisma.sql`
      SELECT 
      io.id as "id", 
      io."readerId",
      CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") as  readerName,
      io."requestedTitle" as "title",
      io."requestedAuthor",
      io.status::text as "status",
      io."orderedAt"
      from "InterlibraryOrder" io 
      join "Reader" r on r.id = io."readerId"
      WHERE io."orderedAt" >= ${range.start}
      AND io."orderedAt" <= ${range.end}
      ORDER BY io."orderedAt" DESC
      `);

    return {
      items: rows,
      total: rows.length,
    };
  }

  /**
   * ТЗ п.1.
   * Получить перечень и общее число читателей для данного пункта выдачи (читальный зал/абонемент)
   * либо по всей библиотеке, с фильтрами по кафедре/факультету/курсу/группе/категории.
   */
  async getReaders(query: ReadersQuery): Promise<CountResponse<ReaderView>> {
    const conditions: Prisma.Sql[] = this.buildCommonReaderConditions(query);
    if (!query.includeInactive) {
      conditions.push(Prisma.sql`r."isActive" = true`);
    }
    if (query.libraryPointId) {
      conditions.push(Prisma.sql`EXISTS (
        SELECT 1
        FROM "ReaderRegistration" rr
        WHERE rr."readerId" = r.id
          AND rr."libraryPointId" = ${query.libraryPointId}
          AND rr."isActive" = true
      )`);
    }

    const rows = await this.prisma.$queryRaw<ReaderRow[]>(Prisma.sql`
      SELECT
        r.id AS "id",
        r."libraryCardNumber" AS "libraryCardNumber",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "fullName",
        r."category" AS "category",
        COALESCE(sf.name, tf.name, stf.name) AS "faculty",
        COALESCE(td.name, sd.name) AS "department",
        sg.name AS "group",
        sg."courseNumber" AS "courseNumber",
        r.id AS "readerIdForSort"
      FROM "Reader" r
      LEFT JOIN "StudentProfile" sp ON sp."readerId" = r.id
      LEFT JOIN "StudyGroup" sg ON sg.id = sp."groupId"
      LEFT JOIN "Faculty" sf ON sf.id = sg."facultyId"
      LEFT JOIN "TeacherProfile" tp ON tp."readerId" = r.id
      LEFT JOIN "Department" td ON td.id = tp."departmentId"
      LEFT JOIN "Faculty" tf ON tf.id = td."facultyId"
      LEFT JOIN "StaffProfile" st ON st."readerId" = r.id
      LEFT JOIN "Department" sd ON sd.id = st."departmentId"
      LEFT JOIN "Faculty" stf ON stf.id = sd."facultyId"
      ${this.buildWhere(conditions)}
      ORDER BY "fullName" ASC
    `);

    return {
      items: rows.map(({ readerIdForSort: _unused, ...item }) => item),
      total: rows.length,
    };
  }

  /**
   * ТЗ п.2.
   * Получить список и общее число читателей-задолжников (невозвращённые выдачи с dueAt < now),
   * с опцией "более N дней" (minOverdueDays) для данного абонемента либо по всей библиотеке,
   * и фильтрами по кафедре/факультету/курсу/группе/категории.
   */
  async getDebtors(query: DebtorsQuery): Promise<CountResponse<DebtorView>> {
    const now = new Date();
    const minOverdueDays = query.minOverdueDays ?? 0;
    const conditions: Prisma.Sql[] = this.buildCommonReaderConditions(query);
    conditions.push(Prisma.sql`l."returnedAt" IS NULL`);
    conditions.push(Prisma.sql`l."dueAt" < ${now}`);
    if (query.libraryPointId) {
      conditions.push(Prisma.sql`l."libraryPointId" = ${query.libraryPointId}`);
    }

    const rows = await this.prisma.$queryRaw<DebtorView[]>(Prisma.sql`
      SELECT
        r.id AS "id",
        r."libraryCardNumber" AS "libraryCardNumber",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "fullName",
        r."category" AS "category",
        COALESCE(sf.name, tf.name, stf.name) AS "faculty",
        COALESCE(td.name, sd.name) AS "department",
        sg.name AS "group",
        sg."courseNumber" AS "courseNumber",
        COUNT(DISTINCT l.id)::int AS "overdueLoanCount",
        MAX(FLOOR(EXTRACT(EPOCH FROM (${now}::timestamp - l."dueAt")) / 86400))::int AS "maxOverdueDays",
        COALESCE(SUM(
          CASE WHEN f.status::text IN ('PAID', 'CANCELLED') THEN 0 ELSE f.amount END
        ), 0)::float AS "totalFineAmount"
      FROM "Loan" l
      JOIN "Reader" r ON r.id = l."readerId"
      LEFT JOIN "Fine" f ON f."loanId" = l.id
      LEFT JOIN "StudentProfile" sp ON sp."readerId" = r.id
      LEFT JOIN "StudyGroup" sg ON sg.id = sp."groupId"
      LEFT JOIN "Faculty" sf ON sf.id = sg."facultyId"
      LEFT JOIN "TeacherProfile" tp ON tp."readerId" = r.id
      LEFT JOIN "Department" td ON td.id = tp."departmentId"
      LEFT JOIN "Faculty" tf ON tf.id = td."facultyId"
      LEFT JOIN "StaffProfile" st ON st."readerId" = r.id
      LEFT JOIN "Department" sd ON sd.id = st."departmentId"
      LEFT JOIN "Faculty" stf ON stf.id = sd."facultyId"
      ${this.buildWhere(conditions)}
      GROUP BY r.id, sf.name, tf.name, stf.name, td.name, sd.name, sg.name, sg."courseNumber"
      HAVING MAX(FLOOR(EXTRACT(EPOCH FROM (${now}::timestamp - l."dueAt")) / 86400)) > ${minOverdueDays}
      ORDER BY "fullName" ASC
    `);

    return { items: rows, total: rows.length };
  }

  /**
   * ТЗ п.3.
   * Получить перечень 20 наиболее часто заказываемых книг
   * (в текущей модели - по выдачам Loan) для пункта выдачи и/или факультета.
   * limit задаёт размер топа (по умолчанию 20).
   */
  async getPopularBooks(
    query: PopularBooksQuery,
  ): Promise<CountResponse<PopularBookView>> {
    const limit = query.limit ?? 20;
    const conditions: Prisma.Sql[] = [];
    if (query.libraryPointId) {
      conditions.push(Prisma.sql`l."libraryPointId" = ${query.libraryPointId}`);
    }
    if (query.facultyId) {
      conditions.push(Prisma.sql`(
        EXISTS (
          SELECT 1
          FROM "StudentProfile" sp
          JOIN "StudyGroup" sg ON sg.id = sp."groupId"
          WHERE sp."readerId" = r.id AND sg."facultyId" = ${query.facultyId}
        )
        OR EXISTS (
          SELECT 1
          FROM "TeacherProfile" tp
          JOIN "Department" d ON d.id = tp."departmentId"
          WHERE tp."readerId" = r.id AND d."facultyId" = ${query.facultyId}
        )
        OR EXISTS (
          SELECT 1
          FROM "StaffProfile" st
          JOIN "Department" d ON d.id = st."departmentId"
          WHERE st."readerId" = r.id AND d."facultyId" = ${query.facultyId}
        )
      )`);
    }

    const rows = await this.prisma.$queryRaw<PopularBookView[]>(Prisma.sql`
      SELECT
        p.id AS "publicationId",
        p.title AS "title",
        COUNT(*)::int AS "orderCount"
      FROM "Loan" l
      JOIN "Reader" r ON r.id = l."readerId"
      JOIN "ItemCopy" ic ON ic.id = l."itemCopyId"
      JOIN "Publication" p ON p.id = ic."publicationId"
      ${this.buildWhere(conditions)}
      GROUP BY p.id, p.title
      ORDER BY "orderCount" DESC, p.title ASC
      LIMIT ${limit}
    `);

    return { items: rows, total: rows.length };
  }

  /**
   * ТЗ п.4.
   * Получить перечень и общее число книг, поступивших (по receivedAt) и утерянных (по lostAt)
   * за период (по умолчанию последний год), для пункта выдачи или по всей библиотеке,
   * с фильтрами по автору/году издания/году поступления.
   */
  async getBookArrivalsAndLosses(query: BookArrivalsLossesQuery) {
    const range = this.resolveDateRange(query, 'year');
    const baseConditions: Prisma.Sql[] = [];
    if (query.libraryPointId) {
      baseConditions.push(
        Prisma.sql`ic."libraryPointId" = ${query.libraryPointId}`,
      );
    }
    if (typeof query.publishYear === 'number') {
      baseConditions.push(Prisma.sql`p."publishYear" = ${query.publishYear}`);
    }
    if (typeof query.receivedYear === 'number') {
      baseConditions.push(
        Prisma.sql`ic."receivedAt" >= ${new Date(query.receivedYear, 0, 1)} AND ic."receivedAt" < ${new Date(query.receivedYear + 1, 0, 1)}`,
      );
    }
    if (query.authorId) {
      baseConditions.push(Prisma.sql`EXISTS (
        SELECT 1 FROM "PublicationAuthor" pa
        WHERE pa."publicationId" = p.id AND pa."authorId" = ${query.authorId}
      )`);
    }

    const arrivals = await this.prisma.$queryRaw<BookLifecycleRow[]>(Prisma.sql`
      SELECT
        p.id AS "publicationId",
        p.title AS "title",
        ic."inventoryNumber" AS "inventoryNumber",
        lp.id AS "libraryPointId",
        lp.name AS "libraryPointName",
        p."publishYear" AS "publishYear",
        ic."receivedAt" AS "eventDate",
        COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT a."fullName"), NULL), ARRAY[]::text[]) AS "authorNames"
      FROM "ItemCopy" ic
      JOIN "Publication" p ON p.id = ic."publicationId"
      JOIN "LibraryPoint" lp ON lp.id = ic."libraryPointId"
      LEFT JOIN "PublicationAuthor" pa ON pa."publicationId" = p.id
      LEFT JOIN "Author" a ON a.id = pa."authorId"
      ${this.buildWhere([
        ...baseConditions,
        Prisma.sql`ic."receivedAt" >= ${range.start}`,
        Prisma.sql`ic."receivedAt" <= ${range.end}`,
      ])}
      GROUP BY p.id, p.title, ic.id, lp.id
      ORDER BY ic."receivedAt" DESC
    `);

    const losses = await this.prisma.$queryRaw<BookLifecycleRow[]>(Prisma.sql`
      SELECT
        p.id AS "publicationId",
        p.title AS "title",
        ic."inventoryNumber" AS "inventoryNumber",
        lp.id AS "libraryPointId",
        lp.name AS "libraryPointName",
        p."publishYear" AS "publishYear",
        ic."lostAt" AS "eventDate",
        COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT a."fullName"), NULL), ARRAY[]::text[]) AS "authorNames"
      FROM "ItemCopy" ic
      JOIN "Publication" p ON p.id = ic."publicationId"
      JOIN "LibraryPoint" lp ON lp.id = ic."libraryPointId"
      LEFT JOIN "PublicationAuthor" pa ON pa."publicationId" = p.id
      LEFT JOIN "Author" a ON a.id = pa."authorId"
      ${this.buildWhere([
        ...baseConditions,
        Prisma.sql`ic."lostAt" IS NOT NULL`,
        Prisma.sql`ic."lostAt" >= ${range.start}`,
        Prisma.sql`ic."lostAt" <= ${range.end}`,
      ])}
      GROUP BY p.id, p.title, ic.id, lp.id
      ORDER BY ic."lostAt" DESC
    `);

    return {
      arrivals: { items: arrivals, total: arrivals.length },
      losses: { items: losses, total: losses.length },
    };
  }

  /**
   * ТЗ п.5.
   * Определить пункт выдачи, где:
   * - самое большое/маленькое число читателей (по активным регистрациям),
   * - самое большое/маленькое число читателей-задолжников,
   * - самая большая/маленькая сумма задолженности (по неоплаченным/неотменённым штрафам).
   */
  async getLibraryPointExtremes(): Promise<LibraryPointExtremesView> {
    const points = await this.prisma.$queryRaw<
      Array<{ id: string; name: string }>
    >(Prisma.sql`
      SELECT id, name FROM "LibraryPoint" ORDER BY name ASC
    `);
    const readerCounts = await this.prisma.$queryRaw<
      ExtremeAggregateRow[]
    >(Prisma.sql`
      SELECT "libraryPointId" AS "libraryPointId", COUNT(*)::int AS "value"
      FROM "ReaderRegistration"
      WHERE "isActive" = true
      GROUP BY "libraryPointId"
    `);
    const overdue = await this.prisma.$queryRaw<
      Array<{ libraryPointId: string; debtors: number; debtAmount: number }>
    >(Prisma.sql`
      SELECT
        l."libraryPointId" AS "libraryPointId",
        COUNT(DISTINCT l."readerId")::int AS "debtors",
        COALESCE(SUM(CASE WHEN f.status::text IN ('PAID', 'CANCELLED') THEN 0 ELSE f.amount END), 0)::float AS "debtAmount"
      FROM "Loan" l
      LEFT JOIN "Fine" f ON f."loanId" = l.id
      WHERE l."returnedAt" IS NULL AND l."dueAt" < NOW()
      GROUP BY l."libraryPointId"
    `);

    const readerMap = new Map(
      readerCounts.map((r) => [r.libraryPointId, r.value]),
    );
    const debtorMap = new Map(
      overdue.map((r) => [r.libraryPointId, r.debtors]),
    );
    const amountMap = new Map(
      overdue.map((r) => [r.libraryPointId, r.debtAmount]),
    );

    const pickExtreme = (
      values: Map<string, number>,
      direction: 'max' | 'min',
    ): { libraryPointId: string; name: string; value: number } | null => {
      if (points.length === 0) {
        return null;
      }
      const sorted = [...points].sort((a, b) => {
        const av = values.get(a.id) ?? 0;
        const bv = values.get(b.id) ?? 0;
        return direction === 'max' ? bv - av : av - bv;
      });
      const point = sorted[0];
      return {
        libraryPointId: point.id,
        name: point.name,
        value: values.get(point.id) ?? 0,
      };
    };

    return {
      readers: {
        max: pickExtreme(readerMap, 'max'),
        min: pickExtreme(readerMap, 'min'),
      },
      debtors: {
        max: pickExtreme(debtorMap, 'max'),
        min: pickExtreme(debtorMap, 'min'),
      },
      debtAmount: {
        max: pickExtreme(amountMap, 'max'),
        min: pickExtreme(amountMap, 'min'),
      },
    };
  }

  /**
   * ТЗ п.7.
   * Получить количество экземпляров книги:
   * - для конкретного пункта выдачи (libraryPointId),
   * - либо по всей библиотеке (без libraryPointId),
   * - с фильтром по publicationId и/или поиском по title.
   *
   * Также возвращает количество доступных экземпляров (status = AVAILABLE).
   */
  async getBookCopies(
    query: BookCopiesQuery,
  ): Promise<CountResponse<BookCopiesView>> {
    const conditions: Prisma.Sql[] = [];
    if (query.publicationId) {
      conditions.push(Prisma.sql`p.id = ${query.publicationId}`);
    }
    if (query.title) {
      conditions.push(Prisma.sql`p.title ILIKE ${`%${query.title}%`}`);
    }

    const rows = await this.prisma.$queryRaw<
      Array<BookCopiesView & { sortTitle: string }>
    >(Prisma.sql`
      SELECT
        p.id AS "publicationId",
        p.title AS "title",
        ${query.libraryPointId ? Prisma.sql`${query.libraryPointId}` : Prisma.sql`NULL`} AS "libraryPointId",
        MAX(lp.name) AS "libraryPointName",
        COUNT(ic.id)::int AS "totalCopies",
        COALESCE(SUM(CASE WHEN ic.status::text = 'AVAILABLE' THEN 1 ELSE 0 END), 0)::int AS "availableCopies",
        p.title AS "sortTitle"
      FROM "Publication" p
      LEFT JOIN "ItemCopy" ic
        ON ic."publicationId" = p.id
        ${query.libraryPointId ? Prisma.sql`AND ic."libraryPointId" = ${query.libraryPointId}` : Prisma.empty}
      LEFT JOIN "LibraryPoint" lp ON lp.id = ic."libraryPointId"
      ${this.buildWhere(conditions)}
      GROUP BY p.id, p.title
      ORDER BY "sortTitle" ASC
    `);

    return {
      items: rows.map(({ sortTitle: _s, ...item }) => item),
      total: rows.length,
    };
  }

  /**
   * ТЗ п.8.
   * Получить перечень и общее число читателей, лишенных права пользования библиотекой,
   * сроком более N дней (по умолчанию > 60 дней), по всей библиотеке,
   * с фильтрами по кафедре/факультету/курсу/группе/категории.
   */
  async getSuspendedReaders(
    query: SuspendedReadersQuery,
  ): Promise<CountResponse<SuspendedReaderView>> {
    const minDurationDays = query.minDurationDays ?? 60;
    const conditions = this.buildCommonReaderConditions(query);
    conditions.push(Prisma.sql`s."startDate" <= NOW()`);
    conditions.push(Prisma.sql`s."endDate" >= NOW()`);

    const rows = await this.prisma.$queryRaw<SuspendedReaderView[]>(Prisma.sql`
      SELECT
        r.id AS "id",
        r."libraryCardNumber" AS "libraryCardNumber",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "fullName",
        r."category" AS "category",
        COALESCE(sf.name, tf.name, stf.name) AS "faculty",
        COALESCE(td.name, sd.name) AS "department",
        sg.name AS "group",
        sg."courseNumber" AS "courseNumber",
        s.id AS "suspensionId",
        s.reason AS "reason",
        s."startDate" AS "startDate",
        s."endDate" AS "endDate",
        CEIL(EXTRACT(EPOCH FROM (s."endDate" - s."startDate")) / 86400.0)::int AS "durationDays"
      FROM "Suspension" s
      JOIN "Reader" r ON r.id = s."readerId"
      LEFT JOIN "StudentProfile" sp ON sp."readerId" = r.id
      LEFT JOIN "StudyGroup" sg ON sg.id = sp."groupId"
      LEFT JOIN "Faculty" sf ON sf.id = sg."facultyId"
      LEFT JOIN "TeacherProfile" tp ON tp."readerId" = r.id
      LEFT JOIN "Department" td ON td.id = tp."departmentId"
      LEFT JOIN "Faculty" tf ON tf.id = td."facultyId"
      LEFT JOIN "StaffProfile" st ON st."readerId" = r.id
      LEFT JOIN "Department" sd ON sd.id = st."departmentId"
      LEFT JOIN "Faculty" stf ON stf.id = sd."facultyId"
      ${this.buildWhere(conditions)}
      AND CEIL(EXTRACT(EPOCH FROM (s."endDate" - s."startDate")) / 86400.0) > ${minDurationDays}
      ORDER BY s."endDate" DESC
    `);

    return { items: rows, total: rows.length };
  }

  /**
   * ТЗ п.9.
   * Получить перечень и общее число новых и выбывших читателей
   * для данного пункта выдачи или по всей библиотеке за период (месяц/семестр/год),
   * с фильтрами по кафедре/факультету/курсу/группе/категории.
   */
  async getReaderMovements(query: ReaderMovementsQuery) {
    const range = this.resolveDateRange(query, 'year');
    const conditions = this.buildCommonReaderConditions(query);

    const rows = await this.prisma.$queryRaw<
      Array<
        ReaderMovementView & {
          registrationDate: Date | null;
          leftAt: Date | null;
          hasRegistration: boolean;
        }
      >
    >(Prisma.sql`
      SELECT
        r.id AS "id",
        r."libraryCardNumber" AS "libraryCardNumber",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "fullName",
        r."category" AS "category",
        COALESCE(sf.name, tf.name, stf.name) AS "faculty",
        COALESCE(td.name, sd.name) AS "department",
        sg.name AS "group",
        sg."courseNumber" AS "courseNumber",
        MIN(rr."registeredAt") AS "registrationDate",
        r."leftAt" AS "leftAt",
        (COUNT(rr.id) > 0) AS "hasRegistration",
        r."registeredAt" AS "date"
      FROM "Reader" r
      LEFT JOIN "ReaderRegistration" rr
        ON rr."readerId" = r.id
        ${query.libraryPointId ? Prisma.sql`AND rr."libraryPointId" = ${query.libraryPointId}` : Prisma.empty}
      LEFT JOIN "StudentProfile" sp ON sp."readerId" = r.id
      LEFT JOIN "StudyGroup" sg ON sg.id = sp."groupId"
      LEFT JOIN "Faculty" sf ON sf.id = sg."facultyId"
      LEFT JOIN "TeacherProfile" tp ON tp."readerId" = r.id
      LEFT JOIN "Department" td ON td.id = tp."departmentId"
      LEFT JOIN "Faculty" tf ON tf.id = td."facultyId"
      LEFT JOIN "StaffProfile" st ON st."readerId" = r.id
      LEFT JOIN "Department" sd ON sd.id = st."departmentId"
      LEFT JOIN "Faculty" stf ON stf.id = sd."facultyId"
      ${this.buildWhere(conditions)}
      GROUP BY r.id, sf.name, tf.name, stf.name, td.name, sd.name, sg.name, sg."courseNumber"
      ORDER BY "fullName" ASC
    `);

    const newReaders = rows
      .map((r) => ({
        id: r.id,
        libraryCardNumber: r.libraryCardNumber,
        fullName: r.fullName,
        category: r.category,
        faculty: r.faculty,
        department: r.department,
        group: r.group,
        courseNumber: r.courseNumber,
        date: query.libraryPointId ? r.registrationDate : r.date,
      }))
      .filter(
        (r) => !!r.date && r.date >= range.start && r.date <= range.end,
      ) as ReaderMovementView[];

    const leftReaders = rows
      .filter(
        (r) =>
          !!r.leftAt &&
          r.leftAt >= range.start &&
          r.leftAt <= range.end &&
          (!query.libraryPointId || r.hasRegistration),
      )
      .map((r) => ({
        id: r.id,
        libraryCardNumber: r.libraryCardNumber,
        fullName: r.fullName,
        category: r.category,
        faculty: r.faculty,
        department: r.department,
        group: r.group,
        courseNumber: r.courseNumber,
        date: r.leftAt as Date,
      })) as ReaderMovementView[];

    return {
      newReaders: { items: newReaders, total: newReaders.length },
      leftReaders: { items: leftReaders, total: leftReaders.length },
    };
  }

  /**
   * ТЗ п.10.
   * Получить перечень и общее число книг, заказанных данным читателем за период
   * (месяц/семестр/год), а также список книг, которые у него на руках.
   */
  async getReaderBooks(
    readerId: string,
    query: ReaderBooksQuery,
  ): Promise<ReaderBooksView> {
    const range = this.resolveDateRange(query, 'year');
    const readerRows = await this.prisma.$queryRaw<
      Array<{ id: string; readerName: string }>
    >(Prisma.sql`
      SELECT
        r.id AS "id",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "readerName"
      FROM "Reader" r
      WHERE r.id = ${readerId}
      LIMIT 1
    `);
    const reader = readerRows[0];
    if (!reader) {
      throw new NotFoundException(`Reader with id "${readerId}" was not found`);
    }

    const loanedBooks = await this.prisma.$queryRaw<
      Array<{
        loanId: string;
        publicationId: string;
        title: string;
        issuedAt: Date;
        dueAt: Date;
        status: string;
        returnedAt: Date | null;
      }>
    >(Prisma.sql`
      SELECT
        l.id AS "loanId",
        p.id AS "publicationId",
        p.title AS "title",
        l."issuedAt" AS "issuedAt",
        l."dueAt" AS "dueAt",
        l.status::text AS "status",
        l."returnedAt" AS "returnedAt"
      FROM "Loan" l
      JOIN "ItemCopy" ic ON ic.id = l."itemCopyId"
      JOIN "Publication" p ON p.id = ic."publicationId"
      WHERE l."readerId" = ${readerId}
        AND l."issuedAt" >= ${range.start}
        AND l."issuedAt" <= ${range.end}
      ORDER BY l."issuedAt" DESC
    `);

    const interlibraryOrders = await this.prisma.$queryRaw<
      Array<{ id: string; title: string; status: string; orderedAt: Date }>
    >(Prisma.sql`
      SELECT
        io.id AS "id",
        io."requestedTitle" AS "title",
        io.status::text AS "status",
        io."orderedAt" AS "orderedAt"
      FROM "InterlibraryOrder" io
      WHERE io."readerId" = ${readerId}
        AND io."orderedAt" >= ${range.start}
        AND io."orderedAt" <= ${range.end}
      ORDER BY io."orderedAt" DESC
    `);

    const typedLoanedBooks = loanedBooks.map(({ returnedAt: _r, ...rest }) => ({
      ...rest,
      status: rest.status as LoanStatus,
    }));

    const onHands = loanedBooks
      .filter((l) => l.returnedAt === null && l.status !== 'RETURNED')
      .map(({ returnedAt: _r, issuedAt: _i, ...rest }) => ({
        ...rest,
        status: rest.status as LoanStatus,
      }));

    return {
      readerId: reader.id,
      readerName: reader.readerName,
      loanedBooks: {
        items: typedLoanedBooks,
        total: typedLoanedBooks.length,
      },
      interlibraryOrders: {
        items: interlibraryOrders,
        total: interlibraryOrders.length,
      },
      onHands: { items: onHands, total: onHands.length },
    };
  }

  /**
   * ТЗ п.12.
   * Получить перечень читателей, у которых на руках некоторая книга,
   * и читателя, который раньше всех её должен сдать.
   */
  async getBookHolders(publicationId: string): Promise<BookHolderView> {
    const publicationRows = await this.prisma.$queryRaw<
      Array<{ id: string; title: string }>
    >(Prisma.sql`
      SELECT p.id AS "id", p.title AS "title"
      FROM "Publication" p
      WHERE p.id = ${publicationId}
      LIMIT 1
    `);
    const publication = publicationRows[0];

    if (!publication) {
      throw new NotFoundException(
        `Publication with id "${publicationId}" was not found`,
      );
    }

    const holders = await this.prisma.$queryRaw<BookHolderRow[]>(Prisma.sql`
      SELECT
        r.id AS "readerId",
        CONCAT_WS(' ', r."lastName", r."firstName", r."middleName") AS "readerName",
        r."libraryCardNumber" AS "libraryCardNumber",
        l.id AS "loanId",
        l."dueAt" AS "dueAt"
      FROM "Loan" l
      JOIN "ItemCopy" ic ON ic.id = l."itemCopyId"
      JOIN "Reader" r ON r.id = l."readerId"
      WHERE l."returnedAt" IS NULL
        AND ic."publicationId" = ${publicationId}
      ORDER BY l."dueAt" ASC
    `);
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

  /**
   * ТЗ п.11.
   * Определить, есть ли данная книга в наличии на абонементах, и в каком количестве.
   * считаются только пункты выдачи типа SUBSCRIPTION и только AVAILABLE экземпляры.
   */
  async getBookAvailability(query: BookAvailabilityQuery) {
    const publicationRows = await this.prisma.$queryRaw<
      Array<{ id: string; title: string }>
    >(Prisma.sql`
      SELECT p.id AS "id", p.title AS "title"
      FROM "Publication" p
      WHERE 1 = 1
        ${query.publicationId ? Prisma.sql`AND p.id = ${query.publicationId}` : Prisma.empty}
        ${query.title ? Prisma.sql`AND p.title ILIKE ${`%${query.title}%`}` : Prisma.empty}
      ORDER BY p.title ASC
      LIMIT 1
    `);
    const publication = publicationRows[0];
    if (!publication) {
      throw new NotFoundException('Publication was not found');
    }

    const subscriptions = await this.prisma.$queryRaw<
      Array<{
        libraryPointId: string;
        libraryPointName: string;
        availableCopies: number;
      }>
    >(Prisma.sql`
      SELECT
        lp.id AS "libraryPointId",
        lp.name AS "libraryPointName",
        COUNT(*)::int AS "availableCopies"
      FROM "ItemCopy" ic
      JOIN "LibraryPoint" lp ON lp.id = ic."libraryPointId"
      WHERE ic."publicationId" = ${publication.id}
        AND lp.type::text = 'SUBSCRIPTION'
        AND ic.status::text = 'AVAILABLE'
      GROUP BY lp.id, lp.name
      ORDER BY lp.name ASC
    `);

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
}
