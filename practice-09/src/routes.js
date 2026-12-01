import { Router } from 'express';
import { ApiError } from './errors.js';
import { parsePositiveId, parseFilters } from './validation.js';

export function createRouter(store) {
  const router = Router({ caseSensitive: true });

  router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });

  router.get('/tasks', (req, res, next) => {
    try {
      // Query-строка не является частью пути маршрута и разбирается
      // из оригинального адреса запроса; база нужна только для разбора.
      const url = new URL(req.originalUrl, 'http://localhost');
      const filters = parseFilters(url.searchParams);
      const data = store.listTasks(filters);
      // meta.total — размер полученной выборки, а не всего хранилища.
      res.json({ data, meta: { total: data.length, filters } });
    } catch (error) {
      next(error);
    }
  });

  router.get('/tasks/:id', (req, res, next) => {
    try {
      // Express уже декодировал req.params.id; повторное декодирование не нужно.
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        throw new ApiError(400, 'INVALID_ID', 'Идентификатор задачи должен быть положительным целым числом без ведущих нулей.');
      }
      const task = store.getTask(id);
      if (!task) {
        throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
      }
      res.json({ data: task });
    } catch (error) {
      next(error);
    }
  });

  // 405 регистрируется после GET-маршрутов: иначе он перехватил бы чтение.
  // Проверка существования задачи для неподдерживаемых методов не выполняется.
  const methodNotAllowed = (req, res, next) => {
    res.set('Allow', 'GET, HEAD, OPTIONS');
    next(new ApiError(405, 'METHOD_NOT_ALLOWED', 'Для этого маршрута разрешены только GET, HEAD и OPTIONS.'));
  };
  router.all('/health', methodNotAllowed);
  router.all('/categories', methodNotAllowed);
  router.all('/tasks', methodNotAllowed);
  router.all('/tasks/:id', methodNotAllowed);

  return router;
}
