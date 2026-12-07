import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import type { SceneData } from '@experience-platform/scene-schema';
import {
  defaultMemoryMuseumScene,
  fullMuseumFlagshipScene,
} from '@experience-platform/template-memory-museum';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudioStore } from '../features/studio/useStudioStore';
import { StudioToolbar } from '../features/studio/StudioToolbar';
import { StudioViewport } from '../features/studio/StudioViewport';
import { ObjectLibraryDrawer } from '../features/studio/ObjectLibraryDrawer';
import { PropertiesInspector } from '../features/studio/PropertiesInspector';
import { AssetManagerDrawer } from '../features/studio/AssetManagerDrawer';
import { EnvironmentSettingsDrawer } from '../features/studio/EnvironmentSettingsDrawer';
import { MobileStudioDrawer } from '../features/studio/MobileStudioDrawer';
import { Spinner, Alert, Button } from '../components/ui';

export function CreatorStudioPage() {
  const { experienceId } = useParams<{ experienceId: string }>();
  const navigate = useNavigate();
  const session = useAuthStore((s) => s.session);

  const initStudio = useStudioStore((s) => s.initStudio);
  const scene = useStudioStore((s) => s.scene);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const setGizmoMode = useStudioStore((s) => s.setGizmoMode);
  const selectObject = useStudioStore((s) => s.selectObject);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const setSaveStatus = useStudioStore((s) => s.setSaveStatus);
  const markSaved = useStudioStore((s) => s.markSaved);
  const saveStatus = useStudioStore((s) => s.saveStatus);
  const activeTab = useStudioStore((s) => s.activeTab);
  const isSidebarOpen = useStudioStore((s) => s.isSidebarOpen);
  const toggleSidebar = useStudioStore((s) => s.toggleSidebar);
  const setAssets = useStudioStore((s) => s.setAssets);
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const setIsPreviewMode = useStudioStore((s) => s.setIsPreviewMode);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [localBackupAvailable, setLocalBackupAvailable] = useState<SceneData | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Initial Data Fetching
  useEffect(() => {
    if (!experienceId) return;

    let isMounted = true;

    async function loadExperience() {
      try {
        setIsLoading(true);
        setLoadError(null);

        if (experienceId === 'demo' || experienceId === 'preview') {
          if (isMounted) {
            initStudio(experienceId, 'Memory Museum Flagship Studio', fullMuseumFlagshipScene || defaultMemoryMuseumScene);
            setIsLoading(false);
          }
          return;
        }

        // Fetch experience from API
        const token = session?.access_token;
        const res = await fetch(`/api/v1/experiences/${experienceId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? 'Experience not found.'
              : res.status === 403
                ? 'You do not have permission to edit this experience.'
                : 'Failed to load experience.'
          );
        }

        const json = await res.json().catch(() => null);
        if (!json?.success || !json?.data) {
          throw new Error(json?.error?.message || 'Invalid experience response');
        }

        const exp = json.data;
        const serverDraft = (exp.draft_scene as SceneData) || defaultMemoryMuseumScene;
        let sceneToLoad = serverDraft;

        // Check local storage for newer unsaved recovery
        const localKey = `studio_draft_${experienceId}`;
        const localSaved = localStorage.getItem(localKey);
        if (localSaved) {
          try {
            const parsed = JSON.parse(localSaved);
            const serverUpdated = new Date(exp.updated_at).getTime();
            if (parsed.timestamp && parsed.timestamp > serverUpdated && parsed.scene) {
              sceneToLoad = parsed.scene;
              // Immediately sync the newer draft to the server database so it's permanently stored
              if (token) {
                fetch(`/api/v1/experiences/${experienceId}/draft`, {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ sceneData: parsed.scene }),
                }).catch(() => {});
              }
            }
          } catch {
            // Ignore corrupted local cache
          }
        }

        if (isMounted) {
          initStudio(exp.id, exp.title, sceneToLoad);

          // Fetch assets for this experience
          try {
            const assetsRes = await fetch(`/api/v1/experiences/${experienceId}/assets`, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (assetsRes.ok) {
              const assetsJson = await assetsRes.json();
              if (assetsJson.success && Array.isArray(assetsJson.data)) {
                setAssets(assetsJson.data);
              }
            }
          } catch {
            // Assets load failure non-fatal to studio view
          }

          setIsLoading(false);
        }
      } catch (err: any) {
        if (isMounted) {
          setLoadError(err.message || 'An error occurred loading the studio.');
          setIsLoading(false);
        }
      }
    }

    void loadExperience();

    return () => {
      isMounted = false;
    };
  }, [experienceId, session?.access_token, initStudio, setAssets]);

  // 2. Draft Save Function
  const saveDraftToServer = useCallback(
    async (sceneToSave: SceneData) => {
      if (!experienceId || !session?.access_token) return;

      try {
        setSaveStatus('saving');

        // Always save to localStorage immediately for local recovery
        localStorage.setItem(
          `studio_draft_${experienceId}`,
          JSON.stringify({
            timestamp: Date.now(),
            scene: sceneToSave,
          })
        );

        // Strip large inline base64 dataUrls when persistent assetUrl/audioUrl exists to stay under 4.5MB serverless limit
        const sanitizedScene = {
          ...sceneToSave,
          objects: sceneToSave.objects.map((obj) => {
            const c = obj.content as Record<string, any> | undefined;
            if (!c) return obj;
            const nextContent = { ...c };
            if ((nextContent.assetUrl || nextContent.imageUrl) && typeof nextContent.dataUrl === 'string' && nextContent.dataUrl.length > 100_000) {
              delete nextContent.dataUrl;
            }
            if (nextContent.audioUrl && typeof nextContent.audioDataUrl === 'string' && nextContent.audioDataUrl.length > 100_000) {
              delete nextContent.audioDataUrl;
            }
            return { ...obj, content: nextContent };
          }),
        };

        const res = await fetch(`/api/v1/experiences/${experienceId}/draft`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            sceneData: sanitizedScene,
          }),
        });

        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.error?.message || `Failed to save draft to server (${res.status})`);
        }

        markSaved();
      } catch (err: any) {
        setSaveStatus('error', err.message || 'Failed to save changes');
      }
    },
    [experienceId, session?.access_token, setSaveStatus, markSaved]
  );

  // 3. Debounced Auto-save (1500ms)
  useEffect(() => {
    if (!scene || saveStatus !== 'unsaved') return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      void saveDraftToServer(scene);
    }, 1500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [scene, saveStatus, saveDraftToServer]);

  // 4. Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;

      // Ignore shortcuts if user is typing in form fields
      if (isInput) return;

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        redo();
        return;
      }

      // Gizmo Modes
      if (e.key.toLowerCase() === 'w') {
        setGizmoMode('translate');
      } else if (e.key.toLowerCase() === 'e') {
        setGizmoMode('rotate');
      } else if (e.key.toLowerCase() === 'r') {
        setGizmoMode('scale');
      }

      // Deselect
      if (e.key === 'Escape') {
        if (isPreviewMode) {
          setIsPreviewMode(false);
        } else {
          selectObject(null);
        }
      }

      // Delete Object
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedObjectId) {
        e.preventDefault();
        deleteObject(selectedObjectId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedObjectId, isPreviewMode, undo, redo, setGizmoMode, selectObject, deleteObject, setIsPreviewMode]);

  // 5. Restore local backup handler
  const handleRestoreBackup = () => {
    if (localBackupAvailable) {
      initStudio(experienceId!, 'Restored Local Draft', localBackupAvailable);
      void saveDraftToServer(localBackupAvailable);
      setLocalBackupAvailable(null);
    }
  };

  const handleDismissBackup = () => {
    if (experienceId) {
      localStorage.removeItem(`studio_draft_${experienceId}`);
    }
    setLocalBackupAvailable(null);
  };

  if (isLoading) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-ivory-100 space-y-4">
        <Spinner label="Opening Archival Creator Studio..." />
        <p className="text-xs text-neutral-600 font-serif italic">
          Preparing 3D museum architecture and gallery exhibits...
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-ivory-100 p-6">
        <div className="max-w-md w-full space-y-4">
          <Alert variant="error" title="Studio Access Error">
            {loadError}
          </Alert>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button variant="secondary" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setLoadError(null);
                initStudio(experienceId || 'offline-draft', 'Memory Museum Studio', defaultMemoryMuseumScene);
              }}
            >
              Open in Offline Studio
            </Button>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-ivory-50 select-none">
      {/* Local Recovery Alert Banner */}
      {localBackupAvailable && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-xs text-amber-900 z-50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              An unsaved local draft from your previous browser session was found.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRestoreBackup}
              className="px-2.5 py-1 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-700 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Restore Local Backup
            </button>
            <button
              type="button"
              onClick={handleDismissBackup}
              className="px-2 py-1 text-amber-800 hover:text-amber-950 text-xs font-medium"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Top Studio Toolbar */}
      <StudioToolbar onManualSave={() => scene && void saveDraftToServer(scene)} />

      {/* Main Studio Viewport & Sidebars */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* 3D Canvas Viewport */}
        <div className="flex-1 min-w-0 h-full relative">
          <StudioViewport />

          {/* Floating Preview Mode Banner */}
          {isPreviewMode && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-black/85 backdrop-blur-md text-white border border-white/20 rounded-full px-5 py-2 shadow-xl flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
                <span className="font-semibold">Visitor Walkthrough Preview</span>
              </div>
              <span className="text-neutral-400 hidden sm:inline">
                [W, A, S, D] to walk • Mouse to look • [E] to inspect exhibits
              </span>
              <button
                type="button"
                onClick={() => setIsPreviewMode(false)}
                className="px-2.5 py-1 bg-white/20 hover:bg-white/30 rounded-full text-white font-medium text-xs transition-colors"
              >
                Exit Walkthrough
              </button>
            </div>
          )}
        </div>

        {/* Desktop Collapsible Right Sidebar Drawer */}
        {!isPreviewMode && !isMobile && (
          <aside
            className={`shrink-0 transition-all duration-300 ease-in-out border-l border-ivory-200 bg-ivory-50 hidden md:flex flex-col z-20 shadow-lg ${
              isSidebarOpen ? 'w-80 md:w-96' : 'w-0 border-l-0 overflow-hidden'
            }`}
          >
            {isSidebarOpen && (
              <div className="h-full flex flex-col min-w-[20rem]">
                {activeTab === 'library' && <ObjectLibraryDrawer />}
                {activeTab === 'inspector' && <PropertiesInspector />}
                {activeTab === 'assets' && <AssetManagerDrawer />}
                {activeTab === 'environment' && <EnvironmentSettingsDrawer />}
              </div>
            )}
          </aside>
        )}

        {/* Mobile Responsive Bottom Sheet Drawer */}
        {!isPreviewMode && isMobile && (
          <MobileStudioDrawer
            isOpen={isSidebarOpen}
            onClose={() => toggleSidebar(false)}
          />
        )}

        {/* Floating Sidebar Toggle Button (Desktop & Mobile) */}
        {!isPreviewMode &&
          (!isMobile ? (
            isSidebarOpen ? (
              <button
                type="button"
                onClick={() => toggleSidebar(false)}
                title="Collapse Panel"
                className="hidden md:block absolute top-4 right-[20.5rem] md:right-[24.5rem] z-30 p-2 bg-white/95 hover:bg-white text-neutral-700 hover:text-neutral-900 border border-ivory-300 rounded-lg shadow-md backdrop-blur-sm transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleSidebar(true)}
                title="Expand Panel"
                className="hidden md:flex absolute top-4 right-4 z-30 items-center gap-1.5 px-3 py-2 bg-white/95 hover:bg-white text-neutral-800 font-semibold text-xs border border-ivory-300 rounded-xl shadow-lg backdrop-blur-sm transition-all cursor-pointer hover:border-terracotta-400"
              >
                <ChevronLeft className="w-4 h-4 text-terracotta-700" />
                <span>Expand Panel</span>
              </button>
            )
          ) : (
            /* Mobile Floating Studio Panel Trigger Button */
            !isSidebarOpen && (
              <button
                type="button"
                onClick={() => toggleSidebar(true)}
                title="Open Studio Panel"
                className="md:hidden absolute bottom-6 right-6 z-30 flex items-center gap-2 px-4 py-3 bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs rounded-full shadow-2xl border border-white/20 active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 rotate-90" />
                <span>Studio Panel</span>
              </button>
            )
          ))}
      </div>
    </div>
  );
}
