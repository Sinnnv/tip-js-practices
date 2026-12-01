import { demoTasks } from "../src/data.js";
import { getPendingTasks } from "../src/task-service.js";

console.log("Исходный demoTasks (id, completed):");
console.log(demoTasks.map((t) => ({ id: t.id, completed: t.completed })));

console.log("\n--- getPendingTasks(demoTasks) ---");
const pending = getPendingTasks(demoTasks);
console.log("id невыполненных:", pending.map((t) => t.id));
console.log("Длина:", pending.length);

console.log("\n--- getPendingTasks([]) ---");
const empty = getPendingTasks([]);
console.log("Результат:", empty);
console.log("Длина:", empty.length);

console.log("\n--- Сохранность исходного массива ---");
console.log("id в demoTasks:", demoTasks.map((t) => t.id));
console.log("completed в demoTasks:", demoTasks.map((t) => t.completed));
console.log("demoTasks не изменён:", demoTasks.length === 4);