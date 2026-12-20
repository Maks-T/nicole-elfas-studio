import {
    AlertCircle,
    CircleCheck,
    GraduationCap,
    Headphones,
    Info,
    Layers,
    Link2,
    MessageSquareQuote,
    Puzzle,
    SpellCheck,
    TriangleAlert,
    Video,
} from 'lucide-react'

import { modeLabels, routePreview } from '@/entities/lesson'
import type { Issue, Lesson } from '@/entities/lesson'
import { cn } from '@/shared/lib'

const icons = {
    words: Layers,
    match: Link2,
    phrases: MessageSquareQuote,
    speller: SpellCheck,
    puzzle: Puzzle,
    quiz: GraduationCap,
    dictation: Headphones,
    video: Video,
}

/** How the Trainer will build the route from this draft. */
export function RoutePanel({ lesson }: { lesson: Lesson }) {
    const steps = routePreview(lesson)
    const active = steps.filter((s) => s.count > 0).length
    return (
        <section className="grid gap-2">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Маршрут в Trainer</h3>
                <span className="text-xs text-muted-foreground">
                    {active} из {steps.length} шагов
                </span>
            </div>
            <ol className="grid gap-1">
                {steps.map(({ mode, count, reason }, i) => {
                    const Icon = icons[mode]
                    return (
                        <li
                            key={mode}
                            className={cn(
                                'flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm',
                                count ? 'bg-learning/60' : 'text-muted-foreground',
                            )}
                        >
                            <span className="mt-0.5 w-4 text-xs tabular-nums">{i + 1}</span>
                            <Icon className="mt-0.5 size-4 shrink-0" />
                            <span className="min-w-0 flex-1">
                                <span className="font-semibold">{modeLabels[mode]}</span>
                                {!count && <span className="block text-xs">{reason}</span>}
                            </span>
                            {count > 0 && <span className="text-xs tabular-nums">{count}</span>}
                        </li>
                    )
                })}
            </ol>
        </section>
    )
}

export function IssuesPanel({
    issues,
    onFocus,
}: {
    issues: Issue[]
    onFocus: (issue: Issue) => void
}) {
    const errors = issues.filter((i) => i.level === 'error').length
    return (
        <section className="grid gap-2" id="issues">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Проверка</h3>
                <span className="text-xs text-muted-foreground">
                    {errors ? `${errors} мешают публикации` : 'готов к публикации'}
                </span>
            </div>
            {!issues.length ? (
                <p className="flex items-center gap-2 rounded-lg bg-learning/60 px-2 py-1.5 text-sm">
                    <CircleCheck className="size-4 text-emerald" /> Замечаний нет
                </p>
            ) : (
                <ul className="grid max-h-80 gap-1 overflow-y-auto">
                    {issues.map((issue, i) => {
                        const Icon =
                            issue.level === 'error'
                                ? AlertCircle
                                : issue.level === 'warn'
                                  ? TriangleAlert
                                  : Info
                        return (
                            <li key={i}>
                                <button
                                    onClick={() => onFocus(issue)}
                                    className="flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-secondary/60"
                                >
                                    <Icon
                                        className={cn(
                                            'mt-0.5 size-4 shrink-0',
                                            issue.level === 'error'
                                                ? 'text-destructive'
                                                : issue.level === 'warn'
                                                  ? 'text-passive-strong'
                                                  : 'text-muted-foreground',
                                        )}
                                    />
                                    {issue.message}
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
