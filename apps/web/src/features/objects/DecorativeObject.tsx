import { RigidBody } from '@react-three/rapier';
import type { SceneObject, DecorativeObjectContent } from '@experience-platform/scene-schema';

export interface DecorativeObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

interface MaterialConfig {
  color: string;
  roughness: number;
  metalness: number;
}

const FINISH_CONFIGS: Record<DecorativeObjectContent['materialFinish'], MaterialConfig> = {
  marble: {
    color: '#EDE8E1',
    roughness: 0.35,
    metalness: 0.05,
  },
  brass: {
    color: '#C8A97E',
    roughness: 0.25,
    metalness: 0.85,
  },
  'dark-wood': {
    color: '#3B2312',
    roughness: 0.7,
    metalness: 0.0,
  },
  stone: {
    color: '#9E978F',
    roughness: 0.9,
    metalness: 0.0,
  },
};

export function DecorativeObject({ object, selected, onClick }: DecorativeObjectProps) {
  const content = object.content as unknown as DecorativeObjectContent;
  const finish = FINISH_CONFIGS[content.materialFinish] || FINISH_CONFIGS.marble;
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
      >
        {/* Model 1: Plant Pedestal */}
        {content.presetModel === 'plant-pedestal' && (
          <group>
            {/* Pedestal Base */}
            <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
              <boxGeometry args={[0.5, 0.16, 0.5]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Fluted Column Shaft */}
            <mesh castShadow position={[0, 0.65, 0]}>
              <cylinderGeometry args={[0.18, 0.2, 1.0, 16]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Pedestal Capital */}
            <mesh castShadow position={[0, 1.18, 0]}>
              <boxGeometry args={[0.48, 0.08, 0.48]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Urn Planter */}
            <mesh castShadow position={[0, 1.34, 0]}>
              <cylinderGeometry args={[0.26, 0.15, 0.24, 16]} />
              <meshStandardMaterial color="#A35835" roughness={0.8} />
            </mesh>
            {/* Boxwood Greenery Topiary */}
            <mesh castShadow position={[0, 1.62, 0]}>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshStandardMaterial color="#2B5738" roughness={0.9} />
            </mesh>
          </group>
        )}

        {/* Model 2: Sculpture Bust */}
        {content.presetModel === 'sculpture-bust' && (
          <group>
            {/* Museum Pedestal */}
            <mesh castShadow receiveShadow position={[0, 0.6, 0]}>
              <boxGeometry args={[0.55, 1.2, 0.55]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Pedestal Base & Cap Moldings */}
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[0.62, 0.12, 0.62]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            <mesh position={[0, 1.22, 0]}>
              <boxGeometry args={[0.6, 0.06, 0.6]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Bust Shoulders & Chest */}
            <mesh castShadow position={[0, 1.45, 0]}>
              <boxGeometry args={[0.42, 0.28, 0.22]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Bust Neck */}
            <mesh position={[0, 1.62, 0]}>
              <cylinderGeometry args={[0.07, 0.09, 0.12, 12]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Bust Head */}
            <mesh castShadow position={[0, 1.76, 0]}>
              <sphereGeometry args={[0.13, 16, 16]} />
              <meshStandardMaterial {...finish} />
            </mesh>
          </group>
        )}

        {/* Model 3: Visitor Bench */}
        {content.presetModel === 'bench' && (
          <group>
            {/* Bench Seat Cushion */}
            <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
              <boxGeometry args={[1.7, 0.09, 0.55]} />
              <meshStandardMaterial color="#5E381C" roughness={0.7} />
            </mesh>
            {/* Seat Wood Support Frame */}
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[1.65, 0.07, 0.5]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* 4 Legs with Brass Feet */}
            {[
              [-0.72, 0.18, 0.2],
              [0.72, 0.18, 0.2],
              [-0.72, 0.18, -0.2],
              [0.72, 0.18, -0.2],
            ].map((p, i) => (
              <mesh key={i} castShadow position={p as [number, number, number]}>
                <cylinderGeometry args={[0.03, 0.025, 0.36, 12]} />
                <meshStandardMaterial {...finish} />
              </mesh>
            ))}
          </group>
        )}

        {/* Model 4: Museum Stanchion */}
        {content.presetModel === 'stanchion' && (
          <group>
            {/* Weighted Heavy Base */}
            <mesh castShadow position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.2, 0.22, 0.06, 24]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Brass Post */}
            <mesh castShadow position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 1.0, 16]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Ball Finial */}
            <mesh position={[0, 1.08, 0]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Velvet Rope Swag (Decorative Sag) */}
            <mesh position={[0.45, 0.85, 0]} rotation={[0, 0, 0.15]}>
              <boxGeometry args={[0.85, 0.03, 0.03]} />
              <meshStandardMaterial color="#881337" roughness={0.8} />
            </mesh>
          </group>
        )}

        {/* Model 5: Classical Archway */}
        {content.presetModel === 'archway' && (
          <group>
            {/* Left Pillar */}
            <mesh castShadow receiveShadow position={[-1.4, 1.8, 0]}>
              <boxGeometry args={[0.45, 3.6, 0.5]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Right Pillar */}
            <mesh castShadow receiveShadow position={[1.4, 1.8, 0]}>
              <boxGeometry args={[0.45, 3.6, 0.5]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Header Lintel Beam */}
            <mesh castShadow position={[0, 3.75, 0]}>
              <boxGeometry args={[3.4, 0.35, 0.55]} />
              <meshStandardMaterial {...finish} />
            </mesh>
            {/* Cornice Pediment Top */}
            <mesh castShadow position={[0, 4.0, 0]}>
              <boxGeometry args={[3.6, 0.15, 0.65]} />
              <meshStandardMaterial {...finish} />
            </mesh>
          </group>
        )}

        {/* Selection Outline */}
        {selected && (
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[1.2, 1.8, 1.2]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
