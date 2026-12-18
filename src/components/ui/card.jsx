import * as React from "react"
import { cn } from "@/lib/utils"

function Card({ className, ...props }) {
    return (
        <div
            data-slot="card"
            className={cn(
                "flex min-w-0 flex-col gap-4 overflow-hidden rounded-xl bg-surface py-4 sm:py-5 lg:py-6 text-text-primary shadow-sm border border-border/50",
                className
            )}
            {...props}
        />
    )
}
function CardHeader({ className, ...props }) {
    return <div data-slot="card-header" className={cn("grid auto-rows-min items-start gap-1 px-4 sm:px-5 lg:px-6", className)} {...props} />
}
function CardTitle({ className, ...props }) {
    return <div data-slot="card-title" className={cn("text-base font-semibold text-text-primary leading-snug", className)} {...props} />
}
function CardDescription({ className, ...props }) {
    return <div data-slot="card-description" className={cn("text-sm text-text-secondary", className)} {...props} />
}
function CardContent({ className, ...props }) {
    return <div data-slot="card-content" className={cn("px-4 sm:px-5 lg:px-6", className)} {...props} />
}
function CardFooter({ className, ...props }) {
    return <div data-slot="card-footer" className={cn("flex flex-wrap items-center gap-2 rounded-b-xl px-4 pt-4 sm:px-5 lg:px-6", className)} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }