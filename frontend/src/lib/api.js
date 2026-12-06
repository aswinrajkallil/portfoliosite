const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const DEFAULT_TIMEOUT_MS = 15000

export class ApiError extends Error {
    constructor({ status, message, errors = [], retryAfter, rateLimit }) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.message = message
        this.errors = errors
        if (retryAfter !== undefined) this.retryAfter = retryAfter
        if (rateLimit) this.rateLimit = rateLimit
    }
}

function parseRetryAfter(value) {
    if (!value) return undefined
    const seconds = Number(value)
    if (Number.isFinite(seconds)) return Math.max(0, seconds)

    const date = Date.parse(value)
    return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000))
}

function readRateLimit(headers) {
    const combined = headers.get('RateLimit') || ''
    const field = name => combined.match(new RegExp(`(?:^|[,; ])${name}=(\\d+)`, 'i'))?.[1]
    const limit = headers.get('RateLimit-Limit') || headers.get('X-RateLimit-Limit') || field('limit')
    const remaining = headers.get('RateLimit-Remaining') || headers.get('X-RateLimit-Remaining') || field('remaining')
    const reset = headers.get('RateLimit-Reset') || headers.get('X-RateLimit-Reset') || field('reset')

    if (limit === null && remaining === null && reset === null) return undefined

    return {
        limit: limit === null ? undefined : Number(limit),
        remaining: remaining === null ? undefined : Number(remaining),
        reset: reset === null ? undefined : Number(reset),
    }
}

async function readResponse(response) {
    if (response.status === 204) return null

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
        try {
            return await response.json()
        } catch {
            return null
        }
    }

    const text = await response.text()
    return text || null
}

function createApiError(response, payload) {
    const body = payload && typeof payload === 'object' ? payload : {}
    return new ApiError({
        status: response.status,
        message: typeof body.message === 'string' ? body.message : response.statusText || 'Request failed',
        errors: Array.isArray(body.errors) ? body.errors : [],
        retryAfter: parseRetryAfter(response.headers.get('Retry-After')),
        rateLimit: readRateLimit(response.headers),
    })
}

async function request(path, options = {}) {
    const controller = new AbortController()
    const timeoutMs = options.timeout ?? DEFAULT_TIMEOUT_MS
    const fetchOptions = { ...options }
    delete fetchOptions.timeout
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
    const headers = new Headers(options.headers)
    headers.set('Accept', 'application/json')

    let body = options.body
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
        headers.set('Content-Type', 'application/json')
        body = JSON.stringify(body)
    }

    try {
        const response = await fetch(`${API_BASE}${path}`, {
            ...fetchOptions,
            body,
            headers,
            credentials: 'include',
            signal: controller.signal,
        })
        const payload = await readResponse(response)

        if (!response.ok) throw createApiError(response, payload)
        return payload
    } catch (error) {
        if (error instanceof ApiError) throw error
        if (controller.signal.aborted) {
            throw new ApiError({ status: 0, message: 'Request timed out', errors: [] })
        }
        throw new ApiError({ status: 0, message: error?.message || 'Network request failed', errors: [] })
    } finally {
        clearTimeout(timeoutId)
    }
}

export function get(path, options = {}) {
    return request(path, { ...options, method: 'GET' })
}

export function post(path, body, options = {}) {
    return request(path, { ...options, method: 'POST', body })
}

export function patch(path, body, options = {}) {
    return request(path, { ...options, method: 'PATCH', body })
}

export function del(path, options = {}) {
    return request(path, { ...options, method: 'DELETE' })
}

export function upload(path, formData, options = {}) {
    return request(path, { ...options, method: 'POST', body: formData })
}

export function isUnauthorizedError(error) {
    return error?.status === 401
}

export function isRateLimitError(error) {
    return error?.status === 429
}
