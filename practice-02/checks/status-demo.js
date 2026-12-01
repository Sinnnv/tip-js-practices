import { demoTasks } from "../src/data.js";
import { setTaskCompleted, findTaskById } from "../src/task-service.js";

console.log("=== Проверка 1: успешное изменение id=4 на true ===");
console.log("Исходный статус id=4:", findTaskById(demoTasks, 4).completed);

const result = setTaskCompleted(demoTasks, 4, true);

if (result.ok) {
  console.log("Новый статус id=4:", findTaskById(result.tasks, 4).completed);
  console.log("Исходный статус id=4 (demoTasks):", findTaskById(demoTasks, 4).completed);
  console.log("Массивы разные (result.tasks !== demoTasks):", result.tasks !== demoTasks);
  console.log("Объекты id=4 разные:", findTaskById(result.tasks, 4) !== findTaskById(demoTasks, 4));
} else {
  console.log("Ошибка:", result.error);
}

console.log("\n=== Проверка 2: отказ для id=777 ===");
const fail = setTaskCompleted(demoTasks, 777, true);
console.log("Результат:", fail);
console.log("demoTasks не изменён (длина 4):", demoTasks.length === 4);
console.log("Статус id=4 в demoTasks остался false:", findTaskById(demoTasks, 4).completed === false);