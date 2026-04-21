import type { AnalyticsConfig, FieldConfig, ResourceConfig } from './types';

const readerCategories = [
  'STUDENT',
  'TEACHER',
  'ASPIRANT',
  'ASSISTANT',
  'STAFF',
  'PREPARATORY',
  'FPK',
  'INTERN',
  'APPLICANT',
];

const libraryPointTypes = ['SUBSCRIPTION', 'READING_ROOM'];
const literatureTypes = [
  'BOOK',
  'ARTICLE',
  'MAGAZINE',
  'NEWSPAPER',
  'REPORT',
  'OTHER',
];
const loanStatuses = ['ACTIVE', 'RETURNED', 'OVERDUE', 'LOST', 'DAMAGED'];
const itemCopyStatuses = [
  'AVAILABLE',
  'LOANED',
  'IN_READING_ROOM',
  'LOST',
  'DAMAGED',
  'WRITTEN_OFF',
  'RESERVED',
];
const fineStatuses = ['PENDING', 'PAID', 'CANCELLED', 'OVERDUE'];
const interlibraryStatuses = [
  'CREATED',
  'APPROVED',
  'REJECTED',
  'IN_PROGRESS',
  'RECEIVED',
  'CLOSED',
  'CANCELLED',
];
const compensationTypes = ['LOST', 'DAMAGED'];

const toOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

const commonReaderFilterFields: FieldConfig[] = [
  {
    name: 'libraryPointId',
    label: 'Пункт выдачи',
    type: 'select',
    optionsKey: 'libraryPoints',
  },
  {
    name: 'facultyId',
    label: 'Факультет',
    type: 'select',
    optionsKey: 'faculties',
  },
  {
    name: 'departmentId',
    label: 'Кафедра',
    type: 'select',
    optionsKey: 'departments',
  },
  {
    name: 'groupId',
    label: 'Группа',
    type: 'select',
    optionsKey: 'studyGroups',
  },
  { name: 'courseNumber', label: 'Курс', type: 'number' },
  {
    name: 'category',
    label: 'Категория',
    type: 'select',
    options: toOptions(readerCategories),
  },
];

const timeRangeFields: FieldConfig[] = [
  {
    name: 'preset',
    label: 'Период',
    type: 'select',
    options: toOptions(['month', 'semester', 'year']),
  },
  { name: 'startDate', label: 'Дата начала', type: 'date' },
  { name: 'endDate', label: 'Дата конца', type: 'date' },
];

export const resourceConfigs: ResourceConfig[] = [
  {
    id: 'faculties',
    title: 'Факультеты',
    endpoint: '/faculties',
    columns: [{ key: 'name', label: 'Название' }],
    fields: [{ name: 'name', label: 'Название', type: 'text', required: true }],
  },
  {
    id: 'departments',
    title: 'Кафедры',
    endpoint: '/departments',
    columns: [
      { key: 'name', label: 'Название' },
      { key: 'faculty.name', label: 'Факультет' },
    ],
    fields: [
      { name: 'name', label: 'Название', type: 'text', required: true },
      {
        name: 'facultyId',
        label: 'Факультет',
        type: 'select',
        optionsKey: 'faculties',
        required: true,
      },
    ],
  },
  {
    id: 'study-groups',
    title: 'Учебные группы',
    endpoint: '/study-groups',
    columns: [
      { key: 'name', label: 'Группа' },
      { key: 'courseNumber', label: 'Курс' },
      { key: 'faculty.name', label: 'Факультет' },
    ],
    fields: [
      { name: 'name', label: 'Группа', type: 'text', required: true },
      {
        name: 'facultyId',
        label: 'Факультет',
        type: 'select',
        optionsKey: 'faculties',
        required: true,
      },
      { name: 'courseNumber', label: 'Курс', type: 'number', required: true },
    ],
  },
  {
    id: 'library-points',
    title: 'Пункты выдачи',
    endpoint: '/library-points',
    columns: [
      { key: 'name', label: 'Название' },
      { key: 'type', label: 'Тип' },
    ],
    fields: [
      { name: 'name', label: 'Название', type: 'text', required: true },
      {
        name: 'type',
        label: 'Тип',
        type: 'select',
        options: toOptions(libraryPointTypes),
        required: true,
      },
    ],
  },
  {
    id: 'authors',
    title: 'Авторы',
    endpoint: '/authors',
    columns: [{ key: 'fullName', label: 'ФИО автора' }],
    fields: [
      { name: 'fullName', label: 'ФИО автора', type: 'text', required: true },
    ],
  },
  {
    id: 'readers',
    title: 'Читатели',
    endpoint: '/readers',
    columns: [
      { key: 'libraryCardNumber', label: 'Билет' },
      { key: 'lastName', label: 'Фамилия' },
      { key: 'firstName', label: 'Имя' },
      { key: 'category', label: 'Категория' },
      { key: 'isActive', label: 'Активен' },
    ],
    fields: [
      {
        name: 'libraryCardNumber',
        label: 'Номер билета',
        type: 'text',
        required: true,
      },
      {
        name: 'category',
        label: 'Категория',
        type: 'select',
        options: toOptions(readerCategories),
        required: true,
      },
      { name: 'firstName', label: 'Имя', type: 'text', required: true },
      { name: 'lastName', label: 'Фамилия', type: 'text', required: true },
      { name: 'middleName', label: 'Отчество', type: 'text' },
      { name: 'isActive', label: 'Активен', type: 'checkbox' },
      { name: 'registeredAt', label: 'Дата регистрации', type: 'date' },
      { name: 'leftAt', label: 'Дата выбытия', type: 'date' },
      {
        name: 'studentProfile.groupId',
        label: 'Группа',
        type: 'select',
        optionsKey: 'studyGroups',
        visibleWhen: (state) => state.category === 'STUDENT',
      },
      {
        name: 'teacherProfile.departmentId',
        label: 'Кафедра',
        type: 'select',
        optionsKey: 'departments',
        visibleWhen: (state) =>
          ['TEACHER', 'ASPIRANT', 'ASSISTANT'].includes(
            String(state.category ?? ''),
          ),
      },
      {
        name: 'teacherProfile.academicDegree',
        label: 'Учёная степень',
        type: 'text',
        visibleWhen: (state) =>
          ['TEACHER', 'ASPIRANT', 'ASSISTANT'].includes(
            String(state.category ?? ''),
          ),
      },
      {
        name: 'teacherProfile.academicRank',
        label: 'Учёное звание',
        type: 'text',
        visibleWhen: (state) =>
          ['TEACHER', 'ASPIRANT', 'ASSISTANT'].includes(
            String(state.category ?? ''),
          ),
      },
      {
        name: 'staffProfile.departmentId',
        label: 'Подразделение',
        type: 'select',
        optionsKey: 'departments',
        visibleWhen: (state) => state.category === 'STAFF',
      },
      {
        name: 'staffProfile.position',
        label: 'Должность',
        type: 'text',
        visibleWhen: (state) => state.category === 'STAFF',
      },
      {
        name: 'temporaryProfile.organization',
        label: 'Организация',
        type: 'text',
        visibleWhen: (state) =>
          ['PREPARATORY', 'FPK', 'INTERN', 'APPLICANT'].includes(
            String(state.category ?? ''),
          ),
      },
      {
        name: 'temporaryProfile.expiresAt',
        label: 'Истекает',
        type: 'date',
        visibleWhen: (state) =>
          ['PREPARATORY', 'FPK', 'INTERN', 'APPLICANT'].includes(
            String(state.category ?? ''),
          ),
      },
      {
        name: 'temporaryProfile.readingRoomOnly',
        label: 'Только читальный зал',
        type: 'checkbox',
        visibleWhen: (state) =>
          ['PREPARATORY', 'FPK', 'INTERN', 'APPLICANT'].includes(
            String(state.category ?? ''),
          ),
      },
    ],
    toFormState: (item) => ({
      libraryCardNumber: item.libraryCardNumber,
      category: item.category,
      firstName: item.firstName,
      lastName: item.lastName,
      middleName: item.middleName ?? '',
      isActive: item.isActive,
      registeredAt: item.registeredAt,
      leftAt: item.leftAt,
      studentProfile: {
        groupId: item.studentProfile?.group?.id ?? '',
      },
      teacherProfile: {
        departmentId: item.teacherProfile?.department?.id ?? '',
        academicDegree: item.teacherProfile?.academicDegree ?? '',
        academicRank: item.teacherProfile?.academicRank ?? '',
      },
      staffProfile: {
        departmentId: item.staffProfile?.department?.id ?? '',
        position: item.staffProfile?.position ?? '',
      },
      temporaryProfile: {
        organization: item.temporaryProfile?.organization ?? '',
        expiresAt: item.temporaryProfile?.expiresAt ?? '',
        readingRoomOnly: item.temporaryProfile?.readingRoomOnly ?? false,
      },
    }),
  },
  {
    id: 'publications',
    title: 'Издания',
    endpoint: '/publications',
    columns: [
      { key: 'title', label: 'Название' },
      { key: 'literatureType', label: 'Тип' },
      { key: 'publishYear', label: 'Год' },
    ],
    fields: [
      { name: 'title', label: 'Название', type: 'text', required: true },
      {
        name: 'literatureType',
        label: 'Тип литературы',
        type: 'select',
        options: toOptions(literatureTypes),
        required: true,
      },
      { name: 'publishYear', label: 'Год издания', type: 'number' },
      { name: 'isbn', label: 'ISBN', type: 'text' },
      { name: 'catalogCode', label: 'Код каталога', type: 'text' },
      { name: 'publisher', label: 'Издатель', type: 'text' },
      {
        name: 'authorIds',
        label: 'Авторы',
        type: 'multiselect',
        optionsKey: 'authors',
        required: true,
      },
    ],
    toFormState: (item) => ({
      title: item.title,
      literatureType: item.literatureType,
      publishYear: item.publishYear ?? '',
      isbn: item.isbn ?? '',
      catalogCode: item.catalogCode ?? '',
      publisher: item.publisher ?? '',
      authorIds:
        item.publicationAuthors?.map(
          (entry: { authorId: string }) => entry.authorId,
        ) ?? [],
    }),
  },
  {
    id: 'item-copies',
    title: 'Экземпляры',
    endpoint: '/item-copies',
    columns: [
      { key: 'inventoryNumber', label: 'Инв. номер' },
      { key: 'publication.title', label: 'Издание' },
      { key: 'status', label: 'Статус' },
      { key: 'libraryPoint.name', label: 'Пункт выдачи' },
    ],
    fields: [
      {
        name: 'publicationId',
        label: 'Издание',
        type: 'select',
        optionsKey: 'publications',
        required: true,
      },
      {
        name: 'inventoryNumber',
        label: 'Инвентарный номер',
        type: 'text',
        required: true,
      },
      {
        name: 'status',
        label: 'Статус',
        type: 'select',
        options: toOptions(itemCopyStatuses),
      },
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
        required: true,
      },
      { name: 'receivedAt', label: 'Дата поступления', type: 'date' },
      { name: 'price', label: 'Цена', type: 'number', required: true },
      { name: 'isInterlibrary', label: 'МБА экземпляр', type: 'checkbox' },
      { name: 'lostAt', label: 'Дата утери', type: 'date' },
      { name: 'writtenOffAt', label: 'Дата списания', type: 'date' },
    ],
  },
  {
    id: 'reader-registrations',
    title: 'Регистрации читателей',
    endpoint: '/reader-registrations',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'libraryPoint.name', label: 'Пункт выдачи' },
      { key: 'year', label: 'Год' },
      { key: 'isActive', label: 'Активна' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
        required: true,
      },
      { name: 'year', label: 'Год', type: 'number', required: true },
      { name: 'isActive', label: 'Активна', type: 'checkbox' },
      { name: 'registeredAt', label: 'Дата регистрации', type: 'date' },
      { name: 'reRegisteredAt', label: 'Дата перерегистрации', type: 'date' },
    ],
  },
  {
    id: 'loan-policies',
    title: 'Правила выдачи',
    endpoint: '/loan-policies',
    columns: [
      { key: 'category', label: 'Категория' },
      { key: 'libraryPointType', label: 'Тип пункта' },
      { key: 'literatureType', label: 'Тип литературы' },
    ],
    fields: [
      {
        name: 'category',
        label: 'Категория',
        type: 'select',
        options: toOptions(readerCategories),
        required: true,
      },
      {
        name: 'libraryPointType',
        label: 'Тип пункта',
        type: 'select',
        options: toOptions(libraryPointTypes),
        required: true,
      },
      {
        name: 'literatureType',
        label: 'Тип литературы',
        type: 'select',
        options: toOptions(literatureTypes),
        required: true,
      },
      {
        name: 'libraryPointId',
        label: 'Конкретный пункт',
        type: 'select',
        optionsKey: 'libraryPoints',
      },
      { name: 'maxItems', label: 'Макс. книг', type: 'number' },
      { name: 'loanDays', label: 'Дней выдачи', type: 'number' },
      {
        name: 'isInterlibraryAllowed',
        label: 'Разрешён МБА',
        type: 'checkbox',
      },
    ],
  },
  {
    id: 'loans',
    title: 'Выдачи',
    endpoint: '/loans',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'itemCopy.inventoryNumber', label: 'Экземпляр' },
      { key: 'status', label: 'Статус' },
      { key: 'dueAt', label: 'Сдать до' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      {
        name: 'itemCopyId',
        label: 'Экземпляр',
        type: 'select',
        optionsKey: 'itemCopies',
        required: true,
      },
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
        required: true,
      },
      { name: 'issuedAt', label: 'Дата выдачи', type: 'date' },
      { name: 'dueAt', label: 'Сдать до', type: 'date', required: true },
      { name: 'returnedAt', label: 'Дата возврата', type: 'date' },
      {
        name: 'status',
        label: 'Статус',
        type: 'select',
        options: toOptions(loanStatuses),
      },
    ],
  },
  {
    id: 'fines',
    title: 'Штрафы',
    endpoint: '/fines',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'amount', label: 'Сумма' },
      { key: 'status', label: 'Статус' },
      { key: 'reason', label: 'Причина' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      { name: 'loanId', label: 'Выдача', type: 'select', optionsKey: 'loans' },
      { name: 'amount', label: 'Сумма', type: 'number', required: true },
      { name: 'reason', label: 'Причина', type: 'textarea', required: true },
      {
        name: 'status',
        label: 'Статус',
        type: 'select',
        options: toOptions(fineStatuses),
      },
      { name: 'createdAt', label: 'Создан', type: 'date' },
      { name: 'paidAt', label: 'Оплачен', type: 'date' },
    ],
  },
  {
    id: 'suspensions',
    title: 'Блокировки',
    endpoint: '/suspensions',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'reason', label: 'Причина' },
      { key: 'startDate', label: 'Начало' },
      { key: 'endDate', label: 'Конец' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      { name: 'reason', label: 'Причина', type: 'textarea', required: true },
      { name: 'startDate', label: 'Начало', type: 'date', required: true },
      { name: 'endDate', label: 'Конец', type: 'date', required: true },
    ],
  },
  {
    id: 'compensation-cases',
    title: 'Компенсации',
    endpoint: '/compensation-cases',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'type', label: 'Тип' },
      { key: 'amount', label: 'Сумма' },
      { key: 'createdAt', label: 'Создано' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      { name: 'loanId', label: 'Выдача', type: 'select', optionsKey: 'loans' },
      {
        name: 'itemCopyId',
        label: 'Экземпляр',
        type: 'select',
        optionsKey: 'itemCopies',
      },
      {
        name: 'replacementPublicationId',
        label: 'Замещающее издание',
        type: 'select',
        optionsKey: 'publications',
      },
      {
        name: 'type',
        label: 'Тип',
        type: 'select',
        options: toOptions(compensationTypes),
        required: true,
      },
      { name: 'amount', label: 'Сумма', type: 'number', required: true },
      { name: 'note', label: 'Примечание', type: 'textarea' },
      { name: 'createdAt', label: 'Создано', type: 'date' },
      { name: 'resolvedAt', label: 'Закрыто', type: 'date' },
    ],
  },
  {
    id: 'interlibrary-orders',
    title: 'Заказы МБА',
    endpoint: '/interlibrary-orders',
    columns: [
      { key: 'reader.lastName', label: 'Читатель' },
      { key: 'requestedTitle', label: 'Название' },
      { key: 'status', label: 'Статус' },
      { key: 'orderedAt', label: 'Заказан' },
    ],
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
      },
      {
        name: 'publicationId',
        label: 'Издание',
        type: 'select',
        optionsKey: 'publications',
      },
      {
        name: 'requestedTitle',
        label: 'Название',
        type: 'text',
        required: true,
      },
      { name: 'requestedAuthor', label: 'Автор', type: 'text' },
      {
        name: 'status',
        label: 'Статус',
        type: 'select',
        options: toOptions(interlibraryStatuses),
      },
      { name: 'orderedAt', label: 'Дата заказа', type: 'date' },
      { name: 'receivedAt', label: 'Получено', type: 'date' },
      { name: 'closedAt', label: 'Закрыто', type: 'date' },
      { name: 'note', label: 'Примечание', type: 'textarea' },
    ],
  },
];

export const analyticsConfigs: AnalyticsConfig[] = [
  {
    id: 'analytics-readers',
    title: 'Читатели',
    description: 'Список и общее число читателей по фильтрам.',
    endpoint: '/analytics/readers',
    fields: [
      ...commonReaderFilterFields,
      {
        name: 'includeInactive',
        label: 'Включая неактивных',
        type: 'checkbox',
      },
    ],
  },
  {
    id: 'analytics-debtors',
    title: 'Должники',
    description:
      'Все читатели-задолжники с фильтрацией по подразделениям и категориям.',
    endpoint: '/analytics/debtors',
    fields: [
      ...commonReaderFilterFields,
      {
        name: 'minOverdueDays',
        label: 'Минимум дней просрочки',
        type: 'number',
      },
    ],
  },
  {
    id: 'analytics-popular-books',
    title: 'Популярные книги',
    description: 'Топ самых часто заказываемых книг.',
    endpoint: '/analytics/popular-books',
    fields: [
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
      },
      {
        name: 'facultyId',
        label: 'Факультет',
        type: 'select',
        optionsKey: 'faculties',
      },
      { name: 'limit', label: 'Лимит', type: 'number' },
    ],
  },
  {
    id: 'analytics-arrivals-losses',
    title: 'Поступления и утери',
    description: 'Поступившие и утерянные книги за период.',
    endpoint: '/analytics/book-arrivals-losses',
    fields: [
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
      },
      {
        name: 'authorId',
        label: 'Автор',
        type: 'select',
        optionsKey: 'authors',
      },
      { name: 'publishYear', label: 'Год издания', type: 'number' },
      { name: 'receivedYear', label: 'Год поступления', type: 'number' },
      ...timeRangeFields,
    ],
  },
  {
    id: 'analytics-extremes',
    title: 'Экстремумы по пунктам',
    description:
      'Максимумы и минимумы по читателям, должникам и суммам задолженности.',
    endpoint: '/analytics/library-points/extremes',
    fields: [],
  },
  {
    id: 'analytics-interlibrary',
    title: 'МБА',
    description: 'Заказы межбиблиотечного абонемента за период.',
    endpoint: '/analytics/interlibrary-orders',
    fields: [...timeRangeFields],
  },
  {
    id: 'analytics-book-copies',
    title: 'Количество экземпляров',
    description:
      'Количество экземпляров книги по пункту выдачи или по всей библиотеке.',
    endpoint: '/analytics/book-copies',
    fields: [
      {
        name: 'publicationId',
        label: 'Издание',
        type: 'select',
        optionsKey: 'publications',
      },
      { name: 'title', label: 'Название', type: 'text' },
      {
        name: 'libraryPointId',
        label: 'Пункт выдачи',
        type: 'select',
        optionsKey: 'libraryPoints',
      },
    ],
  },
  {
    id: 'analytics-suspended',
    title: 'Заблокированные читатели',
    description: 'Читатели, лишённые права пользования, с фильтрацией.',
    endpoint: '/analytics/suspended-readers',
    fields: [
      ...commonReaderFilterFields,
      {
        name: 'minDurationDays',
        label: 'Минимум дней блокировки',
        type: 'number',
      },
    ],
  },
  {
    id: 'analytics-reader-movements',
    title: 'Новые и выбывшие читатели',
    description: 'Движение читателей по периодам.',
    endpoint: '/analytics/reader-movements',
    fields: [...commonReaderFilterFields, ...timeRangeFields],
  },
  {
    id: 'analytics-reader-books',
    title: 'Книги конкретного читателя',
    description: 'Заказы и книги на руках у конкретного читателя.',
    endpoint: (values) => `/analytics/readers/${values.readerId ?? ''}/books`,
    fields: [
      {
        name: 'readerId',
        label: 'Читатель',
        type: 'select',
        optionsKey: 'readers',
        required: true,
      },
      ...timeRangeFields,
    ],
  },
  {
    id: 'analytics-book-availability',
    title: 'Наличие книги',
    description: 'Наличие книги на абонементах.',
    endpoint: '/analytics/books/availability',
    fields: [
      {
        name: 'publicationId',
        label: 'Издание',
        type: 'select',
        optionsKey: 'publications',
      },
      { name: 'title', label: 'Название', type: 'text' },
    ],
  },
  {
    id: 'analytics-book-holders',
    title: 'У кого книга на руках',
    description:
      'Список читателей по конкретной книге и кто сдаёт раньше всех.',
    endpoint: (values) =>
      `/analytics/books/${values.publicationId ?? ''}/holders`,
    fields: [
      {
        name: 'publicationId',
        label: 'Издание',
        type: 'select',
        optionsKey: 'publications',
        required: true,
      },
    ],
  },
];
