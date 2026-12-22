// Entry point: the browser loads this module from index.html. It mounts the
// React tree into <div id="root"> and loads the global stylesheet. Everything
// else (providers, routes, error boundary) is set up in app/App.jsx. Comparable
// to Program.cs / main.ts bootstrapping in .NET or Angular.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import './index.css'

createRoot(document.getElementById('root')).render(
  // StrictMode adds development-only checks: it renders components and runs
  // effects twice to expose missing cleanup. It has no effect in production builds.
  <StrictMode>
    <App />
  </StrictMode>,
)
