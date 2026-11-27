export interface LightingRigProps {
  intensityMultiplier?: number;
}

/**
 * Museum Exhibition Lighting Rig
 * Targeted gallery frame spotlights and architectural illumination calibrated for
 * artwork illumination with smooth falloff and zero shadow feedback loops.
 */
export function LightingRig({ intensityMultiplier = 1.0 }: LightingRigProps) {
  return (
    <group>
      {/* East Gallery Art Downlight (Focusing on Family Milestones) */}
      <pointLight
        position={[6.5, 4.6, -4.5]}
        color="#FFF5E6"
        intensity={1.1 * intensityMultiplier}
        distance={12}
        decay={2}
      />
      <pointLight
        position={[6.5, 4.6, 1.5]}
        color="#FFF5E6"
        intensity={0.9 * intensityMultiplier}
        distance={10}
        decay={2}
      />

      {/* West Gallery Art Downlight (Focusing on Journeys & Travel) */}
      <pointLight
        position={[-6.5, 4.6, -4.5]}
        color="#FFF5E6"
        intensity={1.1 * intensityMultiplier}
        distance={12}
        decay={2}
      />
      <pointLight
        position={[-6.5, 4.6, 1.5]}
        color="#FFF5E6"
        intensity={0.9 * intensityMultiplier}
        distance={10}
        decay={2}
      />

      {/* North Sanctuary Dais Accent Light (Illuminating Memory Wall & Sculpture) */}
      <pointLight
        position={[0, 4.8, -16.5]}
        color="#FFECCC"
        intensity={1.4 * intensityMultiplier}
        distance={14}
        decay={2}
      />
    </group>
  );
}
