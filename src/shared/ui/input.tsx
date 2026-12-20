import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib'

const field =
    'w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50'

export function Input({ className, ...props }: ComponentProps<'input'>) {
    return (
        <input
            className={cn(
                field,
                'h-9 py-1 file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-secondary-foreground',
                className,
            )}
            {...props}
        />
    )
}
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
    return <textarea className={cn(field, 'min-h-24 py-2 leading-relaxed', className)} {...props} />
}
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
    return <select className={cn(field, 'h-9 w-auto cursor-pointer pr-8', className)} {...props} />
}
export function Label({ className, ...props }: ComponentProps<'label'>) {
    return (
        <label
            className={cn('grid gap-1.5 text-sm font-medium text-foreground', className)}
            {...props}
        />
    )
}
