import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { FacultiesModule } from './modules/faculties/faculties.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { StudyGroupsModule } from './modules/study-groups/study-groups.module';
import { LibraryPointsModule } from './modules/library-points/library-points.module';
import { AuthorsModule } from './modules/authors/authors.module';
import { ReadersModule } from './modules/readers/readers.module';
import { PublicationsModule } from './modules/publications/publications.module';
import { ItemCopiesModule } from './modules/item-copies/item-copies.module';
import { ReaderRegistrationsModule } from './modules/reader-registrations/reader-registrations.module';
import { LoanPoliciesModule } from './modules/loan-policies/loan-policies.module';
import { LoansModule } from './modules/loans/loans.module';
import { FinesModule } from './modules/fines/fines.module';
import { SuspensionsModule } from './modules/suspensions/suspensions.module';
import { CompensationCasesModule } from './modules/compensation-cases/compensation-cases.module';
import { InterlibraryOrdersModule } from './modules/interlibrary-orders/interlibrary-orders.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AnalyticsModule,
    FacultiesModule,
    DepartmentsModule,
    StudyGroupsModule,
    LibraryPointsModule,
    AuthorsModule,
    ReadersModule,
    PublicationsModule,
    ItemCopiesModule,
    ReaderRegistrationsModule,
    LoanPoliciesModule,
    LoansModule,
    FinesModule,
    SuspensionsModule,
    CompensationCasesModule,
    InterlibraryOrdersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
