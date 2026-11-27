import { useState } from 'react';
import {
  ChevronLeft,
  Move,
  RotateCw,
  Maximize2,
  Grid,
  Undo2,
  Redo2,
  Save,
  Eye,
  EyeOff,
  Box,
  Sliders,
  Image,
  Sun,
  Check,
  AlertCircle,
  UploadCloud,
  History,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStudioStore } from './useStudioStore';
import { Spinner } from '../../components/ui';
import { PublishModal } from './PublishModal';
import { VersionHistoryModal } from './VersionHistoryModal';

interface StudioToolbarProps {
  onManualSave: () => void;
}

export function StudioToolbar({ onManualSave }: StudioToolbarProps) {
  const navigate = useNavigate();
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const experienceId = useStudioStore((s) => s.experienceId);
  const experienceTitle = useStudioStore((s) => s.experienceTitle);
  const gizmoMode = useStudioStore((s) => s.gizmoMode);
  const setGizmoMode = useStudioStore((s) => s.setGizmoMode);
  const gridSnap = useStudioStore((s) => s.gridSnap);
  const setGridSnap = useStudioStore((s) => s.setGridSnap);
  const rotationSnap = useStudioStore((s) => s.rotationSnap);
  const setRotationSnap = useStudioStore((s) => s.setRotationSnap);

  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const setIsPreviewMode = useStudioStore((s) => s.setIsPreviewMode);

  const activeTab = useStudioStore((s) => s.activeTab);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);
  const isSidebarOpen = useStudioStore((s) => s.isSidebarOpen);
  const toggleSidebar = useStudioStore((s) => s.toggleSidebar);

  const saveStatus = useStudioStore((s) => s.saveStatus);
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt);

  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const canUndo = useStudioStore((s) => s.canUndo());
  const canRedo = useStudioStore((s) => s.canRedo());

  return (
    <>
      <header className="h-14 bg-white/95 backdrop-blur-md border-b border-ivory-200 px-4 flex items-center justify-between select-none z-30 shadow-xs">
      {/* Left: Navigation & Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="p-1.5 rounded-lg text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 transition-colors"
          title="Return to Dashboard"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-neutral-900 truncate">
              {experienceTitle || 'Untitled Experience'}
            </h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-ivory-100 text-terracotta-700 rounded-full border border-ivory-200">
              Creator Studio
            </span>
          </div>
          {/* Save Status pill */}
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-600">
            {saveStatus === 'saving' && (
              <span className="flex items-center gap-1 text-terracotta-600">
                <Spinner /> Saving draft...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="flex items-center gap-1 text-green-700">
                <Check className="w-3 h-3 text-green-600" />
                Saved {lastSavedAt ? `at ${lastSavedAt}` : ''}
              </span>
            )}
            {saveStatus === 'unsaved' && (
              <span className="flex items-center gap-1 text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                Unsaved edits
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="flex items-center gap-1 text-red-600">
                <AlertCircle className="w-3 h-3 text-red-500" />
                Save failed
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center: 3D Transform Tools & History */}
      {!isPreviewMode && (
        <div className="flex items-center gap-2">
          {/* Gizmo Mode Switcher */}
          <div className="flex items-center bg-ivory-100 p-0.5 rounded-lg border border-ivory-200">
            <button
              type="button"
              onClick={() => setGizmoMode('translate')}
              title="Translate Mode (W)"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-all ${
                gizmoMode === 'translate'
                  ? 'bg-white text-terracotta-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Translate</span>
            </button>
            <button
              type="button"
              onClick={() => setGizmoMode('rotate')}
              title="Rotate Mode (E)"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-all ${
                gizmoMode === 'rotate'
                  ? 'bg-white text-terracotta-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Rotate</span>
            </button>
            <button
              type="button"
              onClick={() => setGizmoMode('scale')}
              title="Scale Mode (R)"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-all ${
                gizmoMode === 'scale'
                  ? 'bg-white text-terracotta-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Scale</span>
            </button>
          </div>

          {/* Snapping Controls */}
          <div className="hidden lg:flex items-center gap-1.5 bg-ivory-100 px-2 py-1 rounded-lg border border-ivory-200 text-xs">
            <Grid className="w-3.5 h-3.5 text-neutral-600" />
            <select
              value={gridSnap}
              onChange={(e) => setGridSnap(parseFloat(e.target.value))}
              className="bg-transparent font-medium text-neutral-800 focus:outline-none"
              title="Grid Snapping"
            >
              <option value="0">Grid: Free</option>
              <option value="0.25">Grid: 0.25m</option>
              <option value="0.5">Grid: 0.5m</option>
              <option value="1">Grid: 1.0m</option>
            </select>

            <span className="text-neutral-400">|</span>

            <select
              value={rotationSnap}
              onChange={(e) => setRotationSnap(parseInt(e.target.value, 10))}
              className="bg-transparent font-medium text-neutral-800 focus:outline-none"
              title="Rotation Snapping"
            >
              <option value="0">Angle: Free</option>
              <option value="15">Angle: 15°</option>
              <option value="45">Angle: 45°</option>
              <option value="90">Angle: 90°</option>
            </select>
          </div>

          {/* Undo / Redo Stack */}
          <div className="flex items-center bg-ivory-100 p-0.5 rounded-lg border border-ivory-200">
            <button
              type="button"
              disabled={!canUndo}
              onClick={undo}
              title="Undo (Ctrl+Z)"
              className={`p-1.5 rounded-md transition-colors ${
                canUndo
                  ? 'text-neutral-700 hover:bg-white hover:text-neutral-900'
                  : 'text-neutral-400 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={redo}
              title="Redo (Ctrl+Shift+Z)"
              className={`p-1.5 rounded-md transition-colors ${
                canRedo
                  ? 'text-neutral-700 hover:bg-white hover:text-neutral-900'
                  : 'text-neutral-400 cursor-not-allowed'
              }`}
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Right: Preview, Save, and Drawer Selectors */}
      <div className="flex items-center gap-2">
        {/* Preview Mode Switcher */}
        <button
          type="button"
          onClick={() => setIsPreviewMode(!isPreviewMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            isPreviewMode
              ? 'bg-amber-600 text-white shadow-xs hover:bg-amber-700'
              : 'bg-ivory-100 text-neutral-800 border border-ivory-200 hover:bg-ivory-200'
          }`}
        >
          {isPreviewMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              Exit Walkthrough
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              Preview Museum
            </>
          )}
        </button>

        {/* Manual Save Button */}
        <button
          type="button"
          onClick={onManualSave}
          disabled={saveStatus === 'saving'}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-ivory-100 hover:bg-ivory-200 text-neutral-800 border border-ivory-300 shadow-xs transition-colors disabled:opacity-50"
          title="Save Draft (Ctrl+S)"
        >
          <Save className="w-3.5 h-3.5 text-neutral-700" />
          <span className="hidden sm:inline">Save</span>
        </button>

        {/* Version History Button */}
        <button
          type="button"
          onClick={() => setIsHistoryModalOpen(true)}
          className="p-1.5 rounded-lg text-neutral-600 hover:text-neutral-900 hover:bg-ivory-100 border border-ivory-200 transition-colors"
          title="Version History & Rollback"
        >
          <History className="w-4 h-4" />
        </button>

        {/* Publish Button */}
        <button
          type="button"
          onClick={() => setIsPublishModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#C25735] hover:bg-[#A24326] text-white shadow-sm transition-all cursor-pointer ring-1 ring-[#A24326]/30 active:scale-95"
          title="Publish Experience Snapshot"
        >
          <UploadCloud className="w-3.5 h-3.5 text-white shrink-0" />
          <span>Publish</span>
        </button>

        {/* Sidebar tabs switcher */}
        <div className="flex items-center bg-ivory-100 p-0.5 rounded-lg border border-ivory-200">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'library' && isSidebarOpen) {
                toggleSidebar();
              } else {
                setActiveTab('library');
              }
            }}
            title="Object Library"
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'library' && isSidebarOpen
                ? 'bg-white text-terracotta-700 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Box className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'inspector' && isSidebarOpen) {
                toggleSidebar();
              } else {
                setActiveTab('inspector');
              }
            }}
            title="Properties Inspector"
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'inspector' && isSidebarOpen
                ? 'bg-white text-terracotta-700 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Sliders className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'assets' && isSidebarOpen) {
                toggleSidebar();
              } else {
                setActiveTab('assets');
              }
            }}
            title="Asset Manager"
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'assets' && isSidebarOpen
                ? 'bg-white text-terracotta-700 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Image className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'environment' && isSidebarOpen) {
                toggleSidebar();
              } else {
                setActiveTab('environment');
              }
            }}
            title="Atmosphere & Lighting"
            className={`p-1.5 rounded-md transition-all ${
              activeTab === 'environment' && isSidebarOpen
                ? 'bg-white text-terracotta-700 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Sun className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>

    {/* Publish & History Modals */}
    {experienceId && (
      <>
        <PublishModal
          isOpen={isPublishModalOpen}
          onClose={() => setIsPublishModalOpen(false)}
          experienceId={experienceId}
          experienceTitle={experienceTitle}
        />
        <VersionHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          experienceId={experienceId}
        />
      </>
    )}
  </>
);
}
