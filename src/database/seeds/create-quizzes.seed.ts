import { DataSource } from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';

interface QuizData {
  title: string;
  description: string;
  titleRu: string;
  descriptionRu: string;
  timeLimit: number | null;
  isActive: boolean;
  maxRetakes: number | null;
  questions: {
    questionText: string;
    questionTextRu: string;
    options: string[];
    optionsRu: string[];
    correctOptionIndex: number;
    order: number;
  }[];
}

const quizzesData: QuizData[] = [
  {
    title: 'JavaScript Fundamentals',
    titleRu: 'Основы JavaScript',
    description: 'Test your knowledge of JavaScript basics including variables, data types, and operators.',
    descriptionRu: 'Проверьте свои знания основ JavaScript, включая переменные, типы данных и операторы.',
    timeLimit: 15,
    isActive: true,
    maxRetakes: 3,
    questions: [
      {
        questionText: 'What is the result of typeof null in JavaScript?',
        questionTextRu: 'Какой результат typeof null в JavaScript?',
        options: ['null', 'undefined', 'object', 'number'],
        optionsRu: ['null', 'undefined', 'object', 'number'],
        correctOptionIndex: 2,
        order: 1,
      },
      {
        questionText: 'Which of the following is NOT a JavaScript data type?',
        questionTextRu: 'Какой из следующих вариантов НЕ является типом данных JavaScript?',
        options: ['String', 'Boolean', 'Float', 'BigInt'],
        optionsRu: ['String', 'Boolean', 'Float', 'BigInt'],
        correctOptionIndex: 2,
        order: 2,
      },
      {
        questionText: 'What does the === operator do?',
        questionTextRu: 'Что делает оператор ===?',
        options: [
          'Assigns a value',
          'Compares values and types',
          'Compares only values',
          'Checks for null or undefined',
        ],
        optionsRu: [
          'Присваивает значение',
          'Сравнивает значения и типы',
          'Сравнивает только значения',
          'Проверяет null или undefined',
        ],
        correctOptionIndex: 1,
        order: 3,
      },
      {
        questionText: 'What will console.log(0.1 + 0.2 === 0.3) output?',
        questionTextRu: 'Что выведет console.log(0.1 + 0.2 === 0.3)?',
        options: ['true', 'false', 'undefined', 'NaN'],
        optionsRu: ['true', 'false', 'undefined', 'NaN'],
        correctOptionIndex: 1,
        order: 4,
      },
      {
        questionText: 'Which keyword is used to declare a block-scoped variable?',
        questionTextRu: 'Какое ключевое слово используется для объявления переменной с блочной областью видимости?',
        options: ['var', 'let', 'const', 'Both let and const'],
        optionsRu: ['var', 'let', 'const', 'let и const'],
        correctOptionIndex: 3,
        order: 5,
      },
    ],
  },
  {
    title: 'TypeScript Basics',
    titleRu: 'Основы TypeScript',
    description: 'Assess your understanding of TypeScript fundamentals and type system.',
    descriptionRu: 'Оцените своё понимание основ TypeScript и системы типов.',
    timeLimit: 20,
    isActive: true,
    maxRetakes: -1, // Unlimited retakes
    questions: [
      {
        questionText: 'What is TypeScript?',
        questionTextRu: 'Что такое TypeScript?',
        options: [
          'A JavaScript runtime',
          'A superset of JavaScript',
          'A replacement for JavaScript',
          'A JavaScript framework',
        ],
        optionsRu: [
          'Runtime для JavaScript',
          'Надмножество JavaScript',
          'Замена для JavaScript',
          'Фреймворк JavaScript',
        ],
        correctOptionIndex: 1,
        order: 1,
      },
      {
        questionText: 'Which of the following is a valid TypeScript type annotation?',
        questionTextRu: 'Какой из следующих вариантов является правильной аннотацией типа в TypeScript?',
        options: ['let name: String;', 'let name: string;', 'let name: text;', 'let name: char;'],
        optionsRu: ['let name: String;', 'let name: string;', 'let name: text;', 'let name: char;'],
        correctOptionIndex: 1,
        order: 2,
      },
      {
        questionText: 'What does the "any" type mean in TypeScript?',
        questionTextRu: 'Что означает тип "any" в TypeScript?',
        options: [
          'The variable must be a number or string',
          'The variable can be of any type',
          'The variable cannot be null',
          'The variable is optional',
        ],
        optionsRu: [
          'Переменная должна быть числом или строкой',
          'Переменная может быть любого типа',
          'Переменная не может быть null',
          'Переменная опциональна',
        ],
        correctOptionIndex: 1,
        order: 3,
      },
      {
        questionText: 'How do you define an interface in TypeScript?',
        questionTextRu: 'Как определить interface в TypeScript?',
        options: [
          'interface Name {}',
          'class Name {}',
          'type Name = {}',
          'struct Name {}',
        ],
        optionsRu: [
          'interface Name {}',
          'class Name {}',
          'type Name = {}',
          'struct Name {}',
        ],
        correctOptionIndex: 0,
        order: 4,
      },
      {
        questionText: 'What is the purpose of the "readonly" modifier?',
        questionTextRu: 'Для чего нужен модификатор "readonly"?',
        options: [
          'Makes a property private',
          'Prevents reassignment after initialization',
          'Makes a property optional',
          'Allows only read operations on objects',
        ],
        optionsRu: [
          'Делает свойство приватным',
          'Предотвращает переприсваивание после инициализации',
          'Делает свойство опциональным',
          'Разрешает только операции чтения для объектов',
        ],
        correctOptionIndex: 1,
        order: 5,
      },
    ],
  },
  {
    title: 'NestJS Framework',
    titleRu: 'Фреймворк NestJS',
    description: 'Test your knowledge of NestJS architecture, decorators, and best practices.',
    descriptionRu: 'Проверьте свои знания архитектуры NestJS, декораторов и лучших практик.',
    timeLimit: 25,
    isActive: true,
    maxRetakes: 5,
    questions: [
      {
        questionText: 'What is NestJS built on top of?',
        questionTextRu: 'На чём построен NestJS?',
        options: ['Express or Fastify', 'Koa', 'Hapi', 'Restify'],
        optionsRu: ['Express или Fastify', 'Koa', 'Hapi', 'Restify'],
        correctOptionIndex: 0,
        order: 1,
      },
      {
        questionText: 'Which decorator is used to mark a class as a controller?',
        questionTextRu: 'Какой декоратор используется для обозначения класса как контроллера?',
        options: ['@Controller()', '@Route()', '@Endpoint()', '@Handler()'],
        optionsRu: ['@Controller()', '@Route()', '@Endpoint()', '@Handler()'],
        correctOptionIndex: 0,
        order: 2,
      },
      {
        questionText: 'What is the purpose of @Injectable() decorator?',
        questionTextRu: 'Какова цель декоратора @Injectable()?',
        options: [
          'Marks a class for HTTP injection',
          'Marks a class as a provider for dependency injection',
          'Makes a class injectable into controllers only',
          'Enables database injection',
        ],
        optionsRu: [
          'Обозначает класс для HTTP-инъекции',
          'Обозначает класс как провайдер для внедрения зависимостей',
          'Делает класс инъектируемым только в контроллеры',
          'Включает инъекцию базы данных',
        ],
        correctOptionIndex: 1,
        order: 3,
      },
      {
        questionText: 'Which lifecycle hook is called after all modules are initialized?',
        questionTextRu: 'Какой жизненный цикл вызывается после инициализации всех модулей?',
        options: ['onModuleInit()', 'onApplicationBootstrap()', 'afterInit()', 'onStart()'],
        optionsRu: ['onModuleInit()', 'onApplicationBootstrap()', 'afterInit()', 'onStart()'],
        correctOptionIndex: 1,
        order: 4,
      },
      {
        questionText: 'What is a Guard used for in NestJS?',
        questionTextRu: 'Для чего используется Guard в NestJS?',
        options: [
          'Error handling',
          'Data transformation',
          'Authentication and authorization',
          'Database validation',
        ],
        optionsRu: [
          'Обработка ошибок',
          'Преобразование данных',
          'Аутентификация и авторизация',
          'Валидация базы данных',
        ],
        correctOptionIndex: 2,
        order: 5,
      },
      {
        questionText: 'Which HTTP method decorator would you use for updating a resource?',
        questionTextRu: 'Какой HTTP-декоратор метода вы используете для обновления ресурса?',
        options: ['@Post()', '@Put()', '@Patch()', '@Update()'],
        optionsRu: ['@Post()', '@Put()', '@Patch()', '@Update()'],
        correctOptionIndex: 2,
        order: 6,
      },
    ],
  },
  {
    title: 'Database and SQL',
    titleRu: 'База данных и SQL',
    description: 'Evaluate your understanding of relational databases and SQL queries.',
    descriptionRu: 'Оцените своё понимание реляционных баз данных и SQL-запросов.',
    timeLimit: 30,
    isActive: true,
    maxRetakes: null, // No limit specified, defaults to system behavior
    questions: [
      {
        questionText: 'What does SQL stand for?',
        questionTextRu: 'Что означает аббревиатура SQL?',
        options: [
          'Structured Query Language',
          'Simple Query Language',
          'Standard Query Language',
          'Sequential Query Language',
        ],
        optionsRu: [
          'Structured Query Language',
          'Simple Query Language',
          'Standard Query Language',
          'Sequential Query Language',
        ],
        correctOptionIndex: 0,
        order: 1,
      },
      {
        questionText: 'Which SQL statement is used to retrieve data from a database?',
        questionTextRu: 'Какой SQL-оператор используется для получения данных из базы данных?',
        options: ['GET', 'SELECT', 'FETCH', 'RETRIEVE'],
        optionsRu: ['GET', 'SELECT', 'FETCH', 'RETRIEVE'],
        correctOptionIndex: 1,
        order: 2,
      },
      {
        questionText: 'What is a PRIMARY KEY?',
        questionTextRu: 'Что такое PRIMARY KEY?',
        options: [
          'A key that opens the database',
          'A unique identifier for each record',
          'The first column in a table',
          'A password for database access',
        ],
        optionsRu: [
          'Ключ, который открывает базу данных',
          'Уникальный идентификатор для каждой записи',
          'Первая колонка в таблице',
          'Пароль для доступа к базе данных',
        ],
        correctOptionIndex: 1,
        order: 3,
      },
      {
        questionText: 'What does INNER JOIN return?',
        questionTextRu: 'Что возвращает INNER JOIN?',
        options: [
          'All records from both tables',
          'Records that have matching values in both tables',
          'Only records from the first table',
          'Only unique records',
        ],
        optionsRu: [
          'Все записи из обеих таблиц',
          'Записи, которые имеют совпадающие значения в обеих таблицах',
          'Только записи из первой таблицы',
          'Только уникальные записи',
        ],
        correctOptionIndex: 1,
        order: 4,
      },
      {
        questionText: 'Which constraint ensures that all values in a column are different?',
        questionTextRu: 'Какое ограничение гарантирует, что все значения в столбце различны?',
        options: ['PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE', 'CHECK'],
        optionsRu: ['PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE', 'CHECK'],
        correctOptionIndex: 2,
        order: 5,
      },
    ],
  },
  {
    title: 'Git Version Control',
    titleRu: 'Git контроль версий',
    description: 'Check your knowledge of Git commands and version control concepts.',
    descriptionRu: 'Проверьте свои знания команд Git и концепций контроля версий.',
    timeLimit: null, // No time limit
    isActive: true,
    maxRetakes: -1,
    questions: [
      {
        questionText: 'What command is used to initialize a new Git repository?',
        questionTextRu: 'Какая команда используется для инициализации нового репозитория Git?',
        options: ['git start', 'git init', 'git create', 'git new'],
        optionsRu: ['git start', 'git init', 'git create', 'git new'],
        correctOptionIndex: 1,
        order: 1,
      },
      {
        questionText: 'Which command shows the status of your working directory?',
        questionTextRu: 'Какая команда показывает статус вашего рабочего каталога?',
        options: ['git check', 'git status', 'git state', 'git info'],
        optionsRu: ['git check', 'git status', 'git state', 'git info'],
        correctOptionIndex: 1,
        order: 2,
      },
      {
        questionText: 'What does "git clone" do?',
        questionTextRu: 'Что делает "git clone"?',
        options: [
          'Copies a file',
          'Creates a copy of a remote repository',
          'Duplicates a commit',
          'Backs up your repository',
        ],
        optionsRu: [
          'Копирует файл',
          'Создаёт копию удалённого репозитория',
          'Дублирует коммит',
          'Резервное копирование вашего репозитория',
        ],
        correctOptionIndex: 1,
        order: 3,
      },
      {
        questionText: 'Which command is used to create a new branch?',
        questionTextRu: 'Какая команда используется для создания новой ветки?',
        options: ['git branch <name>', 'git new-branch <name>', 'git create <name>', 'git add-branch <name>'],
        optionsRu: ['git branch <name>', 'git new-branch <name>', 'git create <name>', 'git add-branch <name>'],
        correctOptionIndex: 0,
        order: 4,
      },
    ],
  },
  {
    title: 'REST API Design',
    titleRu: 'Проектирование REST API',
    description: 'Test your understanding of RESTful API principles and best practices. (Inactive example)',
    descriptionRu: 'Проверьте своё понимание принципов RESTful API и лучших практик. (Пример неактивного теста)',
    timeLimit: 20,
    isActive: false, // Example of inactive quiz
    maxRetakes: 3,
    questions: [
      {
        questionText: 'What does REST stand for?',
        questionTextRu: 'Что означает аббревиатура REST?',
        options: [
          'Remote Execution Service Transfer',
          'Representational State Transfer',
          'Resource Execution Standard Technology',
          'Remote State Transfer',
        ],
        optionsRu: [
          'Remote Execution Service Transfer',
          'Representational State Transfer',
          'Resource Execution Standard Technology',
          'Remote State Transfer',
        ],
        correctOptionIndex: 1,
        order: 1,
      },
      {
        questionText: 'Which HTTP status code indicates successful creation of a resource?',
        questionTextRu: 'Какой код статуса HTTP указывает на успешное создание ресурса?',
        options: ['200 OK', '201 Created', '204 No Content', '202 Accepted'],
        optionsRu: ['200 OK', '201 Created', '204 No Content', '202 Accepted'],
        correctOptionIndex: 1,
        order: 2,
      },
      {
        questionText: 'What HTTP method should be used to update a resource partially?',
        questionTextRu: 'Какой HTTP-метод следует использовать для частичного обновления ресурса?',
        options: ['PUT', 'PATCH', 'POST', 'UPDATE'],
        optionsRu: ['PUT', 'PATCH', 'POST', 'UPDATE'],
        correctOptionIndex: 1,
        order: 3,
      },
    ],
  },
];

export async function createQuizzes(dataSource: DataSource): Promise<void> {
  const quizRepository = dataSource.getRepository('Quiz');
  const questionRepository = dataSource.getRepository('Question');

  // Get super admin to assign as creator
  const userRepository = dataSource.getRepository('User');
  const superAdmin = await userRepository.findOne({
    where: { role: UserRole.SUPER_ADMIN },
  });

  if (!superAdmin) {
    console.log('Super admin not found. Please run create-super-admin seed first.');
    return;
  }

  console.log('Creating sample quizzes...');

  for (const quizData of quizzesData) {
    // Check if quiz already exists
    let savedQuiz = await quizRepository.findOne({
      where: { title: quizData.title },
    });

    if (savedQuiz) {
      // Delete existing questions
      await questionRepository.delete({ quizId: savedQuiz.id });
      // Update quiz with Russian translations
      await quizRepository.update(savedQuiz.id, {
        titleRu: quizData.titleRu,
        descriptionRu: quizData.descriptionRu,
      });
      console.log(`↻ Refreshed: "${quizData.title}"`);
    } else {
      // Create new quiz
      savedQuiz = await quizRepository.save(
        quizRepository.create({
          title: quizData.title,
          description: quizData.description,
          titleRu: quizData.titleRu,
          descriptionRu: quizData.descriptionRu,
          timeLimit: quizData.timeLimit,
          isActive: quizData.isActive,
          maxRetakes: quizData.maxRetakes,
          createdBy: superAdmin.id,
        }),
      );
      console.log(`✓ Created: "${quizData.title}"`);
    }

    // Create questions for this quiz
    for (const questionData of quizData.questions) {
      const question = questionRepository.create({
        quizId: savedQuiz.id,
        questionText: questionData.questionText,
        questionTextRu: questionData.questionTextRu,
        options: questionData.options,
        optionsRu: questionData.optionsRu,
        correctOptionIndex: questionData.correctOptionIndex,
        order: questionData.order,
      });

      await questionRepository.save(question);
    }

    console.log(`  ✓ Added ${quizData.questions.length} questions`);
  }

  console.log('\nSample quizzes created successfully!');
  console.log('\nQuiz Summary:');
  console.log('─'.repeat(60));
  quizzesData.forEach((quiz, index) => {
    const status = quiz.isActive ? '✓ Active' : '✗ Inactive';
    const timeLimit = quiz.timeLimit ? `${quiz.timeLimit} min` : 'No limit';
    const retakes = quiz.maxRetakes === -1 ? 'Unlimited' : quiz.maxRetakes === null ? 'Default' : quiz.maxRetakes;
    console.log(`${index + 1}. ${quiz.title} (${quiz.titleRu})`);
    console.log(`${status} | Time: ${timeLimit} | Retakes: ${retakes} | Questions: ${quiz.questions.length}`);
  });
  console.log('─'.repeat(60));
}
