import { RigidBody } from '@react-three/rapier';
import type { SceneObject } from '@experience-platform/scene-schema';

export interface FallbackObjectProps {
  object: SceneObject;
  selected?: boolean;
  onClick?: () => void;
}

export function FallbackObject({ object, selected, onClick }: FallbackObjectProps) {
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
          interactableLabel: `Unknown Object (${object.type})`,
          interactableDescription: 'Corrupted or unsupported object type in this template.',
        }}
      >
        {/* Wireframe Bounding Box */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color="#EAB308"
            wireframe
            roughness={0.5}
          />
        </mesh>

        {/* Inner Solid Translucent Core */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshBasicMaterial
            color="#CA8A04"
            transparent
            opacity={0.3}
          />
        </mesh>

        {/* Caution Indicator Sphere */}
        <mesh position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial color="#DC2626" />
        </mesh>

        {/* Selection Box */}
        {selected && (
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.2, 1.2, 1.2]} />
            <meshBasicMaterial color="#D4AF37" wireframe transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </RigidBody>
  );
}
