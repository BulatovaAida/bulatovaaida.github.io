/* Каталог: части, номера, темы.
   Нумерация — по проекту демоверсии ЕГЭ-2027 (ФИПИ, август 2026).
   Подтверждены: 20 заданий, новое №6 (случайные величины), экономическая задача → №13 (часть 1),
   новое №17 (мат. модели). Остальной порядок выведен из формата 2026 — уточнить после утверждения КИМ.
   Чтобы добавить номер с теорией: укажите theory (путь к html) и subs (id разделов этого html). */
window.EGE = window.EGE || {};

EGE.catalog = {
  formatNote: 'Нумерация по проекту демоверсии ЕГЭ-2027. Будет уточнена после утверждения КИМ.',

  parts: [
    { id: 1, title: 'Часть 1', sub: 'Задания 1–13 · краткий ответ' },
    { id: 2, title: 'Часть 2', sub: 'Задания 14–20 · развёрнутое решение' }
  ],

  /* Подтемы планиметрии = разделы файла теории (id секций) */
  subtopics: {
    tri:   'Треугольник: основное',
    lines: 'Высота, медиана, биссектриса',
    iso:   'Равнобедренный и равносторонний',
    right: 'Прямоугольный треугольник',
    trig:  'Синус, косинус, тангенс',
    sim:   'Подобие и средняя линия',
    quad:  'Четырёхугольники',
    poly:  'Многоугольники',
    circ:  'Окружность и углы',
    inc:   'Вписанная окружность',
    cir:   'Описанная окружность',
    area:  'Площади',
    /* №2 — векторы (разделы тренажёра Ширяевой) */
    vlen:  'Действия над векторами. Длина вектора',
    vdot:  'Скалярное произведение',
    vcos:  'Косинус угла между векторами'
  },

  numbers: [
    { n: 1,  part: 1, title: 'Планиметрия', topic: 'planimetry', theory: 'theory/n01-planimetriya.html',
      subs: ['tri','lines','iso','right','trig','sim','quad','poly','circ','inc','cir','area'] },
    { n: 2,  part: 1, title: 'Векторы', topic: 'vectors', theory: 'theory/n02-vektory.html',
      subs: ['vlen','vdot','vcos'] },
    { n: 3,  part: 1, title: 'Стереометрия', topic: 'stereometry' },
    { n: 4,  part: 1, title: 'Теория вероятностей', topic: 'probability' },
    { n: 5,  part: 1, title: 'Теория вероятностей (сложная)', topic: 'probability' },
    { n: 6,  part: 1, title: 'Случайные величины', topic: 'statistics', isNew: true },
    { n: 7,  part: 1, title: 'Простейшие уравнения', topic: 'equations' },
    { n: 8,  part: 1, title: 'Вычисления и преобразования', topic: 'expressions' },
    { n: 9,  part: 1, title: 'Производная и первообразная', topic: 'calculus' },
    { n: 10, part: 1, title: 'Прикладная задача', topic: 'applied' },
    { n: 11, part: 1, title: 'Текстовая задача', topic: 'word' },
    { n: 12, part: 1, title: 'Графики функций', topic: 'functions' },
    { n: 13, part: 1, title: 'Экономическая задача', topic: 'finance', isNew: true },
    { n: 14, part: 2, title: 'Уравнения', topic: 'equations' },
    { n: 15, part: 2, title: 'Стереометрия', topic: 'stereometry' },
    { n: 16, part: 2, title: 'Неравенства', topic: 'inequalities' },
    { n: 17, part: 2, title: 'Математическое моделирование', topic: 'modeling', isNew: true },
    { n: 18, part: 2, title: 'Планиметрия', topic: 'planimetry' },
    { n: 19, part: 2, title: 'Задача с параметром', topic: 'parameter' },
    { n: 20, part: 2, title: 'Числа и их свойства', topic: 'numbers' }
  ],

  topics: [
    { id: 'planimetry',   title: 'Планиметрия' },
    { id: 'vectors',      title: 'Векторы' },
    { id: 'stereometry',  title: 'Стереометрия' },
    { id: 'probability',  title: 'Теория вероятностей' },
    { id: 'statistics',   title: 'Статистика и случайные величины' },
    { id: 'equations',    title: 'Уравнения' },
    { id: 'expressions',  title: 'Вычисления и преобразования' },
    { id: 'calculus',     title: 'Производная и первообразная' },
    { id: 'applied',      title: 'Прикладные задачи' },
    { id: 'word',         title: 'Текстовые задачи' },
    { id: 'functions',    title: 'Функции и графики' },
    { id: 'finance',      title: 'Финансовая математика' },
    { id: 'inequalities', title: 'Неравенства' },
    { id: 'modeling',     title: 'Математическое моделирование' },
    { id: 'parameter',    title: 'Параметры' },
    { id: 'numbers',      title: 'Числа и их свойства' }
  ]
};

EGE.tasks = [];
