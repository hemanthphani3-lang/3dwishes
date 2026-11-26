import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ResetPasswordSchema } from '@experience-platform/validation';
import { PublicLayout } from '../components/layout/PublicLayout';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../components/ui';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const parsed = ResetPasswordSchema.safeParse({ password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Invalid password');
      return;
    }

    if (!isSupabaseConfigured()) {
      setError('Authentication service is not configured.');
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md" elevated>
          <CardHeader>
            <CardTitle>Set New Password</CardTitle>
            <CardDescription>Choose a strong new password for your account.</CardDescription>
          </CardHeader>
          <CardContent>
            {success ? (
              <Alert variant="success" title="Password updated">
                Your password has been updated. Redirecting you to your dashboard...
              </Alert>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {error && <Alert variant="error">{error}</Alert>}
                <Input
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  helperText="Minimum 8 characters with uppercase, lowercase, and a number."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <Button type="submit" fullWidth isLoading={isSubmitting}>
                  Update Password
                </Button>
                <div className="text-center">
                  <Link to="/login" className="text-xs text-charcoal-600 hover:underline">
                    Return to Sign In
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
