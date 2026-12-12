import { Component, type ErrorInfo, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Application render error', error, info) }
  render() { return this.state.failed ? <main className="error-page"><h1>Something went wrong</h1><p>Please refresh and try again.</p><button onClick={() => window.location.reload()}>Refresh</button></main> : this.props.children }
}
