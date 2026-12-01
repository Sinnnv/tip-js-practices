// Чистые функции: без React, DOM, сети, случайных значений и изменения аргументов.
// Точные контракты и допустимые входы приведены в методичке.

const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);

// Значение поля select приходит строкой; числом считается только полная
// запись неотрицательного целого, поэтому '2x' и '1.5' отвергаются.
function parseCategoryId(raw) {
  if (typeof raw === 'number' && Number.isSafeInteger(raw)) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) return Number(raw.trim());
  return null;
}

export function validateTaskDraft(draft, categories) {
  const errors = {};
  const source = draft && typeof draft === 'object' ? draft : {};

  const title = typeof source.title === 'string' ? source.title.trim() : '';
  if (title.length < 1 || title.length > 100) {
    errors.title = 'Название должно содержать от 1 до 100 символов без крайних пробелов.';
  }

  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = 'Приоритет должен быть одним из значений: low, medium, high.';
  }

  const categoryId = parseCategoryId(source.categoryId);
  const categoryExists = categoryId !== null
    && Array.isArray(categories)
    && categories.some(category => category?.id === categoryId);
  if (!categoryExists) {
    errors.categoryId = 'Выберите категорию из загруженного справочника.';
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    value: valid ? { title, priority: source.priority, categoryId } : null,
    errors,
  };
}

// Пустая строка отключает фильтр; 'false' сравнивается явно,
// потому что Boolean('false') равно true.
export function selectTasks(tasks, filters) {
  const query = typeof filters?.q === 'string' ? filters.q.trim().toLowerCase() : '';
  const completed = filters?.completed === 'true' ? true
    : filters?.completed === 'false' ? false
      : null;
  const priority = ALLOWED_PRIORITIES.has(filters?.priority) ? filters.priority : null;
  const categoryId = Number.isSafeInteger(Number(filters?.categoryId)) && filters?.categoryId !== ''
    ? Number(filters.categoryId)
    : null;

  return (tasks ?? []).filter((task) => {
    if (query && !task.title.toLowerCase().includes(query)) return false;
    if (completed !== null && task.completed !== completed) return false;
    if (priority !== null && task.priority !== priority) return false;
    if (categoryId !== null && task.categoryId !== categoryId) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const total = (tasks ?? []).length;
  const completed = (tasks ?? []).filter(task => task.completed).length;
  return { total, completed, active: total - completed };
}

function assertId(tasks, id) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new TypeError('Идентификатор задачи должен быть положительным целым числом.');
  }
  if ((tasks ?? []).some(task => task.id === id)) {
    throw new TypeError(`Задача с идентификатором ${id} уже существует.`);
  }
}

export function addTask(tasks, value, id) {
  assertId(tasks, id);
  return [...(tasks ?? []), { id, title: value.title, completed: false, priority: value.priority, categoryId: value.categoryId }];
}

export function updateTask(tasks, id, value) {
  let changed = false;
  const next = (tasks ?? []).map((task) => {
    if (task.id !== id) return task;
    changed = true;
    return { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId };
  });
  return changed ? next : tasks;
}

export function toggleTask(tasks, id) {
  let changed = false;
  const next = (tasks ?? []).map((task) => {
    if (task.id !== id) return task;
    changed = true;
    return { ...task, completed: !task.completed };
  });
  return changed ? next : tasks;
}

export function removeTask(tasks, id) {
  const next = (tasks ?? []).filter(task => task.id !== id);
  return next.length !== (tasks ?? []).length ? next : tasks;
}
