import { useMemo, useState, useEffect } from 'react';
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
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#ECE5D8');
    grad.addColorStop(0.5, '#DFD5C4');
    grad.addColorStop(1, '#CEBFAB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#B8A892';
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 440, 440);

    ctx.fillStyle = '#8C7B68';
    ctx.beginPath();
    ctx.arc(256, 210, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(256, 340, 110, 70, 0, 0, Math.PI * 2);
    ctx.fill();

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

/**
 * Creates an elegant museum stanchion placard texture for the auto-appearing description stand
 */
function createPlacardTexture(caption: string, description: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Parchment ivory background
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, 1024, 640);

    // Decorative double border
    ctx.strokeStyle = '#8C7B68';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 976, 592);
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 952, 568);

    // Title / Caption
    ctx.fillStyle = '#2C2219';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const title = caption || 'Exhibit Inscription';
    ctx.fillText(title, 512, 60);

    // Divider accent line
    ctx.strokeStyle = '#C8A97E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(320, 115);
    ctx.lineTo(704, 115);
    ctx.stroke();

    // Word-wrapped description narrative
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = '#3D352E';
    ctx.textAlign = 'center';

    const words = description.split(/\s+/);
    let line = '';
    let y = 145;
    const maxWidth = 880;
    const lineHeight = 38;

    for (const word of words) {
      const testLine = line + (line ? ' ' : '') + word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && line) {
        ctx.fillText(line, 512, y);
        line = word;
        y += lineHeight;
        if (y > 540) {
          ctx.fillText('...', 512, y);
          break;
        }
      } else {
        line = testLine;
      }
    }
    if (line && y <= 540) {
      ctx.fillText(line, 512, y);
    }

    // Archival footnote
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = '#8C7B68';
    ctx.fillText('Personal Collection Archives • Memory Museum', 512, 580);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function PhotoFrameObject({ object, selected, onClick }: PhotoFrameObjectProps) {
  const content = object.content as unknown as PhotoFrameContent & {
    assetUrl?: string;
    imageUrl?: string;
    mediaType?: 'image' | 'video';
  };

  const ratio = Math.max(0.2, content.aspectRatio || 1);
  const frameColor = content.frameColor || '#3D352E';

  const [mediaTexture, setMediaTexture] = useState<THREE.Texture | null>(null);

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
    return createArchivalTexture(content.caption || '');
  }, [content.caption]);

  // Placard texture for description stand
  const placardTexture = useMemo(() => {
    if (!content.description || content.description.trim().length === 0) return null;
    return createPlacardTexture(content.caption || '', content.description);
  }, [content.caption, content.description]);

  // Load real user photo or video texture if URL is provided
  const targetMediaUrl = content.assetUrl || content.imageUrl;
  const isVideo =
    content.mediaType === 'video' ||
    (targetMediaUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(targetMediaUrl));

  useEffect(() => {
    if (!targetMediaUrl) {
      setMediaTexture(null);
      return;
    }

    if (isVideo) {
      const video = document.createElement('video');
      video.src = targetMediaUrl;
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.play().catch(() => {});

      const vt = new THREE.VideoTexture(video);
      vt.colorSpace = THREE.SRGBColorSpace;
      setMediaTexture(vt);

      return () => {
        video.pause();
        video.src = '';
        vt.dispose();
      };
    } else {
      let isCancelled = false;
      const loader = new THREE.TextureLoader();
      loader.crossOrigin = 'anonymous';
      loader.load(
        targetMediaUrl,
        (tex) => {
          if (isCancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          setMediaTexture(tex);
        },
        undefined,
        () => {
          if (!isCancelled) setMediaTexture(null);
        }
      );

      return () => {
        isCancelled = true;
      };
    }
  }, [targetMediaUrl, isVideo]);

  const { position, rotation, scale } = object.transform;
  const hasDescription = Boolean(content.description && content.description.trim().length > 0);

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

        {/* Photo Print / Video Plane */}
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[photoWidth, photoHeight]} />
          <meshStandardMaterial
            map={mediaTexture || placeholderTexture}
            roughness={0.35}
            metalness={0.05}
          />
        </mesh>

        {/* Brass Caption Plaque on frame */}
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

        {/* AUTO MUSEUM DESCRIPTION STAND */}
        {/* Automatically appears in front of the photo frame on the gallery floor when description is present */}
        {hasDescription && placardTexture && (
          <group position={[0, -position[1], 0.55]}>
            {/* Weighted Bronze Floor Base */}
            <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.18, 0.22, 0.04, 24]} />
              <meshStandardMaterial color="#26211C" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.045, 0]}>
              <cylinderGeometry args={[0.14, 0.18, 0.015, 24]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
            </mesh>

            {/* Slender Brass Stanchion Pole */}
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.95, 16]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
            </mesh>

            {/* Angled Lectern Head angled toward visitor */}
            <group position={[0, 0.98, 0]} rotation={[-0.65, 0, 0]}>
              {/* Brass Support Mounting Bracket */}
              <mesh position={[0, -0.02, -0.01]}>
                <boxGeometry args={[0.12, 0.06, 0.02]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
              </mesh>

              {/* Plaque Backing Plate */}
              <mesh castShadow position={[0, 0, 0]}>
                <boxGeometry args={[0.55, 0.36, 0.018]} />
                <meshStandardMaterial color="#26211C" metalness={0.8} roughness={0.3} />
              </mesh>

              {/* Polished Brass Border */}
              <mesh position={[0, 0, 0.006]}>
                <boxGeometry args={[0.53, 0.34, 0.008]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
              </mesh>

              {/* Archival Placard Face with Description */}
              <mesh position={[0, 0, 0.012]}>
                <planeGeometry args={[0.51, 0.32]} />
                <meshStandardMaterial map={placardTexture} roughness={0.4} metalness={0.05} />
              </mesh>
            </group>
          </group>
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

