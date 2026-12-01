// КР4-2 (вспомогательная проверка): выполнение схемы, seed и запросов ПР11
// на адаптации под node:sqlite (SQLite), т.к. в этой среде нет PostgreSQL.
// ОРИГИНАЛЬНАЯ ПР11 — PostgreSQL 18 через psql: команды в kr4-2-psql-instructions.md.
// Адаптации диалекта: identity -> INTEGER PRIMARY KEY, btrim/ILIKE -> пользовательские функции.
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON;');
db.function('btrim', value => String(value).replace(/^ +| +$/g, ''));
db.function('lower_ru', value => String(value).toLocaleLowerCase('ru-RU'));

// --- Схема (адаптация sql/01_schema.sql) ---
db.exec(`
CREATE TABLE categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  CONSTRAINT categories_id_positive CHECK (id > 0),
  CONSTRAINT categories_name_key UNIQUE (name),
  CONSTRAINT categories_name_valid CHECK (
    length(name) BETWEEN 1 AND 100 AND name = btrim(name)
  )
);
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  priority TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  CONSTRAINT tasks_id_positive CHECK (id > 0),
  CONSTRAINT tasks_title_valid CHECK (
    length(title) BETWEEN 1 AND 100 AND title = btrim(title)
  ),
  CONSTRAINT tasks_priority_valid CHECK (priority IN ('low', 'medium', 'high')),
  CONSTRAINT tasks_category_id_fkey FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE RESTRICT
);
CREATE INDEX tasks_category_id_idx ON tasks(category_id);
`);

const expectError = (label, fn) => {
  try { fn(); console.log(`НЕ ОЖИДАЛОСЬ (нет ошибки): ${label}`); }
  catch (e) { console.log(`ОШИБКА (ожидаемо): ${label} -> ${e.code ?? ''} ${e.message.split('\n')[0]}`); }
};

// --- Ограничения схемы (на пустых таблицах, до seed) ---
expectError('INSERT id=0 (CHECK id>0)', () => db.prepare("INSERT INTO categories (id,name) VALUES (0,'Нулевая')").run());
expectError("INSERT name='' (CHECK длины)", () => db.prepare("INSERT INTO categories (id,name) VALUES (10000,'')").run());
expectError("INSERT name=' Учёба ' (пробелы)", () => db.prepare("INSERT INTO categories (id,name) VALUES (10000,' Учёба ')").run());
expectError('INSERT name 101 символ', () => db.prepare("INSERT INTO categories (id,name) VALUES (10000,?)").run('я'.repeat(101)));

// --- Seed (те же INSERT, что в sql/02_seed.sql) ---
db.exec(`INSERT INTO categories (id, name) VALUES (1,'Учёба'),(2,'Проект'),(3,'Организация');`);
db.exec(`INSERT INTO tasks (id, title, completed, priority, category_id) VALUES
(1, 'Изучить функции', true, 'medium', 1),
(4, 'Подготовить модель задач', false, 'high', 2),
(7, 'Проверить методы массивов', false, 'low', 1),
(10, 'Оформить README', true, 'medium', 3),
(13, 'Разобрать Promise', false, 'high', 1),
(16, 'Проверить учебный API', true, 'high', 2),
(19, 'Описать контракт запросов', false, 'medium', 3),
(22, 'Подготовить демонстрацию', false, 'low', 2),
(25, 'Исправить обработку ошибок', true, 'high', 2),
(28, 'Добавить фильтры API', false, 'medium', 2),
(31, 'Сверить отчёт', true, 'low', 3),
(34, 'Провести рефакторинг клиента', false, 'high', 2);`);
console.log('строк categories =', db.prepare('SELECT count(*) n FROM categories').get().n,
  '; строк tasks =', db.prepare('SELECT count(*) n FROM tasks').get().n);

expectError('INSERT дубль PK категории', () => db.prepare("INSERT INTO categories (id,name) VALUES (1,'Другая')").run());
expectError('INSERT дубль имени категории (UNIQUE)', () => db.prepare("INSERT INTO categories (id,name) VALUES (10000,'Учёба')").run());

expectError("INSERT task title='   ' (пробельное)", () => db.prepare("INSERT INTO tasks (id,title,priority,category_id) VALUES (10000,'   ','low',1)").run());
expectError("INSERT task priority='urgent' (CHECK)", () => db.prepare("INSERT INTO tasks (id,title,priority,category_id) VALUES (10000,'X','urgent',1)").run());
expectError('INSERT task category_id=999 (FK)', () => db.prepare("INSERT INTO tasks (id,title,priority,category_id) VALUES (10000,'X','low',999)").run());
expectError('UPDATE category_id=999 (FK)', () => db.prepare('UPDATE tasks SET category_id=999 WHERE id=4').run());
expectError('DELETE категории 2 с задачами (FK RESTRICT)', () => db.prepare('DELETE FROM categories WHERE id=2').run());
expectError('UPDATE completed=NULL (NOT NULL)', () => db.prepare('UPDATE tasks SET completed=NULL WHERE id=4').run());
expectError("UPDATE title='Новое',priority='urgent' (целиком отклонён)", () => db.prepare("UPDATE tasks SET title='Новое',priority='urgent' WHERE id=4").run());
console.log('строка 4 после ошибок:', JSON.stringify(db.prepare('SELECT id,title,priority FROM tasks WHERE id=4').get()));

// --- Q1..Q7 и вариант 6 (тот же текст SQL, ILIKE заменён на lower_ru + LIKE) ---
const show = (label, sql) => {
  console.log(`\n${label}`);
  for (const row of db.prepare(sql).all()) console.log(JSON.stringify(row));
};

show('Q1 (первые 2 из 12):',
  `SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
   FROM tasks t JOIN categories c ON c.id = t.category_id ORDER BY t.id LIMIT 2`);
console.log('Q1 всего строк:', db.prepare('SELECT count(*) n FROM tasks t JOIN categories c ON c.id=t.category_id').get().n);

show('Q2 (невыполненные high в категории 2):', `SELECT t.id, t.title FROM tasks t
   WHERE NOT t.completed AND t.priority='high' AND t.category_id=2 ORDER BY t.id`);

show('Q3 (адаптация ILIKE):', `SELECT t.id, t.title FROM tasks t
   WHERE lower_ru(t.title) LIKE lower_ru('%ПРОВЕР%') ORDER BY t.id`);

show('Q4 (LEFT JOIN, включая пустые):', `SELECT c.id, c.name, count(t.id) AS tasks_total
   FROM categories c LEFT JOIN tasks t ON t.category_id=c.id GROUP BY c.id, c.name ORDER BY c.id`);

show('Q5 (FILTER):', `SELECT c.id, c.name,
   count(t.id) FILTER (WHERE t.completed) AS completed_total,
   count(t.id) FILTER (WHERE NOT t.completed) AS active_total
   FROM categories c LEFT JOIN tasks t ON t.category_id=c.id GROUP BY c.id, c.name ORDER BY c.id`);

show('Q6 (HAVING >= 4):', `SELECT c.id, c.name, count(t.id) AS tasks_total
   FROM categories c LEFT JOIN tasks t ON t.category_id=c.id GROUP BY c.id, c.name
   HAVING count(t.id) >= 4 ORDER BY c.id`);

show('Q7 (API-имена):', `SELECT t.id, t.title, t.completed, t.priority, t.category_id AS "categoryId"
   FROM tasks t WHERE t.id = 4 ORDER BY t.id`);

show('Вариант 6 (Проект, не выполнены, не low):', `SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
   FROM tasks t JOIN categories c ON c.id=t.category_id
   WHERE c.name='Проект' AND NOT t.completed AND t.priority <> 'low' ORDER BY t.id`);

// Пустая категория в транзакции (Q4/Q5) с откатом
db.exec('BEGIN');
db.prepare("INSERT INTO categories (id,name) VALUES (99,'Пустая тестовая')").run();
show('\nQ4 с пустой категорией (в транзакции):', `SELECT c.id, c.name, count(t.id) AS tasks_total
   FROM categories c LEFT JOIN tasks t ON t.category_id=c.id GROUP BY c.id, c.name ORDER BY c.id`);
db.exec('ROLLBACK');
console.log('после ROLLBACK категорий:', db.prepare('SELECT count(*) n FROM categories').get().n);
db.close();
