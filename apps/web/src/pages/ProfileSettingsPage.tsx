import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { DEFAULT_AVATAR_CONFIG } from '@experience-platform/validation';
import { AppLayout } from '../components/layout/AppLayout';
import { AvatarPresetEditor } from '../components/profile/AvatarPresetEditor';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  Input,
} from '../components/ui';
import { requestAccountDeletion, upsertUserProfile } from '../services/profileService';
import { useAuthStore } from '../stores/useAuthStore';

export function ProfileSettingsPage() {
  const { user, session, profile, setProfile, signOut } = useAuthStore();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    profile?.avatarConfig ?? DEFAULT_AVATAR_CONFIG
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setSaveError(null);
    setSaveSuccess(false);
    setIsSaving(true);

    try {
      const updated = await upsertUserProfile(user.id, {
        displayName,
        avatarConfig,
      });
      setProfile(updated);
      setSaveSuccess(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!session?.access_token) return;
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm.');
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);
    try {
      await requestAccountDeletion(session.access_token);
      await signOut();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Account deletion failed');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal-900">
            Profile &amp; Account Settings
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Signed in as <strong className="text-charcoal-900">{user?.email}</strong>
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Public Identity &amp; Preset Avatar</CardTitle>
            <CardDescription>
              Updates persist across all experiences you create or visit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              {saveError && <Alert variant="error">{saveError}</Alert>}
              {saveSuccess && <Alert variant="success">Profile settings saved successfully.</Alert>}

              <div className="max-w-md">
                <Input
                  label="Display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  helperText="Between 2 and 30 characters."
                  required
                />
              </div>

              <AvatarPresetEditor value={avatarConfig} onChange={setAvatarConfig} />

              <div className="flex justify-end pt-4 border-t border-ivory-200">
                <Button type="submit" isLoading={isSaving}>
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Danger Zone: Account Deletion */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-accent-crimson">Delete Account</CardTitle>
            <CardDescription>
              Permanently remove your account, profile, and all created experiences. This action
              cannot be undone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="danger"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteError(null);
                setDeleteDialogOpen(true);
              }}
            >
              Delete My Account
            </Button>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Confirm Account Deletion"
        description="All experiences, assets, and profile data linked to your account will be permanently deleted."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isDeleting}
              disabled={deleteConfirmText !== 'DELETE'}
              onClick={() => void handleDeleteAccount()}
            >
              Permanently Delete
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {deleteError && <Alert variant="error">{deleteError}</Alert>}
          <Input
            label="Type DELETE to confirm"
            placeholder="DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
          />
        </div>
      </Dialog>
    </AppLayout>
  );
}
