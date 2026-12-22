import { Plus, Search, Users } from 'lucide-react'
import { useEffect, useState } from 'react'

import { LANGS, status, studio } from '@/entities/lesson'
import type { LessonSummary } from '@/entities/lesson'
import { CreateLessonDialog } from '@/features/create-lesson'
import { dateTime, messageOf } from '@/shared/lib'
import { Badge, Button, Card, Input, NativeSelect } from '@/shared/ui'

export function LessonsPage({
    aiConnected,
    onOpen,
}: {
    aiConnected: boolean
    onOpen: (id: string) => void
}) {
    const [lessons, setLessons] = useState<LessonSummary[] | null>(null)
    const [error, setError] = useState('')
    const [query, setQuery] = useState('')
    const [lang, setLang] = useState('')
    const [state, setState] = useState('')
    const [creating, setCreating] = useState(false)
    useEffect(() => {
        studio.list().then(setLessons, (e) => setError(messageOf(e)))
    }, [])
    const shown = (lessons ?? []).filter(
        (l) =>
            l.title.toLowerCase().includes(query.toLowerCase()) &&
            (!lang || l.lang === lang) &&
            (!state || status(l).label === state),
    )
    return (
        <div className="grid gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-bold tracking-wider text-emerald uppercase">
                        Каталог Trainer
                    </p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Уроки</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Черновики видите только вы и другие авторы. Ученики получают урок после
                        публикации, каждая публикация сохраняется версией.
                    </p>
                </div>
                <Button id="newLesson" onClick={() => setCreating(true)}>
                    <Plus /> Новый урок
                </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                    <Input
                        aria-label="Поиск"
                        placeholder="Поиск по названию"
                        className="pl-8"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>
                <NativeSelect
                    aria-label="Язык"
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                >
                    <option value="">Все языки</option>
                    {Object.entries(LANGS).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v}
                        </option>
                    ))}
                </NativeSelect>
                <NativeSelect
                    aria-label="Статус"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                >
                    <option value="">Любой статус</option>
                    <option>Черновик</option>
                    <option>Предложен</option>
                    <option>Опубликован</option>
                    <option>Есть изменения</option>
                </NativeSelect>
            </div>
            {error && <p className="text-destructive">{error}</p>}
            <Card className="overflow-hidden">
                <table className="w-full text-sm" id="lessons">
                    <thead className="bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground uppercase">
                        <tr>
                            <th className="px-4 py-2.5">Урок</th>
                            <th className="hidden px-3 py-2.5 md:table-cell">Язык</th>
                            <th className="px-3 py-2.5">Статус</th>
                            <th className="hidden px-3 py-2.5 sm:table-cell">Единиц</th>
                            <th className="hidden px-3 py-2.5 md:table-cell">Ученики</th>
                            <th className="hidden px-3 py-2.5 lg:table-cell">Изменён</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lessons === null && !error && (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-muted-foreground">
                                    Загрузка…
                                </td>
                            </tr>
                        )}
                        {lessons && !shown.length && (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-muted-foreground">
                                    {lessons.length
                                        ? 'Ничего не найдено.'
                                        : 'Уроков пока нет. Создайте первый.'}
                                </td>
                            </tr>
                        )}
                        {shown.map((l) => {
                            const s = status(l)
                            return (
                                <tr
                                    key={l.id}
                                    onClick={() => onOpen(l.id)}
                                    className="cursor-pointer border-t border-border hover:bg-secondary/50"
                                >
                                    <td className="px-4 py-2.5">
                                        <span className="font-semibold">{l.title}</span>
                                        {l.description && (
                                            <span className="block max-w-xl truncate text-xs text-muted-foreground">
                                                {l.description}
                                            </span>
                                        )}
                                    </td>
                                    <td className="hidden px-3 py-2.5 md:table-cell">
                                        <Badge variant="outline">
                                            {l.lang.toUpperCase()} · {l.level.toUpperCase()}
                                        </Badge>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <Badge variant={s.tone}>{s.label}</Badge>
                                        {l.published_number > 0 && (
                                            <span className="ml-1 text-xs text-muted-foreground">
                                                v{l.published_number}
                                            </span>
                                        )}
                                    </td>
                                    <td className="hidden px-3 py-2.5 tabular-nums sm:table-cell">
                                        {l.item_count}
                                        {l.question_count > 0 && (
                                            <span className="text-muted-foreground">
                                                {' '}
                                                + {l.question_count} в.
                                            </span>
                                        )}
                                    </td>
                                    <td className="hidden px-3 py-2.5 md:table-cell">
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                            <Users className="size-3.5 text-muted-foreground" />{' '}
                                            {l.learners}
                                        </span>
                                    </td>
                                    <td className="hidden px-3 py-2.5 text-xs text-muted-foreground tabular-nums lg:table-cell">
                                        {dateTime(l.updated_at)}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </Card>
            {creating && (
                <CreateLessonDialog
                    aiConnected={aiConnected}
                    onClose={() => setCreating(false)}
                    onCreated={(l) => onOpen(l.id)}
                />
            )}
        </div>
    )
}
