// КР4-3: генерация SQL списка задач ПР12 с динамическими фильтрами.
//
// Запуск: node kr4-3-sql-log.mjs
// Печатает SQL-текст и массив значений, которые store передаёт в pool.query.
// Пользовательские значения присутствуют только в values (параметры $1, $2, ...),
// в SQL-тексте — только фиксированные фрагменты.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Ищем выполненную практику: сначала копия для сдачи, затем исходный starter.
const candidates = [
  join(here, '..', 'download', 'practice-12', 'src', 'query-builders.js'),
  join(here, '..', 'TIP-JS', 'practices', 'practice-12', 'starter', 'practice-12', 'src', 'query-builders.js'),
];
const target = candidates.find(path => existsSync(path));
if (!target) {
  console.error('Не найден src/query-builders.js практики ПР12. Положите скрипт рядом с download/ или TIP-JS/.');
  process.exit(1);
}

const { buildListTasksQuery, buildUpdateTaskQuery, taskColumns, escapeLikePattern } =
  await import(pathToFileURL(target));

const compact = value => value.replace(/\s+/g, ' ').trim();
const show = label => query => {
  console.log(`\n${label}`);
  console.log('SQL:   ', compact(query.text));
  console.log('values:', JSON.stringify(query.values));
};

// 1) Требуемый сценарий: список задач с фильтром completed=false.
show('buildListTasksQuery({ completed: false, priority: null, categoryId: null, q: "" })')(
  buildListTasksQuery({ completed: false, priority: null, categoryId: null, q: '' }),
);

// 2) Без фильтров: SELECT без WHERE, всегда ORDER BY id.
show('buildListTasksQuery(пустые фильтры)')(
  buildListTasksQuery({ completed: null, priority: null, categoryId: null, q: '' }),
);

// 3) Все четыре фильтра сразу: последовательные параметры $1...$4.
show('buildListTasksQuery({ completed:false, priority:"high", categoryId:2, q:"50%_готово\\" })')(
  buildListTasksQuery({ completed: false, priority: 'high', categoryId: 2, q: '50%_готово\\' }),
);

// 4) Динамический PATCH: только переданные поля, id — последний параметр.
show('buildUpdateTaskQuery(4, { completed: false })')(
  buildUpdateTaskQuery(4, { completed: false }),
);

console.log('\nколонки возвращаемых строк:', compact(taskColumns));
console.log('экранирование поиска: escapeLikePattern("50%_готово\\") =', JSON.stringify(escapeLikePattern('50%_готово\\')));
