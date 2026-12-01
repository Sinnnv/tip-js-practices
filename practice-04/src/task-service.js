// Реализация функций ПР2–ПР3, перенесённая в ПР4, и добавленная операция updateTask.
// Для предусмотренных ошибок возвращается { ok: false, error: "..." }.
// DOM, localStorage и внешнее состояние в этом модуле не используются.

const MIN_TITLE_LENGTH = 1;
const MAX_TITLE_LENGTH = 100;
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function isValidId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isInvalidTitle(title) {
  return (
    typeof title !== "string"
    || title.trim().length < MIN_TITLE_LENGTH
    || title.trim().length > MAX_TITLE_LENGTH
  );
}

const ID_ERROR = "id должен быть положительным безопасным целым числом.";
const TITLE_ERROR = `Название должно быть строкой от ${MIN_TITLE_LENGTH} до ${MAX_TITLE_LENGTH} символов после удаления краевых пробелов.`;
const PRIORITY_ERROR = "Приоритет должен быть low, medium или high.";

export function createTask(id, title, priority = "medium") {
  if (!isValidId(id)) {
    return { ok: false, error: ID_ERROR };
  }
  if (isInvalidTitle(title)) {
    return { ok: false, error: TITLE_ERROR };
  }
  if (!ALLOWED_PRIORITIES.has(priority)) {
    return { ok: false, error: PRIORITY_ERROR };
  }
  return {
    ok: true,
    task: { id, title: title.trim(), completed: false, priority },
  };
}

export function findTaskById(tasks, id) {
  return tasks.find((task) => task.id === id);
}

export function getPendingTasks(tasks) {
  return tasks.filter((task) => task.completed === false);
}

export function getTaskTitles(tasks) {
  return tasks.map((task) => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed === true).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : (completed / total) * 100;
  return { total, completed, pending, progress };
}

export function addTask(tasks, id, title, priority = "medium") {
  const created = createTask(id, title, priority);
  if (!created.ok) {
    return created;
  }
  if (findTaskById(tasks, id) !== undefined) {
    return { ok: false, error: `Задача с id ${id} уже существует: идентификатор должен быть уникальным.` };
  }
  return { ok: true, tasks: [...tasks, created.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!isValidId(id)) {
    return { ok: false, error: ID_ERROR };
  }
  if (typeof completed !== "boolean") {
    return { ok: false, error: "Признак выполнения должен быть логическим значением true или false." };
  }
  const task = findTaskById(tasks, id);
  if (task === undefined) {
    return { ok: false, error: `Задача с id ${id} не найдена.` };
  }
  return {
    ok: true,
    tasks: tasks.map((item) => (item === task ? { ...item, completed } : item)),
  };
}

export function renameTask(tasks, id, title) {
  if (!isValidId(id)) {
    return { ok: false, error: ID_ERROR };
  }
  if (isInvalidTitle(title)) {
    return { ok: false, error: TITLE_ERROR };
  }
  const task = findTaskById(tasks, id);
  if (task === undefined) {
    return { ok: false, error: `Задача с id ${id} не найдена.` };
  }
  return {
    ok: true,
    tasks: tasks.map((item) => (item === task ? { ...item, title: title.trim() } : item)),
  };
}

export function removeTask(tasks, id) {
  if (!isValidId(id)) {
    return { ok: false, error: ID_ERROR };
  }
  if (findTaskById(tasks, id) === undefined) {
    return { ok: false, error: `Задача с id ${id} не найдена.` };
  }
  return { ok: true, tasks: tasks.filter((item) => item.id !== id) };
}

export function updateTask(tasks, id, title, priority) {
  if (!isValidId(id)) {
    return { ok: false, error: ID_ERROR };
  }
  const task = findTaskById(tasks, id);
  if (task === undefined) {
    return { ok: false, error: `Задача с id ${id} не найдена.` };
  }
  if (isInvalidTitle(title)) {
    return { ok: false, error: TITLE_ERROR };
  }
  if (!ALLOWED_PRIORITIES.has(priority)) {
    return { ok: false, error: PRIORITY_ERROR };
  }
  return {
    ok: true,
    tasks: tasks.map((item) => (item === task ? { ...item, title: title.trim(), priority } : item)),
  };
}
