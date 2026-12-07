import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  Trash2,
  Copy,
  X,
  Sliders,
  Image,
  Type,
  Volume2,
  Sparkles,
  Box,
  Upload,
  Mic,
  Play,
  Pause,
  Film,
  Square,
  Check,
  Loader2,
  AlertCircle,
  Music,
} from 'lucide-react';
import type {
  PhotoFrameContent,
  TextPlaqueContent,
  AudioPlayerContent,
  WelcomeBoardContent,
  DecorativeObjectContent,
  MemoryWallContent,
} from '@experience-platform/scene-schema';
import { useStudioStore } from './useStudioStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { localAssetPreviewCache } from '../objects/assetPreviewCache';

const FRAME_COLOR_PRESETS = [
  { label: 'Walnut', value: '#3D352E' },
  { label: 'Ebony', value: '#2C2219' },
  { label: 'Gold Leaf', value: '#D4AF37' },
  { label: 'Bronze', value: '#8C7B68' },
  { label: 'Ivory', value: '#F4EFE6' },
];

export function PropertiesInspector() {
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const scene = useStudioStore((s) => s.scene);
  const selectObject = useStudioStore((s) => s.selectObject);
  const updateObjectTransform = useStudioStore((s) => s.updateObjectTransform);
  const updateObjectContent = useStudioStore((s) => s.updateObjectContent);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const duplicateObject = useStudioStore((s) => s.duplicateObject);
  const assets = useStudioStore((s) => s.assets);
  const addAsset = useStudioStore((s) => s.addAsset);
  const experienceId = useStudioStore((s) => s.experienceId);
  const session = useAuthStore((s) => s.session);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioPreviewPlaying, setAudioPreviewPlaying] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);

  const selectedObject = scene?.objects.find((o) => o.id === selectedObjectId);

  // Local state for numeric transform inputs to allow smooth editing
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [posZ, setPosZ] = useState(0);

  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [rotZ, setRotZ] = useState(0);

  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);
  const [scaleZ, setScaleZ] = useState(1);

  // Sync from selectedObject transform
  useEffect(() => {
    if (selectedObject) {
      const [px, py, pz] = selectedObject.transform.position;
      const [rx, ry, rz] = selectedObject.transform.rotation;
      const [sx, sy, sz] = selectedObject.transform.scale;

      setPosX(Math.round(px * 100) / 100);
      setPosY(Math.round(py * 100) / 100);
      setPosZ(Math.round(pz * 100) / 100);

      setRotX(Math.round(THREE.MathUtils.radToDeg(rx)));
      setRotY(Math.round(THREE.MathUtils.radToDeg(ry)));
      setRotZ(Math.round(THREE.MathUtils.radToDeg(rz)));

      setScaleX(Math.round(sx * 100) / 100);
      setScaleY(Math.round(sy * 100) / 100);
      setScaleZ(Math.round(sz * 100) / 100);
    }
  }, [selectedObject]);

  if (!selectedObject) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center text-neutral-600 bg-ivory-50">
        <div className="p-3.5 bg-ivory-200/60 rounded-full mb-3 text-terracotta-600">
          <Sliders className="w-6 h-6" />
        </div>
        <h3 className="font-serif text-base font-semibold text-neutral-800">
          No Object Selected
        </h3>
        <p className="text-xs text-neutral-600 mt-1 max-w-xs leading-relaxed">
          Click an object in the 3D gallery viewport or spawn one from the Object Library to inspect and edit its properties.
        </p>
      </div>
    );
  }

  const handlePositionChange = (axis: 'x' | 'y' | 'z', value: number) => {
    const newPos: [number, number, number] = [
      axis === 'x' ? value : posX,
      axis === 'y' ? value : posY,
      axis === 'z' ? value : posZ,
    ];
    if (axis === 'x') setPosX(value);
    if (axis === 'y') setPosY(value);
    if (axis === 'z') setPosZ(value);

    updateObjectTransform(selectedObject.id, { position: newPos }, true);
  };

  const handleRotationChange = (axis: 'x' | 'y' | 'z', degValue: number) => {
    const radValue = THREE.MathUtils.degToRad(degValue);
    const currentRot = selectedObject.transform.rotation;
    const newRot: [number, number, number] = [
      axis === 'x' ? radValue : currentRot[0],
      axis === 'y' ? radValue : currentRot[1],
      axis === 'z' ? radValue : currentRot[2],
    ];
    if (axis === 'x') setRotX(degValue);
    if (axis === 'y') setRotY(degValue);
    if (axis === 'z') setRotZ(degValue);

    updateObjectTransform(selectedObject.id, { rotation: newRot }, true);
  };

  const handleScaleChange = (axis: 'x' | 'y' | 'z', value: number) => {
    const newScale: [number, number, number] = [
      axis === 'x' ? value : scaleX,
      axis === 'y' ? value : scaleY,
      axis === 'z' ? value : scaleZ,
    ];
    if (axis === 'x') setScaleX(value);
    if (axis === 'y') setScaleY(value);
    if (axis === 'z') setScaleZ(value);

    updateObjectTransform(selectedObject.id, { scale: newScale }, true);
  };

  // Core upload helper that directly posts to the API and stores in Supabase + PostgreSQL
  const uploadAssetFile = async (
    file: File | Blob,
    filename: string,
    mimeType: string,
    targetMediaType: 'image' | 'video' | 'audio'
  ): Promise<{ assetId: string; publicUrl: string; storagePath: string } | null> => {
    if (!experienceId || !session?.access_token) {
      if (experienceId === 'demo' || !session?.access_token) {
        // In demo mode or offline, file is already in dataUrl preview
        return null;
      }
      setUploadErrorMessage('Authentication session required to save to database.');
      return null;
    }

    setIsUploadingMedia(true);
    setUploadErrorMessage(null);
    setUploadSuccessMessage(null);

    try {
      // 1. Direct multipart upload to /api/v1/experiences/:id/assets/upload
      const formData = new FormData();
      formData.append('file', file, filename);

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(new Error('Upload timed out. Please try a smaller file or check your connection.')),
        45000
      );

      const res = await fetch(`/api/v1/experiences/${experienceId}/assets/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      const json = await res.json().catch(() => null);

      if (res.ok && json?.success && json.data) {
        const { assetId, id, publicUrl, storagePath } = json.data;
        const realId = assetId || id;
        const rawUrl = `/api/v1/experiences/${experienceId}/assets/${realId}/raw`;
        const realUrl = (publicUrl && !publicUrl.includes('supabase.co/storage')) ? publicUrl : rawUrl;

        addAsset({
          id: realId,
          experienceId,
          ownerId: session.user.id,
          assetType: targetMediaType,
          storagePath: storagePath || '',
          publicUrl: realUrl,
          mimeType,
          fileSize: file.size,
          metadata: { originalFilename: filename, mediaType: targetMediaType },
          processingStatus: 'ready',
          createdAt: new Date().toISOString(),
        });

        setIsUploadingMedia(false);
        setUploadSuccessMessage('✓ Saved to museum archives & database!');
        setTimeout(() => setUploadSuccessMessage(null), 4000);

        return { assetId: realId, publicUrl: realUrl, storagePath };
      }

      // 2. Fallback to pre-signed upload token
      const tokenRes = await fetch(`/api/v1/experiences/${experienceId}/assets/upload-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          filename,
          fileSize: file.size,
          mimeType,
        }),
      });

      const tokenJson = await tokenRes.json().catch(() => null);
      if (!tokenRes.ok || !tokenJson?.success) {
        throw new Error(tokenJson?.error?.message || json?.error?.message || 'Upload authorization failed');
      }

      const { assetId, storagePath, signedUrl, publicUrl } = tokenJson.data;
      if (signedUrl) {
        const putRes = await fetch(signedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': mimeType },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Storage upload failed with HTTP ${putRes.status}`);
        }
      }

      await fetch(`/api/v1/experiences/${experienceId}/assets/${assetId}/confirm`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      const rawUrl = `/api/v1/experiences/${experienceId}/assets/${assetId}/raw`;
      const realUrl = (publicUrl && !publicUrl.includes('supabase.co/storage')) ? publicUrl : rawUrl;

      addAsset({
        id: assetId,
        experienceId,
        ownerId: session.user.id,
        assetType: targetMediaType,
        storagePath,
        publicUrl: realUrl,
        mimeType,
        fileSize: file.size,
        metadata: { originalFilename: filename, mediaType: targetMediaType },
        processingStatus: 'ready',
        createdAt: new Date().toISOString(),
      });

      setIsUploadingMedia(false);
      setUploadSuccessMessage('✓ Saved to museum archives & database!');
      setTimeout(() => setUploadSuccessMessage(null), 4000);

      return { assetId, publicUrl: realUrl, storagePath };
    } catch (err: any) {
      console.error('Upload failed:', err);
      setIsUploadingMedia(false);
      setUploadErrorMessage(err.message || 'Failed to save media to database');
      return null;
    }
  };

  // Upload Photo or Video from user's device
  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedObject) return;

    const targetObjectId = selectedObject.id;
    const isVideo = file.type.startsWith('video');
    const mediaType: 'video' | 'image' = isVideo ? 'video' : 'image';
    const fallbackCaption = (selectedObject.content as any).caption || file.name.replace(/\.[^/.]+$/, '');

    // 1. Read as Data URL for instantaneous 3D display & offline resilience
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      localAssetPreviewCache.set(file.name, dataUrl);
      updateObjectContent(targetObjectId, {
        assetId: file.name,
        assetUrl: dataUrl,
        imageUrl: dataUrl,
        mediaType,
        caption: fallbackCaption,
      });
      useStudioStore.getState().setSaveStatus('unsaved');

      // 2. Upload file to server & database
      const result = await uploadAssetFile(file, file.name, file.type, mediaType);
      if (result) {
        localAssetPreviewCache.set(result.assetId, dataUrl);
        if (result.publicUrl) {
          localAssetPreviewCache.set(result.publicUrl, dataUrl);
        }
        // Update object with real persistent storage URL and mark unsaved to trigger DB draft save
        updateObjectContent(targetObjectId, {
          assetId: result.assetId,
          assetUrl: result.publicUrl,
          imageUrl: result.publicUrl,
          dataUrl,
          mediaType,
          caption: fallbackCaption,
        });
        useStudioStore.getState().setSaveStatus('unsaved');
      }
    };
    reader.readAsDataURL(file);

    // Reset input so same file can be re-selected if desired
    e.target.value = '';
  };

  // Upload Audio/Voice Recording from user's device (for both audio-player and photo-frame)
  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedObject) return;

    const targetObjectId = selectedObject.id;
    const label = (selectedObject.content as any).label || (selectedObject.content as any).audioLabel || file.name.replace(/\.[^/.]+$/, '');

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      localAssetPreviewCache.set(file.name, dataUrl);
      updateObjectContent(targetObjectId, {
        audioAssetId: file.name,
        audioUrl: dataUrl,
        audioDataUrl: dataUrl,
        label,
        audioLabel: label,
      });
      useStudioStore.getState().setSaveStatus('unsaved');

      const result = await uploadAssetFile(file, file.name, file.type, 'audio');
      if (result) {
        localAssetPreviewCache.set(result.assetId, dataUrl);
        if (result.publicUrl) {
          localAssetPreviewCache.set(result.publicUrl, dataUrl);
        }
        updateObjectContent(targetObjectId, {
          audioAssetId: result.assetId,
          audioUrl: result.publicUrl,
          audioDataUrl: dataUrl,
          label,
          audioLabel: label,
        });
        useStudioStore.getState().setSaveStatus('unsaved');
      }
    };
    reader.readAsDataURL(file);

    e.target.value = '';
  };

  // Start live voice recording via microphone
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const voiceFileName = `voice-note-${Date.now()}.webm`;
        const label = (selectedObject?.content as any)?.label || (selectedObject?.content as any)?.audioLabel || 'Personal Voice Note';

        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = reader.result as string;
          if (selectedObject) {
            updateObjectContent(selectedObject.id, {
              audioAssetId: voiceFileName,
              audioUrl: dataUrl,
              label,
              audioLabel: label,
            });
            useStudioStore.getState().setSaveStatus('unsaved');
          }

          // Upload recorded audio directly to server & database
          const voiceFile = new File([audioBlob], voiceFileName, { type: 'audio/webm' });
          const result = await uploadAssetFile(voiceFile, voiceFileName, 'audio/webm', 'audio');
          if (result && selectedObject) {
            updateObjectContent(selectedObject.id, {
              audioAssetId: result.assetId,
              audioUrl: result.publicUrl,
              label,
              audioLabel: label,
            });
            useStudioStore.getState().setSaveStatus('unsaved');
          }
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      alert('Microphone access is required to record a voice note.');
    }
  };

  // Stop live voice recording
  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    }
  };

  // Toggle audio test preview in inspector
  const toggleAudioPreview = (url?: string) => {
    if (!url) return;
    if (audioPreviewPlaying) {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      setAudioPreviewPlaying(false);
    } else {
      if (!audioPreviewRef.current || audioPreviewRef.current.src !== url) {
        audioPreviewRef.current = new Audio(url);
        audioPreviewRef.current.onended = () => setAudioPreviewPlaying(false);
      }
      audioPreviewRef.current.play().then(() => setAudioPreviewPlaying(true)).catch(() => {});
    }
  };

  const renderContentEditor = () => {
    switch (selectedObject.type) {
      case 'photo-frame': {
        const content = selectedObject.content as unknown as PhotoFrameContent & {
          assetUrl?: string;
          imageUrl?: string;
          mediaType?: 'image' | 'video';
          audioUrl?: string;
          audioAssetId?: string;
          audioLabel?: string;
        };
        const imageAssets = assets.filter(
          (a) =>
            a.assetType === 'image' ||
            a.assetType === 'video' ||
            a.mimeType?.startsWith('image') ||
            a.mimeType?.startsWith('video')
        );
        const cachedPreview =
          (content.assetId && localAssetPreviewCache.get(content.assetId)) ||
          (content.assetUrl && localAssetPreviewCache.get(content.assetUrl));

        let mediaUrl = cachedPreview || content.assetUrl || content.imageUrl;
        if (
          (mediaUrl?.includes('supabase.co/storage') || !mediaUrl) &&
          content.assetId &&
          content.assetId !== 'placeholder-photo' &&
          experienceId
        ) {
          mediaUrl = `/api/v1/experiences/${experienceId}/assets/${content.assetId}/raw`;
        }

        const isVideo =
          content.mediaType === 'video' ||
          (mediaUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(mediaUrl));

        return (
          <div className="space-y-4">
            {/* Hidden Photo/Video File Input */}
            <input
              type="file"
              ref={photoInputRef}
              onChange={handlePhotoFileUpload}
              accept="image/*,video/*"
              className="hidden"
            />

            {/* Hidden Audio File Input for Photo Frame */}
            <input
              type="file"
              ref={audioInputRef}
              onChange={handleAudioFileUpload}
              accept="audio/*"
              className="hidden"
            />

            {/* Media Upload / Selected Media Preview */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Archival Photo or Video
              </label>

              {/* Upload Status Banners */}
              {isUploadingMedia && (
                <div className="mb-2 p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin flex-shrink-0" />
                  <span>Uploading media to museum archives & database...</span>
                </div>
              )}
              {uploadSuccessMessage && (
                <div className="mb-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{uploadSuccessMessage}</span>
                </div>
              )}
              {uploadErrorMessage && (
                <div className="mb-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{uploadErrorMessage}</span>
                </div>
              )}

              {mediaUrl ? (
                <div className="p-3 bg-white rounded-xl border border-ivory-300 shadow-2xs space-y-2.5">
                  <div className="relative aspect-video rounded-lg bg-neutral-900 overflow-hidden flex items-center justify-center">
                    {isVideo ? (
                      <video
                        src={mediaUrl}
                        controls
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt={content.caption || 'Photo'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const cached =
                            (content.assetId && localAssetPreviewCache.get(content.assetId)) ||
                            (content.assetUrl && localAssetPreviewCache.get(content.assetUrl));
                          if (cached && e.currentTarget.src !== cached) {
                            e.currentTarget.src = cached;
                            return;
                          }
                          if (experienceId && content.assetId && content.assetId !== 'placeholder-photo') {
                            const raw = `/api/v1/experiences/${experienceId}/assets/${content.assetId}/raw`;
                            if (!e.currentTarget.src.includes(raw)) {
                              e.currentTarget.src = raw;
                            }
                          }
                        }}
                      />
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-black/75 text-white flex items-center gap-1 backdrop-blur-xs">
                      {isVideo ? <Film className="w-3 h-3 text-amber-400" /> : <Image className="w-3 h-3 text-terracotta-400" />}
                      {isVideo ? 'Video' : 'Photo'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="text-xs font-semibold text-terracotta-700 hover:text-terracotta-800 flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Change Media
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateObjectContent(selectedObject.id, {
                          assetUrl: '',
                          imageUrl: '',
                          assetId: 'placeholder-photo',
                          mediaType: 'image',
                        })
                      }
                      className="text-xs font-medium text-neutral-500 hover:text-red-600 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full py-5 px-4 border-2 border-dashed border-ivory-300 hover:border-terracotta-500 rounded-xl bg-ivory-100/60 hover:bg-white flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-terracotta-100 group-hover:bg-terracotta-200 text-terracotta-700 flex items-center justify-center transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-800 block">
                      Choose Photo or Video from Device
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      Supports JPG, PNG, WEBP, GIF, MP4, WEBM
                    </span>
                  </div>
                </button>
              )}

              {/* Or Select from Project Library */}
              {imageAssets.length > 0 && (
                <div className="mt-2.5">
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Or select from existing project assets:
                  </label>
                  <select
                    value={content.assetId}
                    onChange={(e) => {
                      const selected = imageAssets.find((a) => a.id === e.target.value);
                      const isSelectedVideo =
                        selected?.assetType === 'video' ||
                        selected?.mimeType?.startsWith('video');
                      const rawUrl = selected ? `/api/v1/experiences/${experienceId}/assets/${selected.id}/raw` : '';
                      const assetUrl = selected?.publicUrl && !selected.publicUrl.includes('supabase.co/storage')
                        ? selected.publicUrl
                        : rawUrl;
                      updateObjectContent(selectedObject.id, {
                        assetId: e.target.value,
                        assetUrl,
                        imageUrl: assetUrl,
                        mediaType: isSelectedVideo ? 'video' : 'image',
                      });
                      useStudioStore.getState().setSaveStatus('unsaved');
                    }}
                    className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                  >
                    <option value="placeholder-photo">Placeholder Archival Cameo</option>
                    {imageAssets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.metadata.originalFilename || asset.id} {asset.assetType === 'video' ? '(Video)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Frame Finish
              </label>
              <div className="flex gap-2 items-center flex-wrap">
                {FRAME_COLOR_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => updateObjectContent(selectedObject.id, { frameColor: p.value })}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border transition-all ${
                      content.frameColor === p.value
                        ? 'border-terracotta-600 bg-white shadow-xs font-semibold'
                        : 'border-ivory-300 bg-ivory-100/50 hover:bg-white text-neutral-600'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{ backgroundColor: p.value }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Aspect Ratio
              </label>
              <select
                value={content.aspectRatio || 1}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { aspectRatio: parseFloat(e.target.value) })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              >
                <option value="1">1:1 (Square)</option>
                <option value="1.333">4:3 (Classic Landscape)</option>
                <option value="1.777">16:9 (Panoramic / Widescreen)</option>
                <option value="0.75">3:4 (Portrait)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Caption Label
              </label>
              <input
                type="text"
                maxLength={120}
                value={content.caption}
                onChange={(e) => updateObjectContent(selectedObject.id, { caption: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-medium"
                placeholder="Title or year (e.g. Summer in Tuscany, 1998)"
              />
            </div>

            {/* Historical / Personal Story with Auto Description Stand Notice */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Historical / Personal Story (Description)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.description}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { description: e.target.value })
                }
                className="w-full text-xs p-2.5 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-serif leading-relaxed"
                placeholder="Write the background story or reflection here..."
              />

              {/* Dynamic Auto Stand Status Indicator */}
              {content.description && content.description.trim().length > 0 ? (
                <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-start gap-2 shadow-2xs animate-fade-in">
                  <Sparkles className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold block text-[12px]">Museum Description Stand Active</span>
                    <span className="text-[11px] text-amber-800">
                      An elegant bronze & brass museum stanchion displaying this narrative is now standing in front of your photograph in the 3D gallery!
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-neutral-500 italic mt-1.5 flex items-center gap-1">
                  <span>💡</span> Adding a description will automatically place an exhibit reading stand in front of this photo in 3D.
                </p>
              )}
            </div>

            {/* Voice Note / Audio Memoir with Auto Antique Music Recorder */}
            <div className="pt-2 border-t border-ivory-200">
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Voice Note / Audio Memoir
              </label>

              {content.audioUrl ? (
                <div className="p-3 bg-amber-50/70 border border-amber-200/90 rounded-xl space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                      <Music className="w-4 h-4 text-amber-700" />
                      {content.audioLabel || 'Voice Note Attached'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateObjectContent(selectedObject.id, {
                          audioUrl: '',
                          audioAssetId: '',
                          audioLabel: '',
                        });
                        useStudioStore.getState().setSaveStatus('unsaved');
                      }}
                      className="text-xs text-neutral-400 hover:text-red-600 transition-colors"
                      title="Remove voice note"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Play / Pause Preview in Inspector */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAudioPreview(content.audioUrl)}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                        audioPreviewPlaying
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/50'
                      }`}
                    >
                      {audioPreviewPlaying ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          Pause Voice Note
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Play Voice Note
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="py-2 px-3 bg-white border border-ivory-300 hover:border-amber-400 rounded-lg text-xs font-medium text-neutral-700"
                    >
                      Replace
                    </button>
                  </div>

                  {/* Dynamic Antique Gramophone Active Notice */}
                  <div className="p-2 bg-white/80 border border-amber-200/80 rounded-lg text-[11px] text-amber-950 flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="font-semibold block">Antique Music Recorder Placed!</span>
                      <span>An antique brass gramophone has appeared on a pedestal beside this photo in 3D. Visitors can click it to play your voice note!</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Record or Upload Controls */}
                  <div className="grid grid-cols-2 gap-2">
                    {/* Live Voice Recording Button */}
                    <button
                      type="button"
                      onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isRecording
                          ? 'bg-red-500 border-red-600 text-white shadow-md animate-pulse'
                          : 'bg-white border-ivory-300 hover:border-terracotta-500 hover:bg-ivory-50 text-neutral-800'
                      }`}
                    >
                      <Mic className={`w-3.5 h-3.5 ${isRecording ? 'text-white' : 'text-red-600'}`} />
                      {isRecording ? `Stop (${recordingSeconds}s)` : 'Record Voice'}
                    </button>

                    {/* Upload Audio File Button */}
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="py-2.5 px-3 rounded-xl border border-ivory-300 hover:border-terracotta-500 hover:bg-ivory-50 bg-white text-xs font-semibold text-neutral-800 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-terracotta-600" />
                      Upload Audio
                    </button>
                  </div>

                  <p className="text-[11px] text-neutral-500 italic flex items-center gap-1">
                    <span>💡</span> Adding a voice note will automatically place an antique music recorder beside this photo frame in the 3D museum.
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'text-plaque': {
        const content = selectedObject.content as unknown as TextPlaqueContent;
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Plaque Material Style
              </label>
              <select
                value={content.style || 'bronze'}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { style: e.target.value as any })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              >
                <option value="bronze">Sculpted Bronze</option>
                <option value="marble">White Carrara Marble</option>
                <option value="wood">Aged English Oak</option>
                <option value="glass">Archival Glass Plaque</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Title / Heading
              </label>
              <input
                type="text"
                maxLength={100}
                value={content.title}
                onChange={(e) => updateObjectContent(selectedObject.id, { title: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Body Text / Inscription
              </label>
              <textarea
                rows={5}
                maxLength={1000}
                value={content.body}
                onChange={(e) => updateObjectContent(selectedObject.id, { body: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-serif"
              />
            </div>
          </div>
        );
      }

      case 'memory-wall': {
        const content = selectedObject.content as unknown as MemoryWallContent;
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Wall Section Title
              </label>
              <input
                type="text"
                value={content.wallTitle || ''}
                onChange={(e) => updateObjectContent(selectedObject.id, { wallTitle: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Montage Layout
              </label>
              <select
                value={content.layout || 'grid-2x2'}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { layout: e.target.value as any })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              >
                <option value="grid-2x2">Quad Mosaic (2x2 Grid)</option>
                <option value="grid-3x2">Gallery Panorama (3x2 Grid)</option>
                <option value="mosaic">Artistic Asymmetric Mosaic</option>
              </select>
            </div>

            <div className="p-3 bg-ivory-100 rounded-lg text-xs text-neutral-600">
              <span className="font-semibold text-neutral-800">
                {content.photoAssetIds?.length || 0} Photos Assigned
              </span>
              <p className="mt-1">
                Use the Asset Manager panel to upload photos and link them to this memory montage.
              </p>
            </div>
          </div>
        );
      }

      case 'audio-player': {
        const content = selectedObject.content as unknown as AudioPlayerContent & {
          audioUrl?: string;
        };
        const audioAssets = assets.filter(
          (a) => a.assetType === 'audio' || a.mimeType?.startsWith('audio')
        );

        return (
          <div className="space-y-4">
            {/* Hidden Audio File Input */}
            <input
              type="file"
              ref={audioInputRef}
              onChange={handleAudioFileUpload}
              accept="audio/*"
              className="hidden"
            />

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Voice Recording / Audio Track Title
              </label>
              <input
                type="text"
                value={content.label || ''}
                onChange={(e) => updateObjectContent(selectedObject.id, { label: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-medium"
                placeholder="e.g. Story of 1968, Grandmother's Voice"
              />
            </div>

            {/* Audio Source Controls: Upload File or Live Record */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Audio Source
              </label>

              {/* Upload Status Banners */}
              {isUploadingMedia && (
                <div className="mb-2 p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin flex-shrink-0" />
                  <span>Uploading audio to museum archives & database...</span>
                </div>
              )}
              {uploadSuccessMessage && (
                <div className="mb-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{uploadSuccessMessage}</span>
                </div>
              )}
              {uploadErrorMessage && (
                <div className="mb-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{uploadErrorMessage}</span>
                </div>
              )}

              {content.audioUrl ? (
                <div className="p-3 bg-white rounded-xl border border-ivory-300 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-terracotta-100 text-terracotta-700 flex items-center justify-center">
                        <Volume2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-neutral-800 block truncate max-w-[180px]">
                          {content.label || 'Attached Audio'}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                          <Check className="w-3 h-3" /> Voice Note Attached
                        </span>
                      </div>
                    </div>

                    {/* Preview Play/Pause Button */}
                    <button
                      type="button"
                      onClick={() => toggleAudioPreview(content.audioUrl)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-terracotta-600 hover:bg-terracotta-700 text-white flex items-center gap-1.5 transition-colors shadow-2xs"
                    >
                      {audioPreviewPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Play
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-ivory-100 text-xs">
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="text-neutral-600 hover:text-neutral-900 font-medium text-[11px]"
                    >
                      Replace File
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateObjectContent(selectedObject.id, {
                          audioUrl: '',
                          audioAssetId: 'placeholder-audio',
                        })
                      }
                      className="text-red-600 hover:text-red-700 font-medium text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {/* Upload File Button */}
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="p-3 border border-ivory-300 hover:border-terracotta-500 rounded-xl bg-ivory-100/60 hover:bg-white flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-terracotta-600" />
                      <span className="text-xs font-semibold text-neutral-800">Upload Audio</span>
                      <span className="text-[10px] text-neutral-500">MP3, WAV, M4A, OGG</span>
                    </button>

                    {/* Record Voice Note Button */}
                    {isRecording ? (
                      <button
                        type="button"
                        onClick={stopVoiceRecording}
                        className="p-3 border-2 border-red-500 rounded-xl bg-red-50 hover:bg-red-100 flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer animate-pulse"
                      >
                        <Square className="w-4 h-4 text-red-600 fill-current" />
                        <span className="text-xs font-bold text-red-700">Stop Recording</span>
                        <span className="text-[10px] text-red-600 font-mono">
                          0:{recordingSeconds.toString().padStart(2, '0')}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void startVoiceRecording()}
                        className="p-3 border border-ivory-300 hover:border-red-400 rounded-xl bg-ivory-100/60 hover:bg-white flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer"
                      >
                        <Mic className="w-4 h-4 text-red-600" />
                        <span className="text-xs font-semibold text-neutral-800">Record Voice</span>
                        <span className="text-[10px] text-neutral-500">Via Microphone</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Or Select from Project Library */}
              {audioAssets.length > 0 && (
                <div className="mt-2.5">
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    Or select from existing project sound assets:
                  </label>
                  <select
                    value={content.audioAssetId || ''}
                    onChange={(e) => {
                      const selected = audioAssets.find((a) => a.id === e.target.value);
                      updateObjectContent(selectedObject.id, {
                        audioAssetId: e.target.value,
                        audioUrl: selected?.publicUrl || selected?.storagePath || '',
                      });
                      useStudioStore.getState().setSaveStatus('unsaved');
                    }}
                    className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                  >
                    <option value="">Select an uploaded audio track...</option>
                    {audioAssets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.metadata.originalFilename || asset.id}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Antique Music Recorder Visual Note */}
            <div className="p-3 bg-ivory-100/80 border border-ivory-200 rounded-xl text-xs text-neutral-700 flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-terracotta-700 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-semibold block text-neutral-900">Antique Music Recorder Station</span>
                <span className="text-[11px] text-neutral-600 leading-relaxed">
                  Represented by a vintage mahogany & brass gramophone recorder in the 3D gallery. Clicking the antique phonograph in 3D will play this voice recording!
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="audio-autoplay"
                checked={Boolean(content.autoPlay)}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { autoPlay: e.target.checked })
                }
                className="rounded border-ivory-300 text-terracotta-600 focus:ring-terracotta-500"
              />
              <label htmlFor="audio-autoplay" className="text-xs font-medium text-neutral-700">
                Play automatically on visitor approach
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Sound Falloff Range (m)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                step="1"
                value={content.attenuationRange || 10}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { attenuationRange: parseFloat(e.target.value) || 10 })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>
          </div>
        );
      }

      case 'welcome-board': {
        const content = selectedObject.content as unknown as WelcomeBoardContent;
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Welcome Title
              </label>
              <input
                type="text"
                value={content.welcomeTitle}
                onChange={(e) => updateObjectContent(selectedObject.id, { welcomeTitle: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Welcome Message
              </label>
              <textarea
                rows={4}
                value={content.welcomeMessage}
                onChange={(e) => updateObjectContent(selectedObject.id, { welcomeMessage: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 font-serif"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Creator Inscription / Signature
              </label>
              <input
                type="text"
                value={content.creatorSignature || ''}
                onChange={(e) => updateObjectContent(selectedObject.id, { creatorSignature: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500 italic"
                placeholder="e.g. Curated with love, Eleanor"
              />
            </div>
          </div>
        );
      }

      case 'decorative-object': {
        const content = selectedObject.content as unknown as DecorativeObjectContent;
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Sculptural Preset Model
              </label>
              <select
                value={content.presetModel}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { presetModel: e.target.value as any })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              >
                <option value="sculpture-bust">Classical Marble Bust</option>
                <option value="classical-pedestal">Fluted Roman Pedestal</option>
                <option value="museum-bench">Gallery Viewing Bench</option>
                <option value="brass-stanchion">Velvet Stanchion Barrier</option>
                <option value="marble-urn">Classical Carved Urn</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Material Finish
              </label>
              <select
                value={content.materialFinish}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { materialFinish: e.target.value as any })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              >
                <option value="marble">Honed White Marble</option>
                <option value="bronze">Patinated Antique Bronze</option>
                <option value="wood">French Walnut Wood</option>
                <option value="plaster">Matte Gallery Plaster</option>
                <option value="gold">Gilded Gold Accent</option>
              </select>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-ivory-50 text-neutral-800">
      {/* Header */}
      <div className="p-4 border-b border-ivory-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-ivory-200/60 rounded-md text-terracotta-700">
            {selectedObject.type === 'photo-frame' && <Image className="w-4 h-4" />}
            {selectedObject.type === 'text-plaque' && <Type className="w-4 h-4" />}
            {selectedObject.type === 'audio-player' && <Volume2 className="w-4 h-4" />}
            {selectedObject.type === 'welcome-board' && <Sparkles className="w-4 h-4" />}
            {selectedObject.type === 'decorative-object' && <Box className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 capitalize">
              {selectedObject.type === 'audio-player'
                ? 'Antique Music Recorder'
                : selectedObject.type.replace('-', ' ')}
            </h2>
            <p className="text-[10px] text-neutral-600 font-mono">{selectedObject.id}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Duplicate Object"
            onClick={() => duplicateObject(selectedObject.id)}
            className="p-1.5 text-neutral-600 hover:text-neutral-900 hover:bg-ivory-200 rounded-md transition-colors"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Object"
            onClick={() => deleteObject(selectedObject.id)}
            className="p-1.5 text-neutral-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Deselect"
            onClick={() => selectObject(null)}
            className="p-1.5 text-neutral-600 hover:text-neutral-900 hover:bg-ivory-200 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Transform Matrix Section */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-3">
            3D Transform
          </h3>

          {/* Position Inputs */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center text-xs text-neutral-600 mb-1 font-medium">
                <span>Position (m)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-red-500 mr-1.5">X</span>
                  <input
                    type="number"
                    step="0.1"
                    value={posX}
                    onChange={(e) => handlePositionChange('x', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-green-600 mr-1.5">Y</span>
                  <input
                    type="number"
                    step="0.1"
                    value={posY}
                    onChange={(e) => handlePositionChange('y', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-blue-500 mr-1.5">Z</span>
                  <input
                    type="number"
                    step="0.1"
                    value={posZ}
                    onChange={(e) => handlePositionChange('z', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Rotation Inputs (Degrees) */}
            <div>
              <div className="flex justify-between items-center text-xs text-neutral-600 mb-1 font-medium">
                <span>Rotation (°)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-red-500 mr-1.5">X</span>
                  <input
                    type="number"
                    step="5"
                    value={rotX}
                    onChange={(e) => handleRotationChange('x', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-green-600 mr-1.5">Y</span>
                  <input
                    type="number"
                    step="5"
                    value={rotY}
                    onChange={(e) => handleRotationChange('y', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-blue-500 mr-1.5">Z</span>
                  <input
                    type="number"
                    step="5"
                    value={rotZ}
                    onChange={(e) => handleRotationChange('z', parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Scale Inputs */}
            <div>
              <div className="flex justify-between items-center text-xs text-neutral-600 mb-1 font-medium">
                <span>Scale</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-neutral-600 mr-1.5">X</span>
                  <input
                    type="number"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={scaleX}
                    onChange={(e) => handleScaleChange('x', parseFloat(e.target.value) || 1)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-neutral-600 mr-1.5">Y</span>
                  <input
                    type="number"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={scaleY}
                    onChange={(e) => handleScaleChange('y', parseFloat(e.target.value) || 1)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
                <div className="flex items-center bg-white border border-ivory-300 rounded-lg px-2 py-1">
                  <span className="text-[10px] font-bold text-neutral-600 mr-1.5">Z</span>
                  <input
                    type="number"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={scaleZ}
                    onChange={(e) => handleScaleChange('z', parseFloat(e.target.value) || 1)}
                    className="w-full text-xs font-mono bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content & Metadata Section */}
        <div className="pt-4 border-t border-ivory-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-3">
            Archival Properties
          </h3>
          {renderContentEditor()}
        </div>
      </div>
    </div>
  );
}
