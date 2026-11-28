import React, { Suspense } from 'react';
import type { SceneObject } from '@experience-platform/scene-schema';
import { PhotoFrameObject } from './PhotoFrameObject';
import { TextPlaqueObject } from './TextPlaqueObject';
import { MemoryWallObject } from './MemoryWallObject';
import { AudioPlayerObject } from './AudioPlayerObject';
import { WelcomeBoardObject } from './WelcomeBoardObject';
import { DecorativeObject } from './DecorativeObject';
import { FallbackObject } from './FallbackObject';

export interface SceneObjectRendererProps {
  object: SceneObject;
  experienceId?: string;
  selected?: boolean;
  onSelect?: (object: SceneObject) => void;
  onInspect?: (object: SceneObject) => void;
}

interface ObjectErrorBoundaryProps {
  object: SceneObject;
  children: React.ReactNode;
}

interface ObjectErrorBoundaryState {
  hasError: boolean;
}

class ObjectErrorBoundary extends React.Component<
  ObjectErrorBoundaryProps,
  ObjectErrorBoundaryState
> {
  constructor(props: ObjectErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error(`[SceneObjectRenderer] Error rendering object ${this.props.object.id}:`, error);
  }

  render() {
    if (this.state.hasError) {
      return <FallbackObject object={this.props.object} />;
    }
    return this.props.children;
  }
}

export function SceneObjectRenderer({
  object,
  experienceId,
  selected,
  onSelect,
}: SceneObjectRendererProps) {
  const handleClick = () => {
    onSelect?.(object);
  };

  const renderComponent = () => {
    switch (object.type) {
      case 'photo-frame':
        return (
          <PhotoFrameObject
            object={object}
            experienceId={experienceId}
            selected={selected}
            onClick={handleClick}
          />
        );
      case 'text-plaque':
        return <TextPlaqueObject object={object} selected={selected} onClick={handleClick} />;
      case 'memory-wall':
        return <MemoryWallObject object={object} selected={selected} onClick={handleClick} />;
      case 'audio-player':
        return (
          <AudioPlayerObject
            object={object}
            experienceId={experienceId}
            selected={selected}
            onClick={handleClick}
          />
        );
      case 'welcome-board':
        return <WelcomeBoardObject object={object} selected={selected} onClick={handleClick} />;
      case 'decorative-object':
        return <DecorativeObject object={object} selected={selected} onClick={handleClick} />;
      default:
        return <FallbackObject object={object} selected={selected} onClick={handleClick} />;
    }
  };

  return (
    <ObjectErrorBoundary object={object}>
      <Suspense fallback={<FallbackObject object={object} />}>
        {renderComponent()}
      </Suspense>
    </ObjectErrorBoundary>
  );
}
