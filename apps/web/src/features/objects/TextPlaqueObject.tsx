import { useMemo } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, TextPlaqueContent } from '@experience-platform/scene-schema';

export interface TextPlaqueObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

interface PlaqueStyleConfig {
  plateColor: string;
  textColor: string;
  metalness: number;
  roughness: number;
  transparent?: boolean;
  opacity?: number;
}

const PLAQUE_STYLES: Record<TextPlaqueContent['style'], PlaqueStyleConfig> = {
  bronze: {
    plateColor: '#5C442A',
    textColor: '#F5ECE1',
    metalness: 0.8,
    roughness: 0.3,
  },
  marble: {
    plateColor: '#EBE7E1',
    textColor: '#2C2219',
    metalness: 0.05,
    roughness: 0.35,
  },
  wood: {
    plateColor: '#452A18',
    textColor: '#EFE5D8',
    metalness: 0.0,
    roughness: 0.7,
  },
  glass: {
    plateColor: '#D3DFE8',
    textColor: '#1A232C',
    metalness: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.8,
  },
};

function createPlaqueInscriptionTexture(
  title: string,
  body: string,
  textColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 640);

    // Title
    ctx.fillStyle = textColor;
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || 'Inscription', 512, 110);

    // Divider line with diamond
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(250, 170);
    ctx.lineTo(480, 170);
    ctx.moveTo(544, 170);
    ctx.lineTo(774, 170);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.beginPath();
    ctx.moveTo(512, 160);
    ctx.lineTo(522, 170);
    ctx.lineTo(512, 180);
    ctx.lineTo(502, 170);
    ctx.closePath();
    ctx.fill();

    // Body text wrapped
    ctx.font = '32px Georgia, serif';
    ctx.textAlign = 'center';
    const words = (body || '').split(' ');
    let line = '';
    let y = 240;
    const maxLineLength = 55;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (testLine.length > maxLineLength && n > 0) {
        ctx.fillText(line.trim(), 512, y);
        line = words[n] + ' ';
        y += 50;
        if (y > 540) {
          ctx.fillText('...', 512, y);
          break;
        }
      } else {
        line = testLine;
      }
    }
    if (line && y <= 540) {
      ctx.fillText(line.trim(), 512, y);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function TextPlaqueObject({ object, selected, onClick }: TextPlaqueObjectProps) {
  const content = object.content as unknown as TextPlaqueContent;
  const styleConfig = PLAQUE_STYLES[content.style] || PLAQUE_STYLES.bronze;

  const width = 0.85;
  const height = 0.55;
  const depth = 0.035;

  const textTexture = useMemo(() => {
    return createPlaqueInscriptionTexture(content.title, content.body, styleConfig.textColor);
  }, [content.title, content.body, styleConfig.textColor]);

  const { position, rotation, scale } = object.transform;

  // Corner bolt offsets
  const boltOffsetX = width / 2 - 0.05;
  const boltOffsetY = height / 2 - 0.05;
  const boltPositions: [number, number, number][] = [
    [-boltOffsetX, boltOffsetY, depth / 2 + 0.005],
    [boltOffsetX, boltOffsetY, depth / 2 + 0.005],
    [-boltOffsetX, -boltOffsetY, depth / 2 + 0.005],
    [boltOffsetX, -boltOffsetY, depth / 2 + 0.005],
  ];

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
          interactableLabel: content.title || 'Inscription Plaque',
          interactableDescription: 'Walk closer and press [E] to read inscription.',
        }}
      >
        {/* Main Plaque Slab */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial
            color={styleConfig.plateColor}
            metalness={styleConfig.metalness}
            roughness={styleConfig.roughness}
            transparent={styleConfig.transparent}
            opacity={styleConfig.opacity}
          />
        </mesh>

        {/* Text Plane */}
        <mesh position={[0, 0, depth / 2 + 0.002]}>
          <planeGeometry args={[width * 0.94, height * 0.94]} />
          <meshBasicMaterial map={textTexture} transparent />
        </mesh>

        {/* 4 Brass Mounting Bolts */}
        {boltPositions.map((pos, idx) => (
          <mesh key={idx} position={pos} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.012, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}

        {/* Selection Outline */}
        {selected && (
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[width + 0.04, height + 0.04, depth + 0.04]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
