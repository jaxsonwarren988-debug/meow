"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Icon } from "./icons";

interface Props {
  /** Human-readable label shown when the boundary trips. */
  label?: string;
  children: ReactNode;
  /** Rendered when a child app fails, without exposing stack traces to normal users. */
  onRetry?: () => void;
}
interface State { error: Error | null }

/** Keeps one failing app/window from blanking the whole desktop. */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Developer console only — never rendered to the user.
    console.error("Galaxy app failed to render:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="frame-loading" role="alert">
          <Icon name="info" size={26} />
          <span style={{ maxWidth: 380, textAlign: "center", lineHeight: 1.5 }}>
            {this.props.label ? `${this.props.label} couldn't finish loading.` : "This section could not finish loading."}
            <br />
            <small style={{ opacity: 0.72 }}>Your saved settings and files are safe.</small>
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => { this.setState({ error: null }); this.props.onRetry?.(); }}
          >
            <Icon name="reload" size={14} /> Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
