import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePublicationDto, UpdatePublicationDto } from './dto/publication.dto';

const publicationInclude = {
  publicationAuthors: {
    include: {
      author: true,
    },
  },
  itemCopies: true,
  interlibraryOrders: true,
} satisfies Prisma.PublicationInclude;

@Injectable()
export class PublicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePublicationDto) {
    try {
      return await this.prisma.publication.create({
        data: {
          title: dto.title,
          literatureType: dto.literatureType,
          publishYear: dto.publishYear,
          isbn: dto.isbn,
          catalogCode: dto.catalogCode,
          publisher: dto.publisher,
          publicationAuthors: {
            create: dto.authorIds.map((authorId) => ({ authorId })),
          },
        },
        include: publicationInclude,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.publication.findMany({
        skip: query.skip,
        take: query.take,
        include: publicationInclude,
        orderBy: { title: 'asc' },
      }),
      this.prisma.publication.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.publication.findUnique({
      where: { id },
      include: publicationInclude,
    });
    if (!item) {
      throw new NotFoundException(`Publication with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdatePublicationDto) {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.publication.update({
          where: { id },
          data: {
            title: dto.title,
            literatureType: dto.literatureType,
            publishYear: dto.publishYear,
            isbn: dto.isbn,
            catalogCode: dto.catalogCode,
            publisher: dto.publisher,
          },
        });

        if (dto.authorIds) {
          await tx.publicationAuthor.deleteMany({ where: { publicationId: id } });
          if (dto.authorIds.length > 0) {
            await tx.publicationAuthor.createMany({
              data: dto.authorIds.map((authorId) => ({
                publicationId: id,
                authorId,
              })),
            });
          }
        }
      });

      return this.findOne(id);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.publication.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
