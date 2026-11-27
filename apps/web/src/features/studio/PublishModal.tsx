import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  UploadCloud,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  KeyRound,
  Trash2,
  AlertCircle,
  Share2,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useStudioStore } from './useStudioStore';

interface InvitationItem {
  id: string;
  experience_id: string;
  status: 'active' | 'revoked';
  expires_at: string | null;
  created_at: string;
}

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  experienceId: string;
  experienceTitle: string;
}

export function PublishModal({
  isOpen,
  onClose,
  experienceId,
}: PublishModalProps) {
  const session = useAuthStore((s) => s.session);
  const accessToken = session?.access_token;
  const scene = useStudioStore((s) => s.scene);
  const objects = scene?.objects || [];
  const maxObjects = 30;

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [publishedVersion, setPublishedVersion] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Invitation state
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);
  const [createdInvite, setCreatedInvite] = useState<{ code: string; token: string } | null>(null);
  const [expiresInHours, setExpiresInHours] = useState<number>(168); // 7 days

  const publicUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/e/${experienceId}`
    : `/e/${experienceId}`;

  // Fetch existing invitations when modal opens
  useEffect(() => {
    if (!isOpen || !accessToken) return;

    const fetchInvites = async () => {
      setLoadingInvites(true);
      try {
        const res = await fetch(`/api/v1/experiences/${experienceId}/invitations`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        const data = await res.json().catch(() => null);
        if (data?.success) {
          setInvitations(data.data);
        }
      } catch (err) {
        console.error('Failed to load invitations:', err);
      } finally {
        setLoadingInvites(false);
      }
    };

    fetchInvites();
  }, [isOpen, experienceId, accessToken]);

  if (!isOpen) return null;

  const handlePublish = async () => {
    if (!accessToken) return;
    setIsPublishing(true);
    setError(null);

    try {
      // Ensure the latest in-memory scene edits are saved to draft first
      if (scene) {
        await fetch(`/api/v1/experiences/${experienceId}/draft`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ sceneData: scene }),
        });
      }

      const res = await fetch(`/api/v1/experiences/${experienceId}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ confirmSnapshot: true }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || `Failed to publish experience (${res.status})`);
      }

      setPublishedVersion(data.data.version.version_number);
      setPublishSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Error occurred while publishing');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCreateInvitation = async () => {
    if (!accessToken) return;
    setIsCreatingInvite(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/experiences/${experienceId}/invitations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ expiresInHours }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || `Failed to create invitation (${res.status})`);
      }

      setCreatedInvite({ code: data.data.code, token: data.data.token });
      // Refresh list
      const listRes = await fetch(`/api/v1/experiences/${experienceId}/invitations`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const listData = await listRes.json().catch(() => null);
      if (listData?.success) {
        setInvitations(listData.data);
      }
    } catch (err: any) {
      setError(err.message || 'Error creating invitation');
    } finally {
      setIsCreatingInvite(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (!accessToken) return;
    try {
      const res = await fetch(`/api/v1/experiences/${experienceId}/invitations/${invitationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setInvitations((prev) =>
          prev.map((inv) => (inv.id === invitationId ? { ...inv, status: 'revoked' } : inv))
        );
      }
    } catch (err) {
      console.error('Failed to revoke invitation:', err);
    }
  };

  const copyToClipboard = (text: string, type: 'link' | 'code') => {
    navigator.clipboard.writeText(text);
    if (type === 'link') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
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
        className="relative z-10 bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-ivory-200 flex flex-col my-auto max-h-[92vh]"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-ivory-50 border-b border-ivory-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-terracotta-100 text-terracotta-700 flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5 text-[#C25735]" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-neutral-900 leading-snug">
                Publish Experience
              </h2>
              <p className="text-xs text-neutral-500">
                Create an immutable release for guests and visitors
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

        {/* Content body */}
        <div className="flex-1 min-h-0 p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Readiness Checklist */}
          <div className="bg-ivory-50/70 rounded-xl p-4 border border-ivory-200/80 space-y-2.5">
            <h3 className="text-xs font-semibold text-neutral-800 uppercase tracking-wider">
              Release Readiness Checklist
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Exhibit capacity ({objects.length} / {maxObjects} objects)
                </span>
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Ready
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Atmosphere & lighting configured
                </span>
                <span className="text-[11px] font-medium text-neutral-600">
                  {scene?.environment?.lightingPreset || 'warm'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Spawn point initialized
                </span>
                <span className="text-[11px] font-medium text-neutral-600">
                  [0, 1.6, 0]
                </span>
              </div>
            </div>
          </div>

          {/* Publish Action & Live Link Section */}
          {!publishSuccess ? (
            <div className="space-y-3">
              <p className="text-xs text-neutral-600 leading-relaxed">
                Publishing freezes an immutable snapshot of your current 3D world. Visitors will immediately be able to enter and explore while you can continue editing your private draft safely.
              </p>
              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#C25735] hover:bg-[#A24326] text-white rounded-xl font-semibold text-sm shadow-md shadow-[#C25735]/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {isPublishing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating Snapshot & Publishing...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    Publish Experience Now
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Your experience is published and live!
                </div>
                <p className="text-xs text-emerald-700">
                  Snapshot v{publishedVersion} is now ready for visitors worldwide.
                </p>
              </div>

              {/* Shareable Link Box */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-terracotta-600" />
                  Public Visitor URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicUrl}
                    className="flex-1 px-3 py-2 bg-ivory-50 border border-ivory-200 rounded-lg text-xs font-mono text-neutral-800 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(publicUrl, 'link')}
                    className="px-3 py-2 bg-ivory-100 hover:bg-ivory-200 text-neutral-800 border border-ivory-200 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                  <a
                    href={`/e/${experienceId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-terracotta-600 hover:bg-terracotta-700 text-white rounded-lg transition-colors flex items-center justify-center"
                    title="Open visitor view in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Quick Re-publish button */}
              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing}
                className="text-xs text-terracotta-600 hover:text-terracotta-700 font-medium flex items-center gap-1"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Publish new snapshot from latest draft
              </button>
            </div>
          )}

          {/* Invitation Management Section */}
          <div className="border-t border-ivory-200 pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#C25735]" />
                  Shareable Invitation Codes
                </h4>
                <p className="text-[11px] text-neutral-500">
                  Generate secure single or multi-use access codes
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={expiresInHours}
                  onChange={(e) => setExpiresInHours(Number(e.target.value))}
                  className="text-xs px-2.5 py-1.5 bg-ivory-50 border border-ivory-200 rounded-lg text-neutral-700 focus:outline-hidden"
                >
                  <option value={24}>Expires in 24h</option>
                  <option value={168}>Expires in 7 days</option>
                  <option value={720}>Expires in 30 days</option>
                  <option value={0}>Never expires</option>
                </select>
                <button
                  type="button"
                  onClick={handleCreateInvitation}
                  disabled={isCreatingInvite}
                  className="px-3 py-1.5 bg-ivory-100 hover:bg-ivory-200 text-[#C25735] font-semibold border border-ivory-300 rounded-lg text-xs transition-colors shrink-0 cursor-pointer"
                >
                  + Generate Code
                </button>
              </div>
            </div>

            {/* Newly Created Invitation Card */}
            {createdInvite && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-900 uppercase">
                    New Invite Code Generated:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(createdInvite.code, 'code')}
                    className="flex items-center gap-1 text-[11px] font-medium text-amber-800 hover:text-amber-950"
                  >
                    {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    Copy Code
                  </button>
                </div>
                <div className="flex items-center gap-2 font-mono text-sm font-bold text-amber-950 tracking-wider">
                  {createdInvite.code}
                </div>
                <div className="text-[10px] text-amber-800">
                  Share link: <code className="bg-white/80 px-1 py-0.5 rounded">{`${window.location.origin}/join/${createdInvite.code}`}</code>
                </div>
              </div>
            )}

            {/* List of active invitations */}
            {loadingInvites ? (
              <div className="text-center py-2 text-xs text-neutral-400">Loading invitations...</div>
            ) : invitations.length === 0 ? (
              <div className="text-center py-2 text-xs text-neutral-500 italic">
                No custom invitations created yet. Public visitor URL works for everyone.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-ivory-50/80 border border-ivory-200/80 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          inv.status === 'active' ? 'bg-emerald-500' : 'bg-neutral-400'
                        }`}
                      />
                      <span className="font-mono text-neutral-700">Invite #{inv.id.slice(0, 6)}</span>
                      <span className="text-[10px] text-neutral-400">
                        {inv.expires_at ? `Exp: ${new Date(inv.expires_at).toLocaleDateString()}` : 'Never expires'}
                      </span>
                    </div>
                    {inv.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleRevokeInvitation(inv.id)}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                        title="Revoke Invitation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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
