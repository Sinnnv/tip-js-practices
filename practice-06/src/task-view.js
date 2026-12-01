const PRIORITY_LABELS = Object.freeze({
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createActionButton(action, label) {
  const button = element("button");
  button.type = "button";
  button.dataset.action = action;
  button.append(element("span", "action-label", label));
  return button;
}

// Данные с сервера считаются недоверенным текстом и вставляются
// только через textContent: разметка в названии не исполняется.
export function createTaskElement(task, category) {
  const item = element("li", "task-card");
  if (task.completed) item.classList.add("is-completed");
  item.dataset.taskId = String(task.id);

  item.append(element("h3", "task-title", task.title));

  const statusLabel = task.completed ? "Выполнена" : "В работе";
  const priorityLabel = PRIORITY_LABELS[task.priority] ?? task.priority;
  const meta = element("div", "task-meta");
  meta.append(
    element("span", "task-status", statusLabel),
    element("span", "task-priority", `Приоритет: ${priorityLabel}`),
    element("span", "task-category", category?.name ?? "Без категории"),
  );
  item.append(meta);

  const actions = element("div", "task-actions");
  actions.append(
    createActionButton("toggle", task.completed ? "Вернуть в работу" : "Завершить"),
    createActionButton("edit", "Изменить"),
    createActionButton("delete", "Удалить"),
  );
  item.append(actions);
  return item;
}

// replaceChildren заменяет содержимое целиком, поэтому повторная
// отрисовка не накапливает старые карточки.
export function renderTaskList(list, tasks, categories) {
  const categoryById = new Map((categories ?? []).map((category) => [category.id, category]));
  const items = (tasks ?? []).map((task) => createTaskElement(task, categoryById.get(task.categoryId)));
  list.replaceChildren(...items);
}
