import { useState, useRef } from 'react';
import {
  Boxes,
  Sliders,
  FolderOpen,
  Sun,
  X,
  Camera,
  Upload,
  Move,
  RotateCw,
  Maximize2,
} from 'lucide-react';
import { useStudioStore } from './useStudioStore';
import { ObjectLibraryDrawer } from './ObjectLibraryDrawer';
import { PropertiesInspector } from './PropertiesInspector';
import { AssetManagerDrawer } from './AssetManagerDrawer';
import { EnvironmentSettingsDrawer } from './EnvironmentSettingsDrawer';
import { optimizeImageForTexture } from '../../lib/textureOptimizer';
import { useAuthStore } from '../../stores/useAuthStore';
import type { StudioSidebarTab, GizmoMode } from './studioTypes';

export interface MobileStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Mobile-First Responsive Bottom Sheet Drawer for Creator Studio.
 * Replaces heavy desktop sidebars on viewports <= 768px with:
 * - Touch-ergonomic bottom sheet
 * - Quick Gizmo Mode controls with enlarged hit areas
 * - Native Mobile Camera photo capture and camera roll ingestion
 * - Automated texture downscaling to prevent mobile WebGL crashes
 */
export function MobileStudioDrawer({ isOpen, onClose }: MobileStudioDrawerProps) {
  const activeTab = useStudioStore((s) => s.activeTab);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);
  const gizmoMode = useStudioStore((s) => s.gizmoMode);
  const setGizmoMode = useStudioStore((s) => s.setGizmoMode);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const experienceId = useStudioStore((s) => s.experienceId);
  const addAsset = useStudioStore((s) => s.addAsset);
  const session = useAuthStore((s) => s.session);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleMobileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !experienceId) return;

    const file = files[0];
    if (!file) return;

    setIsUploading(true);
    setUploadFeedback('Optimizing for mobile...');

    try {
      let fileToUpload: File | Blob = file;

      // If uploading an image, downsample and compress to safe WebGL texture bounds
      if (file.type.startsWith('image/')) {
        const optimized = await optimizeImageForTexture(file, {
          maxDimension: 1024,
          quality: 0.82,
          mimeType: 'image/webp',
        });
        if (optimized.file) {
          fileToUpload = optimized.file;
        } else {
          fileToUpload = optimized.blob;
        }
      }

      setUploadFeedback('Uploading to cloud...');
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('experienceId', experienceId);

      const token = session?.access_token;
      const res = await fetch(`/api/v1/experiences/${experienceId}/assets`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Failed to upload asset');
      }

      const json = await res.json();
      if (json?.success && json?.data) {
        addAsset(json.data);
        setUploadFeedback('Saved!');
        setActiveTab('assets');
        setTimeout(() => setUploadFeedback(null), 2500);
      }
    } catch (err: unknown) {
      setUploadFeedback(err instanceof Error ? err.message : 'Upload failed');
      setTimeout(() => setUploadFeedback(null), 3500);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const tabs: { id: StudioSidebarTab; label: string; icon: typeof Boxes }[] = [
    { id: 'library', label: 'Library', icon: Boxes },
    { id: 'inspector', label: 'Inspector', icon: Sliders },
    { id: 'assets', label: 'Assets', icon: FolderOpen },
    { id: 'environment', label: 'Scene', icon: Sun },
  ];

  const gizmoButtons: { mode: GizmoMode; label: string; icon: typeof Move }[] = [
    { mode: 'translate', label: 'Move', icon: Move },
    { mode: 'rotate', label: 'Rotate', icon: RotateCw },
    { mode: 'scale', label: 'Scale', icon: Maximize2 },
  ];

  return (
    <div
      role="dialog"
      aria-label="Mobile Creator Studio Drawer"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Hidden Mobile Native Inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleMobileUpload}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*,video/*,audio/*"
        className="hidden"
        onChange={handleMobileUpload}
      />

      {/* Bottom Sheet Card */}
      <div className="w-full bg-ivory-50 rounded-t-3xl border-t border-ivory-300 shadow-2xl flex flex-col max-h-[85vh] animate-in slide-in-from-bottom duration-200 overflow-hidden">
        {/* Drawer Pull Handle & Header */}
        <div className="px-4 pt-3 pb-2 flex flex-col items-center border-b border-ivory-200 bg-white">
          <div className="w-12 h-1.5 bg-neutral-300 rounded-full mb-3" />
          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-serif font-bold text-sm text-neutral-900">Studio Panel</span>
              {selectedObjectId && (
                <span className="px-2 py-0.5 rounded-full bg-terracotta-50 text-terracotta-700 text-[10px] font-semibold">
                  Item Selected
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mobile studio drawer"
              className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Mobile Toolstrip (Transform Gizmo Modes & Native Upload) */}
        <div className="px-4 py-2.5 bg-ivory-100/90 border-b border-ivory-200 flex items-center justify-between gap-2 overflow-x-auto">
          {/* Gizmo Mode Toggle Buttons with 44px touch targets */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-ivory-300">
            {gizmoButtons.map(({ mode, label, icon: Icon }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setGizmoMode(mode)}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all ${
                  gizmoMode === mode
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
                title={label}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px]">{label}</span>
              </button>
            ))}
          </div>

          {/* Native Mobile Camera & Photos Capture Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all disabled:opacity-50"
              title="Take Photo with Camera"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">Camera</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-ivory-100 border border-ivory-300 text-neutral-800 text-xs font-semibold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all disabled:opacity-50"
              title="Upload from Device Gallery"
            >
              <Upload className="w-4 h-4 text-terracotta-700" />
              <span className="hidden sm:inline">Upload</span>
            </button>
          </div>
        </div>

        {/* Upload status feedback notification */}
        {uploadFeedback && (
          <div className="bg-terracotta-50 px-4 py-1.5 text-[11px] font-semibold text-terracotta-800 border-b border-terracotta-200 flex items-center justify-center gap-2">
            <span>{uploadFeedback}</span>
          </div>
        )}

        {/* Drawer Content Panel */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-2 min-h-[320px]">
          {activeTab === 'library' && <ObjectLibraryDrawer />}
          {activeTab === 'inspector' && <PropertiesInspector />}
          {activeTab === 'assets' && <AssetManagerDrawer />}
          {activeTab === 'environment' && <EnvironmentSettingsDrawer />}
        </div>

        {/* Bottom Tab Bar with Enlarged Touch Hit Areas */}
        <nav
          aria-label="Mobile Studio Navigation"
          className="bg-white border-t border-ivory-200 grid grid-cols-4 px-2 py-1 safe-area-bottom"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-terracotta-700 font-bold bg-terracotta-50/70'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-terracotta-600' : ''}`} />
                <span className="text-[10px] tracking-tight">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
