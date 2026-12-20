import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
                accent: 'bg-accent text-accent-foreground shadow-sm hover:bg-accent/85',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
                outline:
                    'border border-border bg-card text-foreground shadow-xs hover:bg-secondary/60',
                ghost: 'text-foreground hover:bg-secondary/70',
                destructive:
                    'border border-destructive/30 bg-card text-destructive hover:bg-destructive/10',
                link: 'text-emerald underline-offset-4 hover:underline',
            },
            size: {
                default: 'h-9 px-4 py-2',
                sm: "h-8 rounded-md px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
                lg: 'h-11 rounded-xl px-6 text-base',
                icon: 'size-9',
                'icon-sm': 'size-8',
            },
        },
        defaultVariants: { variant: 'default', size: 'default' },
    },
)
