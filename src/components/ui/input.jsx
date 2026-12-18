import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }) {
    return (
        <InputPrimitive
            type={type}
            data-slot="input"
            className={cn(
                "h-11 sm:h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3.5 sm:px-3 py-2 text-sm transition-colors outline-none placeholder:text-text-secondary/70 focus-visible:border-primary-800 focus-visible:ring-2 focus-visible:ring-primary-800/20 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-50 aria-invalid:border-red-500 aria-invalid:ring-2 aria-invalid:ring-red-500/20",
                className
            )}
            {...props}
        />
    )
}

export { Input }