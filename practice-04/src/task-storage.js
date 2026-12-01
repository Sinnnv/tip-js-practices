export const STORAGE_VERSION = 1;

const MAX_TITLE_LENGTH = 100;
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

// Все функции принимают объект storage явно, чтобы их можно было проверить
// без обращения к глобальному window.localStorage.

function isStoredTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && Number.isSafeInteger(value.id)
    && value.id > 0
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= MAX_TITLE_LENGTH
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority),
  );
}

export function isValidTaskList(value) {
  if (!Array.isArray(value)) {
    return false;
  }
  const seenIds = new Set();
  for (const task of value) {
    if (!isStoredTask(task)) {
      return false;
    }
    if (seenIds.has(task.id)) {
      return false;
    }
    seenIds.add(task.id);
  }
  return true;
}

function copyTasks(tasks) {
  return tasks.map((task) => ({ ...task }));
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallbackCopy = copyTasks(fallbackTasks);
  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      return { ok: true, source: "initial", tasks: fallbackCopy };
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed
      || typeof parsed !== "object"
      || Array.isArray(parsed)
      || parsed.version !== STORAGE_VERSION
    ) {
      return {
        ok: false,
        source: "fallback",
        tasks: fallbackCopy,
        error: "Сохранённые данные имеют неизвестную версию или формат оболочки.",
      };
    }
    if (!isValidTaskList(parsed.tasks)) {
      return {
        ok: false,
        source: "fallback",
        tasks: fallbackCopy,
        error: "Сохранённые задачи не соответствуют схеме данных.",
      };
    }
    return { ok: true, source: "storage", tasks: copyTasks(parsed.tasks) };
  } catch (error) {
    return {
      ok: false,
      source: "fallback",
      tasks: fallbackCopy,
      error: `Сохранённые данные не прочитаны: ${error.message}`,
    };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) {
    return { ok: false, error: "Список задач не соответствует схеме: запись не выполнена." };
  }
  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, tasks }));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Запись в хранилище не выполнена: ${error.message}` };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Удаление записи из хранилища не выполнено: ${error.message}` };
  }
}
