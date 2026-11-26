import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Alert, Button, Card, CardContent } from '../../components/ui';

interface CanvasErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  public state: CanvasErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'WebGL rendering context failed to initialize.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Engine Error:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onRetry?.();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex items-center justify-center bg-ivory-100 p-6">
          <Card className="max-w-md w-full" elevated>
            <CardContent className="p-6 space-y-4">
              <Alert variant="error" title="3D Viewport Unavailable">
                {this.state.message}
              </Alert>
              <Button fullWidth onClick={this.handleReset}>
                Reload 3D Engine
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
