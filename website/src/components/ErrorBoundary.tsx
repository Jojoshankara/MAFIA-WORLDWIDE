import { Component, type ErrorInfo, type ReactNode } from "react";

/* ============================================================
   ERROR BOUNDARY
   Without one, a single thrown render blanks the whole site:
   React unmounts the tree and leaves an empty page with nothing
   to act on. That is a realistic failure here, not a theoretical
   one — the app rehydrates its state from browser storage, which
   can be edited by hand or left stale by a schema change.
   ============================================================ */

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Left on the console deliberately: with no error-reporting service yet,
    // this is the only record of what happened. Wire this to Sentry in Phase 4.
    console.error("Unhandled error", error, info.componentStack);
  }

  private reload = () => {
    window.location.href = "/";
  };

  /**
   * Corrupt stored state is the likeliest cause, and it survives a reload —
   * so offer the one action that actually clears it. Kept separate from the
   * plain reload because it throws away the cart and any owner work.
   */
  private reset = () => {
    try {
      localStorage.removeItem("mafia-worldwide");
    } catch {
      /* nothing more we can do */
    }
    window.location.href = "/";
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="error-boundary" role="alert">
        <div className="error-boundary-inner">
          <h1>Something broke on this page</h1>
          <p>
            Sorry — that is our fault, not yours. The rest of the site is
            fine, so going back to the home page will usually sort it.
          </p>

          <div className="error-boundary-actions">
            <button className="btn-primary" onClick={this.reload}>
              Back to the home page
            </button>
            <button className="btn-ghost" onClick={this.reset}>
              Reset this browser's saved data
            </button>
          </div>

          <p className="error-boundary-note">
            Resetting clears your cart, wishlist and sign-in on this device.
            Only do it if going back to the home page keeps failing.
          </p>

          <details className="error-boundary-details">
            <summary>Technical details</summary>
            <pre>{error.message}</pre>
          </details>
        </div>
      </div>
    );
  }
}
