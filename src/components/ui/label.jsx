// Generated shadcn/ui primitive (Radix + Tailwind); kept as generated apart from
// Prettier formatting and the JSDoc prop types, taken from shadcn's TypeScript version.
import * as React from 'react'
import { cn } from 'cn'
import { Label as LabelPrimitive } from 'radix-ui'

/** @param {React.ComponentProps<typeof LabelPrimitive.Root>} props */
function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Label }
