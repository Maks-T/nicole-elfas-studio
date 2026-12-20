import * as TabsPrimitive from '@radix-ui/react-tabs'
import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib'

export const Tabs = TabsPrimitive.Root
export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
    return (
        <TabsPrimitive.List
            className={cn(
                'inline-flex flex-wrap items-center gap-1 rounded-xl bg-secondary/70 p-1 text-muted-foreground',
                className,
            )}
            {...props}
        />
    )
}
export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
    return (
        <TabsPrimitive.Trigger
            className={cn(
                'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm [&_svg]:size-4',
                className,
            )}
            {...props}
        />
    )
}
export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
    return <TabsPrimitive.Content className={cn('outline-none', className)} {...props} />
}

/** Toggle row of buttons (aria-pressed), for filters that are not real tab panels. */
export function Segmented({ className, ...props }: ComponentProps<'div'>) {
    return (
        <div
            role="group"
            className={cn(
                'inline-flex flex-wrap items-center gap-1 rounded-xl bg-secondary/70 p-1',
                className,
            )}
            {...props}
        />
    )
}
export function SegmentedItem({
    className,
    active,
    ...props
}: ComponentProps<'button'> & { active?: boolean }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4',
                active && 'active bg-card text-foreground shadow-sm',
                className,
            )}
            {...props}
        />
    )
}
