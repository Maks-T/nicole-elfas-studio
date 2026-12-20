import { api } from '@/shared/api'

import type { Body, LessonDraft, LessonSummary, Meta } from '../model/studio'

export type Version = {
    number: number
    title: string
    item_count: number
    author: string | null
    created_at: string | null
    current: boolean
}
export type Stats = {
    learners: number
    attempts: number
    accuracy: number | null
    items: {
        key: string
        term: string
        attempts: number
        correct: number
        learners: number
        accuracy: number | null
    }[]
    modes: { mode: string; attempts: number; accuracy: number | null }[]
    steps: { step: string; learners: number; stars: number }[]
}
export type StudioState = {
    csrf: string
    email: string
    name: string
    admin: boolean
    ai_connected: boolean
}
const base = '/studio/lessons'
export const studio = {
    state: () => api<StudioState>('/studio/state'),
    list: () => api<LessonSummary[]>(base),
    get: (id: string) => api<LessonDraft>(`${base}/${id}`),
    create: (input: { json?: string; title?: string; lang?: string; level?: string }) =>
        api<LessonSummary>(base, { body: input }),
    save: (id: string, meta: Meta, body: Body, baseVersion: string) =>
        api<LessonDraft>(`${base}/${id}`, {
            method: 'PUT',
            body: { ...meta, body, base_version: baseVersion },
        }),
    publish: (id: string) =>
        api<LessonSummary>(`${base}/${id}/publish`, { method: 'POST', body: {} }),
    unpublish: (id: string) =>
        api<LessonSummary>(`${base}/${id}/unpublish`, { method: 'POST', body: {} }),
    remove: (id: string) => api(`${base}/${id}`, { method: 'DELETE' }),
    versions: (id: string) => api<Version[]>(`${base}/${id}/versions`),
    restore: (id: string, n: number) =>
        api<LessonDraft>(`${base}/${id}/versions/${n}/restore`, { method: 'POST', body: {} }),
    stats: (id: string) => api<Stats>(`${base}/${id}/stats`),
    /** Uses the AI provider the author connected in Lab. */
    generate: (prompt: string) =>
        api<{ content: string }>('/lab/ai/generate', { body: { prompt } }),
}
