import * as React from "react"

import { cn } from "@/lib/utils"

/** `<select>` nativo con el mismo aspecto que `Input`. Va siempre con un `<Label htmlFor>` visible. */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-card px-2 text-base transition-colors focus-visible:border-ring focus-visible:outline-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Select }
