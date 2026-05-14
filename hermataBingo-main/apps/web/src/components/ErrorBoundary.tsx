// src/renderer/components/ErrorBoundary.tsx
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    // 1. Update state so the next render shows the fallback UI.
    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    // 2. You can log the error to an error reporting service
    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("React Component Error:", error, errorInfo);
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            // Fallback UI
            return (
                <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-100 text-gray-800 p-4">
                    <div className="bg-white p-8 rounded shadow-lg max-w-md w-full text-center border border-red-200">
                        <h1 className="text-2xl font-bold text-red-600 mb-4">Oops!</h1>
                        <p className="mb-4 text-gray-600">
                            Something went wrong while running the game.
                        </p>
                        <div className="bg-gray-100 p-3 rounded text-left text-xs text-gray-500 overflow-auto max-h-32 mb-6 font-mono">
                            {this.state.error?.toString()}
                        </div>
                        <button
                            onClick={this.handleReload}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded transition-colors"
                        >
                            Reload Game
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
