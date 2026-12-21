import {
    ArrowLeft,
    BookOpen,
    ChartNoAxesColumn,
    CircleAlert,
    CloudCheck,
    Download,
    EyeOff,
    FileText,
    History,
    LoaderCircle,
    MoreHorizontal,
    Rocket,
    Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
    bodyStats,
    issues as findIssues,
    LANGS,
    LEVELS,
    lessonOf,
    status,
    studio,
    youtubeId,
} from '@/entities/lesson'
import type {
    Body,
    EditItem,
    EditQuestion,
    Issue,
    LessonDraft,
    LessonSummary,
    Meta,
} from '@/entities/lesson'
import { download, messageOf, uid } from '@/shared/lib'
import {
    Badge,
    Button,
    confirmToast,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    Input,
    Label,
    NativeSelect,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Textarea,
    toast,
} from '@/shared/ui'
import { ItemTable } from '@/widgets/item-table'
import { QuestionEditor } from '@/widgets/question-editor'
import { IssuesPanel, RoutePanel } from '@/widgets/route-panel'
import { StatsPanel } from '@/widgets/stats'
import { VersionsPanel } from '@/widgets/versions'

type Save = 'saved' | 'dirty' | 'saving' | 'error'
const strip = <T extends { _id: string }>({ _id, ...rest }: T) => (void _id, rest)

export function EditorPage({ id, onBack }: { id: string; onBack: () => void }) {
    const [summary, setSummary] = useState<LessonSummary | null>(null)
    const [meta, setMeta] = useState<Meta>({ title: '', description: '', lang: 'en', level: 'b1' })
    const [items, setItems] = useState<EditItem[]>([])
    const [questions, setQuestions] = useState<EditQuestion[]>([])
    const [raw, setRaw] = useState('')
    const [url, setUrl] = useState('')
    const [save, setSave] = useState<Save>('saved')
    const [error, setError] = useState('')
    const [tab, setTab] = useState('content')
    const [focus, setFocus] = useState<string | null>(null)
    const [versionsTick, setVersionsTick] = useState(0)
    const [publishing, setPublishing] = useState(false)
    const baseVersion = useRef('')
    const changes = useRef(0)
    const saving = useRef<Promise<void> | null>(null)

    const load = useCallback((d: LessonDraft) => {
        setSummary(d)
        setMeta({ title: d.title, description: d.description, lang: d.lang, level: d.level })
        setItems(d.body.items.map((i) => ({ ...i, definition: i.definition ?? '', _id: uid() })))
        setQuestions(d.body.questions.map((q) => ({ ...q, hint: q.hint ?? '', _id: uid() })))
        setRaw(d.body.raw)
        setUrl(d.body.url)
        baseVersion.current = d.draft_version
        changes.current = 0
        setSave('saved')
    }, [])
    useEffect(() => {
        studio.get(id).then(load, (e) => setError(messageOf(e)))
    }, [id, load])

    const body = useMemo<Body>(
        () => ({
            raw,
            url,
            items: items.filter((i) => i.term.trim()).map(strip),
            questions: questions.filter((q) => q.question.trim()).map(strip),
        }),
        [raw, url, items, questions],
    )
    const edit =
        <T,>(setter: (v: T) => void) =>
        (v: T) => {
            setter(v)
            changes.current++
            setSave('dirty')
        }

    // Autosave: one request at a time, the latest state wins, server keys are merged back by row.
    const flush = useCallback(async () => {
        if (saving.current) await saving.current
        if (!changes.current) return
        const sent = changes.current
        const sentItems = items.filter((i) => i.term.trim())
        const sentQuestions = questions.filter((q) => q.question.trim())
        setSave('saving')
        saving.current = (async () => {
            try {
                const r = await studio.save(id, meta, body, baseVersion.current)
                baseVersion.current = r.draft_version
                setSummary(r)
                const itemKeys = new Map(sentItems.map((i, n) => [i._id, r.body.items[n]?.key]))
                const questionKeys = new Map(
                    sentQuestions.map((q, n) => [q._id, r.body.questions[n]?.key]),
                )
                setItems((all) =>
                    all.map((i) => (itemKeys.get(i._id) ? { ...i, key: itemKeys.get(i._id)! } : i)),
                )
                setQuestions((all) =>
                    all.map((q) =>
                        questionKeys.get(q._id) ? { ...q, key: questionKeys.get(q._id)! } : q,
                    ),
                )
                if (changes.current === sent) {
                    changes.current = 0
                    setSave('saved')
                } else setSave('dirty')
                setError('')
            } catch (e) {
                setSave('error')
                setError(messageOf(e))
            } finally {
                saving.current = null
            }
        })()
        await saving.current
    }, [id, meta, body, items, questions])
    useEffect(() => {
        if (save !== 'dirty') return
        const t = setTimeout(() => void flush(), 1200)
        return () => clearTimeout(t)
    }, [save, flush, meta, body])
    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => {
            if (changes.current) e.preventDefault()
        }
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [])

    const lesson = useMemo(() => lessonOf(meta, body, id), [meta, body, id])
    const problems = useMemo(
        () => findIssues(meta, items, questions, url),
        [meta, items, questions, url],
    )
    const blocking = problems.some((p) => p.level === 'error')
    const stats = bodyStats(body)

    function focusIssue(issue: Issue) {
        const t = issue.target
        if (!t) return
        if (t.kind === 'item' || t.kind === 'question') {
            setTab('content')
            setFocus(t.id)
            setTimeout(() =>
                document
                    .querySelector(`[data-question="${t.id}"]`)
                    ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
            )
        } else if (t.kind === 'source') setTab('source')
        else document.getElementById('lessonTitle')?.focus()
    }
    async function publish() {
        setPublishing(true)
        try {
            await flush()
            if (changes.current) throw Error('Черновик не сохранён, попробуйте ещё раз')
            setSummary(await studio.publish(id))
            setVersionsTick((n) => n + 1)
            setError('')
            toast.success('Урок опубликован')
        } catch (e) {
            const text = messageOf(e)
            setError(text)
            toast.error(text)
        } finally {
            setPublishing(false)
        }
    }

    if (!summary) return <p className="p-8 text-muted-foreground">{error || 'Загрузка…'}</p>
    const s = status(summary)
    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-border bg-card px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="К списку уроков"
                        onClick={onBack}
                    >
                        <ArrowLeft />
                    </Button>
                    <input
                        id="lessonTitle"
                        aria-label="Название урока"
                        className="min-w-0 flex-1 rounded-md bg-transparent px-1 text-xl font-bold tracking-tight outline-none focus:bg-secondary/50"
                        value={meta.title}
                        placeholder="Название урока"
                        onChange={(e) => edit(setMeta)({ ...meta, title: e.target.value })}
                    />
                    <Badge variant={s.tone}>{s.label}</Badge>
                    {summary.published_number > 0 && (
                        <span className="text-xs text-muted-foreground">
                            у учеников v{summary.published_number}
                        </span>
                    )}
                    <span
                        id="saveState"
                        className="flex items-center gap-1 text-xs text-muted-foreground"
                    >
                        {save === 'saving' ? (
                            <>
                                <LoaderCircle className="size-3.5 animate-spin" /> Сохранение…
                            </>
                        ) : save === 'error' ? (
                            <>
                                <CircleAlert className="size-3.5 text-destructive" /> Не сохранено
                            </>
                        ) : save === 'dirty' ? (
                            'Изменения…'
                        ) : (
                            <>
                                <CloudCheck className="size-3.5 text-emerald" /> Черновик сохранён
                            </>
                        )}
                    </span>
                    <Button
                        id="publish"
                        variant="accent"
                        disabled={
                            blocking ||
                            publishing ||
                            (summary.published && !summary.unpublished_changes && save === 'saved')
                        }
                        onClick={() => void publish()}
                        title={blocking ? 'Исправьте ошибки в панели «Проверка»' : undefined}
                    >
                        <Rocket />{' '}
                        {publishing
                            ? 'Публикуем…'
                            : summary.published
                              ? 'Опубликовать изменения'
                              : 'Опубликовать'}
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label="Ещё">
                                <MoreHorizontal />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onSelect={() =>
                                    download(`${meta.title || 'lesson'}.json`, {
                                        schema_version: 1,
                                        ...meta,
                                        ...body,
                                    })
                                }
                            >
                                <Download /> Скачать JSON
                            </DropdownMenuItem>
                            {summary.published && (
                                <DropdownMenuItem
                                    onSelect={async () => {
                                        if (
                                            !(await confirmToast(
                                                'Снять урок с публикации? Ученики перестанут его видеть.',
                                                { confirmLabel: 'Снять' },
                                            ))
                                        )
                                            return
                                        try {
                                            setSummary(await studio.unpublish(id))
                                            toast.success('Урок снят с публикации')
                                        } catch (e) {
                                            const text = messageOf(e)
                                            setError(text)
                                            toast.error(text)
                                        }
                                    }}
                                >
                                    <EyeOff /> Снять с публикации
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                className="text-destructive"
                                onSelect={async () => {
                                    if (
                                        !(await confirmToast(
                                            'Удалить урок вместе с версиями? Прогресс учеников останется, но урок исчезнет из Trainer.',
                                            { confirmLabel: 'Удалить' },
                                        ))
                                    )
                                        return
                                    try {
                                        await studio.remove(id)
                                        toast.success('Урок удалён')
                                        onBack()
                                    } catch (e) {
                                        const text = messageOf(e)
                                        setError(text)
                                        toast.error(text)
                                    }
                                }}
                            >
                                <Trash2 /> Удалить урок
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                {error && (
                    <p role="alert" className="mt-2 text-sm text-destructive">
                        {error}
                    </p>
                )}
            </div>
            <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_20rem]">
                <Tabs value={tab} onValueChange={setTab} className="min-h-0 overflow-y-auto p-4">
                    <TabsList className="mb-4">
                        <TabsTrigger value="content">
                            <BookOpen /> Содержимое
                        </TabsTrigger>
                        <TabsTrigger value="source">
                            <FileText /> Текст и видео
                        </TabsTrigger>
                        <TabsTrigger value="versions">
                            <History /> Версии
                        </TabsTrigger>
                        <TabsTrigger value="stats">
                            <ChartNoAxesColumn /> Статистика
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="content" className="grid gap-6">
                        <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1fr_auto_auto]">
                            <Label className="sm:col-span-1">
                                Описание для каталога
                                <Input
                                    id="lessonDescription"
                                    maxLength={500}
                                    value={meta.description}
                                    placeholder="О чём урок, для кого"
                                    onChange={(e) =>
                                        edit(setMeta)({ ...meta, description: e.target.value })
                                    }
                                />
                            </Label>
                            <Label>
                                Язык
                                <NativeSelect
                                    value={meta.lang}
                                    onChange={(e) =>
                                        edit(setMeta)({ ...meta, lang: e.target.value })
                                    }
                                >
                                    {Object.entries(LANGS).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Label>
                            <Label>
                                Уровень
                                <NativeSelect
                                    value={meta.level}
                                    onChange={(e) =>
                                        edit(setMeta)({ ...meta, level: e.target.value })
                                    }
                                >
                                    {LEVELS.map((l) => (
                                        <option key={l} value={l}>
                                            {l.toUpperCase()}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Label>
                        </div>
                        <section className="grid gap-2">
                            <h2 className="text-lg font-semibold">Слова, фразы и предложения</h2>
                            <ItemTable items={items} onChange={edit(setItems)} focusId={focus} />
                        </section>
                        <section className="grid gap-2">
                            <h2 className="text-lg font-semibold">Вопросы к тексту</h2>
                            <p className="text-sm text-muted-foreground">
                                Шаг «Вопросы» в Trainer. Без вопросов используются пропуски и выбор
                                перевода.
                            </p>
                            <QuestionEditor
                                questions={questions}
                                onChange={edit(setQuestions)}
                                focusId={focus}
                            />
                        </section>
                    </TabsContent>
                    <TabsContent value="source" className="grid gap-4">
                        <Label>
                            Ссылка YouTube
                            <Input
                                id="lessonUrl"
                                type="url"
                                value={url}
                                placeholder="https://www.youtube.com/watch?v=…"
                                onChange={(e) => edit(setUrl)(e.target.value)}
                            />
                        </Label>
                        {youtubeId(url) && (
                            <iframe
                                title="Видео урока"
                                className="aspect-video w-full max-w-2xl rounded-xl border border-border"
                                src={`https://www.youtube-nocookie.com/embed/${youtubeId(url)}`}
                                allow="encrypted-media; picture-in-picture"
                                referrerPolicy="strict-origin-when-cross-origin"
                            />
                        )}
                        <Label>
                            Текст урока или субтитры SRT/VTT
                            <Textarea
                                id="lessonRaw"
                                rows={16}
                                className="font-mono text-xs"
                                value={raw}
                                onChange={(e) => edit(setRaw)(e.target.value)}
                            />
                        </Label>
                        <p className="text-sm text-muted-foreground">
                            {stats.cues
                                ? `${stats.cues} реплик с таймкодами: видео-диктант найдёт фрагменты с выражениями урока.`
                                : 'Без таймкодов текст виден в ридере Trainer, а шаг «Видео-диктант» пропускается.'}
                        </p>
                    </TabsContent>
                    <TabsContent value="versions">
                        <VersionsPanel lessonId={id} refresh={versionsTick} onRestored={load} />
                    </TabsContent>
                    <TabsContent value="stats">
                        <StatsPanel lessonId={id} />
                    </TabsContent>
                </Tabs>
                <aside className="grid content-start gap-5 overflow-y-auto border-t border-border bg-card p-4 lg:border-t-0 lg:border-l">
                    <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                            ['слов', stats.words],
                            ['фраз', stats.phrases],
                            ['вопросов', stats.questions],
                        ].map(([k, v]) => (
                            <div key={k} className="rounded-lg bg-muted/70 py-2">
                                <div className="text-lg font-bold tabular-nums">{v}</div>
                                <div className="text-[11px] text-muted-foreground">{k}</div>
                            </div>
                        ))}
                    </div>
                    <IssuesPanel issues={problems} onFocus={focusIssue} />
                    <RoutePanel lesson={lesson} />
                </aside>
            </div>
        </div>
    )
}
