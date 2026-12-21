import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Toaster as Sonner } from 'sonner'

export function Toaster({ ...props }: ComponentProps<typeof Sonner>) {
    return (
        <Sonner
            theme="light"
            position="top-right"
            closeButton
            icons={{
                success: <CircleCheck className="size-4" />,
                info: <Info className="size-4" />,
                warning: <TriangleAlert className="size-4" />,
                error: <CircleX className="size-4" />,
                loading: <LoaderCircle className="size-4 animate-spin" />,
            }}
            style={
                {
                    '--normal-bg': 'var(--popover, var(--card))',
                    '--normal-text': 'var(--popover-foreground, var(--card-foreground))',
                    '--normal-border': 'var(--border)',
                    '--border-radius': 'var(--radius)',
                } as React.CSSProperties
            }
            {...props}
        />
    )
}
