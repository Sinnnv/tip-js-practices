// КР2, демонстрационный сценарий 3 (ПР5).
// getTasks({ completed: false, priority: "high" }) через реализованный
// клиент ПР5 (src/api-client.js + src/task-api.js).
//
// Запуск студентом:
//   терминал 1: npm start            (внутри папки practice-05)
//   терминал 2: node kr2-3-gettasks.mjs
//
// Адрес API: константа ниже, переопределяется переменной окружения API_URL.
// Модули клиента ПР5 ищутся в папке practice-05 рядом с kr-demos.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const candidates = [
  join(here, '..', 'practice-05', 'src'),
  join(here, '..', 'download', 'practice-05', 'src'),
  join(here, '..', 'TIP-JS', 'practices', 'practice-05', 'starter', 'practice-05', 'src'),
];
const srcDir = candidates.find((path) => existsSync(join(path, 'api-client.js')) && existsSync(join(path, 'task-api.js')));
if (!srcDir) {
  console.error('Не найдены src/api-client.js и src/task-api.js практики ПР5: положите kr-demos рядом с папкой practice-05.');
  process.exit(1);
}
const { createApiClient } = await import(pathToFileURL(join(srcDir, 'api-client.js')));
const { createTaskApi } = await import(pathToFileURL(join(srcDir, 'task-api.js')));

const API_URL = process.env.API_URL ?? "http://127.0.0.1:5505/api";

const client = createApiClient({ baseUrl: API_URL, timeoutMs: 2000 });
const api = createTaskApi(client);

console.log(`Запрос к API: ${API_URL}/tasks?completed=false&priority=high`);
const { tasks, meta } = await api.getTasks({ completed: false, priority: "high" });

const ids = tasks.map((task) => task.id);
console.log("ids:", JSON.stringify(ids));
console.log("meta.total:", meta.total);
console.log("meta.filters:", JSON.stringify(meta.filters));

// Контроль ожидаемого результата сценария: ids [4, 13, 34] и meta.total = 3.
const expectedIds = [4, 13, 34];
const passed = JSON.stringify(ids) === JSON.stringify(expectedIds) && meta.total === 3;
console.log(`${passed ? "OK" : "FAIL"}: ожидались ids ${JSON.stringify(expectedIds)} и meta.total 3`);
if (!passed) process.exitCode = 1;
