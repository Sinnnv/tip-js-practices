const PRIORITY_LABELS = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className={task.completed ? 'task-card is-completed' : 'task-card'}>
      <h3 className="task-title">{task.title}</h3>
      <div className="task-meta">
        <span className="task-status">{task.completed ? 'Выполнена' : 'В работе'}</span>
        <span>Приоритет: {PRIORITY_LABELS[task.priority] ?? task.priority}</span>
        <span>{categoryName ?? 'Без категории'}</span>
      </div>
      <div className="task-actions">
        <button type="button" onClick={() => onToggle(task.id)}>
          {task.completed ? 'Вернуть в работу' : 'Завершить'}
        </button>
        <button type="button" onClick={() => onEdit(task.id)}>Редактировать</button>
        <button type="button" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>
    </li>
  );
}
