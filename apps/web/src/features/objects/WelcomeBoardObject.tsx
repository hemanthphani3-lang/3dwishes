import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, WelcomeBoardContent } from '@experience-platform/scene-schema';

export interface WelcomeBoardObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

function createWelcomeCanvasTexture(
  title: string,
  message: string,
  signature?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm parchment background
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, 1024, 768);

    // Decorative double border
    ctx.strokeStyle = '#C8A97E';
    ctx.lineWidth = 6;
    ctx.strokeRect(30, 30, 964, 708);
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, 936, 680);

    // Header flourish diamond
    ctx.fillStyle = '#C8A97E';
    ctx.beginPath();
    ctx.moveTo(512, 75);
    ctx.lineTo(528, 90);
    ctx.lineTo(512, 105);
    ctx.lineTo(496, 90);
    ctx.closePath();
    ctx.fill();

    // Welcome Title
    ctx.fillStyle = '#2C2219';
    ctx.font = 'bold 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || 'Welcome', 512, 160);

    // Divider line
    ctx.strokeStyle = '#B8A892';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(280, 215);
    ctx.lineTo(744, 215);
    ctx.stroke();

    // Message Body
    ctx.fillStyle = '#44382E';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.textAlign = 'center';
    const words = (message || '').split(' ');
    let line = '';
    let y = 290;
    const maxLineLength = 46;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (testLine.length > maxLineLength && n > 0) {
        ctx.fillText(line.trim(), 512, y);
        line = words[n] + ' ';
        y += 52;
        if (y > 580) {
          ctx.fillText('...', 512, y);
          break;
        }
      } else {
        line = testLine;
      }
    }
    if (line && y <= 580) {
      ctx.fillText(line.trim(), 512, y);
    }

    // Signature
    if (signature) {
      ctx.fillStyle = '#2C2219';
      ctx.font = 'italic 34px "Brush Script MT", cursive, serif';
      ctx.textAlign = 'right';
      ctx.fillText(`— ${signature}`, 900, 660);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function WelcomeBoardObject({ object, selected, onClick }: WelcomeBoardObjectProps) {
  const content = object.content as unknown as WelcomeBoardContent;

  const boardWidth = 1.15;
  const boardHeight = 0.85;
  const boardDepth = 0.04;

  const texture = useMemo(
    () => createWelcomeCanvasTexture(content.welcomeTitle, content.welcomeMessage, content.creatorSignature),
    [content.welcomeTitle, content.welcomeMessage, content.creatorSignature]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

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
          interactableLabel: content.welcomeTitle || 'Welcome Monument',
          interactableDescription: 'Press [E] to read greeting.',
        }}
      >
        {/* Easel Tripod Frame */}
        <group position={[0, 0, 0]}>
          {/* Front Left Leg */}
          <mesh position={[-0.45, 0.75, 0.1]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.02, 0.025, 1.6, 8]} />
            <meshStandardMaterial color="#4A2E18" roughness={0.7} />
          </mesh>
          {/* Front Right Leg */}
          <mesh position={[0.45, 0.75, 0.1]} rotation={[0, 0, -0.12]}>
            <cylinderGeometry args={[0.02, 0.025, 1.6, 8]} />
            <meshStandardMaterial color="#4A2E18" roughness={0.7} />
          </mesh>
          {/* Rear Supporting Strut */}
          <mesh position={[0, 0.75, -0.42]} rotation={[-0.32, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.025, 1.65, 8]} />
            <meshStandardMaterial color="#3D2513" roughness={0.7} />
          </mesh>

          {/* Lower Shelf Crossbar */}
          <mesh position={[0, 0.75, 0.12]}>
            <boxGeometry args={[1.25, 0.04, 0.08]} />
            <meshStandardMaterial color="#4A2E18" roughness={0.7} />
          </mesh>
          {/* Upper Clamping Crossbar */}
          <mesh position={[0, 1.62, 0.05]}>
            <boxGeometry args={[0.3, 0.03, 0.05]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>

        {/* The Welcome Board (Tilted on Easel) */}
        <group position={[0, 1.2, 0.1]} rotation={[-0.1, 0, 0]}>
          {/* Backing Board Slab */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[boardWidth, boardHeight, boardDepth]} />
            <meshStandardMaterial color="#FAF8F5" roughness={0.8} />
          </mesh>

          {/* Golden Brass Trim */}
          <mesh position={[0, 0, boardDepth / 2 + 0.003]}>
            <boxGeometry args={[boardWidth + 0.03, boardHeight + 0.03, 0.01]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
          </mesh>

          {/* Inscription Graphic Face */}
          <mesh position={[0, 0, boardDepth / 2 + 0.009]}>
            <planeGeometry args={[boardWidth - 0.02, boardHeight - 0.02]} />
            <meshBasicMaterial map={texture} />
          </mesh>
        </group>

        {/* Selection Outline */}
        {selected && (
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[1.35, 1.8, 0.7]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
