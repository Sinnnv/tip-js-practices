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

// Создаёт URL относительно baseUrl и добавляет непустые параметры query.
// Значения кодируются средствами URL и URLSearchParams, а не вручную.
export function buildUrl(baseUrl, path, query = {}) {
  const normalizedBase = String(baseUrl).replace(/\/+$/, "");
  const normalizedPath = String(path).replace(/^\/+/, "");
  const url = new URL(`${normalizedBase}/${normalizedPath}`);
  for (const [name, value] of Object.entries(query)) {
    // Пропускаются только параметры без значения: undefined, null и "".
    // Значения false и 0 являются допустимыми и сохраняются.
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.length === 0) continue;
    url.searchParams.set(name, String(value));
  }
  return url.href;
}

// fetchFn передаётся явно, чтобы модуль можно было проверить без реальной сети.
// Возвращаемый объект: { requestJson(path, { query, signal, timeoutMs } = {}) }.
export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 2000,
} = {}) {
  if (typeof baseUrl !== "string" || baseUrl.trim().length === 0) {
    throw new TypeError("baseUrl должен быть непустой строкой с абсолютным http(s)-адресом.");
  }
  let parsedBase;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    throw new TypeError("baseUrl должен быть абсолютным http(s)-адресом.");
  }
  if (parsedBase.protocol !== "http:" && parsedBase.protocol !== "https:") {
    throw new TypeError("baseUrl должен использовать протокол http или https.");
  }
  if (parsedBase.search.length > 0 || parsedBase.hash.length > 0) {
    throw new TypeError("baseUrl не должен содержать query-параметры или фрагмент.");
  }
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией выполнения запроса.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом.");
  }

  const normalizedBase = baseUrl.replace(/\/+$/, "");

  async function parseHttpErrorBody(response) {
    // HTTP-ошибка может иметь JSON-тело с кодом, сообщением и деталями
    // либо любое другое тело: приоритет остаётся за статусом ответа.
    try {
      const text = await response.text();
      if (text.length === 0) return null;
      const parsed = JSON.parse(text);
      const body = parsed && typeof parsed === "object" ? parsed.error : null;
      if (!body || typeof body !== "object") return null;
      return {
        message: typeof body.message === "string" && body.message.length > 0 ? body.message : null,
        code: typeof body.code === "string" ? body.code : null,
        details: body.details === undefined ? null : body.details,
      };
    } catch {
      return null;
    }
  }

  async function requestJson(path, { query, signal, timeoutMs: perRequestTimeoutMs } = {}) {
    let requestTimeoutMs = timeoutMs;
    if (perRequestTimeoutMs !== undefined) {
      if (!Number.isSafeInteger(perRequestTimeoutMs) || perRequestTimeoutMs <= 0) {
        throw new TypeError("timeoutMs должен быть положительным целым числом.");
      }
      requestTimeoutMs = perRequestTimeoutMs;
    }

    const requestUrl = buildUrl(normalizedBase, path, query);
    const timeoutSignal = AbortSignal.timeout(requestTimeoutMs);
    const requestSignal = signal
      ? AbortSignal.any([timeoutSignal, signal])
      : timeoutSignal;

    let response;
    try {
      response = await fetchFn(requestUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: requestSignal,
      });
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (requestSignal.aborted) {
        if (timeoutSignal.aborted && timeoutSignal.reason?.name === "TimeoutError") {
          throw new ApiError("Превышено время ожидания ответа сервера.", {
            kind: "timeout",
            url: requestUrl,
            cause: error,
          });
        }
        throw new ApiError("Запрос отменён вызывающим кодом.", {
          kind: "aborted",
          url: requestUrl,
          cause: error,
        });
      }
      throw new ApiError(`Сетевая ошибка запроса: ${error instanceof Error ? error.message : String(error)}`, {
        kind: "network",
        url: requestUrl,
        cause: error,
      });
    }

    if (!(response instanceof Response)) {
      throw new ApiError("Ответ запроса не является объектом Response.", {
        kind: "invalid-response",
        url: requestUrl,
      });
    }

    if (!response.ok) {
      const body = await parseHttpErrorBody(response);
      throw new ApiError(
        body?.message ?? `Запрос завершился с HTTP-ошибкой ${response.status}.`,
        {
          kind: "http",
          status: response.status,
          code: body?.code ?? null,
          details: body?.details ?? null,
          url: requestUrl,
        },
      );
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = (response.headers.get("content-type") ?? "").trim();
    if (!/^application\/json\b/i.test(contentType)) {
      throw new ApiError("Сервер вернул успешный ответ не в формате JSON.", {
        kind: "invalid-response",
        url: requestUrl,
      });
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new ApiError("Сервер вернул повреждённый JSON.", {
        kind: "invalid-response",
        url: requestUrl,
        cause: error,
      });
    }
    return payload;
  }

  return { requestJson };
}
