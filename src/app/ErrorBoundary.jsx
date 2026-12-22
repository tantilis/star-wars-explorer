// Last line of defence: if any page throws while rendering, show a message and
// a Reload button instead of a blank screen. (React still needs a class
// component for this.)
import { Component } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/components/ErrorPanel'
import { TelemetryContext } from '@/telemetry/TelemetryContext'

export class ErrorBoundary extends Component {
  // Class components read context through contextType.
  static contextType = TelemetryContext

  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    this.context.trackException(error, { source: 'render' })
    console.error('Unhandled rendering error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex flex-col gap-4">
        <ErrorPanel error={this.state.error} />
        <div>
          <Button size="lg" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </div>
    )
  }
}
