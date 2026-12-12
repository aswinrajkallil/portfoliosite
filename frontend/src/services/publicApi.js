import { ApiError, post } from '../lib/api.js'

/** @param {{name:string, email:string, message:string, website:string|null}} body */
export async function sendContact(body) {
    if (new TextEncoder().encode(JSON.stringify(body)).length >= 128 * 1024) {
        throw new ApiError({ status: 400, message: 'Contact form is too large',
            errors: [{ field: 'message', message: 'Please shorten your message.' }] })
    }
    return post('/api/contact', body, { timeout: 60000 })
}

/** @returns {Promise<{reply:string}>} */
export function sendChat(history, question) {
    const messages = history.filter(item => item.sender === 'user' || !item.error)
        .map(item => ({ role: item.sender === 'user' ? 'user' : 'assistant', content: item.text.slice(0, 500) }))
    messages.push({ role: 'user', content: question.slice(0, 500) })
    return post('/api/chat', { messages: messages.slice(-10) })
}
