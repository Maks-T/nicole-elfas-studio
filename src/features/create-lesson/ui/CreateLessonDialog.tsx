import { FileJson, FilePlus2, Sparkles, Upload } from 'lucide-react'
import { useState } from 'react'

import { LANGS, LEVELS, studio } from '@/entities/lesson'
import type { LessonSummary } from '@/entities/lesson'
import { messageOf } from '@/shared/lib'
import {
    Button,
    confirmToast,
    Dialog,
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

import { extractJson, lessonPrompt, MAX_SOURCE } from '../model/prompt'

export function CreateLessonDialog({
    aiConnected,
    onClose,
    onCreated,
}: {
    aiConnected: boolean
    onClose: () => void
    onCreated: (lesson: LessonSummary) => void
}) {
    const [title, setTitle] = useState('')
    const [lang, setLang] = useState('en')
    const [level, setLevel] = useState('b1')
    const [json, setJson] = useState('')
    const [text, setText] = useState('')
    const [counts, setCounts] = useState({ words: 15, phrases: 8 })
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    async function run(action: () => Promise<LessonSummary>) {
        setBusy(true)
        setError('')
        try {
            onCreated(await action())
            toast.success('Черновик урока создан')
        } catch (e) {
            const text = messageOf(e)
            setError(text)
            toast.error(text)
        } finally {
            setBusy(false)
        }
    }
    const meta = (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <Label>
                Название
                <Input
                    id="newTitle"
                    value={title}
                    placeholder="Можно оставить пустым"
                    onChange={(e) => setTitle(e.target.value)}
                />
            </Label>
            <Label>
                Язык
                <NativeSelect value={lang} onChange={(e) => setLang(e.target.value)}>
                    {Object.entries(LANGS).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v}
                        </option>
                    ))}
                </NativeSelect>
            </Label>
            <Label>
                Уровень
                <NativeSelect value={level} onChange={(e) => setLevel(e.target.value)}>
                    {LEVELS.map((l) => (
                        <option key={l} value={l}>
                            {l.toUpperCase()}
                        </option>
                    ))}
                </NativeSelect>
            </Label>
        </div>
    )
    return (
        <Dialog title="Новый урок" onClose={onClose} wide>
            <h2>Новый урок</h2>
            <Tabs defaultValue="blank" className="grid gap-4">
                <TabsList>
                    <TabsTrigger value="blank">
                        <FilePlus2 /> Пустой
                    </TabsTrigger>
                    <TabsTrigger value="ai">
                        <Sparkles /> Из текста с ИИ
                    </TabsTrigger>
                    <TabsTrigger value="json">
                        <FileJson /> Из JSON
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="blank" className="grid gap-4">
                    {meta}
                    <p>
                        Слова, фразы и вопросы добавите в редакторе. Урок останется черновиком до
                        публикации.
                    </p>
                    <Button
                        id="createBlank"
                        disabled={busy}
                        className="justify-self-start"
                        onClick={() => void run(() => studio.create({ title, lang, level }))}
                    >
                        Создать черновик
                    </Button>
                </TabsContent>
                <TabsContent value="ai" className="grid gap-4">
                    {meta}
                    <Label>
                        Текст или субтитры (до {MAX_SOURCE.toLocaleString('ru')} символов)
                        <Textarea
                            id="aiText"
                            rows={8}
                            className="font-mono text-xs"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                        />
                    </Label>
                    <div className="flex flex-wrap items-end gap-3">
                        <Label>
                            Слов
                            <Input
                                type="number"
                                min={5}
                                max={40}
                                className="w-24"
                                value={counts.words}
                                onChange={(e) => setCounts({ ...counts, words: +e.target.value })}
                            />
                        </Label>
                        <Label>
                            Выражений
                            <Input
                                type="number"
                                min={0}
                                max={30}
                                className="w-24"
                                value={counts.phrases}
                                onChange={(e) => setCounts({ ...counts, phrases: +e.target.value })}
                            />
                        </Label>
                        <Button
                            id="createAi"
                            disabled={busy || !aiConnected || text.trim().length < 40}
                            onClick={() => {
                                void (async () => {
                                    if (
                                        !(await confirmToast(
                                            'Отправить текст вашему ИИ-провайдеру? Запрос может быть платным.',
                                            { confirmLabel: 'Отправить' },
                                        ))
                                    )
                                        return
                                    await run(async () => {
                                        const r = await studio.generate(
                                            lessonPrompt(
                                                text,
                                                lang,
                                                level,
                                                counts.words,
                                                counts.phrases,
                                            ),
                                        )
                                        return studio.create({
                                            json: extractJson(r.content),
                                            title,
                                            lang,
                                            level,
                                        })
                                    })
                                })()
                            }}
                        >
                            <Sparkles /> {busy ? 'Готовим черновик…' : 'Подготовить черновик'}
                        </Button>
                    </div>
                    <p>
                        {aiConnected
                            ? 'Используется провайдер, подключённый в Lab (Аккаунт → ИИ-провайдер). Результат — черновик: проверьте переводы перед публикацией.'
                            : 'ИИ-провайдер не подключён. Подключите его в Lab: Аккаунт → ИИ-провайдер.'}
                    </p>
                </TabsContent>
                <TabsContent value="json" className="grid gap-4">
                    <p>
                        Формат Trainer, Lab или Lingua Trainer (words, phrases, sentences,
                        questions).
                    </p>
                    <label className="inline-flex h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold shadow-xs hover:bg-secondary/60">
                        <Upload className="size-4" /> Выбрать файл
                        <input
                            type="file"
                            accept=".json,application/json"
                            className="sr-only"
                            onChange={async (e) => {
                                const f = e.target.files?.[0]
                                if (f) setJson(await f.text())
                                e.target.value = ''
                            }}
                        />
                    </label>
                    <Textarea
                        id="importJson"
                        rows={8}
                        className="font-mono text-xs"
                        value={json}
                        placeholder="или вставьте JSON сюда"
                        onChange={(e) => setJson(e.target.value)}
                    />
                    <Button
                        id="createJson"
                        className="justify-self-start"
                        disabled={busy || !json.trim()}
                        onClick={() => void run(() => studio.create({ json }))}
                    >
                        Импортировать
                    </Button>
                </TabsContent>
            </Tabs>
            {error && (
                <p role="alert" className="text-destructive!">
                    {error}
                </p>
            )}
        </Dialog>
    )
}
