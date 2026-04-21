import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { LoanStatus, Prisma, ReaderCategory } from '@prisma/client';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateReaderDto,
  StaffProfileDto,
  StudentProfileDto,
  TeacherProfileDto,
  TemporaryProfileDto,
  UpdateReaderDto,
} from './dto/reader.dto';

const teacherCategories: ReaderCategory[] = [
  ReaderCategory.TEACHER,
  ReaderCategory.ASPIRANT,
  ReaderCategory.ASSISTANT,
];

const temporaryCategories: ReaderCategory[] = [
  ReaderCategory.PREPARATORY,
  ReaderCategory.FPK,
  ReaderCategory.INTERN,
  ReaderCategory.APPLICANT,
];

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
  readerRegistrations: true,
  loans: true,
  fines: true,
  suspensions: true,
  compensationCases: true,
  interlibraryOrders: true,
} satisfies Prisma.ReaderInclude;

@Injectable()
export class ReadersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReaderDto) {
    Logger.log('Creating reader', dto);
    this.validateProfileForCategory(dto.category, dto);
    Logger.log('Reader validated');
    try {
      return await this.prisma.reader.create({
        data: {
          libraryCardNumber: dto.libraryCardNumber,
          category: dto.category,
          firstName: dto.firstName,
          lastName: dto.lastName,
          middleName: dto.middleName,
          isActive: dto.isActive,
          registeredAt: dto.registeredAt,
          leftAt: dto.leftAt,
          ...this.buildProfileCreate(dto),
        },
        include: readerInclude,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.reader.findMany({
        skip: query.skip,
        take: query.take,
        include: readerInclude,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      }),
      this.prisma.reader.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.reader.findUnique({
      where: { id },
      include: readerInclude,
    });
    if (!item) {
      throw new NotFoundException(`Reader with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateReaderDto) {
    const existing = await this.prisma.reader.findUnique({
      where: { id },
      include: {
        studentProfile: true,
        teacherProfile: true,
        staffProfile: true,
        temporaryProfile: true,
      },
    });

    if (!existing) {
      throw new NotFoundException(`Reader with id "${id}" was not found`);
    }

    const category = dto.category ?? existing.category;
    this.validateProfileForCategory(category, dto, !!dto.category);
    const isLeaving = dto.isActive === false || (!!dto.leftAt && !existing.leftAt);

    if (isLeaving) {
      const unreturnedLoans = await this.prisma.loan.count({
        where: {
          readerId: id,
          returnedAt: null,
          status: {
            in: [LoanStatus.ACTIVE, LoanStatus.OVERDUE],
          },
        },
      });
      if (unreturnedLoans > 0) {
        throw new BadRequestException(
          'Reader cannot be dismissed while there are unreturned borrowed items',
        );
      }
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        if (dto.category && dto.category !== existing.category) {
          await tx.studentProfile.deleteMany({ where: { readerId: id } });
          await tx.teacherProfile.deleteMany({ where: { readerId: id } });
          await tx.staffProfile.deleteMany({ where: { readerId: id } });
          await tx.temporaryReaderProfile.deleteMany({
            where: { readerId: id },
          });
        }

        await tx.reader.update({
          where: { id },
          data: {
            libraryCardNumber: dto.libraryCardNumber,
            category: dto.category,
            firstName: dto.firstName,
            lastName: dto.lastName,
            middleName: dto.middleName,
            isActive: dto.isActive,
            registeredAt: dto.registeredAt,
            leftAt: dto.leftAt,
          },
        });

        await this.syncProfiles(tx, id, category, dto);
        if (isLeaving) {
          await tx.readerRegistration.updateMany({
            where: { readerId: id, isActive: true },
            data: { isActive: false },
          });
        }
      });

      return this.findOne(id);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.reader.delete({
        where: { id },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private validateProfileForCategory(
    category: ReaderCategory,
    dto: {
      studentProfile?: StudentProfileDto;
      teacherProfile?: TeacherProfileDto;
      staffProfile?: StaffProfileDto;
      temporaryProfile?: TemporaryProfileDto;
    },
    requireProfile = false,
  ) {
    const hasStudent = !!dto.studentProfile;
    const hasTeacher = !!dto.teacherProfile;
    const hasStaff = !!dto.staffProfile;
    const hasTemporary = !!dto.temporaryProfile;
    const providedCount = [
      hasStudent,
      hasTeacher,
      hasStaff,
      hasTemporary,
    ].filter(Boolean).length;

    if (providedCount > 1) {
      throw new BadRequestException('Only one profile payload can be provided');
    }

    const requiredProfile =
      category === ReaderCategory.STUDENT
        ? 'student'
        : teacherCategories.includes(category)
          ? 'teacher'
          : category === ReaderCategory.STAFF
            ? 'staff'
            : 'temporary';

    if (requireProfile && providedCount === 0) {
      Logger.log(`${requireProfile} ${providedCount} ${category}`);
      throw new BadRequestException(
        `Category "${category}" requires a matching profile payload`,
      );
    }

    if (providedCount === 0) {
      return;
    }

    if (
      (requiredProfile === 'student' && !hasStudent) ||
      (requiredProfile === 'teacher' && !hasTeacher) ||
      (requiredProfile === 'staff' && !hasStaff) ||
      (requiredProfile === 'temporary' && !hasTemporary)
    ) {
      throw new BadRequestException(
        `Profile payload does not match category "${category}"`,
      );
    }
  }

  private buildProfileCreate(dto: CreateReaderDto) {
    return {
      ...(dto.studentProfile
        ? { studentProfile: { create: dto.studentProfile } }
        : {}),
      ...(dto.teacherProfile
        ? { teacherProfile: { create: dto.teacherProfile } }
        : {}),
      ...(dto.staffProfile
        ? { staffProfile: { create: dto.staffProfile } }
        : {}),
      ...(dto.temporaryProfile
        ? { temporaryProfile: { create: dto.temporaryProfile } }
        : {}),
    };
  }

  private async syncProfiles(
    tx: Prisma.TransactionClient,
    readerId: string,
    category: ReaderCategory,
    dto: UpdateReaderDto,
  ) {
    if (dto.studentProfile && category === ReaderCategory.STUDENT) {
      await tx.studentProfile.upsert({
        where: { readerId },
        update: dto.studentProfile,
        create: { readerId, ...dto.studentProfile },
      });
    }

    if (dto.teacherProfile && teacherCategories.includes(category)) {
      await tx.teacherProfile.upsert({
        where: { readerId },
        update: dto.teacherProfile,
        create: { readerId, ...dto.teacherProfile },
      });
    }

    if (dto.staffProfile && category === ReaderCategory.STAFF) {
      await tx.staffProfile.upsert({
        where: { readerId },
        update: dto.staffProfile,
        create: { readerId, ...dto.staffProfile },
      });
    }

    if (dto.temporaryProfile && temporaryCategories.includes(category)) {
      await tx.temporaryReaderProfile.upsert({
        where: { readerId },
        update: dto.temporaryProfile,
        create: { readerId, ...dto.temporaryProfile },
      });
    }
  }
}
