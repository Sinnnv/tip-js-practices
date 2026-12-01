import { useEffect, useRef, useState } from 'react';

// Основное задание ПР8. Реализовать эффекты и операции по контракту методички.
// api передаётся зависимостью, поэтому хук проверяется без настоящей сети.
export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  // Счётчик обновлений: его рост запускает новый GET с актуальными фильтрами.
  const [revision, setRevision] = useState(0);

  const mountedRef = useRef(true);
  // Немедленная блокировка повторной мутации: state недостаточно,
  // потому что два синхронных вызова увидят одно и то же состояние.
  const mutationRef = useRef(null);

  // Служебный эффект монтирования: в StrictMode setup восстанавливает
  // признак активности, cleanup помечает размонтирование и отменяет мутацию.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationRef.current?.controller.abort();
    };
  }, []);

  // Поля извлекаются до эффекта: зависимости остаются примитивами,
  // snapshot не входит в зависимости — он является результатом загрузки.
  const { q = '', completed = '', priority = '', categoryId = '' } = filters ?? {};

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setStatus('loading');
    setError(null);
    async function run() {
      try {
        const next = await api.loadInitialData(
          { q, completed, priority, categoryId },
          { signal: controller.signal },
        );
        // Проверка актуальности нужна и в успехе, и в ошибке:
        // отмена не гарантирует, что источник не вернёт результат.
        if (!active) return;
        setSnapshot(next);
        setStatus('ready');
        setError(null);
      } catch (loadError) {
        if (!active || controller.signal.aborted) return;
        setError(loadError);
        setStatus('error');
      }
    }
    void run();
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision(value => value + 1);
  }

  // Общая функция мутации: блокировка через ref, отдельный контроллер,
  // раздельные результаты записи и последующего чтения.
  async function mutate(operation) {
    if (!mountedRef.current) return false;
    if (mutationRef.current) return false;
    const controller = new AbortController();
    mutationRef.current = { controller };
    setPending(true);
    setMutationError(null);
    let success = false;
    try {
      await operation(controller.signal);
      if (!mountedRef.current) return false;
      success = true;
    } catch (mutationError) {
      if (mountedRef.current && !controller.signal.aborted) {
        setMutationError(mutationError);
      }
      success = false;
    } finally {
      // Освобождается только контроллер своей операции.
      if (mutationRef.current?.controller === controller) mutationRef.current = null;
      if (mountedRef.current) setPending(false);
    }
    if (success) setRevision(value => value + 1);
    return success;
  }

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    refresh,
    saveTask(id, value) {
      return id === null
        ? mutate(signal => api.createTask(value, { signal }))
        : mutate(signal => api.updateTask(id, value, { signal }));
    },
    toggleTask(task) {
      return mutate(signal => api.setTaskCompleted(task.id, !task.completed, { signal }));
    },
    deleteTask(id) {
      return mutate(signal => api.deleteTask(id, { signal }));
    },
    resetData() {
      return mutate(signal => api.resetDemoData({ signal }));
    },
  };
}
