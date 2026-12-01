import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { addTask, removeTask, selectTasks, getTaskStats, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);

  // Производные значения вычисляются при каждом рендере и не хранятся в состоянии.
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = editingId === null
    ? null
    : tasks.find(task => task.id === editingId) ?? null;

  function nextTaskId(previous) {
    return previous.reduce((max, task) => Math.max(max, task.id), 0) + 1;
  }

  function handleSave(value) {
    if (editingId === null) {
      setTasks(previous => addTask(previous, value, nextTaskId(previous)));
      return true;
    }
    // Редактируемая запись может быть удалена в другом окне или исчезнуть
    // из набора: сохранение по несуществующему id отклоняется.
    if (!tasks.some(task => task.id === editingId)) return false;
    setTasks(previous => updateTask(previous, editingId, value));
    setEditingId(null);
    return true;
  }

  function handleToggle(id) {
    setTasks(previous => toggleTask(previous, id));
  }

  function handleEdit(id) {
    setEditingId(id);
  }

  function handleCancelEdit() {
    setEditingId(null);
  }

  // Подтверждение удаления выполняется до изменения массива.
  function handleDelete(id) {
    if (!window.confirm('Удалить задачу?')) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: данные в памяти. Обновление страницы восстанавливает исходный набор.</p>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={handleCancelEdit}
      />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </main>
  );
}
