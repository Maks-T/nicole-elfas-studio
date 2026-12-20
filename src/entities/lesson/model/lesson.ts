export type Context = { s: string; time?: number | null }
export type Item = {
    key: string
    term: string
    kind: string
    meaning: string
    state?: string
    example: string
    definition?: string
    exercise?: { gap: string; answer: string } | null
    contexts: Context[]
}
export type Question = {
    key: string
    question: string
    answer: string
    options: string[]
    hint?: string
}
export type Lesson = {
    schema_version: 1
    id: string
    title: string
    lang: string
    level: string
    url: string
    raw: string
    items: Item[]
    questions?: Question[]
    description?: string
    version?: string
    source: LessonSource
}
/** lab: built from the Lab selection, catalog: published by admins, own: imported to the account, import: local only */
export type LessonSource = 'lab' | 'catalog' | 'own' | 'import'
export type Mode =
    'words' | 'match' | 'phrases' | 'speller' | 'puzzle' | 'quiz' | 'dictation' | 'video'
/** Route order: recognise words, connect meanings, then phrases, spelling, context and listening. */
export const routeSteps: readonly Mode[] = [
    'words',
    'match',
    'phrases',
    'speller',
    'puzzle',
    'quiz',
    'dictation',
    'video',
]
const phraseKinds = new Set(['Фраза', 'Фразовый глагол', 'Идиома', 'Выражение', 'Предложение'])
export const isWord = (item: Item) =>
    item.kind === 'Слово' || (!phraseKinds.has(item.kind) && !/\s/.test(item.term.trim()))
export type Task = {
    key: string
    answer: string
    prompt: string
    hint?: string
    tokens?: string[]
    choices?: string[]
    clip?: { id: string; start: number; end: number }
}
export const normalize = (s: string) =>
    s
        .normalize('NFKC')
        .toLocaleLowerCase()
        .replace(/[\p{P}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
    const list = [...items]
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
}
export const modeLabels: Record<Mode | 'reader', string> = {
    words: 'Слова',
    match: 'Сопоставление',
    phrases: 'Фразы',
    speller: 'Написание',
    puzzle: 'Пазл',
    quiz: 'Вопросы',
    dictation: 'Диктант',
    video: 'Видео-диктант',
    reader: 'Ридер',
}
export const modeHints: Record<Mode, string> = {
    words: 'Познакомьтесь со словами и вспомните значение',
    match: 'Соедините слово или выражение с переводом',
    phrases: 'Выучите устойчивые выражения и предложения',
    speller: 'Соберите слово по буквам',
    puzzle: 'Соберите предложение из слов',
    quiz: 'Проверьте понимание и заполните пропуски',
    dictation: 'Прослушайте и напишите',
    video: 'Узнайте фразу в оригинальном видео',
}
/** Steps that have tasks for this lesson, in route order. */
export function routeFor(lesson: Lesson): Mode[] {
    return routeSteps.filter((m) => tasksFor(lesson, m).length > 0)
}
export function stars(total: number, firstTry: number) {
    if (total <= 0) return 0
    const ratio = firstTry / total
    return ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1
}
export type LessonProgress = { steps: Partial<Record<Mode, number>>; route_total: number }
/** A step opens once every earlier step of the route is done. */
export function unlocked(route: Mode[], progress: LessonProgress | undefined, mode: Mode) {
    const index = route.indexOf(mode)
    return index <= 0 || route.slice(0, index).every((m) => (progress?.steps[m] ?? 0) > 0)
}
export function nextStep(route: Mode[], progress: LessonProgress | undefined) {
    return route.find((m) => !(progress?.steps[m] ?? 0)) ?? null
}
export function youtubeId(url: string) {
    try {
        const u = new URL(url)
        const id =
            u.hostname === 'youtu.be'
                ? u.pathname.slice(1)
                : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(u.hostname)
                  ? (u.searchParams.get('v') ??
                    u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1])
                  : null
        return id && /^[\w-]{11}$/.test(id) ? id : null
    } catch {
        return null
    }
}
function sec(s: string) {
    const m = s.match(/(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})/)
    return m
        ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000
        : NaN
}
export function cues(raw: string) {
    return raw
        .replace(/\r/g, '')
        .split(/\n{2,}/)
        .flatMap((block) => {
            const lines = block.split('\n'),
                index = lines.findIndex((x) => x.includes('-->'))
            if (index < 0) return []
            const [a, b] = lines[index].split('-->'),
                start = sec(a),
                end = sec(b)
            const text = lines
                .slice(index + 1)
                .join(' ')
                .replace(/<[^>]*>/g, '')
                .trim()
            return Number.isFinite(start) && end > start && text ? [{ start, end, text }] : []
        })
}
export function tasksFor(lesson: Lesson, mode: Mode): Task[] {
    const items = lesson.items,
        video = youtubeId(lesson.url),
        captions = mode === 'video' ? cues(lesson.raw) : []
    if (mode === 'quiz' && lesson.questions?.length)
        return lesson.questions.map((q) => ({
            key: q.key,
            prompt: q.question,
            answer: q.answer,
            choices: shuffle(q.options),
            hint: q.hint,
        }))
    const words = items.filter(isWord)
    // Spelling long phrases letter by letter is tiring, so the speller prefers words.
    const spellable = words.length
        ? words
        : items.filter((x) => x.term.trim().split(/\s+/).length <= 3)
    return items.flatMap((item) => {
        const example = item.example || item.contexts[0]?.s || ''
        const base = {
            key: item.key,
            answer: item.term,
            prompt: item.meaning || item.term,
            hint: item.meaning,
        }
        if (mode === 'words' || mode === 'phrases')
            return isWord(item) === (mode === 'words')
                ? [
                      {
                          ...base,
                          prompt: item.term,
                          answer: item.meaning || item.definition || item.term,
                          hint: [item.meaning && item.definition, example]
                              .filter(Boolean)
                              .join(' · '),
                      },
                  ]
                : []
        if (mode === 'dictation')
            return [{ ...base, prompt: 'Прослушайте и напишите', answer: item.term }]
        if (mode === 'speller')
            return spellable.includes(item)
                ? [
                      {
                          ...base,
                          prompt: item.meaning || item.definition || example || 'Соберите слово',
                          tokens: shuffle([...item.term.replace(/\s/g, '')]),
                      },
                  ]
                : []
        if (mode === 'puzzle')
            return example.trim().split(/\s+/).length > 1
                ? [
                      {
                          ...base,
                          answer: example,
                          prompt: item.meaning || item.term,
                          tokens: shuffle(example.trim().split(/\s+/)),
                      },
                  ]
                : []
        if (mode === 'match') {
            // The same term twice on the board (word and phrase entries) would be ambiguous.
            const first = items.findIndex((x) => normalize(x.term) === normalize(item.term))
            if (!item.meaning || items[first] !== item) return []
            const others = shuffle([
                ...new Set(items.map((x) => x.meaning).filter((x) => x && x !== item.meaning)),
            ]).slice(0, 5)
            return others.length
                ? [
                      {
                          ...base,
                          prompt: item.term,
                          answer: item.meaning,
                          choices: shuffle([item.meaning, ...others]),
                      },
                  ]
                : []
        }
        if (mode === 'quiz') {
            if (item.exercise)
                return [
                    {
                        ...base,
                        prompt: item.exercise.gap,
                        answer: item.exercise.answer,
                        hint: item.meaning,
                    },
                ]
            if (!item.meaning) return []
            const others = shuffle([
                ...new Set(items.map((x) => x.meaning).filter((x) => x && x !== item.meaning)),
            ]).slice(0, 3)
            return others.length
                ? [
                      {
                          ...base,
                          prompt: item.term,
                          answer: item.meaning,
                          choices: shuffle([item.meaning, ...others]),
                      },
                  ]
                : []
        }
        if (mode === 'video' && video) {
            const c = captions.find(
                (x) =>
                    item.contexts.some(
                        (ctx) => ctx.time != null && ctx.time >= x.start && ctx.time < x.end,
                    ) || normalize(x.text).includes(normalize(item.term)),
            )
            if (c)
                return [
                    {
                        ...base,
                        prompt: 'Прослушайте фрагмент оригинального видео',
                        answer: c.text,
                        clip: { id: video, start: c.start, end: c.end },
                    },
                ]
        }
        return []
    })
}
export type Queue = {
    remaining: Task[]
    total: number
    solved: number
    mistakes: number
    firstTry: number
    missed: string[]
}
export function queue(items: Task[]): Queue {
    return {
        remaining: items,
        total: items.length,
        solved: 0,
        mistakes: 0,
        firstTry: 0,
        missed: [],
    }
}
export function resolve(q: Queue, correct: boolean): Queue {
    const [item, ...rest] = q.remaining
    if (!item) return q
    return correct
        ? {
              ...q,
              remaining: rest,
              solved: q.solved + 1,
              firstTry: q.firstTry + Number(!q.missed.includes(item.key)),
          }
        : {
              ...q,
              remaining: [...rest, item],
              mistakes: q.mistakes + 1,
              missed: [...new Set([...q.missed, item.key])],
          }
}
type Obj = Record<string, unknown>
const obj = (x: unknown): Obj => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Obj) : {})
const str = (x: unknown, max = 5000) => (typeof x === 'string' ? x.slice(0, max) : '')
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x.slice(0, 1000) : [])
export function importLesson(raw: string): Lesson {
    if (raw.length > 4_000_000) throw Error('Файл слишком большой')
    const d = obj(JSON.parse(raw))
    const items: Item[] = []
    if (Array.isArray(d.items)) {
        for (const x of list(d.items)) {
            const w = obj(x),
                term = str(w.term, 160)
            if (!term) continue
            const ex = obj(w.exercise),
                gap = str(ex.gap || w.gap),
                answer = str(ex.answer || w.answer)
            items.push({
                key: 'local-' + items.length,
                term,
                kind: str(w.kind, 50) || (/\s/.test(term) ? 'Выражение' : 'Слово'),
                meaning: str(w.meaning_ru || w.meaning),
                definition: str(w.definition, 500),
                example: str(w.example),
                exercise: gap && answer ? { gap, answer } : null,
                contexts: list(w.contexts)
                    .map((s) => {
                        const c = obj(s)
                        return {
                            s: str(typeof s === 'string' ? s : c.s),
                            time: typeof c.time === 'number' ? c.time : null,
                        }
                    })
                    .filter((c) => c.s),
            })
        }
    } else {
        const groups: [unknown, string][] = [
            [d.words, 'Слово'],
            [d.phrases, 'Фраза'],
        ]
        for (const [group, kind] of groups)
            for (const x of list(group)) {
                const w = obj(x),
                    term = str(w.target, 160)
                if (!term) continue
                const quote = str(w.quote, 500)
                items.push({
                    key: 'local-' + items.length,
                    term,
                    kind: kind === 'Слово' && /\s/.test(term) ? 'Фраза' : kind,
                    meaning: str(w.ru),
                    definition: str(w.definition, 500),
                    example: str(obj(list(w.examples)[0]).target),
                    contexts: quote ? [{ s: quote }] : [],
                })
            }
        for (const x of list(d.sentences)) {
            const w = obj(x),
                target = str(w.target)
            if (!target) continue
            items.push({
                key: 'local-' + items.length,
                term: target,
                kind: 'Предложение',
                meaning: str(w.ru),
                example: target,
                contexts: [],
            })
        }
    }
    if (!items.length) throw Error('Нет слов или выражений в формате Lab / Lingua Trainer')
    const questions = list(d.questions).flatMap((x, i) => {
        const q = obj(x),
            question = str(q.question),
            answer = str(q.answer),
            options = list(q.options)
                .map((s) => str(s))
                .filter(Boolean)
        return question && answer && options.includes(answer)
            ? [{ key: 'q-' + i, question, answer, options: [...new Set(options)], hint: str(q.ru) }]
            : []
    })
    const source = obj(d.source),
        v = obj(d.video),
        video = str(v.youtube, 11)
    const url =
        str(d.url || source.url) ||
        (/^[\w-]{11}$/.test(video) ? 'https://www.youtube.com/watch?v=' + video : '')
    const rawText =
        str(d.raw, 500000) ||
        list(d.text)
            .map((x) => str(obj(x).target))
            .filter(Boolean)
            .join('\n\n')
    return {
        schema_version: 1,
        id: crypto.randomUUID(),
        title: str(d.title, 200) || 'Импортированный урок',
        lang: str(d.lang || d.language, 10) || 'en',
        level: str(d.level, 10) || 'b1',
        url: youtubeId(url) ? url : '',
        raw: rawText,
        items,
        questions,
        source: 'import',
    }
}
/** Resolves a specific task (match board answers in any order). Missed tasks stay in place. */
export function resolveKey(q: Queue, key: string, correct: boolean): Queue {
    const index = q.remaining.findIndex((t) => t.key === key)
    if (index < 0) return q
    if (!correct)
        return { ...q, mistakes: q.mistakes + 1, missed: [...new Set([...q.missed, key])] }
    return {
        ...q,
        remaining: q.remaining.filter((_, i) => i !== index),
        solved: q.solved + 1,
        firstTry: q.firstTry + Number(!q.missed.includes(key)),
    }
}
export const XP = { correct: 10, wrong: 2, step: 20, star: 10 }
