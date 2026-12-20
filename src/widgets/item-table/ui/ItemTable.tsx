import { ArrowDown, ArrowUp, ChevronRight, ListPlus, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { isWord, KINDS } from '@/entities/lesson'
import type { EditItem } from '@/entities/lesson'
import { cn, uid } from '@/shared/lib'
import { Badge, Button, Input, NativeSelect, Segmented, SegmentedItem, Textarea } from '@/shared/ui'

type Filter = 'all' | 'words' | 'phrases'
const blank = (kind = 'Слово'): EditItem => ({
    _id: uid(),
    key: '',
    term: '',
    kind,
    meaning: '',
    definition: '',
    example: '',
    exercise: null,
    contexts: [],
})

/** Dense editor for lesson words, phrases and sentences. */
export function ItemTable({
    items,
    onChange,
    focusId,
}: {
    items: EditItem[]
    onChange: (items: EditItem[]) => void
    focusId?: string | null
}) {
    const [filter, setFilter] = useState<Filter>('all')
    const [open, setOpen] = useState<string | null>(null)
    const [bulk, setBulk] = useState<string | null>(null)
    const table = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (!focusId) return
        const row = table.current?.querySelector<HTMLElement>(`[data-row="${focusId}"]`)
        row?.scrollIntoView({ block: 'center', behavior: 'smooth' })
        row?.querySelector<HTMLInputElement>('input[name="term"]')?.focus()
    }, [focusId])

    const set = (id: string, patch: Partial<EditItem>) =>
        onChange(items.map((i) => (i._id === id ? { ...i, ...patch } : i)))
    const move = (id: string, delta: number) => {
        const i = items.findIndex((x) => x._id === id),
            j = i + delta
        if (j < 0 || j >= items.length) return
        const next = [...items]
        ;[next[i], next[j]] = [next[j], next[i]]
        onChange(next)
    }
    const add = () => {
        const row = blank(filter === 'phrases' ? 'Фраза' : 'Слово')
        onChange([...items, row])
        setTimeout(() =>
            table.current
                ?.querySelector<HTMLInputElement>(`[data-row="${row._id}"] input[name="term"]`)
                ?.focus(),
        )
    }
    function addBulk(text: string) {
        // "term — перевод" or "term - перевод" or "term<TAB>перевод", one per line
        const rows = text
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => {
                const [term, ...rest] = line.split(/\t| [—–-] /)
                const t = term.trim()
                return {
                    ...blank(
                        /\s/.test(t)
                            ? t.split(/\s+/).length > 5
                                ? 'Предложение'
                                : 'Фраза'
                            : 'Слово',
                    ),
                    term: t,
                    meaning: rest.join(' — ').trim(),
                }
            })
        onChange([...items, ...rows])
        setBulk(null)
    }
    const shown = items.filter((i) =>
        filter === 'all' ? true : filter === 'words' ? isWord(i) || !i.term : !isWord(i) || !i.term,
    )
    const words = items.filter((i) => i.term && isWord(i)).length
    return (
        <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <Segmented aria-label="Фильтр">
                    <SegmentedItem active={filter === 'all'} onClick={() => setFilter('all')}>
                        Все <Badge variant="outline">{items.length}</Badge>
                    </SegmentedItem>
                    <SegmentedItem active={filter === 'words'} onClick={() => setFilter('words')}>
                        Слова <Badge variant="outline">{words}</Badge>
                    </SegmentedItem>
                    <SegmentedItem
                        active={filter === 'phrases'}
                        onClick={() => setFilter('phrases')}
                    >
                        Фразы и предложения{' '}
                        <Badge variant="outline">
                            {items.filter((i) => i.term).length - words}
                        </Badge>
                    </SegmentedItem>
                </Segmented>
                <div className="ml-auto flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setBulk(bulk === null ? '' : null)}
                    >
                        <ListPlus /> Вставить списком
                    </Button>
                    <Button id="addItem" size="sm" onClick={add}>
                        <Plus /> Строка
                    </Button>
                </div>
            </div>
            {bulk !== null && (
                <div className="grid gap-2 rounded-xl border border-border bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">
                        По одной единице в строке: <code>break the ice — растопить лёд</code>. Тип
                        определяется автоматически, поправьте при необходимости.
                    </p>
                    <Textarea
                        id="bulkItems"
                        rows={5}
                        className="font-mono text-xs"
                        value={bulk}
                        onChange={(e) => setBulk(e.target.value)}
                    />
                    <Button size="sm" className="justify-self-start" onClick={() => addBulk(bulk)}>
                        Добавить {bulk.split('\n').filter((l) => l.trim()).length}
                    </Button>
                </div>
            )}
            <div ref={table} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="hidden grid-cols-[2rem_9.5rem_1fr_1fr_1.2fr_6.5rem] gap-2 border-b border-border bg-muted/60 px-2 py-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase md:grid">
                    <span>№</span>
                    <span>Тип</span>
                    <span>Слово или выражение</span>
                    <span>Перевод</span>
                    <span>Пример</span>
                    <span />
                </div>
                {!shown.length && (
                    <p className="p-4 text-sm text-muted-foreground">
                        Пусто. Добавьте строку или вставьте список.
                    </p>
                )}
                {shown.map((item) => {
                    const index = items.indexOf(item)
                    const expanded = open === item._id
                    return (
                        <div
                            key={item._id}
                            data-row={item._id}
                            className={cn(
                                'item-row border-b border-border last:border-b-0',
                                focusId === item._id && 'bg-accent-soft/40',
                            )}
                        >
                            <div className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 px-2 py-1.5 md:grid-cols-[2rem_9.5rem_1fr_1fr_1.2fr_6.5rem]">
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {index + 1}
                                </span>
                                <NativeSelect
                                    aria-label="Тип"
                                    className="hidden h-8 w-full text-[13px] md:block"
                                    value={item.kind}
                                    onChange={(e) => set(item._id, { kind: e.target.value })}
                                >
                                    {[...new Set([...KINDS, item.kind])].map((k) => (
                                        <option key={k}>{k}</option>
                                    ))}
                                </NativeSelect>
                                <Input
                                    name="term"
                                    aria-label="Слово или выражение"
                                    className="h-8 font-semibold"
                                    value={item.term}
                                    placeholder="work out"
                                    onChange={(e) => set(item._id, { term: e.target.value })}
                                />
                                <Input
                                    name="meaning"
                                    aria-label="Перевод"
                                    className="hidden h-8 md:block"
                                    value={item.meaning}
                                    placeholder="перевод"
                                    onChange={(e) => set(item._id, { meaning: e.target.value })}
                                />
                                <Input
                                    aria-label="Пример"
                                    className="hidden h-8 md:block"
                                    value={item.example}
                                    placeholder="пример употребления"
                                    onChange={(e) => set(item._id, { example: e.target.value })}
                                />
                                <div className="flex items-center justify-end gap-0.5">
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Подробнее"
                                        aria-expanded={expanded}
                                        onClick={() => setOpen(expanded ? null : item._id)}
                                    >
                                        <ChevronRight
                                            className={cn(
                                                'size-4 transition-transform',
                                                expanded && 'rotate-90',
                                            )}
                                        />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Выше"
                                        onClick={() => move(item._id, -1)}
                                    >
                                        <ArrowUp />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Ниже"
                                        onClick={() => move(item._id, 1)}
                                    >
                                        <ArrowDown />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Удалить"
                                        className="text-destructive"
                                        onClick={() =>
                                            onChange(items.filter((i) => i._id !== item._id))
                                        }
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            </div>
                            {expanded && (
                                <div className="grid gap-2 bg-muted/40 px-3 pt-1 pb-3 md:grid-cols-2 md:pl-12">
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground md:hidden">
                                        Тип
                                        <NativeSelect
                                            value={item.kind}
                                            onChange={(e) =>
                                                set(item._id, { kind: e.target.value })
                                            }
                                        >
                                            {[...new Set([...KINDS, item.kind])].map((k) => (
                                                <option key={k}>{k}</option>
                                            ))}
                                        </NativeSelect>
                                    </label>
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground md:hidden">
                                        Перевод
                                        <Input
                                            value={item.meaning}
                                            onChange={(e) =>
                                                set(item._id, { meaning: e.target.value })
                                            }
                                        />
                                    </label>
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground md:hidden">
                                        Пример
                                        <Input
                                            value={item.example}
                                            onChange={(e) =>
                                                set(item._id, { example: e.target.value })
                                            }
                                        />
                                    </label>
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground md:col-span-2">
                                        Определение или пояснение (на языке урока)
                                        <Input
                                            value={item.definition ?? ''}
                                            onChange={(e) =>
                                                set(item._id, { definition: e.target.value })
                                            }
                                        />
                                    </label>
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                                        Упражнение с пропуском (___)
                                        <Input
                                            value={item.exercise?.gap ?? ''}
                                            placeholder="We ___ before lunch."
                                            onChange={(e) =>
                                                set(item._id, {
                                                    exercise:
                                                        e.target.value || item.exercise?.answer
                                                            ? {
                                                                  gap: e.target.value,
                                                                  answer:
                                                                      item.exercise?.answer ?? '',
                                                              }
                                                            : null,
                                                })
                                            }
                                        />
                                    </label>
                                    <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                                        Ответ для пропуска
                                        <Input
                                            value={item.exercise?.answer ?? ''}
                                            placeholder="work out"
                                            onChange={(e) =>
                                                set(item._id, {
                                                    exercise:
                                                        e.target.value || item.exercise?.gap
                                                            ? {
                                                                  gap: item.exercise?.gap ?? '',
                                                                  answer: e.target.value,
                                                              }
                                                            : null,
                                                })
                                            }
                                        />
                                    </label>
                                    {item.contexts.length > 0 && (
                                        <p className="text-xs text-muted-foreground md:col-span-2">
                                            Контексты из оригинала:{' '}
                                            {item.contexts.map((c) => c.s).join(' · ')}
                                        </p>
                                    )}
                                    {item.key && (
                                        <p className="text-[11px] text-muted-foreground md:col-span-2">
                                            Ключ задания {item.key}: по нему считается прогресс
                                            учеников.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
