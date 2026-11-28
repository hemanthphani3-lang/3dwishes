import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import type { SceneObject, AudioPlayerContent } from '@experience-platform/scene-schema';

export interface AudioPlayerObjectProps {
  object: SceneObject;
  experienceId?: string;
  selected?: boolean;
  onClick?: () => void;
}

/**
 * Synthesizes a gentle nostalgic antique music box chime when no custom audio file is loaded
 */
function playAntiqueChime(audioCtx: AudioContext): () => void {
  const notes = [523.25, 659.25, 783.99, 880.0, 1046.5]; // C5, E5, G5, A5, C6
  let stopped = false;
  let timerId: number | null = null;
  let noteIndex = 0;

  const playNext = () => {
    if (stopped) return;
    try {
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[noteIndex % notes.length] ?? 440, audioCtx.currentTime);

      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.2);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 1.2);

      noteIndex = (noteIndex + 1) % notes.length;
      timerId = window.setTimeout(playNext, 450);
    } catch {
      // AudioContext unavailable or blocked
    }
  };

  playNext();

  return () => {
    stopped = true;
    if (timerId) clearTimeout(timerId);
  };
}

const _audioWorldPos = new THREE.Vector3();

export function AudioPlayerObject({ object, experienceId: propExpId, selected, onClick }: AudioPlayerObjectProps) {
  const content = object.content as unknown as AudioPlayerContent & {
    audioUrl?: string;
    audioAssetId?: string;
    assetId?: string;
    volume?: number;
    audioDataUrl?: string;
  };
  const [isPlaying, setIsPlaying] = useState(content.autoPlay || false);

  const expMatch =
    propExpId ||
    (typeof window !== 'undefined'
      ? window.location.pathname.match(/\/(?:e|visitor|studio|preview)\/([a-f0-9\-]+)/i)?.[1]
      : undefined) ||
    content.audioUrl?.match(/experience-assets\/[^/]+\/([a-f0-9\-]+)\//i)?.[1] ||
    content.audioUrl?.match(/\/experiences\/([a-f0-9\-]+)\//i)?.[1];

  let effectiveAudioUrl = content.audioDataUrl || content.audioUrl;
  const assetIdToUse = content.audioAssetId || content.assetId;
  if (
    (effectiveAudioUrl?.includes('supabase.co/storage') || !effectiveAudioUrl) &&
    assetIdToUse &&
    expMatch
  ) {
    effectiveAudioUrl = `/api/v1/experiences/${expMatch}/assets/${assetIdToUse}/raw`;
  }

  const vinylRef = useRef<THREE.Group>(null);
  const audioContainerRef = useRef<THREE.Group>(null);
  const toneArmRef = useRef<THREE.Group>(null);
  const soundWaveRef = useRef<THREE.Mesh>(null);
  const acousticPulseRef = useRef<THREE.Group>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopChimeRef = useRef<(() => void) | null>(null);

  // Handle Audio Playback
  useEffect(() => {
    if (isPlaying) {
      if (effectiveAudioUrl) {
        if (!audioRef.current) {
          audioRef.current = new Audio(effectiveAudioUrl);
          audioRef.current.loop = Boolean(content.loop);
          audioRef.current.onended = () => setIsPlaying(false);
        }
        audioRef.current.play().catch(() => {});
      } else {
        // Fallback antique music box chime
        if (!audioCtxRef.current) {
          const AudioContextClass =
            window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioContextClass) {
            audioCtxRef.current = new AudioContextClass();
          }
        }
        if (audioCtxRef.current) {
          stopChimeRef.current = playAntiqueChime(audioCtxRef.current);
        }
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (stopChimeRef.current) {
        stopChimeRef.current();
        stopChimeRef.current = null;
      }
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (stopChimeRef.current) {
        stopChimeRef.current();
        stopChimeRef.current = null;
      }
    };
  }, [isPlaying, effectiveAudioUrl, content.loop]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (stopChimeRef.current) {
        stopChimeRef.current();
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Animate turntable spinning, tonearm position, soundwave pulses, and compute spatial distance attenuation
  useFrame(({ camera }, delta) => {
    if (vinylRef.current && isPlaying) {
      vinylRef.current.rotation.y += delta * 3.2;
    }

    if (toneArmRef.current) {
      // Swivel tonearm onto the record when playing
      const targetRotation = isPlaying ? -Math.PI / 6 : 0;
      toneArmRef.current.rotation.y = THREE.MathUtils.lerp(
        toneArmRef.current.rotation.y,
        targetRotation,
        0.08
      );
    }

    if (soundWaveRef.current) {
      if (isPlaying) {
        const s = 1 + Math.sin(Date.now() * 0.008) * 0.2;
        soundWaveRef.current.scale.set(s, s, s);
      } else {
        soundWaveRef.current.scale.set(1, 1, 1);
      }
    }

    if (acousticPulseRef.current) {
      if (isPlaying) {
        const pulse = (Date.now() % 1200) / 1200;
        acousticPulseRef.current.scale.setScalar(1 + pulse * 0.4);
        acousticPulseRef.current.visible = true;
      } else {
        acousticPulseRef.current.visible = false;
      }
    }

    // Spatial inverse-distance volume attenuation
    if (audioRef.current && isPlaying && audioContainerRef.current) {
      audioContainerRef.current.getWorldPosition(_audioWorldPos);
      const camPos = camera.position;
      const dist = _audioWorldPos.distanceTo(camPos);
      const maxDist = content.attenuationRange || 15;
      const minDist = 2;
      const baseVol = typeof content.volume === 'number' ? content.volume : 1.0;

      let gain = 0;
      if (dist <= minDist) {
        gain = baseVol;
      } else if (dist < maxDist) {
        const factor = 1 - (dist - minDist) / (maxDist - minDist);
        gain = baseVol * Math.max(0, Math.min(1, factor));
      } else {
        gain = 0;
      }

      audioRef.current.volume = gain;
    }
  });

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
        ref={audioContainerRef}
        onClick={(e) => {
          e.stopPropagation();
          setIsPlaying((prev) => !prev);
          onClick?.();
        }}
        userData={{
          interactableId: object.id,
          interactableLabel: content.label || 'Antique Music Recorder',
          interactableDescription: `Click to ${isPlaying ? 'pause' : 'play'} voice recording.`,
        }}
      >
        {/* Antique Mahogany Wooden Cabinet Plinth */}
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
          <boxGeometry args={[0.65, 0.9, 0.65]} />
          <meshStandardMaterial color="#4A2810" roughness={0.55} />
        </mesh>

        {/* Decorative Plinth Base Moulding */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.74, 0.1, 0.74]} />
          <meshStandardMaterial color="#351C0B" roughness={0.65} />
        </mesh>

        {/* Decorative Plinth Top Moulding */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.72, 0.04, 0.72]} />
          <meshStandardMaterial color="#351C0B" roughness={0.65} />
        </mesh>

        {/* Antique Brass Corner Brackets */}
        {[
          [-0.32, 0.88, 0.32],
          [0.32, 0.88, 0.32],
          [-0.32, 0.88, -0.32],
          [0.32, 0.88, -0.32],
        ].map((pt, i) => (
          <mesh key={i} position={pt as [number, number, number]}>
            <boxGeometry args={[0.04, 0.06, 0.04]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}

        {/* Brass Winding Hand-Crank on Side */}
        <group position={[0.34, 0.55, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.08, 12]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0.04, 0.06, 0]}>
            <boxGeometry args={[0.012, 0.12, 0.015]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0.04, 0.12, 0]}>
            <sphereGeometry args={[0.02, 12, 12]} />
            <meshStandardMaterial color="#2C1B0E" roughness={0.7} />
          </mesh>
        </group>

        {/* Engraved Brass Title Plaque on Front */}
        <mesh position={[0, 0.65, 0.33]}>
          <boxGeometry args={[0.38, 0.11, 0.015]} />
          <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Active Playback Indicator Jewel Lamp */}
        <mesh ref={soundWaveRef} position={[0, 0.8, 0.335]}>
          <sphereGeometry args={[0.022, 16, 16]} />
          <meshStandardMaterial
            color={isPlaying ? '#22C55E' : '#EAB308'}
            emissive={isPlaying ? '#22C55E' : '#A16207'}
            emissiveIntensity={isPlaying ? 0.9 : 0.2}
          />
        </mesh>

        {/* Turntable Platter Deck */}
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.02, 32]} />
          <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Spinning Shellac 78-RPM Record */}
        <group ref={vinylRef} position={[0, 0.965, 0]}>
          {/* Black Record Disc */}
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.008, 32]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.35} />
          </mesh>
          {/* Centered Sepia Label */}
          <mesh position={[0, 0.005, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.002, 32]} />
            <meshStandardMaterial color="#D4B07B" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.0065, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.003, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Swiveling Tone Arm & Soundbox */}
        <group ref={toneArmRef} position={[0.2, 0.96, 0.18]}>
          <mesh>
            <cylinderGeometry args={[0.02, 0.025, 0.03, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Tone Arm Tube */}
          <mesh position={[-0.1, 0.04, -0.1]} rotation={[0, -Math.PI / 4, 0]}>
            <boxGeometry args={[0.22, 0.012, 0.012]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Soundbox Head & Stylus */}
          <mesh position={[-0.18, 0.025, -0.18]}>
            <cylinderGeometry args={[0.025, 0.025, 0.015, 16]} />
            <meshStandardMaterial color="#E2D0AF" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>

        {/* Flared Acoustic Brass Horn */}
        <group position={[-0.16, 1.05, -0.12]} rotation={[0.25, 0.4, -0.1]}>
          {/* Curved Gooseneck Pipe */}
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.032, 0.022, 0.24, 16]} />
            <meshStandardMaterial color="#C8A97E" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Flared Morning-Glory Bell */}
          <mesh position={[0, 0.32, 0]}>
            <coneGeometry args={[0.26, 0.34, 32, 1, true]} />
            <meshStandardMaterial
              color="#D4AF37"
              metalness={0.9}
              roughness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Sound Emission Resonance Glow Ring (Visible when playing) */}
          <group ref={acousticPulseRef} position={[0, 0.48, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.18, 0.24, 32]} />
              <meshBasicMaterial
                color="#FBBF24"
                transparent
                opacity={0.5}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>

        {/* Selection Outline Box */}
        {selected && (
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[0.85, 1.5, 0.85]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}

