import { useMemo, useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, PhotoFrameContent } from '@experience-platform/scene-schema';
import { useStudioStore } from '../studio/useStudioStore';

import { localAssetPreviewCache } from './assetPreviewCache';

export interface PhotoFrameObjectProps {
  object: SceneObject;
  experienceId?: string;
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

export function PhotoFrameObject({ object, experienceId: propExpId, selected, onClick }: PhotoFrameObjectProps) {
  const content = object.content as unknown as PhotoFrameContent & {
    assetUrl?: string;
    imageUrl?: string;
    dataUrl?: string;
    mediaType?: 'image' | 'video';
    audioUrl?: string;
    audioAssetId?: string;
    audioLabel?: string;
    audioDataUrl?: string;
  };

  const ratio = Math.max(0.2, content.aspectRatio || 1);
  const frameColor = content.frameColor || '#3D352E';

  const [mediaTexture, setMediaTexture] = useState<THREE.Texture | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const vinylRef = useRef<THREE.Group>(null);
  const toneArmRef = useRef<THREE.Group>(null);
  const acousticPulseRef = useRef<THREE.Group>(null);

  // Resolve experience ID from props, studio store, URL path, or asset URL
  const studioStoreExperienceId = useStudioStore((s) => s.experienceId);
  const effectiveExpId =
    propExpId ||
    studioStoreExperienceId ||
    (typeof window !== 'undefined'
      ? window.location.pathname.match(/\/(?:e|visitor|studio|preview)\/([a-f0-9\-]+)/i)?.[1]
      : undefined) ||
    content.assetUrl?.match(/experience-assets\/[^/]+\/([a-f0-9\-]+)\//i)?.[1] ||
    content.assetUrl?.match(/\/experiences\/([a-f0-9\-]+)\//i)?.[1] ||
    content.imageUrl?.match(/experience-assets\/[^/]+\/([a-f0-9\-]+)\//i)?.[1] ||
    content.imageUrl?.match(/\/experiences\/([a-f0-9\-]+)\//i)?.[1];

  let effectiveAudioUrl = content.audioDataUrl || content.audioUrl;
  if (
    (effectiveAudioUrl?.includes('supabase.co/storage') || !effectiveAudioUrl) &&
    content.audioAssetId &&
    effectiveExpId
  ) {
    effectiveAudioUrl = `/api/v1/experiences/${effectiveExpId}/assets/${content.audioAssetId}/raw`;
  }

  // Audio playback for attached voice note
  useEffect(() => {
    if (effectiveAudioUrl && isAudioPlaying) {
      if (!audioRef.current || audioRef.current.src !== effectiveAudioUrl) {
        audioRef.current = new Audio(effectiveAudioUrl);
        audioRef.current.onended = () => setIsAudioPlaying(false);
      }
      audioRef.current.play().catch(() => {});
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [isAudioPlaying, effectiveAudioUrl]);

  // Clean up audio element on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Frame animation for spinning vinyl and tonearm
  useFrame((_, delta) => {
    if (vinylRef.current && isAudioPlaying) {
      vinylRef.current.rotation.y += delta * 3.2;
    }
    if (toneArmRef.current) {
      const targetRotation = isAudioPlaying ? -Math.PI / 6 : 0;
      toneArmRef.current.rotation.y = THREE.MathUtils.lerp(
        toneArmRef.current.rotation.y,
        targetRotation,
        0.08
      );
    }
    if (acousticPulseRef.current) {
      if (isAudioPlaying) {
        const pulse = (Date.now() % 1200) / 1200;
        acousticPulseRef.current.scale.setScalar(1 + pulse * 0.4);
        acousticPulseRef.current.visible = true;
      } else {
        acousticPulseRef.current.visible = false;
      }
    }
  });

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

  // Resolve targetMediaUrl from local preview cache, direct content, or asset store lookup
  const storeAssets = useStudioStore((s) => s.assets);
  const matchingAsset = useMemo(() => {
    if (!content.assetId || content.assetId === 'placeholder-photo') return null;
    return storeAssets.find((a) => a.id === content.assetId);
  }, [content.assetId, storeAssets]);

  const cachedPreview =
    (content.assetId && localAssetPreviewCache.get(content.assetId)) ||
    (content.assetUrl && localAssetPreviewCache.get(content.assetUrl)) ||
    (matchingAsset?.id && localAssetPreviewCache.get(matchingAsset.id));

  let targetMediaUrl =
    content.dataUrl ||
    cachedPreview ||
    content.imageUrl ||
    content.assetUrl ||
    matchingAsset?.publicUrl ||
    (matchingAsset?.storagePath && effectiveExpId
      ? `/api/v1/experiences/${effectiveExpId}/assets/${matchingAsset.id}/raw`
      : undefined);

  // If URL points to remote Supabase storage (where bucket is missing) or is missing,
  // rewrite to our local raw server endpoint if we have an assetId
  if (
    (targetMediaUrl?.includes('supabase.co/storage') || !targetMediaUrl) &&
    content.assetId &&
    content.assetId !== 'placeholder-photo' &&
    effectiveExpId
  ) {
    targetMediaUrl = `/api/v1/experiences/${effectiveExpId}/assets/${content.assetId}/raw`;
  }

  const isVideo =
    content.mediaType === 'video' ||
    matchingAsset?.assetType === 'video' ||
    matchingAsset?.mimeType?.startsWith('video') ||
    Boolean(targetMediaUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(targetMediaUrl));

  useEffect(() => {
    if (!targetMediaUrl) {
      setMediaTexture(null);
      return;
    }

    if (isVideo) {
      const video = document.createElement('video');
      video.src = targetMediaUrl;
      if (targetMediaUrl.startsWith('http') && !targetMediaUrl.includes(window.location.host)) {
        video.crossOrigin = 'anonymous';
      }
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.play().catch(() => {});

      const vt = new THREE.VideoTexture(video);
      vt.colorSpace = THREE.SRGBColorSpace;
      vt.needsUpdate = true;
      setMediaTexture(vt);

      return () => {
        video.pause();
        video.src = '';
        vt.dispose();
      };
    } else {
      let isCancelled = false;

      // Use HTML Image element for universal compatibility with data: URLs, blob: URLs, and remote URLs
      const img = new Image();
      if (targetMediaUrl.startsWith('http') && !targetMediaUrl.includes(window.location.host)) {
        img.crossOrigin = 'anonymous';
      }

      img.onload = () => {
        if (isCancelled) return;
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        setMediaTexture(tex);
      };

      img.onerror = () => {
        if (isCancelled) return;

        // Try direct content.dataUrl fallback if targetMediaUrl was a network endpoint
        if (content.dataUrl && img.src !== content.dataUrl) {
          img.src = content.dataUrl;
          return;
        }

        // Try local preview cache fallback next
        const localFallback =
          (content.assetId && localAssetPreviewCache.get(content.assetId)) ||
          (content.assetUrl && localAssetPreviewCache.get(content.assetUrl));

        if (localFallback && img.src !== localFallback) {
          img.src = localFallback;
          return;
        }

        // Try raw server endpoint fallback
        if (effectiveExpId && content.assetId && content.assetId !== 'placeholder-photo') {
          const rawEndpoint = `/api/v1/experiences/${effectiveExpId}/assets/${content.assetId}/raw`;
          if (!img.src.includes(rawEndpoint)) {
            img.src = rawEndpoint;
            return;
          }
        }

        const loader = new THREE.TextureLoader();
        if (targetMediaUrl.startsWith('http') && !targetMediaUrl.includes(window.location.host)) {
          loader.crossOrigin = 'anonymous';
        }
        loader.load(
          targetMediaUrl,
          (tex) => {
            if (isCancelled) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            setMediaTexture(tex);
          },
          undefined,
          () => {
            if (!isCancelled) setMediaTexture(null);
          }
        );
      };

      img.src = targetMediaUrl;

      return () => {
        isCancelled = true;
      };
    }
  }, [targetMediaUrl, isVideo, content.assetId, content.assetUrl, effectiveExpId]);

  // Clean up WebGL texture to prevent GPU memory leak on mobile / scene changes
  useEffect(() => {
    return () => {
      if (mediaTexture) {
        mediaTexture.dispose();
      }
    };
  }, [mediaTexture]);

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
            key={mediaTexture?.uuid || targetMediaUrl || 'placeholder'}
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

        {/* AUTO ANTIQUE MUSIC RECORDER PEDESTAL */}
        {/* Automatically appears beside the photo frame when an audio recording or voice note is attached */}
        {content.audioUrl && (
          <group
            position={[-photoWidth / 2 - 0.55, -position[1], 0.35]}
            onClick={(e) => {
              e.stopPropagation();
              setIsAudioPlaying(!isAudioPlaying);
            }}
          >
            {/* Antique Carved Wooden Side Pedestal */}
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.22, 0.25, 0.7, 24]} />
              <meshStandardMaterial color="#3D2314" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.71, 0]}>
              <cylinderGeometry args={[0.26, 0.22, 0.03, 24]} />
              <meshStandardMaterial color="#2B180C" roughness={0.65} />
            </mesh>

            {/* Gramophone Mahogany Cabinet Box */}
            <mesh position={[0, 0.81, 0]} castShadow>
              <boxGeometry args={[0.32, 0.16, 0.32]} />
              <meshStandardMaterial color="#4A2810" roughness={0.55} />
            </mesh>
            {/* Brass Corner Brackets */}
            {[
              [-0.15, 0.81, 0.15],
              [0.15, 0.81, 0.15],
              [-0.15, 0.81, -0.15],
              [0.15, 0.81, -0.15],
            ].map((pt, i) => (
              <mesh key={i} position={pt as [number, number, number]}>
                <boxGeometry args={[0.02, 0.03, 0.02]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
              </mesh>
            ))}

            {/* Brass Winding Hand Crank */}
            <group position={[0.17, 0.81, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.008, 0.008, 0.04, 8]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0.02, 0.03, 0]}>
                <boxGeometry args={[0.006, 0.06, 0.008]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0.02, 0.06, 0]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshStandardMaterial color="#2C1B0E" roughness={0.7} />
              </mesh>
            </group>

            {/* Turntable Platter Deck */}
            <mesh position={[0, 0.895, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.01, 24]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.3} />
            </mesh>

            {/* Spinning Shellac 78-RPM Record */}
            <group ref={vinylRef} position={[0, 0.902, 0]}>
              <mesh>
                <cylinderGeometry args={[0.12, 0.12, 0.005, 24]} />
                <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.35} />
              </mesh>
              <mesh position={[0, 0.003, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.002, 16]} />
                <meshStandardMaterial color="#D4B07B" roughness={0.6} />
              </mesh>
            </group>

            {/* Swiveling Tone Arm */}
            <group ref={toneArmRef} position={[0.09, 0.9, 0.08]}>
              <mesh>
                <cylinderGeometry args={[0.01, 0.012, 0.018, 12]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[-0.05, 0.018, -0.05]} rotation={[0, -Math.PI / 4, 0]}>
                <boxGeometry args={[0.11, 0.007, 0.007]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[-0.09, 0.012, -0.09]}>
                <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
                <meshStandardMaterial color="#E2D0AF" metalness={0.95} roughness={0.15} />
              </mesh>
            </group>

            {/* Flared Acoustic Brass Horn */}
            <group position={[-0.08, 0.96, -0.06]} rotation={[0.2, 0.35, -0.1]}>
              <mesh position={[0, 0.06, 0]}>
                <cylinderGeometry args={[0.016, 0.012, 0.12, 12]} />
                <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.16, 0]}>
                <coneGeometry args={[0.13, 0.18, 24, 1, true]} />
                <meshStandardMaterial
                  color="#D4AF37"
                  metalness={0.9}
                  roughness={0.2}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {/* Sound Emission Pulse Ring when playing */}
              <group ref={acousticPulseRef} position={[0, 0.25, 0]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.09, 0.13, 24]} />
                  <meshBasicMaterial
                    color="#FBBF24"
                    transparent
                    opacity={0.6}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            </group>

            {/* Glowing Status Indicator & Playback Plaque */}
            <mesh position={[0, 0.77, 0.165]}>
              <boxGeometry args={[0.16, 0.04, 0.005]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.83, 0.165]}>
              <sphereGeometry args={[0.012, 12, 12]} />
              <meshStandardMaterial
                color={isAudioPlaying ? '#22C55E' : '#EAB308'}
                emissive={isAudioPlaying ? '#22C55E' : '#A16207'}
                emissiveIntensity={isAudioPlaying ? 1.0 : 0.25}
              />
            </mesh>
          </group>
        )}

        {/* Selection Outline Box & Direct Dimension Controls */}
        {selected && (
          <>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[totalWidth + 0.05, totalHeight + 0.05, 0.12]} />
              <meshBasicMaterial
                color="#D4AF37"
                wireframe
                transparent
                opacity={0.8}
              />
            </mesh>

            <Html
              position={[0, totalHeight / 2 + 0.32, 0.1]}
              center
              zIndexRange={[50, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="bg-neutral-900/95 backdrop-blur-md text-white px-3 py-2 rounded-xl shadow-2xl border border-amber-500/40 flex flex-col gap-1.5 min-w-[230px] select-none"
              >
                <div className="flex items-center justify-between text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                  <span>Frame Dimensions</span>
                  <span className="font-mono text-neutral-300">
                    {(totalWidth * scale[0]).toFixed(2)}m × {(totalHeight * scale[1]).toFixed(2)}m
                  </span>
                </div>

                {/* Aspect Ratio Presets */}
                <div className="flex items-center gap-1">
                  {[
                    { label: '1:1', value: 1 },
                    { label: '4:3', value: 4 / 3 },
                    { label: '3:4', value: 3 / 4 },
                    { label: '16:9', value: 16 / 9 },
                    { label: '9:16', value: 9 / 16 },
                  ].map((preset) => {
                    const isActive = Math.abs(ratio - preset.value) < 0.05;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateObjectContent(object.id, {
                            aspectRatio: preset.value,
                          })
                        }
                        className={`flex-1 py-1 px-1.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-neutral-950'
                            : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Width & Height Scale Controls */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div className="flex items-center justify-between bg-neutral-800/90 rounded-lg px-2 py-1">
                    <span className="text-[10px] font-bold text-neutral-400">W</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateObjectTransform(
                            object.id,
                            { scale: [Math.max(0.3, Math.round((scale[0] - 0.1) * 10) / 10), scale[1], scale[2]] },
                            true
                          )
                        }
                        className="w-5 h-5 rounded bg-neutral-700 hover:bg-neutral-600 text-xs font-bold flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-[11px] font-mono w-7 text-center">{scale[0].toFixed(1)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateObjectTransform(
                            object.id,
                            { scale: [Math.min(4.0, Math.round((scale[0] + 0.1) * 10) / 10), scale[1], scale[2]] },
                            true
                          )
                        }
                        className="w-5 h-5 rounded bg-neutral-700 hover:bg-neutral-600 text-xs font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-neutral-800/90 rounded-lg px-2 py-1">
                    <span className="text-[10px] font-bold text-neutral-400">H</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateObjectTransform(
                            object.id,
                            { scale: [scale[0], Math.max(0.3, Math.round((scale[1] - 0.1) * 10) / 10), scale[2]] },
                            true
                          )
                        }
                        className="w-5 h-5 rounded bg-neutral-700 hover:bg-neutral-600 text-xs font-bold flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-[11px] font-mono w-7 text-center">{scale[1].toFixed(1)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateObjectTransform(
                            object.id,
                            { scale: [scale[0], Math.min(4.0, Math.round((scale[1] + 0.1) * 10) / 10), scale[2]] },
                            true
                          )
                        }
                        className="w-5 h-5 rounded bg-neutral-700 hover:bg-neutral-600 text-xs font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Html>
          </>
        )}
      </group>
    </RigidBody>
  );
}

