// The app root: browser routing + providers + layout.
import { BrowserRouter } from 'react-router'
import { AppProviders } from './AppProviders'
import { AppLayout } from './routes'

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppLayout />
      </AppProviders>
    </BrowserRouter>
  )
}
