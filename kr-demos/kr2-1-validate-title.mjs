// КР2, демонстрационный сценарий 1 (ПР4).
// Чистая валидация заголовка задачи: validateTaskDraft из реализованного
// модуля ПР4 src/form-validation.js. Запуск: node kr2-1-validate-title.mjs
// (скрипт ищет папку practice-04 рядом с kr-demos).
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const candidates = [
  join(here, '..', 'practice-04', 'src', 'form-validation.js'),
  join(here, '..', 'download', 'practice-04', 'src', 'form-validation.js'),
  join(here, '..', 'TIP-JS', 'practices', 'practice-04', 'starter', 'practice-04', 'src', 'form-validation.js'),
];
const moduleFile = candidates.find((path) => existsSync(path));
if (!moduleFile) {
  console.error('Не найден src/form-validation.js практики ПР4: положите kr-demos рядом с папкой practice-04.');
  process.exit(1);
}
const { validateTaskDraft } = await import(pathToFileURL(moduleFile));

const tasks = []; // режим создания: ни одна задача ещё не существует

// 1. Корректное название: краевые пробелы удаляются, id-строка превращается в число.
const draftOk = { id: "20", priority: "high", title: " Изучить localStorage " };
const okResult = validateTaskDraft(draftOk, tasks);
console.log("Сценарий 1: draft =", JSON.stringify(draftOk));
console.log("Результат:", JSON.stringify(okResult));
console.log("Нормализованное название:", JSON.stringify(okResult.value?.title));

// 2. Название из одних пробелов: прикладной отказ с непустым сообщением.
const draftBad = { id: "20", priority: "high", title: " " };
const badResult = validateTaskDraft(draftBad, tasks);
console.log("Сценарий 2: draft =", JSON.stringify(draftBad));
console.log("Результат:", JSON.stringify(badResult));
console.log("Сообщение ошибки title:", JSON.stringify(badResult.errors?.title));

// Контроль ожидаемого результата сценария.
const checks = [
  [okResult.ok === true, "ok: true для корректного названия"],
  [okResult.value?.title === "Изучить localStorage", "название обрезано до 'Изучить localStorage'"],
  [okResult.value?.id === 20, "id преобразован в число 20"],
  [badResult.ok === false, "ok: false для названия из пробелов"],
  [typeof badResult.errors?.title === "string" && badResult.errors.title.trim().length > 0,
    "errors.title — непустая строка"],
];
let failed = 0;
for (const [passed, name] of checks) {
  console.log(`${passed ? "OK" : "FAIL"}: ${name}`);
  if (!passed) failed += 1;
}
if (failed > 0) process.exitCode = 1;
