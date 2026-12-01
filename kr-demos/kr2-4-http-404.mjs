// КР2, демонстрационный сценарий 4 (ПР5).
// getTaskById(999): HTTP-ошибка 404 перехватывается через try/catch,
// ошибка несёт kind: "http" и status: 404; необработанного исключения нет.
//
// Запуск студентом:
//   терминал 1: npm start            (внутри папки practice-05)
//   терминал 2: node kr2-4-http-404.mjs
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

try {
  const task = await api.getTaskById(999);
  console.log(`Неожиданно получена задача: ${JSON.stringify(task)}`);
  process.exitCode = 1;
} catch (error) {
  console.log("Поймана ошибка запроса задачи 999:");
  console.log("name:", error.name);
  console.log("kind:", error.kind);
  console.log("status:", error.status);
  console.log("code:", error.code);
  console.log("details:", JSON.stringify(error.details));
  console.log("message:", error.message);
}

console.log("Сценарий завершён без необработанного исключения.");
