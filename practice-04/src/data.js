// Перед началом ПР4 заменить этот файл собственной проверенной версией из ПР3.
// Общий контрольный набор не изменяется: он используется в автоматических проверках.
export const demoTasks = [
  { id: 1, title: "Изучить функции", completed: true, priority: "medium" },
  { id: 4, title: "Подготовить модель задач", completed: false, priority: "high" },
  { id: 7, title: "Проверить методы массивов", completed: false, priority: "low" },
  { id: 10, title: "Оформить README", completed: true, priority: "medium" },
];

// Индивидуальный вариант 6 (тематика «Проверка пользовательского интерфейса»),
// перенесён из ПР3. Исходные id варианта: [11, 23, 37, 41, 58, 64].
// Выполнены 4 из 6 (прогресс 66.7%); третья задача (id 37) не выполнена,
// поэтому её удаление не меняет количество выполненных.
export const variantNumber = 6;
export const variantTasks = [
  { id: 11, title: "Изучить требования к интерфейсу", completed: true, priority: "high" },
  { id: 23, title: "Составить чек-лист проверки форм", completed: false, priority: "medium" },
  { id: 37, title: "Проверить клавиатурную навигацию", completed: false, priority: "low" },
  { id: 41, title: "Проверить сообщения об ошибках формы", completed: true, priority: "high" },
  { id: 58, title: "Протестировать фильтры и поиск", completed: true, priority: "medium" },
  { id: 64, title: "Оформить отчёт по проверке интерфейса", completed: true, priority: "low" },
];
