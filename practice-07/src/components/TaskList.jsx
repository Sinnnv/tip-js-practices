import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete }) {
  const categoryNameById = new Map(categories.map(category => [category.id, category.name]));

  return (
    <section aria-label="Список задач">
      <h2>Задачи</h2>
      <p role="status">Найдено: {tasks.length}</p>
      {tasks.length === 0
        ? <p>Подходящих задач нет. Измените фильтры или создайте новую задачу.</p>
        : (
          <ul>
            {tasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                categoryName={categoryNameById.get(task.categoryId)}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
    </section>
  );
}
