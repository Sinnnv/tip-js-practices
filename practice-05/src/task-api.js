import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function requireRequestJson(candidate) {
  if (
    !candidate
    || typeof candidate !== "object"
    || typeof candidate.requestJson !== "function"
  ) {
    throw new TypeError("client должен быть объектом с функцией requestJson.");
  }
}

function normalizeFilters(filters) {
  if (!filters || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("filters должен быть объектом с допустимыми фильтрами.");
  }
  for (const name of Object.keys(filters)) {
    if (!ALLOWED_FILTERS.has(name)) {
      throw new TypeError(`Неизвестный фильтр: ${name}.`);
    }
  }
  const normalized = {};
  if (filters.completed !== undefined) {
    if (typeof filters.completed !== "boolean") {
      throw new TypeError("Фильтр completed должен быть логическим значением.");
    }
    normalized.completed = filters.completed;
  }
  if (filters.priority !== undefined) {
    if (!ALLOWED_PRIORITIES.has(filters.priority)) {
      throw new TypeError("Фильтр priority должен быть low, medium или high.");
    }
    normalized.priority = filters.priority;
  }
  if (filters.categoryId !== undefined) {
    if (!isPositiveSafeInteger(filters.categoryId)) {
      throw new TypeError("Фильтр categoryId должен быть положительным целым числом.");
    }
    normalized.categoryId = filters.categoryId;
  }
  if (filters.q !== undefined) {
    if (typeof filters.q !== "string") {
      throw new TypeError("Фильтр q должен быть строкой.");
    }
    const q = filters.q.trim();
    if (q.length > 100) {
      throw new TypeError("Фильтр q не должен быть длиннее 100 символов.");
    }
    normalized.q = q;
  }
  return normalized;
}

function checkMetaTotal(payload, expectedCount, subject) {
  const meta = payload.meta;
  if (
    !meta
    || typeof meta !== "object"
    || Array.isArray(meta)
    || !Number.isSafeInteger(meta.total)
    || meta.total !== expectedCount
  ) {
    throw invalidResponse(
      `Ответ API должен содержать meta.total, равный количеству полученных ${subject}.`,
    );
  }
}

function validateTaskCollection(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ API должен содержать массив задач в поле data.");
  }
  const seenIds = new Set();
  for (const task of payload.data) {
    if (!isTask(task)) {
      throw invalidResponse("Сервер вернул задачу, не соответствующую схеме.");
    }
    if (seenIds.has(task.id)) {
      throw invalidResponse("Сервер вернул задачи с повторяющимися идентификаторами.");
    }
    seenIds.add(task.id);
  }
  checkMetaTotal(payload, payload.data.length, "задач");
  return { tasks: payload.data, meta: payload.meta };
}

function validateSingleTask(payload) {
  if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
    throw invalidResponse("Ответ API должен содержать одну задачу в поле data.");
  }
  return payload.data;
}

function validateCategoryCollection(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse("Ответ API должен содержать массив категорий в поле data.");
  }
  const seenIds = new Set();
  for (const category of payload.data) {
    if (!isCategory(category)) {
      throw invalidResponse("Сервер вернул категорию, не соответствующую схеме.");
    }
    if (seenIds.has(category.id)) {
      throw invalidResponse("Сервер вернул категории с повторяющимися идентификаторами.");
    }
    seenIds.add(category.id);
  }
  checkMetaTotal(payload, payload.data.length, "категорий");
  return payload.data;
}

// client — объект, созданный createApiClient.
// Контракт результата:
// getTasks(filters) -> Promise<{ tasks, meta }>
// getTaskById(id) -> Promise<task>
// getCategories() -> Promise<category[]>
// loadInitialData(filters) -> Promise<{ tasks, categories, meta }>
export function createTaskApi(client) {
  requireRequestJson(client);

  async function getTasks(filters = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", { query });
    return validateTaskCollection(payload);
  }

  async function getTaskById(id) {
    if (!isPositiveSafeInteger(id)) {
      throw new TypeError("id задачи должен быть положительным целым числом.");
    }
    const payload = await client.requestJson(`/tasks/${id}`);
    return validateSingleTask(payload);
  }

  async function getCategories() {
    const payload = await client.requestJson("/categories");
    return validateCategoryCollection(payload);
  }

  async function loadInitialData(filters = {}) {
    // Оба запроса начинаются до первого await: загрузка идёт параллельно.
    const tasksPromise = getTasks(filters);
    const categoriesPromise = getCategories();
    const [tasksResult, categories] = await Promise.all([tasksPromise, categoriesPromise]);
    return { tasks: tasksResult.tasks, categories, meta: tasksResult.meta };
  }

  return { getTasks, getTaskById, getCategories, loadInitialData };
}
