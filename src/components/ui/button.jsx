import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"

const buttonVariants = cva(
    "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-primary-800/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default: "bg-primary-800 text-white hover:bg-primary-900 shadow-sm",
                accent: "bg-accent-600 text-white hover:bg-accent-500 shadow-sm",
                outline: "border-border bg-surface hover:bg-gray-50 hover:text-text-primary text-text-primary",
                secondary: "bg-gray-100 text-text-primary hover:bg-gray-200",
                ghost: "hover:bg-gray-100 hover:text-text-primary",
                destructive: "bg-red-50 text-red-600 hover:bg-red-100",
                link: "text-primary-800 underline-offset-4 hover:underline",
            },
            size: {
                default: "min-h-11 h-11 gap-2 px-4 py-2 sm:min-h-10 sm:h-10",
                sm: "min-h-10 h-10 gap-1.5 px-3 rounded-md text-xs sm:min-h-9 sm:h-9 lg:min-h-8 lg:h-8",
                lg: "h-12 gap-2 px-6 text-base",
                icon: "size-11 sm:size-10",
                "icon-sm": "size-10 rounded-md sm:size-9 lg:size-8",
            },
        },
        defaultVariants: { variant: "default", size: "default" },
    }
)

function Button({ className, variant = "default", size = "default", ...props }) {
    return (
        <ButtonPrimitive
            data-slot="button"
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
        />
    )
}

export { Button, buttonVariants }