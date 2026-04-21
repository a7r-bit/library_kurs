import {
  CompensationType,
  FineStatus,
  InterlibraryOrderStatus,
  ItemCopyStatus,
  LibraryPointType,
  LiteratureType,
  LoanStatus,
  ReaderCategory,
  type PrismaClient,
} from '@prisma/client';

const DAY_MS = 86_400_000;
const FACULTIES_COUNT = 4;
const DEPARTMENTS_COUNT = 4;
const GROUPS_COUNT = 4;
const REFERENCE_ITEMS_COUNT = 4;
const TRANSACTION_ITEMS_COUNT = 20;
const READERS_COUNT = 36;

function daysAgo(days: number) {
  return new Date(Date.now() - days * DAY_MS);
}

function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY_MS);
}

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.compensationCase.deleteMany();
  await prisma.fine.deleteMany();
  await prisma.suspension.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.readerRegistration.deleteMany();
  await prisma.interlibraryOrder.deleteMany();
  await prisma.loanPolicy.deleteMany();
  await prisma.itemCopy.deleteMany();
  await prisma.publicationAuthor.deleteMany();
  await prisma.author.deleteMany();
  await prisma.publication.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.teacherProfile.deleteMany();
  await prisma.staffProfile.deleteMany();
  await prisma.temporaryReaderProfile.deleteMany();
  await prisma.reader.deleteMany();
  await prisma.studyGroup.deleteMany();
  await prisma.department.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.libraryPoint.deleteMany();
}

export async function seedDatabase(prisma: PrismaClient) {
  await resetDatabase(prisma);

  const facultyNames = [
    'Факультет информационных технологий',
    'Факультет энергетического строительства',
    'Механико-технологический факультет',
    'Факультет транспортных коммуникаций',
    'Архитектурный факультет',
    'Строительный факультет',
    'Приборостроительный факультет',
    'Радиотехнический факультет',
    'Экономический факультет',
    'Гуманитарный факультет',
    'Факультет инженерной экологии',
    'Факультет робототехники',
    'Факультет материаловедения',
    'Факультет промышленной безопасности',
    'Факультет повышения квалификации',
    'Факультет машиностроения',
    'Факультет геодезии',
    'Факультет телекоммуникаций',
    'Факультет прикладной математики',
    'Факультет управления проектами',
    'Факультет биоинженерии',
    'Факультет транспортного машиностроения',
    'Факультет цифрового моделирования',
    'Факультет строительной механики',
  ];

  const departmentNames = [
    'Кафедра программного обеспечения',
    'Кафедра вычислительных систем',
    'Кафедра автоматизации производств',
    'Кафедра электрических станций',
    'Кафедра строительных конструкций',
    'Кафедра архитектурного проектирования',
    'Кафедра материаловедения',
    'Кафедра радиотехнических устройств',
    'Кафедра цифровой экономики',
    'Кафедра инженерной графики',
    'Кафедра экологии и охраны труда',
    'Кафедра мехатроники',
    'Кафедра транспортных систем',
    'Кафедра промышленной безопасности',
    'Кафедра гуманитарных дисциплин',
    'Кафедра математического моделирования',
    'Кафедра телекоммуникационных сетей',
    'Кафедра механообработки',
    'Кафедра инженерной геодезии',
    'Кафедра строительной физики',
    'Кафедра бизнес-аналитики',
    'Кафедра биомедицинских систем',
    'Кафедра логистики',
    'Кафедра кибербезопасности',
  ];

  const groupNames = [
    'ПОИТ-101',
    'ПОИТ-201',
    'ИСИТ-301',
    'АСУ-102',
    'ЭЭС-202',
    'ПГС-103',
    'АРХ-203',
    'МАТ-104',
    'РТС-204',
    'ЭК-105',
    'ИЭ-205',
    'МТР-106',
    'ТК-206',
    'ПБ-107',
    'ГД-207',
    'ПМИ-108',
    'КБ-208',
    'ЛГ-109',
    'БМС-209',
    'ТМС-110',
    'УП-210',
    'ГЕО-111',
    'ТС-211',
    'СФ-112',
  ];

  const libraryPointNames = [
    'Абонемент №1',
    'Читальный зал №1',
    'Абонемент №2',
    'Читальный зал №2',
    'Абонемент технической литературы',
    'Читальный зал периодики',
    'Абонемент гуманитарной литературы',
    'Читальный зал электронных ресурсов',
    'Абонемент научной литературы',
    'Читальный зал дипломного проектирования',
    'Абонемент иностранных изданий',
    'Читальный зал диссертаций',
    'Абонемент учебной литературы',
    'Читальный зал редкой книги',
    'Абонемент вечернего отделения',
    'Абонемент первокурсника',
    'Читальный зал мультимедиа',
    'Абонемент магистратуры',
    'Читальный зал стандартов',
    'Абонемент научных журналов',
    'Читальный зал проектной документации',
    'Абонемент заочного отделения',
    'Читальный зал справочной литературы',
    'Абонемент межфакультетский',
  ];

  const readerTemplates = [
    {
      category: ReaderCategory.STUDENT,
      firstName: 'Иван',
      lastName: 'Иванов',
      middleName: 'Сергеевич',
    },
    {
      category: ReaderCategory.TEACHER,
      firstName: 'Елена',
      lastName: 'Смирнова',
      middleName: 'Андреевна',
    },
    {
      category: ReaderCategory.STAFF,
      firstName: 'Сергей',
      lastName: 'Орлов',
      middleName: 'Петрович',
    },
    {
      category: ReaderCategory.APPLICANT,
      firstName: 'Ольга',
      lastName: 'Павлова',
      middleName: 'Николаевна',
    },
  ];

  const authorNames = [
    'Кормен Томас',
    'Дата Кристофер',
    'Тьюринг Алан',
    'Кнут Дональд',
    'Таненбаум Эндрю',
    'Седжвик Роберт',
    'Норвиг Питер',
    'Хокинг Стивен',
    'Ландау Лев',
    'Колмогоров Андрей',
    'Понтрягин Лев',
    'Новиков Сергей',
    'Глушков Виктор',
    'Капица Пётр',
    'Фейнман Ричард',
    'Вирт Никлаус',
    'Дейкстра Эдсгер',
    'Шеннон Клод',
    'Бэкус Джон',
    'Перельман Григорий',
    'Марков Андрей',
    'Выготский Лев',
    'Коши Огюстен',
    'Больцман Людвиг',
  ];

  const publicationTitles = [
    'Алгоритмы: построение и анализ',
    'Архитектура вычислительных систем',
    'Базы данных: проектирование и использование',
    'Дискретная математика для инженеров',
    'Операционные системы и сети',
    'Машинное обучение: практический курс',
    'Теория автоматического управления',
    'Электротехника и электроника',
    'Сопротивление материалов',
    'Архитектурное проектирование зданий',
    'Инженерная экология',
    'Робототехнические комплексы',
    'Цифровая экономика',
    'Промышленная безопасность',
    'Современные научные исследования',
    'Надежность технических систем',
    'Инженерная геодезия',
    'Теория вероятностей в задачах инженера',
    'Введение в кибербезопасность',
    'Логистика производственных процессов',
    'Управление проектами в ИТ',
    'Высшая математика для технических вузов',
    'Телекоммуникационные сети и протоколы',
    'Биомедицинские приборы и системы',
  ];

  const publishers = [
    'Высшая школа',
    'Технопринт',
    'БГУИР Издательство',
    'Белорусская наука',
    'Университетская книга',
  ];

  const faculties: Array<{ id: string; name: string }> = [];
  for (let i = 1; i <= FACULTIES_COUNT; i++) {
    faculties.push(
      await prisma.faculty.create({
        data: { name: facultyNames[(i - 1) % facultyNames.length] },
      }),
    );
  }

  const departments: Array<{ id: string; name: string; facultyId: string }> =
    [];
  for (let i = 1; i <= DEPARTMENTS_COUNT; i++) {
    departments.push(
      await prisma.department.create({
        data: {
          name: `${departmentNames[(i - 1) % departmentNames.length]} #${i}`,
          facultyId: faculties[(i - 1) % faculties.length].id,
        },
      }),
    );
  }

  const groups: Array<{
    id: string;
    name: string;
    facultyId: string;
    courseNumber: number;
  }> = [];
  for (let i = 1; i <= GROUPS_COUNT; i++) {
    groups.push(
      await prisma.studyGroup.create({
        data: {
          name: `${groupNames[(i - 1) % groupNames.length]}-${Math.ceil(i / groupNames.length)}`,
          facultyId: faculties[(i - 1) % faculties.length].id,
          courseNumber: ((i - 1) % 5) + 1,
        },
      }),
    );
  }

  const libraryPoints: Array<{
    id: string;
    name: string;
    type: LibraryPointType;
  }> = [];
  for (let i = 1; i <= REFERENCE_ITEMS_COUNT; i++) {
    libraryPoints.push(
      await prisma.libraryPoint.create({
        data: {
          name: `${libraryPointNames[(i - 1) % libraryPointNames.length]} #${i}`,
          type:
            i % 2 === 0
              ? LibraryPointType.READING_ROOM
              : LibraryPointType.SUBSCRIPTION,
        },
      }),
    );
  }

  const readers: Array<{
    id: string;
    libraryCardNumber: string;
    category: ReaderCategory;
  }> = [];
  for (let i = 1; i <= READERS_COUNT; i++) {
    const tpl = readerTemplates[(i - 1) % readerTemplates.length];
    readers.push(
      await prisma.reader.create({
        data: {
          libraryCardNumber: `R-${(1000 + i).toString()}`,
          category: tpl.category,
          firstName: `${tpl.firstName}-${i}`,
          lastName: tpl.lastName,
          middleName: tpl.middleName,
          registeredAt: daysAgo(5 * i),
          isActive: i % 7 !== 0,
          leftAt: i % 7 === 0 ? daysAgo(1) : null,
          ...(tpl.category === ReaderCategory.STUDENT
            ? {
                studentProfile: {
                  create: { groupId: groups[(i - 1) % groups.length].id },
                },
              }
            : {}),
          ...(tpl.category === ReaderCategory.TEACHER
            ? {
                teacherProfile: {
                  create: {
                    departmentId: departments[(i - 1) % departments.length].id,
                    academicDegree: 'кандидат технических наук',
                    academicRank: 'доцент',
                  },
                },
              }
            : {}),
          ...(tpl.category === ReaderCategory.STAFF
            ? {
                staffProfile: {
                  create: {
                    departmentId: departments[(i - 1) % departments.length].id,
                    position: 'лаборант кафедры',
                  },
                },
              }
            : {}),
          ...(tpl.category === ReaderCategory.APPLICANT
            ? {
                temporaryProfile: {
                  create: {
                    organization: 'Подготовительные курсы БНТУ',
                    expiresAt: daysFromNow(20 + i),
                    readingRoomOnly: true,
                  },
                },
              }
            : {}),
        },
      }),
    );
  }

  await prisma.readerRegistration.createMany({
    data: readers.map((reader, i) => ({
      readerId: reader.id,
      libraryPointId: libraryPoints[i % libraryPoints.length].id,
      year: new Date().getFullYear(),
      isActive: i % 7 !== 0,
      reRegisteredAt: i % 5 === 0 ? daysAgo(i) : null,
    })),
  });

  const authors: Array<{ id: string; fullName: string }> = [];
  for (let i = 1; i <= REFERENCE_ITEMS_COUNT; i++) {
    authors.push(
      await prisma.author.create({
        data: { fullName: `${authorNames[(i - 1) % authorNames.length]} ${i}` },
      }),
    );
  }

  const literatureTypes = Object.values(LiteratureType);
  const publications: Array<{ id: string; title: string }> = [];
  for (let i = 1; i <= REFERENCE_ITEMS_COUNT; i++) {
    publications.push(
      await prisma.publication.create({
        data: {
          title: `${publicationTitles[(i - 1) % publicationTitles.length]} (${i})`,
          literatureType: literatureTypes[(i - 1) % literatureTypes.length],
          publishYear: 2008 + i,
          isbn: `978-1-000-${i.toString().padStart(5, '0')}`,
          catalogCode: `CAT-${i.toString().padStart(3, '0')}`,
          publisher: publishers[(i - 1) % publishers.length],
        },
      }),
    );
  }

  await prisma.publicationAuthor.createMany({
    data: publications.map((publication, i) => ({
      publicationId: publication.id,
      authorId: authors[i % authors.length].id,
    })),
  });

  const copyStatuses = Object.values(ItemCopyStatus);
  const itemCopies: Array<{
    id: string;
    inventoryNumber: string;
    status: ItemCopyStatus;
  }> = [];
  for (let i = 1; i <= TRANSACTION_ITEMS_COUNT; i++) {
    const status = copyStatuses[(i - 1) % copyStatuses.length];
    itemCopies.push(
      await prisma.itemCopy.create({
        data: {
          publicationId: publications[(i - 1) % publications.length].id,
          inventoryNumber: `INV-${i.toString().padStart(4, '0')}`,
          status,
          libraryPointId: libraryPoints[(i - 1) % libraryPoints.length].id,
          receivedAt: daysAgo(10 * i),
          price: 50 + i * 7,
          lostAt: status === ItemCopyStatus.LOST ? daysAgo(2 * i) : null,
          writtenOffAt:
            status === ItemCopyStatus.WRITTEN_OFF ? daysAgo(i) : null,
        },
      }),
    );
  }

  const loans: Array<{ id: string; status: LoanStatus }> = [];
  for (let i = 1; i <= TRANSACTION_ITEMS_COUNT; i++) {
    const status =
      i % 5 === 0
        ? LoanStatus.RETURNED
        : i % 3 === 0
          ? LoanStatus.OVERDUE
          : LoanStatus.ACTIVE;
    loans.push(
      await prisma.loan.create({
        data: {
          readerId: readers[(i - 1) % readers.length].id,
          itemCopyId: itemCopies[(i - 1) % itemCopies.length].id,
          libraryPointId: libraryPoints[(i - 1) % libraryPoints.length].id,
          issuedAt: daysAgo(3 * i),
          dueAt:
            status === LoanStatus.RETURNED
              ? daysAgo(i)
              : daysFromNow(10 - (i % 7)),
          returnedAt: status === LoanStatus.RETURNED ? daysAgo(i - 1) : null,
          status,
        },
      }),
    );
  }

  await prisma.fine.createMany({
    data: Array.from({ length: TRANSACTION_ITEMS_COUNT }, (_, i) => ({
      readerId: readers[i % readers.length].id,
      loanId: loans[i % loans.length].id,
      amount: 10 + i * 5,
      reason: `Просрочка возврата экземпляра на ${i + 2} дн.`,
      status: [FineStatus.PENDING, FineStatus.PAID, FineStatus.OVERDUE][i % 3],
      paidAt: i % 3 === 1 ? daysAgo(i) : null,
    })),
  });

  await prisma.suspension.createMany({
    data: Array.from({ length: TRANSACTION_ITEMS_COUNT }, (_, i) => ({
      readerId: readers[i % readers.length].id,
      reason: `Систематическое нарушение сроков возврата (${i + 1})`,
      startDate: daysAgo(20 + i),
      endDate: daysFromNow(5 + i),
    })),
  });

  await prisma.compensationCase.createMany({
    data: Array.from({ length: TRANSACTION_ITEMS_COUNT }, (_, i) => ({
      readerId: readers[i % readers.length].id,
      loanId: loans[i % loans.length].id,
      itemCopyId: itemCopies[i % itemCopies.length].id,
      replacementPublicationId: publications[(i + 1) % publications.length].id,
      type: i % 2 === 0 ? CompensationType.LOST : CompensationType.DAMAGED,
      amount: 100 + i * 30,
      note: `Компенсация за утерю/повреждение экземпляра №${i + 1}`,
      createdAt: daysAgo(15 + i),
      resolvedAt: i % 4 === 0 ? daysAgo(i) : null,
    })),
  });

  const orderStatuses = Object.values(InterlibraryOrderStatus);
  await prisma.interlibraryOrder.createMany({
    data: Array.from({ length: TRANSACTION_ITEMS_COUNT }, (_, i) => ({
      readerId: readers[i % readers.length].id,
      libraryPointId: libraryPoints[i % libraryPoints.length].id,
      publicationId: publications[i % publications.length].id,
      requestedTitle: publications[i % publications.length].title,
      requestedAuthor: authors[i % authors.length].fullName,
      status: orderStatuses[i % orderStatuses.length],
      orderedAt: daysAgo(25 + i),
      receivedAt: i % 3 === 0 ? daysAgo(i + 1) : null,
      closedAt: i % 5 === 0 ? daysAgo(i) : null,
      note: `Запрос МБА №${i + 1}`,
    })),
  });

  const categories = [
    ReaderCategory.STUDENT,
    ReaderCategory.TEACHER,
    ReaderCategory.STAFF,
  ];
  await prisma.loanPolicy.createMany({
    data: Array.from({ length: REFERENCE_ITEMS_COUNT }, (_, i) => ({
      category: categories[i % categories.length],
      libraryPointType:
        i % 2 === 0
          ? LibraryPointType.SUBSCRIPTION
          : LibraryPointType.READING_ROOM,
      literatureType: literatureTypes[i % literatureTypes.length],
      libraryPointId: libraryPoints[i % libraryPoints.length].id,
      maxItems: i % 2 === 0 ? 3 + (i % 4) : null,
      loanDays: i % 2 === 0 ? 7 + i : null,
      isInterlibraryAllowed: i % 2 === 0,
    })),
  });

  return {
    faculties,
    departments,
    groups,
    libraryPoints,
    readers,
    authors,
    publications,
    itemCopies,
    loans,
  };
}
