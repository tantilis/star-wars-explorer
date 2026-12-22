// cn(...classes): joins Tailwind class names, skips falsy ones, and resolves
// conflicts (a later "p-4" wins over an earlier "p-2"). Re-exported from the
// "cn" package at the path shadcn's components.json names as its utils alias
// (@/lib/utils); the app's own components import it from here.
export { cn } from 'cn'
