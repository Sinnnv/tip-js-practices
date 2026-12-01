import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

const REQUIRED_API_METHODS = Object.freeze([
  "loadInitialData", "getTasks", "createTask", "updateTask",
  "setTaskCompleted", "deleteTask", "resetDemoData",
]);

const REQUIRED_VIEW_METHODS = Object.freeze([
  "setListState", "setTasks", "setCategories", "setTotal", "setFormTask",
  "showFormErrors", "setMutationPending", "notify",
]);

// view — адаптер из dom-app.js. Контроллер не должен обращаться к document.
// Обязательные методы результата:
// start, applyFilters, refresh, submit, beginEdit, cancelEdit,
// toggleTask, deleteTask, resetData и destroy.
export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  if (!api || typeof api !== "object"
      || REQUIRED_API_METHODS.some((name) => typeof api[name] !== "function")) {
    throw new TypeError("api должен предоставлять все методы предметного API.");
  }
  if (!view || typeof view !== "object"
      || REQUIRED_VIEW_METHODS.some((name) => typeof view[name] !== "function")) {
    throw new TypeError("view должен предоставлять все методы представления.");
  }

  let tasks = [];
  let categories = null;
  let filters = {};
  let editingId = null;
  let loadNumber = 0;
  let loadController = null;
  let listState = "loading";

  function isStale(number) {
    return number !== loadNumber;
  }

  // Пока категории не получены, любой запрос использует loadInitialData:
  // после неудачной первой загрузки повтор также вернёт справочник.
  async function loadCurrentTasks() {
    const number = ++loadNumber;
    const requestFilters = { ...filters };
    loadController?.abort();
    const controller = new AbortController();
    loadController = controller;
    view.setListState("loading");
    try {
      const result = categories === null
        ? await api.loadInitialData(requestFilters, { signal: controller.signal })
        : await api.getTasks(requestFilters, { signal: controller.signal });
      if (isStale(number)) return;
      tasks = Array.isArray(result.tasks) ? result.tasks : [];
      if (Array.isArray(result.categories)) {
        categories = result.categories;
        view.setCategories(categories);
      }
      view.setTasks(tasks, categories ?? []);
      const total = result.meta && Number.isSafeInteger(result.meta.total)
        ? result.meta.total
        : tasks.length;
      view.setTotal(total);
      listState = tasks.length === 0 ? "empty" : "ready";
      view.setListState(listState);
    } catch (error) {
      if (isStale(number)) return;
      // Отмена при смене фильтров — управление потоком, а не ошибка интерфейса.
      if (error instanceof ApiError && error.kind === "aborted") return;
      listState = "error";
      view.setListState("error", messageForError(error));
    }
  }

  // Общая схема изменяющей операции: блокировка, запрос, уведомление,
  // повторный GET с текущими фильтрами и разблокировка в finally.
  async function runMutation(operation, successMessage) {
    view.setMutationPending(true);
    view.notify("", "");
    try {
      await operation();
      view.notify(successMessage, "success");
      await loadCurrentTasks();
      return true;
    } catch (error) {
      if (!(error instanceof ApiError && error.kind === "aborted")) {
        view.notify(messageForError(error), "error");
      }
      return false;
    } finally {
      view.setMutationPending(false);
    }
  }

  // Мгновенный отклик формы: пока POST и повторный GET выполняются,
  // отображается карточка из уже проверенного черновика с локальным
  // идентификатором (максимум известного списка + 1). Идентификатор по-прежнему
  // назначает сервер: после подтверждения POST выполняется полный GET,
  // который заменяет предпросмотр подтверждённым состоянием.
  // При ошибке записи предпросмотр откатывается к последнему подтверждённому списку.
  function showCreatedTaskPreview(value) {
    if (listState !== "ready") return false;
    const nextId = tasks.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const previewTasks = [...tasks, {
      id: nextId,
      title: value.title,
      completed: false,
      priority: value.priority,
      categoryId: value.categoryId,
    }];
    view.setTasks(previewTasks, categories ?? []);
    view.setTotal(previewTasks.length);
    view.setFormTask(null);
    return true;
  }

  return {
    start(initialFilters = {}) {
      filters = { ...initialFilters };
      return loadCurrentTasks();
    },

    applyFilters(nextFilters = {}) {
      filters = { ...nextFilters };
      return loadCurrentTasks();
    },

    refresh() {
      return loadCurrentTasks();
    },

    async submit(draft) {
      const validation = validateDraft(draft, categories ?? []);
      if (!validation.valid) {
        view.showFormErrors(validation.errors);
        return;
      }
      view.showFormErrors({});
      const value = validation.value;
      if (editingId === null) {
        const previewed = showCreatedTaskPreview(value);
        const success = await runMutation(() => api.createTask(value), "Задача добавлена.");
        if (previewed && !success) {
          // Черновая карточка не подтверждена сервером — возвращаем
          // последний подтверждённый список без перезагрузки.
          view.setTasks(tasks, categories ?? []);
          view.setTotal(tasks.length);
        }
        if (success) {
          editingId = null;
          view.setFormTask(null);
        }
        return;
      }
      const success = await runMutation(
        () => api.updateTask(editingId, value),
        "Изменения сохранены.",
      );
      if (success) {
        editingId = null;
        view.setFormTask(null);
      }
    },

    beginEdit(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task) {
        view.notify("Задача не найдена в текущем списке.", "error");
        return;
      }
      editingId = id;
      view.setFormTask(task);
    },

    cancelEdit() {
      editingId = null;
      view.setFormTask(null);
    },

    async toggleTask(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task) {
        view.notify("Задача не найдена в текущем списке.", "error");
        return;
      }
      await runMutation(
        () => api.setTaskCompleted(id, !task.completed),
        task.completed ? "Задача возвращена в работу." : "Задача завершена.",
      );
    },

    async deleteTask(id) {
      const success = await runMutation(() => api.deleteTask(id), "Задача удалена.");
      if (success && editingId === id) {
        editingId = null;
        view.setFormTask(null);
      }
    },

    async resetData() {
      await runMutation(() => api.resetDemoData(), "Учебные данные восстановлены.");
    },

    destroy() {
      // Номер делает любой поздний ответ устаревшим, отмена прерывает сам запрос.
      loadNumber += 1;
      loadController?.abort();
      loadController = null;
    },
  };
}
