import { getTaskStats } from "./task-service.js";

// Перенесённая реализация ПР3, карточка расширена действием edit.
// Здесь создаётся DOM, но не изменяются данные и localStorage.

const PRIORITY_LABELS = new Map([
  ["low", "Низкий"],
  ["medium", "Средний"],
  ["high", "Высокий"],
]);

function createAction(action, labelText, ariaPressed = null) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;
  if (ariaPressed !== null) {
    button.setAttribute("aria-pressed", ariaPressed);
  }
  const label = document.createElement("span");
  label.className = "action-label";
  label.textContent = labelText;
  button.append(label);
  return button;
}

export function createTaskElement(task) {
  const card = document.createElement("li");
  card.className = task.completed ? "task-card is-completed" : "task-card";
  card.dataset.taskId = String(task.id);

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;
  card.append(title);

  const status = document.createElement("p");
  status.className = "task-status";
  status.textContent = task.completed ? "Выполнена" : "В работе";
  card.append(status);

  const priority = document.createElement("p");
  priority.className = "task-priority";
  priority.textContent = PRIORITY_LABELS.get(task.priority) ?? "Средний";
  card.append(priority);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    createAction("toggle", "Выполнена", task.completed ? "true" : "false"),
    createAction("edit", "Изменить"),
    createAction("delete", "Удалить"),
  );
  card.append(actions);
  return card;
}

export function renderTaskList(listElement, tasks) {
  listElement.replaceChildren(...tasks.map((task) => createTaskElement(task)));
}

export function renderSummary(summaryElement, tasks, visibleCount) {
  const stats = getTaskStats(tasks);
  const values = new Map([
    ["total", String(stats.total)],
    ["completed", String(stats.completed)],
    ["pending", String(stats.pending)],
    ["progress", `${stats.progress.toFixed(1)}%`],
    ["visible", String(visibleCount)],
  ]);
  for (const [statName, value] of values) {
    const node = summaryElement.querySelector(`[data-stat="${statName}"]`);
    if (node) {
      node.textContent = value;
    }
  }
}

export function renderEmptyState(messageElement, total, visibleCount) {
  if (total === 0 && visibleCount === 0) {
    messageElement.textContent = "Список задач пуст.";
    messageElement.hidden = false;
    return;
  }
  if (total > 0 && visibleCount === 0) {
    messageElement.textContent = "Нет задач по выбранному фильтру.";
    messageElement.hidden = false;
    return;
  }
  messageElement.textContent = "";
  messageElement.hidden = true;
}
