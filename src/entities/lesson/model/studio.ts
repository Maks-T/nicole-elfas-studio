import { isWord, normalize, routeSteps, tasksFor, youtubeId, cues } from './lesson.ts'
import type { Item, Lesson, Mode, Question } from './lesson.ts'

export const KINDS = ['Слово', 'Фраза', 'Фразовый глагол', 'Идиома', 'Выражение', 'Предложение']
export const LANGS: Record<string, string> = {
    en: 'Английский',
    de: 'Немецкий',
    pl: 'Польский',
    fr: 'Французский',
    es: 'Испанский',
    it: 'Итальянский',
}
export const LEVELS = ['a0', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2']

/** Rows carry a local id for React; `key` is assigned by the server and links learner attempts. */
export type EditItem = Item & { _id: string }
export type EditQuestion = Question & { _id: string }
export type Body = { raw: string; url: string; items: Item[]; questions: Question[] }
export type LessonSummary = {
    id: string
    title: string
    lang: string
    level: string
    description: string
    position: number
    published: boolean
    published_number: number
    published_at: string | null
    /** Offered by a learner of Lab, nobody has checked it yet. */
    offered?: boolean
    unpublished_changes: boolean
    item_count: number
    question_count: number
    learners: number
    updated_at: string | null
}
export type LessonDraft = LessonSummary & { body: Body; draft_version: string }
export type Meta = { title: string; description: string; lang: string; level: string }

export function status(l: Pick<LessonSummary, 'published' | 'unpublished_changes' | 'offered'>) {
    return l.offered
        ? { label: 'Предложен', tone: 'passive' as const }
        : !l.published
          ? { label: 'Черновик', tone: 'outline' as const }
          : l.unpublished_changes
            ? { label: 'Есть изменения', tone: 'passive' as const }
            : { label: 'Опубликован', tone: 'learning' as const }
}

export type Issue = {
    level: 'error' | 'warn' | 'info'
    message: string
    target?: { kind: 'item' | 'question'; id: string } | { kind: 'meta' | 'source' }
}
/** Problems an author should see before publishing. Errors block publication. */
export function issues(
    meta: Meta,
    items: EditItem[],
    questions: EditQuestion[],
    url: string,
): Issue[] {
    const out: Issue[] = []
    const filled = items.filter((i) => i.term.trim())
    if (!meta.title.trim())
        out.push({ level: 'error', message: 'Нет названия урока', target: { kind: 'meta' } })
    if (!filled.length)
        out.push({ level: 'error', message: 'Добавьте хотя бы одно слово или выражение' })
    const seen = new Map<string, string>()
    for (const item of filled) {
        const t = normalize(item.term)
        const at = { kind: 'item' as const, id: item._id }
        if (seen.has(t))
            out.push({ level: 'warn', message: `«${item.term}» повторяется`, target: at })
        else seen.set(t, item._id)
        if (!item.meaning.trim())
            out.push({ level: 'warn', message: `«${item.term}»: нет перевода`, target: at })
        if (item.exercise?.gap && !item.exercise.gap.includes('___'))
            out.push({ level: 'warn', message: `«${item.term}»: в пропуске нет ___`, target: at })
        if (item.exercise?.gap && !item.exercise.answer.trim())
            out.push({
                level: 'error',
                message: `«${item.term}»: у пропуска нет ответа`,
                target: at,
            })
    }
    for (const q of questions.filter((x) => x.question.trim())) {
        const at = { kind: 'question' as const, id: q._id }
        const options = q.options.filter((o) => o.trim())
        if (options.length < 2)
            out.push({
                level: 'error',
                message: `Вопрос «${q.question}»: нужно 2+ варианта`,
                target: at,
            })
        else if (!options.includes(q.answer))
            out.push({
                level: 'error',
                message: `Вопрос «${q.question}»: не выбран верный ответ`,
                target: at,
            })
    }
    if (url.trim() && !youtubeId(url))
        out.push({
            level: 'warn',
            message: 'Ссылка не похожа на YouTube',
            target: { kind: 'source' },
        })
    return out
}

export function lessonOf(meta: Meta, body: Body, id = 'preview'): Lesson {
    return { schema_version: 1, id, ...meta, ...body, source: 'catalog' }
}

const reasons: Record<Mode, string> = {
    words: 'нет однословных единиц',
    match: 'нужны переводы минимум у двух единиц',
    phrases: 'нет фраз, идиом или предложений',
    speller: 'нет слов для написания',
    puzzle: 'нужны примеры из двух и более слов',
    quiz: 'нет вопросов, пропусков или переводов',
    dictation: 'нет единиц',
    video: 'нужны ссылка YouTube и субтитры с таймкодами',
}
/** How the lesson will look in the Trainer route: tasks per step or why a step is skipped. */
export function routePreview(lesson: Lesson) {
    return routeSteps.map((mode) => {
        const count = tasksFor(lesson, mode).length
        return { mode, count, reason: count ? '' : reasons[mode] }
    })
}
export function bodyStats(body: Body) {
    const words = body.items.filter(isWord).length
    return {
        words,
        phrases: body.items.length - words,
        questions: body.questions.length,
        cues: cues(body.raw).length,
    }
}
