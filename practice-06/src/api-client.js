export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

// Соединяет абсолютный baseUrl, путь и непустые query-параметры.
// Пустая строка и undefined не попадают в запрос, значения кодируются автоматически.
// Сегмент пути baseUrl (например "/api") сохраняется: /tasks присоединяется к нему.
export function buildUrl(baseUrl, path, query = {}) {
  const base = new URL(baseUrl);
  const basePath = base.pathname.replace(/\/+$/, "");
  const joinedPath = `${basePath}/${String(path).replace(/^\/+/, "")}`;
  const url = new URL(joinedPath, base);
  for (const [name, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === "") continue;
    url.searchParams.set(name, String(value));
  }
  return url.href;
}

// requestJson(path, { method, query, body, signal, timeoutMs } = {})
// поддерживает GET, POST, PATCH и DELETE; ответ 204 преобразуется в null.
export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 3000,
} = {}) {
  if (typeof baseUrl !== "string" || baseUrl.trim() === "") {
    throw new TypeError("baseUrl должен быть непустой строкой.");
  }
  let base;
  try {
    base = new URL(baseUrl);
  } catch {
    throw new TypeError("baseUrl должен быть корректным абсолютным URL.");
  }
  if (base.protocol !== "http:" && base.protocol !== "https:") {
    throw new TypeError("baseUrl должен использовать протокол http или https.");
  }
  if (base.search !== "" || base.hash !== "") {
    throw new TypeError("baseUrl не должен содержать query-параметры или фрагмент.");
  }
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом.");
  }

  async function requestJson(path, {
    method = "GET",
    query = {},
    body,
    signal,
    timeoutMs: perCallTimeout,
  } = {}) {
    if (typeof path !== "string" || !path.startsWith("/")) {
      throw new TypeError("path должен быть строкой, начинающейся с '/'.");
    }
    const normalizedMethod = String(method ?? "GET").toUpperCase();
    if (!ALLOWED_METHODS.has(normalizedMethod)) {
      throw new TypeError(`Метод ${normalizedMethod} не поддерживается общим клиентом.`);
    }
    if (body !== undefined && normalizedMethod === "GET") {
      throw new TypeError("GET-запрос не может содержать тело.");
    }
    if (perCallTimeout !== undefined
        && (!Number.isSafeInteger(perCallTimeout) || perCallTimeout <= 0)) {
      throw new TypeError("timeoutMs должен быть положительным целым числом.");
    }

    // Content-Type добавляется только при наличии тела: без тела он не нужен
    // и вызывал бы лишний CORS preflight.
    const headers = { Accept: "application/json" };
    let requestBody;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      requestBody = JSON.stringify(body);
    }

    const fullUrl = buildUrl(baseUrl, path, query);
    const effectiveTimeout = perCallTimeout ?? timeoutMs;
    const timeoutSignal = AbortSignal.timeout(effectiveTimeout);
    const combinedSignal = signal
      ? AbortSignal.any([timeoutSignal, signal])
      : timeoutSignal;

    let response;
    try {
      response = await fetchFn(fullUrl, {
        method: normalizedMethod,
        headers,
        body: requestBody,
        signal: combinedSignal,
      });
    } catch (error) {
      // Сначала проверяется внешняя отмена, затем тайм-аут, затем сеть.
      if (signal?.aborted) {
        throw new ApiError("Запрос отменён.", {
          kind: "aborted", url: fullUrl, cause: error,
        });
      }
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new ApiError("Истекло время ожидания ответа сервера.", {
          kind: "timeout", url: fullUrl, cause: error,
        });
      }
      throw new ApiError("Не удалось выполнить сетевой запрос.", {
        kind: "network", url: fullUrl, cause: error,
      });
    }

    // HTTP-ошибка проверяется раньше формата успешного ответа,
    // иначе код статуса был бы потерян.
    if (!response.ok) {
      let code = null;
      let details = null;
      let message = `Сервер вернул ошибку ${response.status}.`;
      try {
        const payload = await response.json();
        if (payload && typeof payload === "object"
            && payload.error && typeof payload.error === "object") {
          if (typeof payload.error.message === "string" && payload.error.message !== "") {
            message = payload.error.message;
          }
          code = payload.error.code ?? null;
          details = payload.error.details ?? null;
        }
      } catch {
        // Тело ошибки не является JSON: важен сам статус, а не формат.
      }
      throw new ApiError(message, {
        kind: "http", status: response.status, code, details, url: fullUrl,
      });
    }

    // 204 не имеет тела: response.json() упал бы на пустой строке.
    if (response.status === 204) return null;

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      throw new ApiError("Сервер вернул ответ не в формате JSON.", {
        kind: "invalid-response", status: response.status, url: fullUrl,
      });
    }
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new ApiError("Сервер вернул повреждённый JSON.", {
        kind: "invalid-response", status: response.status, url: fullUrl, cause: error,
      });
    }
    return payload;
  }

  return { requestJson };
}
