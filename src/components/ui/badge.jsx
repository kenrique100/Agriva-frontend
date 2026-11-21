import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"

const badgeVariants = cva(
    "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-all [&>svg]:pointer-events-none [&>svg]:size-3!",
    {
        variants: {
            variant: {
                default: "bg-primary-50 text-primary-800",
                secondary: "bg-gray-100 text-text-secondary",
                accent: "bg-accent-50 text-accent-600",
                outline: "border-border text-text-secondary",
                destructive: "bg-red-50 text-red-600",
            },
        },
        defaultVariants: { variant: "default" },
    }
)

function Badge({ className, variant = "default", render, ...props }) {
    return useRender({
        defaultTagName: "span",
        props: mergeProps({ className: cn(badgeVariants({ variant }), className) }, props),
        render,
        state: { slot: "badge", variant },
    });
}

export { Badge, badgeVariants }