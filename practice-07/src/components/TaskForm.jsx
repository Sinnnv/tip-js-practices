import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

function createDraft(categories, initialTask) {
  if (initialTask) {
    return {
      title: initialTask.title,
      priority: initialTask.priority,
      categoryId: String(initialTask.categoryId),
    };
  }
  return {
    title: '',
    priority: 'medium',
    categoryId: categories.length > 0 ? String(categories[0].id) : '',
  };
}

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => createDraft(categories, initialTask));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  const setField = (name, value) => {
    setDraft(previous => ({ ...previous, [name]: value }));
    setErrors(previous => {
      if (!previous[name]) return previous;
      const { [name]: removed, ...rest } = previous;
      return rest;
    });
  };

  function handleSubmit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    if (!result.valid) {
      setErrors(result.errors);
      setMessage('Проверьте правильность заполнения полей.');
      return;
    }
    setErrors({});
    // onSave синхронный: true — изменение принято, false — сохранение не состоялось.
    const accepted = onSave(result.value);
    if (accepted) {
      setMessage(initialTask ? 'Изменения сохранены.' : 'Задача добавлена.');
      setDraft(createDraft(categories, null));
    } else {
      setMessage('Сохранить задачу не удалось: запись уже отсутствует в наборе.');
    }
  }

  return (
    <section aria-label="Форма задачи">
      <h2>{initialTask ? 'Редактирование задачи' : 'Добавление задачи'}</h2>
      <p role="status">{message}</p>
      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="task-title">Название</label>
          <input
            id="task-title"
            type="text"
            value={draft.title}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby="task-title-error"
            onChange={(event) => setField('title', event.target.value)}
          />
          <small>От 1 до 100 символов без крайних пробелов.</small>
          {errors.title && <p id="task-title-error">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="task-priority">Приоритет</label>
          <select
            id="task-priority"
            value={draft.priority}
            aria-invalid={errors.priority ? true : undefined}
            aria-describedby="task-priority-error"
            onChange={(event) => setField('priority', event.target.value)}
          >
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
          {errors.priority && <p id="task-priority-error">{errors.priority}</p>}
        </div>
        <div>
          <label htmlFor="task-category">Категория</label>
          <select
            id="task-category"
            value={draft.categoryId}
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby="task-category-error"
            onChange={(event) => setField('categoryId', event.target.value)}
          >
            <option value="">Выберите категорию</option>
            {categories.map(category => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
          {errors.categoryId && <p id="task-category-error">{errors.categoryId}</p>}
        </div>
        <button type="submit">{initialTask ? 'Сохранить изменения' : 'Добавить задачу'}</button>
        {initialTask && <button type="button" onClick={onCancel}>Отменить редактирование</button>}
      </form>
    </section>
  );
}
