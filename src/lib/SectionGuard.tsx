import { Component, type ErrorInfo, type ReactNode } from 'react';

/** If one section fails, the rest of the portfolio keeps working. */
export class SectionGuard extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Section "${this.props.name}" failed`, error, info.componentStack);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
