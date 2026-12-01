import { ApiError } from './errors.js';

// raw: строка; результат: безопасное положительное целое либо null.
// Строка должна быть полным положительным целым без ведущих нулей:
// одного parseInt недостаточно, он принял бы начало строки '4abc'.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

const ALLOWED_NAMES = new Set(['completed', 'priority', 'categoryId', 'q']);
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);

function invalidQuery(message) {
  return new ApiError(400, 'INVALID_QUERY', message);
}

// URLSearchParams -> { completed: boolean|null, priority: string|null,
// categoryId: number|null, q: string }. Ошибка: ApiError(400, 'INVALID_QUERY', ...).
// Неизвестные и повторяющиеся параметры запрещены. Порядок проверки:
// имена, повторения, значения.
export function parseFilters(searchParams) {
  const result = { completed: null, priority: null, categoryId: null, q: '' };

  // Преобразование в обычный объект потеряло бы сведения о повторениях,
  // поэтому сначала проверяются имена, затем повторения каждого имени.
  for (const name of new Set(searchParams.keys())) {
    if (!ALLOWED_NAMES.has(name)) {
      throw invalidQuery(`Неизвестный параметр запроса: ${name}.`);
    }
  }
  for (const name of ALLOWED_NAMES) {
    const values = searchParams.getAll(name);
    if (values.length > 1) {
      throw invalidQuery(`Параметр ${name} указан более одного раза.`);
    }
  }

  const completed = searchParams.get('completed');
  if (completed !== null) {
    // Строка 'false' требует явного сравнения: Boolean('false') равно true.
    if (completed === 'true') result.completed = true;
    else if (completed === 'false') result.completed = false;
    else throw invalidQuery('Параметр completed должен быть строкой true или false.');
  }

  const priority = searchParams.get('priority');
  if (priority !== null) {
    if (!ALLOWED_PRIORITIES.has(priority)) {
      throw invalidQuery('Параметр priority должен быть low, medium или high.');
    }
    result.priority = priority;
  }

  const categoryId = searchParams.get('categoryId');
  if (categoryId !== null) {
    const value = parsePositiveId(categoryId);
    if (value === null) {
      throw invalidQuery('Параметр categoryId должен быть положительным целым числом без ведущих нулей.');
    }
    result.categoryId = value;
  }

  const q = searchParams.get('q');
  if (q !== null) {
    const trimmed = q.trim();
    if (trimmed.length > 100) {
      throw invalidQuery('Параметр q не может быть длиннее 100 символов после удаления пробелов по краям.');
    }
    result.q = trimmed;
  }

  return result;
}
