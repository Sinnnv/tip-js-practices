-- Индивидуальный вариант № 6.
-- Задание: невыполненные задачи категории «Проект», кроме низкого приоритета.
-- Ожидаемые id на исходном наборе: 4, 28, 34.
-- Только SELECT: результат воспроизводится на исходном наборе без изменений данных.

SELECT
  t.id,
  t.title,
  t.completed,
  t.priority,
  c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
WHERE c.name = 'Проект' AND NOT t.completed AND t.priority <> 'low'
ORDER BY t.id;
