import { useState, useRef } from 'react';
import { Upload, Image, Film, Music, Trash2, AlertCircle, PlusCircle } from 'lucide-react';
import { useStudioStore } from './useStudioStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { Spinner } from '../../components/ui';
import type { StudioAssetItem } from './studioTypes';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
  'audio/aac',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
];

export function AssetManagerDrawer() {
  const experienceId = useStudioStore((s) => s.experienceId);
  const assets = useStudioStore((s) => s.assets);
  const addAsset = useStudioStore((s) => s.addAsset);
  const removeAsset = useStudioStore((s) => s.removeAsset);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const scene = useStudioStore((s) => s.scene);
  const updateObjectContent = useStudioStore((s) => s.updateObjectContent);
  const session = useAuthStore((s) => s.session);

  const [filterType, setFilterType] = useState<'all' | 'image' | 'video' | 'audio'>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedObject = scene?.objects.find((o) => o.id === selectedObjectId);

  const filteredAssets = assets.filter((asset) => {
    if (filterType === 'all') return true;
    if (filterType === 'video') {
      return asset.assetType === 'video' || asset.mimeType?.startsWith('video');
    }
    if (filterType === 'image') {
      return (
        (asset.assetType === 'image' || asset.mimeType?.startsWith('image')) &&
        !asset.mimeType?.startsWith('video')
      );
    }
    if (filterType === 'audio') {
      return asset.assetType === 'audio' || asset.mimeType?.startsWith('audio');
    }
    return asset.assetType === filterType;
  });

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !experienceId || !session?.access_token) return;

    const file = files[0];
    if (!file) return;
    setErrorMessage(null);

    // 1. Client-side MIME validation
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setErrorMessage('Unsupported format. Please upload JPG, PNG, WebP, GIF, MP4, WebM, MP3, or WAV files.');
      return;
    }

    // 2. Client-side file size validation
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage(`File exceeds 100 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    try {
      setIsUploading(true);
      setUploadStatusText('Uploading file to secure museum archives & database...');

      const isVideo = file.type.startsWith('video');
      const isAudio = file.type.startsWith('audio');
      const targetMediaType: 'image' | 'video' | 'audio' = isVideo ? 'video' : isAudio ? 'audio' : 'image';

      // 3. Direct multipart upload
      const formData = new FormData();
      formData.append('file', file, file.name);

      const res = await fetch(`/api/v1/experiences/${experienceId}/assets/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const json = await res.json().catch(() => null);

      if (res.ok && json?.success && json.data) {
        const { assetId, id, publicUrl, storagePath } = json.data;
        const realId = assetId || id;
        const realUrl = publicUrl || storagePath;

        const newAsset: StudioAssetItem = {
          id: realId,
          experienceId,
          ownerId: session.user.id,
          assetType: targetMediaType,
          storagePath: storagePath || '',
          publicUrl: realUrl,
          mimeType: file.type,
          fileSize: file.size,
          metadata: {
            originalFilename: file.name,
            mediaType: targetMediaType,
          },
          processingStatus: 'ready',
          createdAt: new Date().toISOString(),
        };

        addAsset(newAsset);
        setUploadStatusText(null);
        return;
      }

      // 4. Fallback to pre-signed upload token
      setUploadStatusText('Requesting upload authorization...');
      const tokenRes = await fetch(`/api/v1/experiences/${experienceId}/assets/upload-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          fileSize: file.size,
          mimeType: file.type,
        }),
      });

      const tokenJson = await tokenRes.json().catch(() => null);
      if (!tokenRes.ok || !tokenJson?.success) {
        throw new Error(
          tokenJson?.error?.message || json?.error?.message || `Failed to acquire upload authorization (${tokenRes.status})`
        );
      }

      const { assetId, storagePath, signedUrl, publicUrl } = tokenJson.data;

      setUploadStatusText('Uploading file to secure storage...');
      if (signedUrl) {
        const uploadRes = await fetch(signedUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type,
          },
          body: file,
        });

        if (!uploadRes.ok) {
          throw new Error(`Upload failed with status ${uploadRes.status}`);
        }
      }

      setUploadStatusText('Registering asset with archival system...');
      const confirmRes = await fetch(`/api/v1/experiences/${experienceId}/assets/${assetId}/confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const confirmJson = await confirmRes.json().catch(() => null);
      if (!confirmRes.ok || !confirmJson?.success) {
        throw new Error(
          confirmJson?.error?.message || `Failed to confirm asset upload (${confirmRes.status})`
        );
      }

      const realUrl = publicUrl || storagePath;

      const newAsset: StudioAssetItem = {
        id: assetId,
        experienceId,
        ownerId: session.user.id,
        assetType: targetMediaType,
        storagePath,
        publicUrl: realUrl,
        mimeType: file.type,
        fileSize: file.size,
        metadata: {
          originalFilename: file.name,
          mediaType: targetMediaType,
        },
        processingStatus: 'ready',
        createdAt: new Date().toISOString(),
      };

      addAsset(newAsset);
      setUploadStatusText(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during upload.');
    } finally {
      setIsUploading(false);
      setUploadStatusText(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!experienceId || !session?.access_token) return;

    try {
      const res = await fetch(`/api/v1/experiences/${experienceId}/assets/${assetId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (res.ok) {
        removeAsset(assetId);
      }
    } catch (err) {
      console.error('Failed to delete asset:', err);
    }
  };

  const handleApplyToSelected = (asset: StudioAssetItem) => {
    if (!selectedObject) return;

    const isVideo = asset.assetType === 'video' || asset.mimeType?.startsWith('video');
    const isImage = asset.assetType === 'image' || asset.mimeType?.startsWith('image');
    const isAudio = asset.assetType === 'audio' || asset.mimeType?.startsWith('audio');
    const realUrl = asset.publicUrl || asset.storagePath;

    if ((isImage || isVideo) && selectedObject.type === 'photo-frame') {
      updateObjectContent(selectedObject.id, {
        assetId: asset.id,
        assetUrl: realUrl,
        mediaType: isVideo ? 'video' : 'image',
        caption: (selectedObject.content as any).caption || asset.metadata.originalFilename?.replace(/\.[^/.]+$/, '') || '',
      });
      useStudioStore.getState().setSaveStatus('unsaved');
    } else if (isAudio && selectedObject.type === 'audio-player') {
      updateObjectContent(selectedObject.id, {
        audioAssetId: asset.id,
        audioUrl: realUrl,
        label: (selectedObject.content as any).label || asset.metadata.originalFilename?.replace(/\.[^/.]+$/, '') || '',
      });
      useStudioStore.getState().setSaveStatus('unsaved');
    }
  };

  return (
    <div className="flex flex-col h-full bg-ivory-50 text-neutral-800">
      {/* Header */}
      <div className="p-4 border-b border-ivory-200">
        <h2 className="font-serif text-lg font-bold text-neutral-900">Asset Ingestion</h2>
        <p className="text-xs text-neutral-600 mt-0.5">
          Upload and manage photos, archival art, and audio for your collection.
        </p>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 mt-3 p-1 bg-ivory-200/60 rounded-lg">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${
              filterType === 'all'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            All ({assets.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('image')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${
              filterType === 'image'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Photos ({assets.filter((a) => a.assetType === 'image' || (a.mimeType?.startsWith('image') && !a.mimeType?.startsWith('video'))).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('video')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${
              filterType === 'video'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Videos ({assets.filter((a) => a.assetType === 'video' || a.mimeType?.startsWith('video')).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('audio')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${
              filterType === 'audio'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Audio ({assets.filter((a) => a.assetType === 'audio' || a.mimeType?.startsWith('audio')).length})
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFileUpload(e.dataTransfer.files);
          }}
          className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
            dragOver
              ? 'border-terracotta-500 bg-terracotta-50/50'
              : 'border-ivory-300 bg-white hover:border-terracotta-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.mp3,.m4a,.wav,.webm,.ogg,.aac,.mp4,.mov"
            className="hidden"
            onChange={(e) => void handleFileUpload(e.target.files)}
          />

          <div className="flex flex-col items-center gap-2">
            <div className="p-2.5 rounded-full bg-ivory-100 text-terracotta-700">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-800">
                Drag and drop your file here, or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-terracotta-600 hover:underline font-semibold"
                >
                  browse
                </button>
              </p>
              <p className="text-[11px] text-neutral-600 mt-1">
                JPG, PNG, WebP, GIF, MP4, WebM, MP3, WAV (Max 100 MB)
              </p>
            </div>
          </div>

          {/* Upload Progress */}
          {isUploading && (
            <div className="mt-3 p-2 bg-ivory-100 rounded-lg flex items-center justify-center gap-2 text-xs text-neutral-700">
              <Spinner />
              <span>{uploadStatusText || 'Uploading...'}</span>
            </div>
          )}
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Asset List */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-2">
            Archival Repository
          </h3>

          {filteredAssets.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-600 bg-white rounded-xl border border-ivory-200">
              No assets in this category yet. Upload memories above.
            </div>
          ) : (
            filteredAssets.map((asset) => {
              const isVideo = asset.assetType === 'video' || asset.mimeType?.startsWith('video');
              const isAudio = asset.assetType === 'audio' || asset.mimeType?.startsWith('audio');
              const isSelectedPhotoTarget =
                selectedObject?.type === 'photo-frame' && !isAudio;
              const isSelectedAudioTarget =
                selectedObject?.type === 'audio-player' && isAudio;
              const canApply = isSelectedPhotoTarget || isSelectedAudioTarget;

              return (
                <div
                  key={asset.id}
                  className="p-3 bg-white rounded-xl border border-ivory-200 flex items-center gap-3 hover:border-terracotta-300 transition-all group"
                >
                  <div className="w-10 h-10 rounded-lg bg-ivory-100 flex items-center justify-center text-terracotta-700 shrink-0 overflow-hidden">
                    {isVideo ? (
                      <Film className="w-5 h-5 text-amber-600" />
                    ) : isAudio ? (
                      <Music className="w-5 h-5 text-terracotta-600" />
                    ) : (
                      <Image className="w-5 h-5 text-terracotta-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 truncate">
                      {asset.metadata.originalFilename || asset.id}
                    </p>
                    <p className="text-[11px] text-neutral-600">
                      {(asset.fileSize / 1024).toFixed(0)} KB •{' '}
                      <span className="uppercase text-[10px] font-medium">{asset.assetType}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {canApply && (
                      <button
                        type="button"
                        onClick={() => handleApplyToSelected(asset)}
                        title="Assign to selected object"
                        className="p-1.5 bg-terracotta-50 text-terracotta-700 hover:bg-terracotta-600 hover:text-white rounded-md transition-colors"
                      >
                        <PlusCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteAsset(asset.id)}
                      title="Delete asset"
                      className="p-1.5 text-neutral-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
