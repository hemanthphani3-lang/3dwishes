import { useState, useEffect } from 'react';
import * as THREE from 'three';
import { Trash2, Copy, X, Sliders, Image, Type, Volume2, Sparkles, Box } from 'lucide-react';
import type {
  PhotoFrameContent,
  TextPlaqueContent,
  AudioPlayerContent,
  WelcomeBoardContent,
  DecorativeObjectContent,
  MemoryWallContent,
} from '@experience-platform/scene-schema';
import { useStudioStore } from './useStudioStore';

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

  const renderContentEditor = () => {
    switch (selectedObject.type) {
      case 'photo-frame': {
        const content = selectedObject.content as unknown as PhotoFrameContent;
        const imageAssets = assets.filter((a) => a.assetType === 'image');

        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Archival Photo Asset
              </label>
              {imageAssets.length > 0 ? (
                <select
                  value={content.assetId}
                  onChange={(e) => updateObjectContent(selectedObject.id, { assetId: e.target.value })}
                  className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                >
                  <option value="placeholder-photo">Placeholder Archival Cameo</option>
                  {imageAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.metadata.originalFilename || asset.id}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Asset ID or image URL"
                  value={content.assetId}
                  onChange={(e) => updateObjectContent(selectedObject.id, { assetId: e.target.value })}
                  className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                />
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
                <option value="1.777">16:9 (Panoramic)</option>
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
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                placeholder="Title or year (e.g. Summer in Tuscany, 1998)"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Historical / Personal Story
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.description}
                onChange={(e) =>
                  updateObjectContent(selectedObject.id, { description: e.target.value })
                }
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                placeholder="Walkers will read this narrative when inspecting the photograph..."
              />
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
        const content = selectedObject.content as unknown as AudioPlayerContent;
        const audioAssets = assets.filter((a) => a.assetType === 'audio');

        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Speaker Label
              </label>
              <input
                type="text"
                value={content.label || ''}
                onChange={(e) => updateObjectContent(selectedObject.id, { label: e.target.value })}
                className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Sound Track Asset
              </label>
              {audioAssets.length > 0 ? (
                <select
                  value={content.audioAssetId || ''}
                  onChange={(e) =>
                    updateObjectContent(selectedObject.id, { audioAssetId: e.target.value })
                  }
                  className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                >
                  <option value="">Select an uploaded audio track...</option>
                  {audioAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.metadata.originalFilename || asset.id}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Audio Asset ID or sound URL"
                  value={content.audioAssetId || ''}
                  onChange={(e) =>
                    updateObjectContent(selectedObject.id, { audioAssetId: e.target.value })
                  }
                  className="w-full text-xs p-2 bg-white border border-ivory-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-terracotta-500"
                />
              )}
            </div>

            <div className="flex items-center gap-2">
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
                Play automatically on approach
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
              {selectedObject.type.replace('-', ' ')}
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
