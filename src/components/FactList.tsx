// Label/value facts as a description list (<dl>), which screen readers
// announce as pairs.
export interface Fact {
  label: string
  value: string
}

export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.label} className="border-b border-border/70 pb-2">
          <dt className="text-sm text-muted-foreground">{fact.label}</dt>
          <dd className="text-lg">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
