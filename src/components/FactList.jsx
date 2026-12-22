// Label/value facts as a description list (<dl>), which screen readers
// announce as pairs.
//
// Layer: components (presentational). Used by CharacterSheet and the detail
// pages with facts built from the resource registry's field definitions.

/**
 * Renders each fact as a <dt>/<dd> pair, in the order given.
 * @param {{ facts: { label: string, value: string }[] }} props
 *   facts: display-ready text; labels must be unique (they are the list keys).
 */
export function FactList({ facts }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
      {/* key: React's identity for each item across renders (Angular's trackBy). */}
      {facts.map((fact) => (
        <div key={fact.label} className="border-b border-border/70 pb-2">
          <dt className="text-sm text-muted-foreground">{fact.label}</dt>
          <dd className="text-lg">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
