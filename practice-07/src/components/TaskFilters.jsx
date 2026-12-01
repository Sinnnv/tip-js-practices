export default function TaskFilters({ filters, categories, onChange }) {
  const setField = (name, value) => onChange({ ...filters, [name]: value });
  const emptyFilters = { q: '', completed: '', priority: '', categoryId: '' };

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>
      <form onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="filter-query">Поиск</label>
          <input
            id="filter-query"
            type="search"
            value={filters.q}
            placeholder="Фрагмент названия"
            onChange={(event) => setField('q', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-completed">Статус</label>
          <select
            id="filter-completed"
            value={filters.completed}
            onChange={(event) => setField('completed', event.target.value)}
          >
            <option value="">Все</option>
            <option value="false">В работе</option>
            <option value="true">Выполненные</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-priority">Приоритет</label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(event) => setField('priority', event.target.value)}
          >
            <option value="">Все</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-category">Категория</label>
          <select
            id="filter-category"
            value={filters.categoryId}
            onChange={(event) => setField('categoryId', event.target.value)}
          >
            <option value="">Все</option>
            {categories.map(category => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={() => onChange(emptyFilters)}>Сбросить фильтры</button>
      </form>
    </section>
  );
}
