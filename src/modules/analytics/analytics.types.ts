import {
  ReaderCategory,
  type FineStatus,
  type ItemCopyStatus,
  type LoanStatus,
} from '@prisma/client';

export type TimeRangePreset = 'month' | 'semester' | 'year';

export interface CommonAnalyticsFilters {
  libraryPointId?: string;
  facultyId?: string;
  departmentId?: string;
  groupId?: string;
  courseNumber?: number;
  category?: ReaderCategory;
}

export interface TimeRangeFilters {
  preset?: TimeRangePreset;
  startDate?: string;
  endDate?: string;
}

export interface ReadersQuery extends CommonAnalyticsFilters {
  includeInactive?: boolean;
}

export interface DebtorsQuery extends CommonAnalyticsFilters {
  minOverdueDays?: number;
}

export interface PopularBooksQuery {
  libraryPointId?: string;
  facultyId?: string;
  limit?: number;
}

export interface BookArrivalsLossesQuery extends TimeRangeFilters {
  libraryPointId?: string;
  authorId?: string;
  publishYear?: number;
  receivedYear?: number;
}

export interface InterlibraryOrdersQuery extends TimeRangeFilters {}

export interface BookCopiesQuery {
  publicationId?: string;
  title?: string;
  libraryPointId?: string;
}

export interface SuspendedReadersQuery extends CommonAnalyticsFilters {
  minDurationDays?: number;
}

export interface ReaderMovementsQuery extends CommonAnalyticsFilters, TimeRangeFilters {}

export interface ReaderBooksQuery extends TimeRangeFilters {}

export interface BookAvailabilityQuery {
  publicationId?: string;
  title?: string;
}

export interface CountResponse<T> {
  items: T[];
  total: number;
}

export interface ReaderView {
  id: string;
  libraryCardNumber: string;
  fullName: string;
  category: ReaderCategory;
  faculty?: string;
  department?: string;
  group?: string;
  courseNumber?: number;
}

export interface DebtorView extends ReaderView {
  overdueLoanCount: number;
  maxOverdueDays: number;
  totalFineAmount: number;
}

export interface PopularBookView {
  publicationId: string;
  title: string;
  orderCount: number;
}

export interface BookLifecycleView {
  publicationId: string;
  title: string;
  inventoryNumber: string;
  libraryPointId: string;
  libraryPointName: string;
  publishYear: number | null;
  eventDate: Date;
  authorNames: string[];
}

export interface LibraryPointExtreme {
  libraryPointId: string;
  name: string;
  value: number;
}

export interface LibraryPointExtremesView {
  readers: {
    max: LibraryPointExtreme | null;
    min: LibraryPointExtreme | null;
  };
  debtors: {
    max: LibraryPointExtreme | null;
    min: LibraryPointExtreme | null;
  };
  debtAmount: {
    max: LibraryPointExtreme | null;
    min: LibraryPointExtreme | null;
  };
}

export interface InterlibraryOrderView {
  id: string;
  readerId: string;
  readerName: string;
  title: string;
  requestedAuthor?: string | null;
  status: string;
  orderedAt: Date;
}

export interface BookCopiesView {
  publicationId: string;
  title: string;
  libraryPointId?: string;
  libraryPointName?: string;
  totalCopies: number;
  availableCopies: number;
}

export interface SuspendedReaderView extends ReaderView {
  suspensionId: string;
  reason: string;
  startDate: Date;
  endDate: Date;
  durationDays: number;
}

export interface ReaderMovementView extends ReaderView {
  date: Date;
}

export interface ReaderBooksView {
  readerId: string;
  readerName: string;
  loanedBooks: CountResponse<{
    loanId: string;
    publicationId: string;
    title: string;
    issuedAt: Date;
    dueAt: Date;
    status: LoanStatus;
  }>;
  interlibraryOrders: CountResponse<{
    id: string;
    title: string;
    status: string;
    orderedAt: Date;
  }>;
  onHands: CountResponse<{
    loanId: string;
    publicationId: string;
    title: string;
    dueAt: Date;
    status: LoanStatus;
  }>;
}

export interface BookAvailabilityView {
  publicationId: string;
  title: string;
  subscriptions: Array<{
    libraryPointId: string;
    libraryPointName: string;
    availableCopies: number;
  }>;
  totalAvailable: number;
}

export interface BookHolderView {
  publicationId: string;
  title: string;
  holders: Array<{
    readerId: string;
    readerName: string;
    libraryCardNumber: string;
    loanId: string;
    dueAt: Date;
  }>;
  total: number;
  earliestDueReader: {
    readerId: string;
    readerName: string;
    loanId: string;
    dueAt: Date;
  } | null;
}

export interface ReaderLookup {
  id: string;
  libraryCardNumber: string;
  category: ReaderCategory;
  firstName: string;
  lastName: string;
  middleName: string | null;
  isActive: boolean;
  registeredAt: Date;
  leftAt: Date | null;
  studentProfile: {
    group: {
      id: string;
      name: string;
      courseNumber: number;
      faculty: {
        id: string;
        name: string;
      };
    };
  } | null;
  teacherProfile: {
    department: {
      id: string;
      name: string;
      faculty: {
        id: string;
        name: string;
      };
    };
  } | null;
  staffProfile: {
    department: {
      id: string;
      name: string;
      faculty: {
        id: string;
        name: string;
      };
    };
  } | null;
  temporaryProfile: {
    organization: string | null;
    expiresAt: Date | null;
    readingRoomOnly: boolean;
  } | null;
}

export interface LoanLookup {
  id: string;
  dueAt: Date;
  issuedAt: Date;
  returnedAt: Date | null;
  status: LoanStatus;
  readerId: string;
  reader: ReaderLookup;
  libraryPointId: string;
  libraryPoint: {
    id: string;
    name: string;
    type: string;
  };
  itemCopy: {
    id: string;
    inventoryNumber: string;
    status: ItemCopyStatus;
    publication: {
      id: string;
      title: string;
      publishYear: number | null;
      publicationAuthors: Array<{
        author: {
          id: string;
          fullName: string;
        };
      }>;
    };
  };
  fines: Array<{
    id: string;
    amount: number;
    status: FineStatus;
  }>;
}
