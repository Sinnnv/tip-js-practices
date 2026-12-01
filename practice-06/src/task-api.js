import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function isTask(value) {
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

export function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function assertPositiveId(id, name = "id") {
  if (!isPositiveSafeInteger(id)) {
    throw new TypeError(`${name} должен быть положительным безопасным целым числом.`);
  }
  return id;
}

// Фильтры проверяются до сетевого запроса: строка "false" у completed
// не должна превращаться в булево значение через Boolean().
function normalizeFilters(filters = {}) {
  if (filters === null || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("filters должен быть объектом.");
  }
  const normalized = {};
  for (const [name, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(name)) {
      throw new TypeError(`Неизвестный фильтр списка: ${name}.`);
    }
    if (value === undefined) continue;
    if (name === "completed") {
      if (typeof value !== "boolean") {
        throw new TypeError("Фильтр completed должен быть логическим значением.");
      }
      normalized.completed = value;
    } else if (name === "priority") {
      if (!ALLOWED_PRIORITIES.has(value)) {
        throw new TypeError("Фильтр priority должен быть low, medium или high.");
      }
      normalized.priority = value;
    } else if (name === "categoryId") {
      if (!isPositiveSafeInteger(value)) {
        throw new TypeError("Фильтр categoryId должен быть положительным целым числом.");
      }
      normalized.categoryId = value;
    } else if (name === "q") {
      if (typeof value !== "string") {
        throw new TypeError("Фильтр q должен быть строкой.");
      }
      const trimmed = value.trim();
      if (trimmed.length > 100) {
        throw new TypeError("Фильтр q не может быть длиннее 100 символов.");
      }
      if (trimmed !== "") normalized.q = trimmed;
    }
  }
  return normalized;
}

function assertListPayload(payload, subject) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw invalidResponse(`Сервер вернул список ${subject} неожиданного формата.`);
  }
  const itemCheck = subject === "задач" ? isTask : isCategory;
  if (!payload.data.every(itemCheck)) {
    throw invalidResponse(`Сервер вернул запись, не соответствующую схеме ${subject}.`);
  }
  return payload;
}

function assertTaskPayload(payload, subject) {
  if (!payload || typeof payload !== "object" || !isTask(payload.data)) {
    throw invalidResponse(`Сервер вернул ${subject} неожиданного формата.`);
  }
  return payload.data;
}

// Методы результата:
// getTasks, getTaskById, getCategories, loadInitialData, createTask, updateTask,
// setTaskCompleted, deleteTask и resetDemoData.
// Последний аргумент каждого метода данных — { signal }.
export function createTaskApi(client) {
  if (!client || typeof client !== "object" || typeof client.requestJson !== "function") {
    throw new TypeError("client должен предоставлять асинхронный метод requestJson.");
  }

  async function getTasks(filters = {}, options = {}) {
    const query = normalizeFilters(filters);
    const payload = assertListPayload(
      await client.requestJson("/tasks", { query, signal: options.signal }),
      "задач",
    );
    return { tasks: payload.data, meta: payload.meta ?? { total: payload.data.length } };
  }

  async function getCategories(options = {}) {
    const payload = assertListPayload(
      await client.requestJson("/categories", { signal: options.signal }),
      "категорий",
    );
    return payload.data;
  }

  async function getTaskById(id, options = {}) {
    assertPositiveId(id);
    return assertTaskPayload(
      await client.requestJson(`/tasks/${id}`, { signal: options.signal }),
      "задачу",
    );
  }

  async function loadInitialData(filters = {}, options = {}) {
    const [taskResult, categoryList] = await Promise.all([
      getTasks(filters, options),
      getCategories(options),
    ]);
    return { tasks: taskResult.tasks, categories: categoryList, meta: taskResult.meta };
  }

  async function createTask(draft, options = {}) {
    // Содержимое черновика проверяет форма и повторно сервер,
    // поэтому здесь проверяется только структура объекта.
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      throw new TypeError("draft должен быть объектом с полями задачи.");
    }
    return assertTaskPayload(
      await client.requestJson("/tasks", { method: "POST", body: draft, signal: options.signal }),
      "созданную задачу",
    );
  }

  async function updateTask(id, changes, options = {}) {
    assertPositiveId(id);
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
      throw new TypeError("changes должен быть объектом с изменяемыми полями.");
    }
    return assertTaskPayload(
      await client.requestJson(`/tasks/${id}`, {
        method: "PATCH", body: changes, signal: options.signal,
      }),
      "изменённую задачу",
    );
  }

  async function setTaskCompleted(id, completed, options = {}) {
    assertPositiveId(id);
    if (typeof completed !== "boolean") {
      throw new TypeError("completed должен быть логическим значением.");
    }
    return assertTaskPayload(
      await client.requestJson(`/tasks/${id}`, {
        method: "PATCH", body: { completed }, signal: options.signal,
      }),
      "задачу с изменённым статусом",
    );
  }

  async function deleteTask(id, options = {}) {
    assertPositiveId(id);
    const result = await client.requestJson(`/tasks/${id}`, {
      method: "DELETE", signal: options.signal,
    });
    // 204 без тела преобразуется в null: любой другой результат — нарушение контракта.
    if (result !== null) {
      throw invalidResponse("Ожидался пустой ответ на удаление задачи.");
    }
    return null;
  }

  async function resetDemoData(options = {}) {
    const payload = await client.requestJson("/debug/reset", {
      method: "POST", signal: options.signal,
    });
    if (!payload || typeof payload !== "object"
        || !payload.data || typeof payload.data !== "object"
        || payload.data.reset !== true
        || !Number.isSafeInteger(payload.data.total)) {
      throw invalidResponse("Сервер вернул неожиданное подтверждение сброса данных.");
    }
    return payload.data;
  }

  return {
    getTasks,
    getCategories,
    getTaskById,
    loadInitialData,
    createTask,
    updateTask,
    setTaskCompleted,
    deleteTask,
    resetDemoData,
  };
}
