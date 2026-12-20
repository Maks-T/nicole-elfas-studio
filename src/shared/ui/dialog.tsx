import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { PropsWithChildren } from 'react'

import { cn } from '@/shared/lib'

/** Modal on Radix Dialog: focus trap, Esc, scroll lock. Always open while mounted. */
export function Dialog({
    children,
    onClose,
    title,
    description,
    wide,
}: PropsWithChildren<{
    title: string
    description?: string
    onClose: () => void
    wide?: boolean
}>) {
    return (
        <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content
                    aria-describedby={undefined}
                    className={cn(
                        'fixed top-1/2 left-1/2 z-50 grid max-h-[min(90dvh,900px)] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:p-6',
                        wide ? 'max-w-3xl' : 'max-w-xl',
                    )}
                >
                    <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                    {description && (
                        <DialogPrimitive.Description className="sr-only">
                            {description}
                        </DialogPrimitive.Description>
                    )}
                    <DialogPrimitive.Close
                        id="close"
                        aria-label="Закрыть"
                        className="absolute top-3 right-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </DialogPrimitive.Close>
                    <div id="modal" className="dialog-body grid gap-4">
                        {children}
                    </div>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    )
}
