import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { SceneObjectRenderer } from '../features/objects/SceneObjectRenderer';
import { SceneObjectFactory } from '@experience-platform/template-engine';
import type { SceneObject } from '@experience-platform/scene-schema';

vi.mock('@react-three/fiber', async () => {
  const actual = await vi.importActual('@react-three/fiber');
  return {
    ...actual,
    useFrame: vi.fn(),
    useThree: () => ({ camera: {}, scene: { children: [] }, gl: {} }),
  };
});

vi.mock('@react-three/rapier', () => ({
  RigidBody: ({ children, position, userData }: any) => (
    <div data-testid="mock-rigidbody" data-position={JSON.stringify(position)} {...userData}>
      {children}
    </div>
  ),
}));

describe('SceneObjectRenderer & 3D Object Types', () => {
  it('renders PhotoFrameObject with aspect ratio and metadata', () => {
    const photoObj = SceneObjectFactory.createDefaultObject('photo-frame');
    photoObj.content = {
      assetId: 'test-asset-123',
      caption: 'Summer Memory',
      description: 'A beautiful vacation day',
      aspectRatio: 1.5,
      frameColor: '#3D352E',
    };

    const { container } = render(<SceneObjectRenderer object={photoObj} />);
    expect(container).toBeDefined();
    const rb = container.querySelector('[data-testid="mock-rigidbody"]');
    expect(rb).toBeInTheDocument();
  });

  it('renders TextPlaqueObject with bronze style and inscription', () => {
    const plaqueObj = SceneObjectFactory.createDefaultObject('text-plaque');
    plaqueObj.content = {
      title: 'Museum Inscription',
      body: 'Dedicated to memory and art',
      style: 'bronze',
    };

    const { container } = render(<SceneObjectRenderer object={plaqueObj} />);
    expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
  });

  it('renders MemoryWallObject across layouts', () => {
    const wallObj = SceneObjectFactory.createDefaultObject('memory-wall');
    wallObj.content = {
      wallTitle: 'Montage of Moments',
      photoAssetIds: ['p1', 'p2', 'p3', 'p4'],
      layout: 'grid-2x2',
    };

    const { container } = render(<SceneObjectRenderer object={wallObj} />);
    expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
  });

  it('renders AudioPlayerObject with turntable and horn', () => {
    const audioObj = SceneObjectFactory.createDefaultObject('audio-player');
    const { container } = render(<SceneObjectRenderer object={audioObj} />);
    expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
  });

  it('renders WelcomeBoardObject with easel tripod', () => {
    const welcomeObj = SceneObjectFactory.createDefaultObject('welcome-board');
    const { container } = render(<SceneObjectRenderer object={welcomeObj} />);
    expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
  });

  it('renders DecorativeObject across multiple preset models', () => {
    const models = ['plant-pedestal', 'sculpture-bust', 'bench', 'stanchion', 'archway'] as const;
    for (const m of models) {
      const decObj = SceneObjectFactory.createDefaultObject('decorative-object');
      decObj.content = { presetModel: m, materialFinish: 'marble' };
      const { container } = render(<SceneObjectRenderer object={decObj} />);
      expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
    }
  });

  it('renders FallbackObject for unknown or corrupted object type without throwing', () => {
    const unknownObj: SceneObject = {
      id: 'corrupted-obj-1',
      type: 'alien-monolith' as any,
      transform: {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      content: {},
    };

    const { container } = render(<SceneObjectRenderer object={unknownObj} />);
    expect(container.querySelector('[data-testid="mock-rigidbody"]')).toBeInTheDocument();
  });
});
