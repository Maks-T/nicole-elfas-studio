import { ChartNoAxesColumn } from 'lucide-react'
import { useEffect, useState } from 'react'

import { modeLabels, studio } from '@/entities/lesson'
import type { Mode, Stats } from '@/entities/lesson'
import { cn, messageOf } from '@/shared/lib'

const label = (m: string) => modeLabels[m as Mode] ?? (m === 'cards' ? 'Карточки' : m)
const tone = (a: number | null) =>
    a === null
        ? 'bg-muted'
        : a < 60
          ? 'bg-error-strong'
          : a < 80
            ? 'bg-passive-strong'
            : 'bg-learning-strong'

/** What is hard for learners: items and modes sorted by accuracy. */
export function StatsPanel({ lessonId }: { lessonId: string }) {
    const [stats, setStats] = useState<Stats | null>(null)
    const [error, setError] = useState('')
    useEffect(() => {
        studio.stats(lessonId).then(setStats, (e) => setError(messageOf(e)))
    }, [lessonId])
    if (error) return <p className="text-sm text-destructive">{error}</p>
    if (!stats) return <p className="text-sm text-muted-foreground">Загрузка…</p>
    if (!stats.attempts)
        return (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <ChartNoAxesColumn className="size-4" /> Пока нет ответов учеников. Статистика
                появится после публикации и первых тренировок.
            </p>
        )
    return (
        <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-3">
                {[
                    ['Учеников', stats.learners],
                    ['Ответов', stats.attempts],
                    ['Точность', stats.accuracy === null ? '—' : stats.accuracy + '%'],
                ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">{k}</div>
                        <div className="text-2xl font-bold tabular-nums">{v}</div>
                    </div>
                ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <h3 className="border-b border-border bg-muted/60 px-3 py-2 text-sm font-semibold">
                        Трудные места
                    </h3>
                    <ul className="divide-y divide-border">
                        {stats.items.slice(0, 25).map((i) => (
                            <li key={i.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                                <span className="min-w-0 flex-1 truncate font-medium">
                                    {i.term}
                                </span>
                                <span className="w-24 text-right text-xs text-muted-foreground tabular-nums">
                                    {i.correct}/{i.attempts} · {i.learners} уч.
                                </span>
                                <span className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                                    <span
                                        className={cn('block h-full', tone(i.accuracy))}
                                        style={{ width: (i.accuracy ?? 0) + '%' }}
                                    />
                                </span>
                                <span className="w-10 text-right font-semibold tabular-nums">
                                    {i.accuracy}%
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
                <section className="grid content-start gap-4">
                    <div className="overflow-hidden rounded-xl border border-border bg-card">
                        <h3 className="border-b border-border bg-muted/60 px-3 py-2 text-sm font-semibold">
                            По режимам
                        </h3>
                        <ul className="divide-y divide-border">
                            {stats.modes.map((m) => (
                                <li
                                    key={m.mode}
                                    className="flex items-center gap-3 px-3 py-2 text-sm"
                                >
                                    <span className="flex-1">{label(m.mode)}</span>
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {m.attempts}
                                    </span>
                                    <span className="w-10 text-right font-semibold tabular-nums">
                                        {m.accuracy}%
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    {stats.steps.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <h3 className="border-b border-border bg-muted/60 px-3 py-2 text-sm font-semibold">
                                Шаги маршрута
                            </h3>
                            <ul className="divide-y divide-border">
                                {stats.steps.map((s) => (
                                    <li
                                        key={s.step}
                                        className="flex items-center gap-3 px-3 py-2 text-sm"
                                    >
                                        <span className="flex-1">{label(s.step)}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {s.learners} уч.
                                        </span>
                                        <span className="w-14 text-right font-semibold">
                                            ★ {s.stars}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>
            </div>
            <p className="text-xs text-muted-foreground">
                Учебные показатели по ответам учеников, а не сертификация. Удалённые из урока
                задания помечены отдельно.
            </p>
        </div>
    )
}
