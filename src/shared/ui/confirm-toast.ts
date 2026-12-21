import { toast } from 'sonner'

type ConfirmToastOptions = {
    confirmLabel?: string
    cancelLabel?: string
    description?: string
}

/** Replaces window.confirm with a Sonner toast that resolves on confirm or cancel. */
export function confirmToast(message: string, options: ConfirmToastOptions = {}): Promise<boolean> {
    return new Promise((resolve) => {
        let settled = false
        const finish = (value: boolean) => {
            if (settled) return
            settled = true
            resolve(value)
        }
        const id = toast(message, {
            description: options.description,
            duration: Infinity,
            action: {
                label: options.confirmLabel ?? 'Подтвердить',
                onClick: () => {
                    finish(true)
                    toast.dismiss(id)
                },
            },
            cancel: {
                label: options.cancelLabel ?? 'Отмена',
                onClick: () => {
                    finish(false)
                    toast.dismiss(id)
                },
            },
            onDismiss: () => finish(false),
            onAutoClose: () => finish(false),
        })
    })
}
