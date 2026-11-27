import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, MemoryWallContent } from '@experience-platform/scene-schema';

export interface MemoryWallObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

function calculateLayoutSlots(layout: MemoryWallContent['layout']): FrameSlot[] {
  if (layout === 'grid-2x2') {
    return [
      { x: -0.68, y: 0.38, width: 0.95, height: 0.72, label: 'Memory I' },
      { x: 0.68, y: 0.38, width: 0.95, height: 0.72, label: 'Memory II' },
      { x: -0.68, y: -0.48, width: 0.95, height: 0.72, label: 'Memory III' },
      { x: 0.68, y: -0.48, width: 0.95, height: 0.72, label: 'Memory IV' },
    ];
  }

  if (layout === 'mosaic') {
    return [
      { x: -0.75, y: -0.05, width: 1.3, height: 1.3, label: 'Central Memory' },
      { x: 0.68, y: 0.48, width: 0.85, height: 0.58, label: 'Moment A' },
      { x: 0.68, y: -0.52, width: 0.85, height: 0.58, label: 'Moment B' },
      { x: 0.05, y: 0.75, width: 0.55, height: 0.42, label: 'Moment C' },
    ];
  }

  // Default: grid-3x2
  return [
    { x: -0.92, y: 0.38, width: 0.76, height: 0.62, label: 'Memory 1' },
    { x: 0.0, y: 0.38, width: 0.76, height: 0.62, label: 'Memory 2' },
    { x: 0.92, y: 0.38, width: 0.76, height: 0.62, label: 'Memory 3' },
    { x: -0.92, y: -0.44, width: 0.76, height: 0.62, label: 'Memory 4' },
    { x: 0.0, y: -0.44, width: 0.76, height: 0.62, label: 'Memory 5' },
    { x: 0.92, y: -0.44, width: 0.76, height: 0.62, label: 'Memory 6' },
  ];
}

function createTitleBannerTexture(title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2C2219';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || 'Memories', 512, 80);

    ctx.strokeStyle = '#C8A97E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(200, 130);
    ctx.lineTo(824, 130);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function MemoryWallObject({ object, selected, onClick }: MemoryWallObjectProps) {
  const content = object.content as unknown as MemoryWallContent;
  const layout = content.layout || 'grid-3x2';
  const slots = useMemo(() => calculateLayoutSlots(layout), [layout]);

  const wallWidth = 3.2;
  const wallHeight = 2.1;
  const wallDepth = 0.08;

  const titleTexture = useMemo(
    () => createTitleBannerTexture(content.wallTitle),
    [content.wallTitle]
  );

  useEffect(() => {
    return () => {
      titleTexture.dispose();
    };
  }, [titleTexture]);

  const { position, rotation, scale } = object.transform;

  return (
    <RigidBody
      type="fixed"
      colliders="cuboid"
      position={position}
      rotation={rotation}
      scale={scale}
    >
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        userData={{
          interactableId: object.id,
          interactableLabel: content.wallTitle || 'Memory Wall',
          interactableDescription: 'Walk closer and press [E] to view memory montage.',
        }}
      >
        {/* Wall Backing Panel */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[wallWidth, wallHeight, wallDepth]} />
          <meshStandardMaterial color="#EFEAE1" roughness={0.8} />
        </mesh>

        {/* Outer Wooden Trim Frame */}
        <mesh position={[0, 0, wallDepth / 2 + 0.005]}>
          <boxGeometry args={[wallWidth + 0.06, wallHeight + 0.06, 0.02]} />
          <meshStandardMaterial color="#3D352E" roughness={0.6} />
        </mesh>

        {/* Title Banner Plane */}
        <mesh position={[0, wallHeight / 2 - 0.18, wallDepth / 2 + 0.01]}>
          <planeGeometry args={[wallWidth * 0.75, 0.25]} />
          <meshBasicMaterial map={titleTexture} transparent />
        </mesh>

        {/* Sub-framed Photo Slots */}
        {slots.map((slot, idx) => (
          <group key={idx} position={[slot.x, slot.y, wallDepth / 2 + 0.02]}>
            {/* Slot Frame */}
            <mesh castShadow position={[0, 0, 0]}>
              <boxGeometry args={[slot.width, slot.height, 0.04]} />
              <meshStandardMaterial color="#4A3B2C" roughness={0.6} />
            </mesh>

            {/* Slot Matting */}
            <mesh position={[0, 0, 0.021]}>
              <planeGeometry args={[slot.width - 0.06, slot.height - 0.06]} />
              <meshStandardMaterial color="#FAF8F5" roughness={0.9} />
            </mesh>

            {/* Photo Surface */}
            <mesh position={[0, 0, 0.023]}>
              <planeGeometry args={[slot.width - 0.14, slot.height - 0.14]} />
              <meshStandardMaterial color="#D8CEBF" roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Selection Outline */}
        {selected && (
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[wallWidth + 0.1, wallHeight + 0.1, wallDepth + 0.06]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
