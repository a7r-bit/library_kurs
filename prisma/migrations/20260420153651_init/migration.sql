-- CreateEnum
CREATE TYPE "ReaderCategory" AS ENUM ('STUDENT', 'TEACHER', 'ASPIRANT', 'ASSISTANT', 'STAFF', 'PREPARATORY', 'FPK', 'INTERN', 'APPLICANT');

-- CreateEnum
CREATE TYPE "LibraryPointType" AS ENUM ('SUBSCRIPTION', 'READING_ROOM');

-- CreateEnum
CREATE TYPE "LiteratureType" AS ENUM ('BOOK', 'ARTICLE', 'MAGAZINE', 'NEWSPAPER', 'REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST', 'DAMAGED');

-- CreateEnum
CREATE TYPE "ItemCopyStatus" AS ENUM ('AVAILABLE', 'LOANED', 'IN_READING_ROOM', 'LOST', 'DAMAGED', 'WRITTEN_OFF', 'RESERVED');

-- CreateEnum
CREATE TYPE "FineStatus" AS ENUM ('PENDING', 'PAID', 'CANCELLED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "InterlibraryOrderStatus" AS ENUM ('CREATED', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'RECEIVED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CompensationType" AS ENUM ('LOST', 'DAMAGED');

-- CreateTable
CREATE TABLE "Faculty" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Faculty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyGroup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "courseNumber" INTEGER NOT NULL,

    CONSTRAINT "StudyGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibraryPoint" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "LibraryPointType" NOT NULL,

    CONSTRAINT "LibraryPoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reader" (
    "id" TEXT NOT NULL,
    "libraryCardNumber" TEXT NOT NULL,
    "category" "ReaderCategory" NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "middleName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),

    CONSTRAINT "Reader_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,

    CONSTRAINT "StudentProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherProfile" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "academicDegree" TEXT,
    "academicRank" TEXT,

    CONSTRAINT "TeacherProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffProfile" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "position" TEXT NOT NULL,

    CONSTRAINT "StaffProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemporaryReaderProfile" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "organization" TEXT,
    "expiresAt" TIMESTAMP(3),
    "readingRoomOnly" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TemporaryReaderProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Publication" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "literatureType" "LiteratureType" NOT NULL,
    "publishYear" INTEGER,
    "isbn" TEXT,
    "catalogCode" TEXT,
    "publisher" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Author" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,

    CONSTRAINT "Author_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicationAuthor" (
    "publicationId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,

    CONSTRAINT "PublicationAuthor_pkey" PRIMARY KEY ("publicationId","authorId")
);

-- CreateTable
CREATE TABLE "ItemCopy" (
    "id" TEXT NOT NULL,
    "publicationId" TEXT NOT NULL,
    "inventoryNumber" TEXT NOT NULL,
    "status" "ItemCopyStatus" NOT NULL DEFAULT 'AVAILABLE',
    "libraryPointId" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "price" DOUBLE PRECISION NOT NULL,
    "isInterlibrary" BOOLEAN NOT NULL DEFAULT false,
    "lostAt" TIMESTAMP(3),
    "writtenOffAt" TIMESTAMP(3),

    CONSTRAINT "ItemCopy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReaderRegistration" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "libraryPointId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reRegisteredAt" TIMESTAMP(3),

    CONSTRAINT "ReaderRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Loan" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "itemCopyId" TEXT NOT NULL,
    "libraryPointId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "returnedAt" TIMESTAMP(3),
    "status" "LoanStatus" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "Loan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fine" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "loanId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "FineStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "Fine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Suspension" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Suspension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensationCase" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "loanId" TEXT,
    "itemCopyId" TEXT,
    "replacementPublicationId" TEXT,
    "type" "CompensationType" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "CompensationCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterlibraryOrder" (
    "id" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "libraryPointId" TEXT,
    "publicationId" TEXT,
    "requestedTitle" TEXT NOT NULL,
    "requestedAuthor" TEXT,
    "status" "InterlibraryOrderStatus" NOT NULL DEFAULT 'CREATED',
    "orderedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "note" TEXT,

    CONSTRAINT "InterlibraryOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoanPolicy" (
    "id" TEXT NOT NULL,
    "category" "ReaderCategory" NOT NULL,
    "libraryPointType" "LibraryPointType" NOT NULL,
    "literatureType" "LiteratureType" NOT NULL,
    "libraryPointId" TEXT,
    "maxItems" INTEGER,
    "loanDays" INTEGER,
    "isInterlibraryAllowed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LoanPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_name_key" ON "Faculty"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Department_facultyId_name_key" ON "Department"("facultyId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "StudyGroup_facultyId_name_key" ON "StudyGroup"("facultyId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryPoint_name_key" ON "LibraryPoint"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Reader_libraryCardNumber_key" ON "Reader"("libraryCardNumber");

-- CreateIndex
CREATE INDEX "Reader_category_idx" ON "Reader"("category");

-- CreateIndex
CREATE INDEX "Reader_lastName_idx" ON "Reader"("lastName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_readerId_key" ON "StudentProfile"("readerId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherProfile_readerId_key" ON "TeacherProfile"("readerId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffProfile_readerId_key" ON "StaffProfile"("readerId");

-- CreateIndex
CREATE UNIQUE INDEX "TemporaryReaderProfile_readerId_key" ON "TemporaryReaderProfile"("readerId");

-- CreateIndex
CREATE UNIQUE INDEX "Publication_isbn_key" ON "Publication"("isbn");

-- CreateIndex
CREATE UNIQUE INDEX "Publication_catalogCode_key" ON "Publication"("catalogCode");

-- CreateIndex
CREATE INDEX "Publication_title_idx" ON "Publication"("title");

-- CreateIndex
CREATE INDEX "Author_fullName_idx" ON "Author"("fullName");

-- CreateIndex
CREATE UNIQUE INDEX "ItemCopy_inventoryNumber_key" ON "ItemCopy"("inventoryNumber");

-- CreateIndex
CREATE INDEX "ItemCopy_status_idx" ON "ItemCopy"("status");

-- CreateIndex
CREATE INDEX "ItemCopy_libraryPointId_idx" ON "ItemCopy"("libraryPointId");

-- CreateIndex
CREATE UNIQUE INDEX "ReaderRegistration_readerId_libraryPointId_year_key" ON "ReaderRegistration"("readerId", "libraryPointId", "year");

-- CreateIndex
CREATE INDEX "Loan_readerId_status_idx" ON "Loan"("readerId", "status");

-- CreateIndex
CREATE INDEX "Loan_itemCopyId_status_idx" ON "Loan"("itemCopyId", "status");

-- CreateIndex
CREATE INDEX "Loan_dueAt_idx" ON "Loan"("dueAt");

-- CreateIndex
CREATE INDEX "Fine_status_idx" ON "Fine"("status");

-- CreateIndex
CREATE INDEX "Suspension_readerId_startDate_endDate_idx" ON "Suspension"("readerId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "InterlibraryOrder_status_orderedAt_idx" ON "InterlibraryOrder"("status", "orderedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LoanPolicy_category_libraryPointType_literatureType_library_key" ON "LoanPolicy"("category", "libraryPointType", "literatureType", "libraryPointId");

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyGroup" ADD CONSTRAINT "StudyGroup_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "StudyGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherProfile" ADD CONSTRAINT "TeacherProfile_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherProfile" ADD CONSTRAINT "TeacherProfile_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffProfile" ADD CONSTRAINT "StaffProfile_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffProfile" ADD CONSTRAINT "StaffProfile_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemporaryReaderProfile" ADD CONSTRAINT "TemporaryReaderProfile_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationAuthor" ADD CONSTRAINT "PublicationAuthor_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicationAuthor" ADD CONSTRAINT "PublicationAuthor_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Author"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemCopy" ADD CONSTRAINT "ItemCopy_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemCopy" ADD CONSTRAINT "ItemCopy_libraryPointId_fkey" FOREIGN KEY ("libraryPointId") REFERENCES "LibraryPoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReaderRegistration" ADD CONSTRAINT "ReaderRegistration_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReaderRegistration" ADD CONSTRAINT "ReaderRegistration_libraryPointId_fkey" FOREIGN KEY ("libraryPointId") REFERENCES "LibraryPoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_itemCopyId_fkey" FOREIGN KEY ("itemCopyId") REFERENCES "ItemCopy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_libraryPointId_fkey" FOREIGN KEY ("libraryPointId") REFERENCES "LibraryPoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fine" ADD CONSTRAINT "Fine_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fine" ADD CONSTRAINT "Fine_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suspension" ADD CONSTRAINT "Suspension_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensationCase" ADD CONSTRAINT "CompensationCase_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensationCase" ADD CONSTRAINT "CompensationCase_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensationCase" ADD CONSTRAINT "CompensationCase_itemCopyId_fkey" FOREIGN KEY ("itemCopyId") REFERENCES "ItemCopy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensationCase" ADD CONSTRAINT "CompensationCase_replacementPublicationId_fkey" FOREIGN KEY ("replacementPublicationId") REFERENCES "Publication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterlibraryOrder" ADD CONSTRAINT "InterlibraryOrder_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "Reader"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterlibraryOrder" ADD CONSTRAINT "InterlibraryOrder_libraryPointId_fkey" FOREIGN KEY ("libraryPointId") REFERENCES "LibraryPoint"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterlibraryOrder" ADD CONSTRAINT "InterlibraryOrder_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoanPolicy" ADD CONSTRAINT "LoanPolicy_libraryPointId_fkey" FOREIGN KEY ("libraryPointId") REFERENCES "LibraryPoint"("id") ON DELETE SET NULL ON UPDATE CASCADE;
