import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Unhandled application error:', error, info)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
          <div role="alert" className="card max-w-lg p-8 text-center">
            <p className="eyebrow justify-center">Application Error</p>
            <h1 className="mt-3 text-3xl font-bold">Something went wrong</h1>
            <p className="mt-3 text-muted">
              An unexpected error occurred while rendering this page. Reloading usually resolves the issue.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
              <a href="/" className="btn btn-secondary">
                Back to home
              </a>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
