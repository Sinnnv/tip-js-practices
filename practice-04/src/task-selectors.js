export function getVisibleTasks(tasks, filter = "all") {
  // Реализация all/pending/completed из ПР3: новый массив, порядок и объекты сохраняются.
  if (filter === "pending") {
    return tasks.filter((task) => task.completed === false);
  }
  if (filter === "completed") {
    return tasks.filter((task) => task.completed === true);
  }
  return tasks.slice();
}
