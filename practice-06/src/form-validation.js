const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

const TITLE_ERROR = "Название должно содержать от 1 до 100 символов без крайних пробелов.";
const PRIORITY_ERROR = "Приоритет должен быть одним из значений: low, medium, high.";
const CATEGORY_ERROR = "Выберите категорию из загруженного справочника.";

// Возвращает { valid, value, errors }.
// value содержит нормализованные title, priority и числовой categoryId.
export function validateTaskDraft(draft, categories) {
  const errors = {};
  const source = draft && typeof draft === "object" ? draft : {};

  // Название: строка длиной 1-100 после trim; нестроковое значение тоже ошибка.
  const title = typeof source.title === "string" ? source.title.trim() : "";
  if (title.length < 1 || title.length > 100) {
    errors.title = TITLE_ERROR;
  }

  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = PRIORITY_ERROR;
  }

  // Значение поля select приходит строкой; "2x" числом не считается,
  // поэтому требуется полная строка цифр.
  const rawCategoryId = source.categoryId;
  let categoryId = null;
  if (typeof rawCategoryId === "number" && Number.isSafeInteger(rawCategoryId)) {
    categoryId = rawCategoryId;
  } else if (typeof rawCategoryId === "string" && /^\d+$/.test(rawCategoryId.trim())) {
    categoryId = Number(rawCategoryId.trim());
  }
  const categoryExists = categoryId !== null
    && Array.isArray(categories)
    && categories.some((category) => category?.id === categoryId);
  if (!categoryExists) {
    categoryId = null;
    errors.categoryId = CATEGORY_ERROR;
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    value: valid ? { title, priority: source.priority, categoryId } : null,
    errors,
  };
}
