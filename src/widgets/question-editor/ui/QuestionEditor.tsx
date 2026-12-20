import { Plus, Trash2 } from 'lucide-react'

import type { EditQuestion } from '@/entities/lesson'
import { uid } from '@/shared/lib'
import { Button, Input } from '@/shared/ui'

/** Comprehension questions: text, 2-6 options, one correct answer, Russian hint. */
export function QuestionEditor({
    questions,
    onChange,
    focusId,
}: {
    questions: EditQuestion[]
    onChange: (q: EditQuestion[]) => void
    focusId?: string | null
}) {
    const set = (id: string, patch: Partial<EditQuestion>) =>
        onChange(questions.map((q) => (q._id === id ? { ...q, ...patch } : q)))
    return (
        <div className="grid gap-3">
            {questions.map((q, n) => {
                const options = [...q.options, ...Array(Math.max(0, 3 - q.options.length)).fill('')]
                return (
                    <div
                        key={q._id}
                        data-question={q._id}
                        className={`grid gap-2 rounded-xl border border-border bg-card p-3 ${focusId === q._id ? 'ring-2 ring-accent' : ''}`}
                    >
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-muted-foreground">{n + 1}</span>
                            <Input
                                aria-label="Вопрос"
                                className="font-semibold"
                                placeholder="Why did nobody buy sliced bread at first?"
                                value={q.question}
                                onChange={(e) => set(q._id, { question: e.target.value })}
                            />
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Удалить вопрос"
                                className="text-destructive"
                                onClick={() => onChange(questions.filter((x) => x._id !== q._id))}
                            >
                                <Trash2 />
                            </Button>
                        </div>
                        <div className="grid gap-1.5 pl-5 sm:grid-cols-2">
                            {options.map((o, i) => (
                                <label key={i} className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        name={'answer-' + q._id}
                                        className="accent-emerald"
                                        checked={!!o && q.answer === o}
                                        disabled={!o.trim()}
                                        onChange={() => set(q._id, { answer: o })}
                                        aria-label="Верный ответ"
                                    />
                                    <Input
                                        aria-label={'Вариант ' + (i + 1)}
                                        className="h-8"
                                        placeholder={'Вариант ' + (i + 1)}
                                        value={o}
                                        onChange={(e) => {
                                            const next = [...options]
                                            next[i] = e.target.value
                                            set(q._id, {
                                                options: next.filter((x, k) => x || k < 2),
                                                answer: q.answer === o ? e.target.value : q.answer,
                                            })
                                        }}
                                    />
                                </label>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pl-5">
                            {options.length < 6 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => set(q._id, { options: [...options, ''] })}
                                >
                                    <Plus /> Вариант
                                </Button>
                            )}
                            <Input
                                aria-label="Перевод вопроса"
                                className="h-8 max-w-md flex-1"
                                placeholder="Подсказка или перевод вопроса"
                                value={q.hint ?? ''}
                                onChange={(e) => set(q._id, { hint: e.target.value })}
                            />
                        </div>
                    </div>
                )
            })}
            <Button
                id="addQuestion"
                variant="outline"
                className="justify-self-start"
                onClick={() =>
                    onChange([
                        ...questions,
                        {
                            _id: uid(),
                            key: '',
                            question: '',
                            answer: '',
                            options: ['', '', ''],
                            hint: '',
                        },
                    ])
                }
            >
                <Plus /> Вопрос
            </Button>
        </div>
    )
}
