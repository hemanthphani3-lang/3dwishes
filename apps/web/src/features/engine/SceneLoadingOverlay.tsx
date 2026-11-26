import { Compass } from 'lucide-react';
import { useEngineStore } from '../../stores/useEngineStore';

export function SceneLoadingOverlay() {
  const engineReady = useEngineStore((s) => s.engineReady);

  if (engineReady) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-40 bg-ivory-100 flex flex-col items-center justify-center p-6 transition-opacity duration-300"
    >
      <div className="max-w-sm w-full text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-charcoal-900 text-ivory-50 flex items-center justify-center shadow-medium animate-pulse">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="font-serif text-2xl font-semibold text-charcoal-900">
          Preparing 3D Environment
        </h2>
        <p className="text-sm text-charcoal-600">
          Initializing WebGL renderer and Rapier collision physics...
        </p>
        <div className="h-1.5 w-full rounded-full bg-ivory-300 overflow-hidden">
          <div className="h-full w-2/3 bg-accent-bronze rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}
