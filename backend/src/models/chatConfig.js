import mongoose from 'mongoose'
import { z } from 'zod'
import seedSettings from '../seed/settings.json' with { type: 'json' }

const short = max => z.string().trim().min(1).max(max)
const sources = ['projects', 'skills', 'experience', 'education', 'certificates', 'profile', 'settings']
const behaviour = z.object({
  tone: z.enum(['professional', 'friendly', 'concise', 'playful']),
  responseLength: z.enum(['short', 'medium', 'detailed']),
  language: short(100),
  customInstructions: z.string().max(4000),
  refusalMessage: short(500),
}).strict()
const knowledge = z.object({
  ...Object.fromEntries(sources.map(key => [key, z.boolean()])),
  extraFacts: z.string().max(8000),
}).strict()

export const chatConfigInput = z.object({
  enabled: z.boolean(), assistantName: short(80), headerSubtitle: short(120),
  inputPlaceholder: short(160), greeting: short(2000), errorMessage: short(500),
  suggestedQuestions: z.array(short(200)).max(6), behaviour, knowledge,
  model: short(200), temperature: z.number().min(0).max(2),
  maxTokens: z.number().int().min(50).max(1000), historyLimit: z.number().int().min(1).max(10),
}).strict()
export const chatConfigPatch = chatConfigInput.extend({
  behaviour: behaviour.partial(), knowledge: knowledge.partial(),
}).partial()

export const chatConfigId = '000000000000000000000004'
export const ChatConfig = mongoose.model('ChatConfig', new mongoose.Schema({
  enabled: Boolean, assistantName: String, headerSubtitle: String, inputPlaceholder: String,
  greeting: String, errorMessage: String, suggestedQuestions: [String],
  behaviour: { tone: String, responseLength: String, language: String, customInstructions: String, refusalMessage: String },
  knowledge: { ...Object.fromEntries(sources.map(key => [key, Boolean])), extraFacts: String },
  model: String, temperature: Number, maxTokens: Number, historyLimit: Number,
}, { timestamps: true }))

export function defaults(greeting) {
  return {
    enabled: true, assistantName: 'Buddhi', headerSubtitle: 'Portfolio Assistant',
    inputPlaceholder: 'Ask about Aswin...', greeting: greeting || seedSettings.chatbotGreeting,
    errorMessage: '\u0007 Buddhi is temporarily unavailable.\n\u0007 Please try again later.',
    suggestedQuestions: [], behaviour: { tone: 'concise', responseLength: 'medium',
      language: 'match the user', customInstructions: '', refusalMessage: 'not currently available' },
    knowledge: { ...Object.fromEntries(sources.map(key => [key, true])), extraFacts: '' },
    model: process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat', temperature: 0.7, maxTokens: 350, historyLimit: 10,
  }
}

export function resolveConfig(row, greeting) {
  const base = defaults(greeting)
  const values = Object.fromEntries(Object.keys(base).filter(key => row?.[key] !== undefined).map(key => [key, row[key]]))
  return chatConfigInput.parse({ ...base, ...values,
    knowledge: { ...base.knowledge, ...values.knowledge }, behaviour: { ...base.behaviour, ...values.behaviour } })
}

export const publicChatInput = chatConfigInput.pick({
  enabled: true, assistantName: true, headerSubtitle: true, inputPlaceholder: true,
  greeting: true, errorMessage: true, suggestedQuestions: true,
}).strip()
