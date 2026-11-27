import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  History,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useStudioStore } from './useStudioStore';

interface VersionItem {
  id: string;
  version_number: number;
  created_at: string;
  created_by: string;
}

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  experienceId: string;
}

export function VersionHistoryModal({
  isOpen,
  onClose,
  experienceId,
}: VersionHistoryModalProps) {
  const session = useAuthStore((s) => s.session);
  const accessToken = session?.access_token;
  const setScene = useStudioStore((s) => s.setScene);

  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !accessToken) return;

    const fetchVersions = async () => {
      setIsLoading(true);
      setError(null);
      setSuccessMessage(null);
      try {
        const res = await fetch(`/api/v1/experiences/${experienceId}/versions`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        const data = await res.json().catch(() => null);
        if (data?.success) {
          setVersions(data.data);
        } else {
          setError(data?.error?.message || 'Failed to load version history');
        }
      } catch (err: any) {
        setError(err.message || 'Error loading version history');
      } finally {
        setIsLoading(false);
      }
    };

    fetchVersions();
  }, [isOpen, experienceId, accessToken]);

  if (!isOpen) return null;

  const handleRollback = async (versionNumber: number) => {
    if (!accessToken) return;
    if (
      !window.confirm(
        `Are you sure you want to restore Version ${versionNumber}? Your current draft scene will be replaced with this snapshot.`
      )
    ) {
      return;
    }

    setIsRollingBack(versionNumber);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(`/api/v1/experiences/${experienceId}/rollback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ versionNumber }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || `Rollback failed (${res.status})`);
      }

      // Update studio store with the restored draft scene
      if (data.data.draftScene) {
        setScene(data.data.draftScene);
      }

      setSuccessMessage(`Successfully restored draft scene to Version ${versionNumber}!`);
    } catch (err: any) {
      setError(err.message || 'Rollback failed');
    } finally {
      setIsRollingBack(null);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-4 flex items-center justify-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-ivory-200 flex flex-col my-auto max-h-[90vh]"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-ivory-50 border-b border-ivory-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-terracotta-100 text-terracotta-700 flex items-center justify-center shrink-0">
              <History className="w-5 h-5 text-[#C25735]" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-neutral-900 leading-snug">
                Version History
              </h2>
              <p className="text-xs text-neutral-500">
                Inspect and roll back to previous releases
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-ivory-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 min-h-0 p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-8 text-neutral-400 text-xs flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-terracotta-600 border-t-transparent rounded-full animate-spin" />
              Loading published releases...
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs italic">
              No published snapshots yet. Publish your first version from the studio!
            </div>
          ) : (
            <div className="space-y-2.5">
              {versions.map((ver, idx) => (
                <div
                  key={ver.id}
                  className="p-3.5 rounded-xl border border-ivory-200 bg-ivory-50/70 hover:bg-ivory-100/70 transition-colors flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold font-serif text-neutral-900">
                        Release Version {ver.version_number}
                      </span>
                      {idx === 0 && (
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.2 rounded-full bg-terracotta-100 text-terracotta-700 border border-terracotta-200">
                          Latest
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {new Date(ver.created_at).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRollback(ver.version_number)}
                    disabled={isRollingBack === ver.version_number}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-ivory-100 text-neutral-800 border border-ivory-300 rounded-lg text-xs font-medium transition-colors shadow-2xs disabled:opacity-50"
                    title="Restore this version into current working draft"
                  >
                    {isRollingBack === ver.version_number ? (
                      <span className="w-3.5 h-3.5 border-2 border-terracotta-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5 text-terracotta-600" />
                    )}
                    <span>Rollback</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3 bg-ivory-50 border-t border-ivory-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 hover:bg-ivory-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
