#!/usr/bin/env bash
# КР4-1: демонстрация записи ПР10 — PATCH /api/tasks/4 и контрольного GET.
#
# Запуск:
#   Терминал 1: cd practice-10 && npm ci && npm start   (API: http://127.0.0.1:5505/api)
#   Терминал 2: bash kr4-1-patch.sh
#
# Скрипт печатает HTTP-статус и тело ответа каждого запроса.

BASE="${API_BASE:-http://127.0.0.1:5505/api}"
BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT

request() { # method path json-body
  local method="$1" path="$2" body="${3-}"
  local args=(-s -o "$BODY_FILE" -w '%{http_code}' -X "$method" "$BASE$path")
  [ -n "$body" ] && args+=(-H 'Content-Type: application/json' --data "$body")
  local status; status=$(curl "${args[@]}")
  echo "=== $method $BASE$path"
  echo "HTTP-статус: $status"
  if [ -s "$BODY_FILE" ]; then cat "$BODY_FILE"; echo; fi
  echo
}

# PATCH валидным телом: частичное обновление только поля completed.
request PATCH /tasks/4 '{"completed":true}'

# GET подтверждает, что изменение применилось и остальные поля сохранились.
request GET /tasks/4

# Список задач: маршрут чтения работает (12 задач в исходном наборе).
request GET /tasks
