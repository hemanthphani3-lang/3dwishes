import { useMemo } from 'react';
import type { EnvironmentConfig } from '@experience-platform/scene-schema';
import { resolveEnvironmentSettings } from '@experience-platform/template-engine';

export interface EnvironmentLightsProps {
  environment?: EnvironmentConfig;
}

const defaultEnv: EnvironmentConfig = {
  lightingPreset: 'warm',
  background: 'warm-ivory',
  musicEnabled: false,
  ambientVolume: 0.5,
};

export function EnvironmentLights({ environment = defaultEnv }: EnvironmentLightsProps) {
  const settings = useMemo(() => {
    return resolveEnvironmentSettings(environment);
  }, [environment]);

  return (
    <>
      {/* Background color and atmospheric distance fog */}
      <color attach="background" args={[settings.backgroundColor]} />
      <fog
        attach="fog"
        args={[settings.fog.color, settings.fog.near, settings.fog.far]}
      />

      {/* Ambient Fill Light */}
      <ambientLight
        color={settings.ambientLight.color}
        intensity={settings.ambientLight.intensity}
      />

      {/* Key Directional Sun/Gallery Spotlight */}
      <directionalLight
        color={settings.keyLight.color}
        intensity={settings.keyLight.intensity}
        position={settings.keyLight.position}
        castShadow={settings.keyLight.castShadow}
        shadow-mapSize-width={settings.keyLight.shadowMapSize || 2048}
        shadow-mapSize-height={settings.keyLight.shadowMapSize || 2048}
        shadow-bias={settings.keyLight.shadowBias || -0.0001}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />

      {/* Secondary Soft Fill Light */}
      <directionalLight
        color={settings.fillLight.color}
        intensity={settings.fillLight.intensity}
        position={settings.fillLight.position}
      />

      {/* Ambiance Point Accent Lights */}
      {settings.accentLights.map((pt, idx) => (
        <pointLight
          key={idx}
          color={pt.color}
          intensity={pt.intensity}
          position={pt.position}
          distance={pt.distance}
          decay={pt.decay}
        />
      ))}
    </>
  );
}
