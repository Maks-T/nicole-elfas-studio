export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message)
    }
}
let csrf = ''
export const setCsrf = (token: string) => (csrf = token)

const messages: Record<number, string> = {
    401: 'Войдите в Lab',
    403: 'Нет прав автора. Попросите администратора включить «Автор Studio».',
    404: 'Урок не найден',
    409: 'Урок изменён в другой вкладке. Обновите страницу.',
    419: 'Сессия устарела, обновите страницу',
    429: 'Слишком много запросов, подождите минуту',
    502: 'ИИ-провайдер не ответил',
}
export async function api<T>(
    path: string,
    options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
    const method = options.method ?? (options.body === undefined ? 'GET' : 'POST')
    let r: Response
    try {
        r = await fetch(path, {
            method,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                ...(method !== 'GET' ? { 'X-CSRF-TOKEN': csrf } : {}),
                ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            },
            ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
        })
    } catch {
        throw new ApiError(0, 'Нет соединения с сервером')
    }
    if (!r.ok) {
        const data = (await r.json().catch(() => null)) as { message?: string } | null
        const text = r.status === 422 && data?.message ? data.message : messages[r.status]
        throw new ApiError(r.status, text ?? data?.message ?? 'Ошибка ' + r.status)
    }
    return r.json() as Promise<T>
}
