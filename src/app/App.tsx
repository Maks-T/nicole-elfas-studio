import { FlaskConical, GraduationCap, Shield } from 'lucide-react'
import { useEffect, useState } from 'react'

import { studio } from '@/entities/lesson'
import type { StudioState } from '@/entities/lesson'
import { EditorPage } from '@/pages/editor'
import { LessonsPage } from '@/pages/lessons'
import { ApiError, setCsrf } from '@/shared/api'
import { messageOf } from '@/shared/lib'
import { GoogleButton, Toaster, TooltipProvider } from '@/shared/ui'

const lessonFromUrl = () => new URLSearchParams(location.search).get('lesson')

export function App() {
    const [state, setState] = useState<StudioState | null>(null)
    const [error, setError] = useState<{ status: number; message: string } | null>(null)
    const [lesson, setLesson] = useState<string | null>(lessonFromUrl)
    const [google, setGoogle] = useState(false)
    useEffect(() => {
        studio.state().then(
            (s) => {
                setCsrf(s.csrf)
                setState(s)
            },
            (e) => {
                setError({ status: e instanceof ApiError ? e.status : 0, message: messageOf(e) })
                fetch('/lab/state', { credentials: 'same-origin' })
                    .then((r) => r.json())
                    .then((s: { providers?: { google?: boolean } }) =>
                        setGoogle(!!s.providers?.google),
                    )
                    .catch(() => {})
            },
        )
        const pop = () => setLesson(lessonFromUrl())
        window.addEventListener('popstate', pop)
        return () => window.removeEventListener('popstate', pop)
    }, [])
    const open = (id: string | null) => {
        history.pushState(null, '', id ? '?lesson=' + encodeURIComponent(id) : location.pathname)
        setLesson(id)
    }
    return (
        <TooltipProvider>
            <Toaster />
            <div className="flex h-dvh flex-col">
                <header className="flex h-12 shrink-0 items-center gap-3 bg-primary px-4 text-primary-foreground">
                    <button
                        className="flex cursor-pointer items-center gap-2 font-semibold"
                        onClick={() => open(null)}
                    >
                        <img
                            src={import.meta.env.BASE_URL + 'icon-192.png'}
                            width={28}
                            height={28}
                            alt=""
                            className="rounded-md"
                        />
                        Nicole Elfas <span className="text-accent">Studio</span>
                    </button>
                    <nav className="ml-auto flex items-center gap-1 text-sm">
                        <a
                            className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-white/10"
                            href="/apps/lab/"
                        >
                            <FlaskConical className="size-4" />{' '}
                            <span className="hidden sm:inline">Lab</span>
                        </a>
                        <a
                            className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-white/10"
                            href="/apps/trainer/"
                        >
                            <GraduationCap className="size-4" />{' '}
                            <span className="hidden sm:inline">Trainer</span>
                        </a>
                        {state?.admin && (
                            <a
                                className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-white/10"
                                href="/admin"
                            >
                                <Shield className="size-4" />{' '}
                                <span className="hidden sm:inline">Админка</span>
                            </a>
                        )}
                        {state && (
                            <span className="hidden pl-2 text-xs text-primary-foreground/60 md:inline">
                                {state.email}
                            </span>
                        )}
                    </nav>
                </header>
                <main className="min-h-0 flex-1 overflow-y-auto">
                    {error ? (
                        <div className="mx-auto grid max-w-xl gap-3 p-8">
                            <h1 className="text-2xl font-bold">
                                {error.status === 401
                                    ? 'Нужен вход'
                                    : error.status === 403
                                      ? 'Нет доступа'
                                      : 'Ошибка'}
                            </h1>
                            <p className="text-muted-foreground">
                                {error.status === 401
                                    ? 'Войдите в Lab под своим аккаунтом и вернитесь сюда.'
                                    : error.message}
                            </p>
                            {error.status === 401 && (
                                <div className="grid max-w-xs gap-2">
                                    {google && <GoogleButton />}
                                    <a
                                        className="font-semibold text-emerald underline"
                                        href="/apps/lab/"
                                    >
                                        Войти по почте в Lab
                                    </a>
                                </div>
                            )}
                        </div>
                    ) : !state ? (
                        <p className="p-8 text-muted-foreground">Загрузка…</p>
                    ) : lesson ? (
                        <EditorPage key={lesson} id={lesson} onBack={() => open(null)} />
                    ) : (
                        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
                            <LessonsPage aiConnected={state.ai_connected} onOpen={open} />
                        </div>
                    )}
                </main>
            </div>
        </TooltipProvider>
    )
}
