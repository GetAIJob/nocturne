import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode; fallback?: ReactNode; onError?: () => void }
interface State { hasError: boolean }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }
  static getDerivedStateFromError(): State { return { hasError: true } }
  componentDidCatch() {
    this.props.onError?.() // silent: the poster simply stays
  }
  render() {
    if (this.state.hasError) return this.props.fallback ?? null
    return this.props.children
  }
}
