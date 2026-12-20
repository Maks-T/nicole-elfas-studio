import * as Menu from '@radix-ui/react-dropdown-menu'
import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib'

export const DropdownMenu = Menu.Root
export const DropdownMenuTrigger = Menu.Trigger
export function DropdownMenuContent({
    className,
    sideOffset = 6,
    ...props
}: ComponentProps<typeof Menu.Content>) {
    return (
        <Menu.Portal>
            <Menu.Content
                sideOffset={sideOffset}
                className={cn(
                    'z-50 min-w-48 rounded-xl border border-border bg-card p-1 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
                    className,
                )}
                {...props}
            />
        </Menu.Portal>
    )
}
export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof Menu.Item>) {
    return (
        <Menu.Item
            className={cn(
                'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-secondary [&_svg]:size-4 [&_svg]:text-muted-foreground',
                className,
            )}
            {...props}
        />
    )
}
export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof Menu.Label>) {
    return (
        <Menu.Label
            className={cn('px-2.5 py-1.5 text-xs font-semibold text-muted-foreground', className)}
            {...props}
        />
    )
}
export function DropdownMenuSeparator({
    className,
    ...props
}: ComponentProps<typeof Menu.Separator>) {
    return <Menu.Separator className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
}
