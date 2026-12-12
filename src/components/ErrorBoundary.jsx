import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error.message || 'Unexpected rendering error.' };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-md border border-signal bg-surface p-6 dark:bg-surface-dark"
        >
          <h2 className="text-lg font-semibold text-signal dark:text-signal-dark">
            Workspace Recovery Needed
          </h2>
          <p className="mt-2 text-sm text-ink-muted dark:text-ink-darkMuted">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 rounded bg-route px-4 py-2 text-sm font-medium text-white hover:bg-route-hover"
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}