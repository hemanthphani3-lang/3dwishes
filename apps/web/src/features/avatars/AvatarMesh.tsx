import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { AvatarConfig } from '@experience-platform/shared-types';
import type { AvatarLoadout } from '@experience-platform/avatar-types';
import { VRMAvatarRenderer } from './VRMAvatarRenderer';

export interface AvatarMeshProps {
  avatarConfig?: AvatarConfig;
  loadout?: AvatarLoadout;
  isCurator?: boolean;
  isSpeaking?: boolean;
  animationState?: 'idle' | 'walking' | 'running' | 'inspecting';
  isMoving?: boolean;
  isGrounded?: boolean;
  isLocalPlayer?: boolean;
  leftLegRef?: React.RefObject<THREE.Mesh>;
  rightLegRef?: React.RefObject<THREE.Mesh>;
  leftArmRef?: React.RefObject<THREE.Mesh>;
  rightArmRef?: React.RefObject<THREE.Mesh>;
}

const DEFAULT_AVATAR: AvatarConfig = {
  preset: 'avatar-vrm-male',
  gender: 'male',
  vrmUrl: '/avatars/male_avatar.vrm',
  hairStyle: 'classic',
  hairColor: '#2C2219',
  clothingPreset: 'suit',
  clothingColor: '#1E293B',
  skinTone: '#F4D0B4',
  accessories: [],
};

/**
 * Unified 3D Avatar Mesh Component
 * Automatically switches between authentic VRM 1.0 models (male/female)
 * and modular procedural avatars based on persona selection.
 */
export function AvatarMesh(props: AvatarMeshProps) {
  const avatarConfig = props.avatarConfig || DEFAULT_AVATAR;
  const isFemale =
    avatarConfig.preset === 'avatar-vrm-female' ||
    avatarConfig.gender === 'female' ||
    Boolean(avatarConfig.vrmUrl?.toLowerCase().includes('female'));

  const isExplicitProcedural =
    avatarConfig.preset === 'avatar-classic-curator' &&
    !avatarConfig.vrmUrl &&
    avatarConfig.gender !== 'male' &&
    avatarConfig.gender !== 'female';

  const isVRM = !isExplicitProcedural;

  if (isVRM) {
    const vrmUrl =
      avatarConfig.vrmUrl ||
      (isFemale ? '/avatars/female_avatar.vrm' : '/avatars/male_avatar.vrm');

    return (
      <VRMAvatarRenderer
        key={vrmUrl}
        url={vrmUrl}
        isCurator={props.isCurator}
        isSpeaking={props.isSpeaking}
        animationState={props.animationState}
        isMoving={props.isMoving}
        isGrounded={props.isGrounded}
        isLocalPlayer={props.isLocalPlayer}
        gender={isFemale ? 'female' : 'male'}
      />
    );
  }

  return <ProceduralAvatarMesh {...props} avatarConfig={avatarConfig} />;
}

/**
 * Modular 3D Avatar Mesh Renderer (Procedural)
 * Renders stylized 3D humanoid characters supporting custom presets, hair styles,
 * clothing geometries, colors, accessories, and speaking voice indicators.
 */
function ProceduralAvatarMesh({
  avatarConfig = DEFAULT_AVATAR,
  loadout,
  isCurator = false,
  isSpeaking = false,
  animationState = 'idle',
  isMoving = false,
  leftLegRef: externalLeftLeg,
  rightLegRef: externalRightLeg,
  leftArmRef: externalLeftArm,
  rightArmRef: externalRightArm,
}: AvatarMeshProps) {
  const localLeftLeg = useRef<THREE.Mesh>(null);
  const localRightLeg = useRef<THREE.Mesh>(null);
  const localLeftArm = useRef<THREE.Mesh>(null);
  const localRightArm = useRef<THREE.Mesh>(null);
  const speakingHaloRef = useRef<THREE.Group>(null);

  const leftLeg = externalLeftLeg || localLeftLeg;
  const rightLeg = externalRightLeg || localRightLeg;
  const leftArm = externalLeftArm || localLeftArm;
  const rightArm = externalRightArm || localRightArm;

  // Resolve modular loadout colors or fallback to avatarConfig
  const effectiveLoadout = loadout || (avatarConfig as any)?.loadout;
  const skinTone = effectiveLoadout?.colors?.skin || avatarConfig.skinTone || '#F4D0B4';
  const hairColor = effectiveLoadout?.colors?.hair || avatarConfig.hairColor || '#2C2219';
  const clothingColor = effectiveLoadout?.colors?.top || avatarConfig.clothingColor || '#46372A';
  const pantsColor = effectiveLoadout?.colors?.bottom || (avatarConfig.clothingPreset === 'gallery-tunic' ? clothingColor : '#2B2B2B');
  const shoesColor = effectiveLoadout?.colors?.shoes || '#1A1A1A';
  const accentColor = effectiveLoadout?.colors?.accent || '#FAF8F5';
  const hairStyle = avatarConfig.hairStyle || 'parted-classic';
  const clothingPreset = avatarConfig.clothingPreset || 'tweed-jacket';
  const accessories = avatarConfig.accessories || [];

  // Memoized materials for zero runtime allocations
  const materials = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({
        color: skinTone,
        roughness: 0.55,
      }),
      hair: new THREE.MeshStandardMaterial({
        color: hairColor,
        roughness: 0.85,
      }),
      clothing: new THREE.MeshStandardMaterial({
        color: clothingColor,
        roughness: 0.7,
      }),
      clothingAccent: new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: 0.45,
      }),
      pants: new THREE.MeshStandardMaterial({
        color: pantsColor,
        roughness: 0.8,
      }),
      shoes: new THREE.MeshStandardMaterial({
        color: shoesColor,
        roughness: 0.5,
      }),
      goldMetal: new THREE.MeshStandardMaterial({
        color: '#D4AF37',
        metalness: 0.85,
        roughness: 0.2,
      }),
      leather: new THREE.MeshStandardMaterial({
        color: '#5C381A',
        roughness: 0.65,
      }),
      scarf: new THREE.MeshStandardMaterial({
        color: '#A63D40',
        roughness: 0.6,
      }),
      speakingGlow: new THREE.MeshBasicMaterial({
        color: '#34D399',
        transparent: true,
        opacity: 0.75,
      }),
    };
  }, [skinTone, hairColor, clothingColor, pantsColor, shoesColor, accentColor]);

  // Self-driven limb swing animation if external controller does not drive legs
  useFrame((_, delta) => {
    // Speaking halo pulsating animation
    if (speakingHaloRef.current) {
      if (isSpeaking) {
        speakingHaloRef.current.visible = true;
        const pulse = 1.0 + Math.sin(Date.now() * 0.008) * 0.15;
        speakingHaloRef.current.scale.set(pulse, 1, pulse);
        speakingHaloRef.current.rotation.y += delta * 1.5;
      } else {
        speakingHaloRef.current.visible = false;
      }
    }

    // If external controller is animating limbs, skip local drive
    if (externalLeftLeg || externalRightLeg) return;

    const moving = isMoving || animationState === 'walking' || animationState === 'running';
    if (moving) {
      const walkSpeed = animationState === 'running' ? 12 : 7;
      const angle = Math.sin(Date.now() * 0.001 * walkSpeed) * 0.45;
      if (leftLeg.current) leftLeg.current.rotation.x = angle;
      if (rightLeg.current) rightLeg.current.rotation.x = -angle;
      if (leftArm.current) leftArm.current.rotation.x = -angle * 0.8;
      if (rightArm.current) rightArm.current.rotation.x = angle * 0.8;
    } else {
      if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, 0, 0.1);
      if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, 0, 0.1);
      if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, 0, 0.1);
      if (rightArm.current) rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, 0, 0.1);
    }
  });

  return (
    <group userData={{ ignoreRaycast: true }}>
      {/* Speaking Halo Indicator */}
      <group ref={speakingHaloRef} position={[0, 1.95, 0]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={materials.speakingGlow}>
          <ringGeometry args={[0.22, 0.28, 24]} />
        </mesh>
      </group>

      {/* Head */}
      <mesh position={[0, 1.62, 0]} material={materials.skin} castShadow>
        <sphereGeometry args={[0.16, 16, 16]} />
      </mesh>

      {/* Hair Styles */}
      {hairStyle === 'parted-classic' && (
        <group position={[0, 1.68, -0.01]}>
          <mesh material={materials.hair}>
            <sphereGeometry args={[0.17, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          </mesh>
          {/* Side part sweep */}
          <mesh position={[-0.06, 0.04, 0.04]} rotation={[0.2, -0.3, 0.1]} material={materials.hair}>
            <boxGeometry args={[0.12, 0.04, 0.14]} />
          </mesh>
        </group>
      )}

      {hairStyle === 'neat-short' && (
        <mesh position={[0, 1.7, 0]} material={materials.hair}>
          <sphereGeometry args={[0.168, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        </mesh>
      )}

      {hairStyle === 'wavy-shoulder' && (
        <group position={[0, 1.68, 0]}>
          <mesh material={materials.hair}>
            <sphereGeometry args={[0.175, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          </mesh>
          {/* Shoulder length drops */}
          <mesh position={[-0.14, -0.16, -0.02]} material={materials.hair}>
            <cylinderGeometry args={[0.04, 0.05, 0.28, 8]} />
          </mesh>
          <mesh position={[0.14, -0.16, -0.02]} material={materials.hair}>
            <cylinderGeometry args={[0.04, 0.05, 0.28, 8]} />
          </mesh>
        </group>
      )}

      {hairStyle === 'curated-bun' && (
        <group position={[0, 1.7, 0]}>
          <mesh material={materials.hair}>
            <sphereGeometry args={[0.168, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          </mesh>
          {/* Top knot bun */}
          <mesh position={[0, 0.12, -0.04]} material={materials.hair}>
            <sphereGeometry args={[0.08, 12, 12]} />
          </mesh>
        </group>
      )}

      {hairStyle === 'relaxed-waves' && (
        <group position={[0, 1.68, 0]}>
          <mesh material={materials.hair}>
            <sphereGeometry args={[0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          </mesh>
          <mesh position={[0, -0.1, -0.12]} material={materials.hair}>
            <boxGeometry args={[0.26, 0.2, 0.08]} />
          </mesh>
        </group>
      )}

      {/* Torso & Clothing Geometries */}
      {clothingPreset === 'tweed-jacket' && (
        <group position={[0, 1.15, 0]}>
          <mesh material={materials.clothing} castShadow>
            <boxGeometry args={[0.38, 0.55, 0.22]} />
          </mesh>
          {/* Shirt Collar */}
          <mesh position={[0, 0.24, 0.115]} material={materials.clothingAccent}>
            <boxGeometry args={[0.14, 0.08, 0.02]} />
          </mesh>
          {/* Curator Pin / Badge */}
          {isCurator && (
            <mesh position={[-0.12, 0.16, 0.115]} material={materials.goldMetal}>
              <boxGeometry args={[0.05, 0.06, 0.01]} />
            </mesh>
          )}
        </group>
      )}

      {clothingPreset === 'linen-cardigan' && (
        <group position={[0, 1.15, 0]}>
          <mesh material={materials.clothing} castShadow>
            <boxGeometry args={[0.4, 0.56, 0.24]} />
          </mesh>
          {/* Open center stripe */}
          <mesh position={[0, 0, 0.122]} material={materials.clothingAccent}>
            <boxGeometry args={[0.12, 0.5, 0.01]} />
          </mesh>
        </group>
      )}

      {clothingPreset === 'tailored-overcoat' && (
        <group position={[0, 1.05, 0]}>
          {/* Extended long overcoat */}
          <mesh material={materials.clothing} castShadow>
            <boxGeometry args={[0.4, 0.75, 0.24]} />
          </mesh>
          {/* Lapels */}
          <mesh position={[0, 0.26, 0.125]} material={materials.clothingAccent}>
            <boxGeometry args={[0.16, 0.18, 0.02]} />
          </mesh>
        </group>
      )}

      {clothingPreset === 'gallery-tunic' && (
        <group position={[0, 1.12, 0]}>
          <mesh material={materials.clothing} castShadow>
            <cylinderGeometry args={[0.19, 0.24, 0.62, 12]} />
          </mesh>
        </group>
      )}

      {/* Accessories */}
      {accessories.includes('spectacles-gold') && (
        <group position={[0, 1.62, 0.155]}>
          <mesh position={[-0.055, 0, 0]} material={materials.goldMetal}>
            <torusGeometry args={[0.028, 0.005, 8, 16]} />
          </mesh>
          <mesh position={[0.055, 0, 0]} material={materials.goldMetal}>
            <torusGeometry args={[0.028, 0.005, 8, 16]} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.goldMetal}>
            <cylinderGeometry args={[0.004, 0.004, 0.04, 6]} />
          </mesh>
        </group>
      )}

      {accessories.includes('satchel-leather') && (
        <group position={[0.18, 0.98, 0.05]}>
          {/* Bag */}
          <mesh material={materials.leather} castShadow>
            <boxGeometry args={[0.1, 0.18, 0.22]} />
          </mesh>
          {/* Diagonal strap across chest */}
          <mesh position={[-0.18, 0.28, 0.02]} rotation={[0, 0, 0.65]} material={materials.leather}>
            <boxGeometry args={[0.04, 0.58, 0.015]} />
          </mesh>
        </group>
      )}

      {accessories.includes('museum-lanyard') && (
        <group position={[0, 1.25, 0.12]}>
          <mesh material={materials.goldMetal}>
            <boxGeometry args={[0.06, 0.08, 0.01]} />
          </mesh>
        </group>
      )}

      {accessories.includes('silk-scarf') && (
        <group position={[0, 1.42, 0]}>
          <mesh material={materials.scarf}>
            <torusGeometry args={[0.14, 0.04, 8, 16]} />
          </mesh>
        </group>
      )}

      {/* Left Arm */}
      <group position={[-0.26, 1.35, 0]}>
        <mesh ref={leftArm} position={[0, -0.22, 0]} material={materials.clothing}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[0.26, 1.35, 0]}>
        <mesh ref={rightArm} position={[0, -0.22, 0]} material={materials.clothing}>
          <cylinderGeometry args={[0.055, 0.055, 0.44, 8]} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[-0.1, 0.85, 0]}>
        <mesh ref={leftLeg} position={[0, -0.38, 0]} material={materials.pants} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 8]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.1, 0.85, 0]}>
        <mesh ref={rightLeg} position={[0, -0.38, 0]} material={materials.pants} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.72, 8]} />
        </mesh>
      </group>

      {/* Shoes */}
      <mesh position={[-0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
      </mesh>
      <mesh position={[0.1, 0.05, 0.04]} material={materials.shoes}>
        <boxGeometry args={[0.12, 0.1, 0.2]} />
      </mesh>
    </group>
  );
}
