const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const MAX_TITLE_LENGTH = 100;

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

// Чистая проверка данных формы. DOM и показ сообщений выполняются в main.js.
// draft: { id, title, priority }; editingId: null либо id редактируемой задачи.
export function validateTaskDraft(draft, tasks, editingId = null) {
  const source = draft && typeof draft === "object" ? draft : {};
  const errors = {};

  let id = null;
  if (editingId === null) {
    // В режиме создания id приходит строкой из FormData: преобразование явное.
    const parsedId = Number(source.id);
    if (!isPositiveSafeInteger(parsedId)) {
      errors.id = "Идентификатор должен быть положительным целым числом без дробной части.";
    } else if (tasks.some((task) => task.id === parsedId)) {
      errors.id = `Задача с идентификатором ${parsedId} уже существует: идентификатор должен быть уникальным.`;
    } else {
      id = parsedId;
    }
  } else if (!isPositiveSafeInteger(editingId)) {
    errors.id = "Идентификатор редактируемой задачи должен быть положительным целым числом.";
  } else if (!tasks.some((task) => task.id === editingId)) {
    errors.id = `Редактируемая задача с идентификатором ${editingId} не найдена.`;
  } else {
    id = editingId;
  }

  // Название проверяется после trim: пробелы по краям не считаются содержимым.
  const title = typeof source.title === "string" ? source.title.trim() : "";
  if (title.length < 1) {
    errors.title = "Название не может быть пустым: укажите от 1 до 100 символов.";
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = "Название не может быть длиннее 100 символов.";
  }

  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = "Приоритет должен быть low, medium или high.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { id, title, priority: source.priority } };
}
