import { useMemo } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, PhotoFrameContent } from '@experience-platform/scene-schema';

export interface PhotoFrameObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

/**
 * Creates an archival placeholder texture when asset is loading or missing
 */
function createArchivalTexture(caption: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Elegant warm gradient background
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#ECE5D8');
    grad.addColorStop(0.5, '#DFD5C4');
    grad.addColorStop(1, '#CEBFAB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle decorative border
    ctx.strokeStyle = '#B8A892';
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 440, 440);

    // Decorative cameo silhouette
    ctx.fillStyle = '#8C7B68';
    ctx.beginPath();
    ctx.arc(256, 210, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(256, 340, 110, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    // Archival caption banner
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(60, 400, 392, 45);
    ctx.strokeStyle = '#B8A892';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(60, 400, 392, 45);

    ctx.fillStyle = '#2C2219';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = caption.length > 25 ? `${caption.substring(0, 23)}...` : caption || 'Memories';
    ctx.fillText(text, 256, 423);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function PhotoFrameObject({ object, selected, onClick }: PhotoFrameObjectProps) {
  const content = object.content as unknown as PhotoFrameContent;
  const ratio = Math.max(0.2, content.aspectRatio || 1);
  const frameColor = content.frameColor || '#3D352E';

  // Compute dimensions preserving aspect ratio
  const { photoWidth, photoHeight, totalWidth, totalHeight } = useMemo(() => {
    const baseDimension = 1.2;
    let pw = baseDimension;
    let ph = baseDimension;
    if (ratio >= 1) {
      pw = baseDimension;
      ph = baseDimension / ratio;
    } else {
      ph = baseDimension;
      pw = baseDimension * ratio;
    }
    const border = 0.14;
    return {
      photoWidth: pw,
      photoHeight: ph,
      totalWidth: pw + border * 2,
      totalHeight: ph + border * 2,
    };
  }, [ratio]);

  const placeholderTexture = useMemo(() => {
    return createArchivalTexture(content.caption);
  }, [content.caption]);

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
          interactableLabel: content.caption || 'Photograph',
          interactableDescription: content.description || 'Walk closer and press [E] to inspect.',
        }}
      >
        {/* Outer Wooden/Metallic Frame */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[totalWidth, totalHeight, 0.08]} />
          <meshStandardMaterial
            color={frameColor}
            roughness={0.65}
            metalness={0.15}
          />
        </mesh>

        {/* Inner Ivory Matting */}
        <mesh position={[0, 0, 0.042]}>
          <boxGeometry args={[photoWidth + 0.06, photoHeight + 0.06, 0.005]} />
          <meshStandardMaterial color="#FAF8F5" roughness={0.9} />
        </mesh>

        {/* Photo Print Plane */}
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[photoWidth, photoHeight]} />
          <meshStandardMaterial
            map={placeholderTexture}
            roughness={0.35}
            metalness={0.05}
          />
        </mesh>

        {/* Brass Caption Plaque */}
        {content.caption && (
          <mesh position={[0, -totalHeight / 2 - 0.06, 0.02]}>
            <boxGeometry args={[Math.min(totalWidth * 0.7, 0.6), 0.06, 0.015]} />
            <meshStandardMaterial
              color="#C8A97E"
              metalness={0.8}
              roughness={0.3}
            />
          </mesh>
        )}

        {/* Selection Outline Box */}
        {selected && (
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[totalWidth + 0.05, totalHeight + 0.05, 0.12]} />
            <meshBasicMaterial
              color="#D4AF37"
              wireframe
              transparent
              opacity={0.8}
            />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
