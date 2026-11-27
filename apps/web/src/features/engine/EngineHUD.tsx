import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Layers,
  X,
} from 'lucide-react';
import {
  GRAPHICS_PRESETS,
  useEngineStore,
  type GraphicsQuality,
  type ActiveEnvironment,
} from '../../stores/useEngineStore';
import type { LightingPreset } from '@experience-platform/scene-schema';
import { Badge, Button, Card, CardContent, getButtonClassName } from '../../components/ui';
import { queueInteract } from './input/inputState';

export function EngineHUD() {
  const {
    graphicsQuality,
    cameraMode,
    isPointerLocked,
    isTouchDevice,
    telemetry,
    focusedInteractable,
    lastInteraction,
    activeEnvironment,
    lightingPreset,
    setGraphicsQuality,
    toggleCameraMode,
    setTouchDevice,
    triggerRespawn,
    clearLastInteraction,
    setActiveEnvironment,
    setLightingPreset,
  } = useEngineStore();

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Control & Telemetry Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Left Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-ivory-50/90 backdrop-blur-md border border-ivory-300 rounded-xl p-2 shadow-soft">
          <Link
            to="/dashboard"
            className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>

          <div className="h-5 w-px bg-ivory-300 hidden sm:block" />

          <Button
            variant="secondary"
            size="sm"
            onClick={toggleCameraMode}
            leftIcon={<Eye className="h-3.5 w-3.5" />}
          >
            {cameraMode === 'first-person' ? '1st Person [V]' : '3rd Person [V]'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={triggerRespawn}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Spawn
          </Button>

          <div className="flex items-center gap-1.5 pl-1">
            <Layers className="h-3.5 w-3.5 text-accent-bronze" aria-hidden="true" />
            <select
              aria-label="Active 3D Environment"
              value={activeEnvironment}
              onChange={(e) => setActiveEnvironment(e.target.value as ActiveEnvironment)}
              className="h-8 px-2 rounded-md bg-ivory-100 border border-ivory-300 text-xs font-medium text-charcoal-800 focus:outline-none focus:border-accent-bronze"
            >
              <option value="memory-museum">Memory Museum (M3 Flagship)</option>
              <option value="sandbox-arena">Physics Sandbox (M2 Arena)</option>
            </select>
          </div>

          {activeEnvironment === 'memory-museum' && (
            <div className="flex items-center gap-1.5 pl-1">
              <Sun className="h-3.5 w-3.5 text-accent-bronze" aria-hidden="true" />
              <select
                aria-label="Lighting Preset"
                value={lightingPreset}
                onChange={(e) => setLightingPreset(e.target.value as LightingPreset)}
                className="h-8 px-2 rounded-md bg-ivory-100 border border-ivory-300 text-xs font-medium text-charcoal-800 focus:outline-none focus:border-accent-bronze"
              >
                <option value="warm">Warm Ambiance</option>
                <option value="gallery">Gallery Neutral</option>
                <option value="dramatic">Dramatic Spotlight</option>
                <option value="neutral">Daylight Neutral</option>
                <option value="candlelight">Candlelight Sanctuary</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 pl-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-charcoal-500" aria-hidden="true" />
            <select
              aria-label="Graphics quality preset"
              value={graphicsQuality}
              onChange={(e) => setGraphicsQuality(e.target.value as GraphicsQuality)}
              className="h-8 px-2 rounded-md bg-ivory-100 border border-ivory-300 text-xs font-medium text-charcoal-800 focus:outline-none focus:border-accent-bronze"
            >
              {(Object.keys(GRAPHICS_PRESETS) as GraphicsQuality[]).map((key) => (
                <option key={key} value={key}>
                  {GRAPHICS_PRESETS[key].label}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTouchDevice(!isTouchDevice)}
            leftIcon={
              isTouchDevice ? (
                <Smartphone className="h-3.5 w-3.5" />
              ) : (
                <Monitor className="h-3.5 w-3.5" />
              )
            }
          >
            {isTouchDevice ? 'Touch HUD' : 'Desktop HUD'}
          </Button>
        </div>

        {/* Right Physics & Performance Telemetry */}
        <div
          data-testid="engine-telemetry"
          className="pointer-events-auto bg-ivory-50/90 backdrop-blur-md border border-ivory-300 rounded-xl px-3.5 py-2.5 shadow-soft text-xs space-y-1 min-w-[200px]"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-charcoal-500 font-medium">Render Rate</span>
            <Badge variant={telemetry.fps >= 45 ? 'published' : 'draft'}>
              {telemetry.fps} FPS
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-4 font-mono text-[11px] text-charcoal-700">
            <span>Pos</span>
            <span>
              [{telemetry.position[0].toFixed(1)}, {telemetry.position[1].toFixed(2)},{' '}
              {telemetry.position[2].toFixed(1)}]
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[11px] text-charcoal-700">
            <span>Ground</span>
            <span className={telemetry.isGrounded ? 'text-status-success font-medium' : 'text-amber-700'}>
              {telemetry.isGrounded ? 'Grounded' : 'Airborne'} • {telemetry.speed.toFixed(1)} m/s
            </span>
          </div>
        </div>
      </div>

      {/* Center Reticle & Contextual Prompt */}
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
        <div className="relative flex flex-col items-center">
          <div
            aria-hidden="true"
            className={[
              'h-2.5 w-2.5 rounded-full border transition-all duration-150',
              focusedInteractable
                ? 'bg-accent-bronze border-white scale-125 shadow-soft'
                : 'bg-charcoal-900/35 border-ivory-50/80',
            ].join(' ')}
          />
          {focusedInteractable && (
            <button
              type="button"
              onClick={() => queueInteract()}
              className="pointer-events-auto mt-4 px-3.5 py-1.5 rounded-full bg-charcoal-900/90 text-ivory-50 text-xs font-medium shadow-medium border border-ivory-300/30 hover:bg-charcoal-800"
            >
              [E] Inspect {focusedInteractable.label} ({focusedInteractable.distance}m)
            </button>
          )}
        </div>
      </div>

      {/* Bottom Prompts / Inspected Item Card */}
      <div className="flex flex-col items-center gap-3 pb-2">
        {lastInteraction && (
          <Card className="pointer-events-auto max-w-md w-full bg-ivory-50/95 backdrop-blur-md" elevated>
            <CardContent className="p-4 flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-semibold text-accent-bronze">
                  Raycast Inspection Triggered
                </span>
                <h3 className="font-serif text-lg font-semibold text-charcoal-900">
                  {lastInteraction.label}
                </h3>
                <p className="text-xs text-charcoal-600 mt-1 leading-relaxed">
                  {lastInteraction.description}
                </p>
              </div>
              <button
                type="button"
                onClick={clearLastInteraction}
                aria-label="Dismiss inspection card"
                className="p-1 rounded-md text-charcoal-500 hover:bg-ivory-200"
              >
                <X className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        )}

        {!isTouchDevice && !isPointerLocked && (
          <div className="bg-charcoal-900/85 text-ivory-50 text-xs px-4 py-2 rounded-full shadow-medium backdrop-blur-sm text-center">
            Click viewport for mouse look • <kbd className="font-mono">WASD</kbd> Move •{' '}
            <kbd className="font-mono">Shift</kbd> Sprint • <kbd className="font-mono">Space</kbd> Jump •{' '}
            <kbd className="font-mono">E</kbd> Interact • <kbd className="font-mono">V</kbd> Camera
          </div>
        )}
      </div>
    </div>
  );
}
