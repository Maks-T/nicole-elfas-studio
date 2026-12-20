import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib'

const badgeVariants = cva(
    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3',
    {
        variants: {
            variant: {
                default: 'border-transparent bg-primary text-primary-foreground',
                secondary: 'border-transparent bg-secondary text-secondary-foreground',
                outline: 'border-border text-muted-foreground',
                accent: 'border-transparent bg-accent/25 text-accent-foreground',
                learning: 'border-learning-border bg-learning text-learning-foreground',
                passive: 'border-passive-border bg-passive text-passive-foreground',
                known: 'border-known-border bg-known text-known-foreground',
            },
        },
        defaultVariants: { variant: 'secondary' },
    },
)
export function Badge({
    className,
    variant,
    ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
    return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
