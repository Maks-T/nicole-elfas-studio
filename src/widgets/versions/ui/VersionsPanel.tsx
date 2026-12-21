import { History, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'

import { studio } from '@/entities/lesson'
import type { LessonDraft, Version } from '@/entities/lesson'
import { dateTime, messageOf } from '@/shared/lib'
import { Badge, Button, confirmToast, toast } from '@/shared/ui'

/** Published snapshots. Restoring copies a version into the draft; learners see it after publishing. */
export function VersionsPanel({
    lessonId,
    refresh,
    onRestored,
}: {
    lessonId: string
    refresh: number
    onRestored: (draft: LessonDraft) => void
}) {
    const [rows, setRows] = useState<Version[] | null>(null)
    const [error, setError] = useState('')
    useEffect(() => {
        studio.versions(lessonId).then(setRows, (e) => setError(messageOf(e)))
    }, [lessonId, refresh])
    if (error) return <p className="text-sm text-destructive">{error}</p>
    if (!rows) return <p className="text-sm text-muted-foreground">Загрузка…</p>
    if (!rows.length)
        return (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <History className="size-4" /> Урок ещё не публиковался. Каждая публикация сохраняет
                неизменяемую версию.
            </p>
        )
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground uppercase">
                    <tr>
                        <th className="px-3 py-2">Версия</th>
                        <th className="px-3 py-2">Опубликована</th>
                        <th className="px-3 py-2">Автор</th>
                        <th className="px-3 py-2">Единиц</th>
                        <th />
                    </tr>
                </thead>
                <tbody>
                    {rows.map((v) => (
                        <tr key={v.number} className="border-t border-border">
                            <td className="px-3 py-2 font-semibold">
                                v{v.number}{' '}
                                {v.current && <Badge variant="learning">у учеников</Badge>}
                                <span className="block text-xs font-normal text-muted-foreground">
                                    {v.title}
                                </span>
                            </td>
                            <td className="px-3 py-2 tabular-nums">{dateTime(v.created_at)}</td>
                            <td className="px-3 py-2">{v.author ?? '—'}</td>
                            <td className="px-3 py-2 tabular-nums">{v.item_count}</td>
                            <td className="px-3 py-2 text-right">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={async () => {
                                        if (
                                            !(await confirmToast(
                                                `Заменить черновик версией v${v.number}?`,
                                                { confirmLabel: 'Заменить' },
                                            ))
                                        )
                                            return
                                        try {
                                            onRestored(await studio.restore(lessonId, v.number))
                                            toast.success(
                                                `Версия v${v.number} восстановлена в черновике`,
                                            )
                                        } catch (e) {
                                            const text = messageOf(e)
                                            setError(text)
                                            toast.error(text)
                                        }
                                    }}
                                >
                                    <RotateCcw /> В черновик
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
