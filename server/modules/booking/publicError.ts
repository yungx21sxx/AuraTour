function publicText(value: unknown) {
  if (typeof value !== 'string')
    return undefined
  const text = value.trim()
  if (!text || text === 'Server Error')
    return undefined
  return text
}

export function toPublicError(error: unknown, fallback = 'Внутренняя ошибка сервера') {
  const record = error && typeof error === 'object'
    ? (error as Record<string, unknown>)
    : {}

  return createError({
    statusCode: typeof record.statusCode === 'number'
      ? record.statusCode
      : 500,
    statusMessage: publicText(record.statusMessage) ?? publicText(record.message) ?? fallback,
    data: record.data
  })
}
