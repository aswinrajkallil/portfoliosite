function safeText(value) {
  let text = String(value ?? '')
  const secretValues = Object.entries(process.env)
    .filter(([name, secret]) => /SECRET|PASSWORD|API_KEY|TOKEN|URI/i.test(name) && secret)
    .map(([, secret]) => secret)
    .sort((left, right) => right.length - left.length)
  for (const secret of secretValues) text = text.replaceAll(secret, '[redacted]')
  return text
    .replace(/(Bearer\s+)\S+/gi, '$1[redacted]')
    .replace(/(\/\/)[^/@\s:]+:[^/@\s]+@/g, '$1[redacted]@')
}

function write(level, message, fields = {}) {
  const record = {
    level,
    time: new Date().toISOString(),
    message: safeText(message),
    ...Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [
        key,
        typeof value === 'string' ? safeText(value) : value,
      ]),
    ),
  }
  const output = JSON.stringify(record)

  if (level === 'error') console.error(output)
  else console.log(output)
}

export const logger = {
  info: (message, fields) => write('info', message, fields),
  error: (message, fields) => write('error', message, fields),
}

export function requestLogger(req, res, next) {
  const started = process.hrtime.bigint()

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6
    logger.info('http request', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    })
  })

  next()
}

export function errorDetails(error) {
  return {
    message: error?.message || 'Unknown error',
    status: error?.status || error?.statusCode || error?.http_code,
  }
}
