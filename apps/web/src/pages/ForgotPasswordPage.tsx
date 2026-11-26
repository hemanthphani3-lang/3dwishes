import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ForgotPasswordSchema } from '@experience-platform/validation';
import { PublicLayout } from '../components/layout/PublicLayout';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  getButtonClassName,
  Input,
} from '../components/ui';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldError(undefined);
    setFormError(null);

    const parsed = ForgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.errors[0]?.message);
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError('Authentication service is not configured in this environment.');
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setFormError(error.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send recovery email');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md" elevated>
          <CardHeader>
            <CardTitle>Recover Password</CardTitle>
            <CardDescription>
              Enter the email linked to your account to receive a password reset link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sent ? (
              <div className="space-y-4">
                <Alert variant="success" title="Check your inbox">
                  If an account exists for <strong>{email}</strong>, we have dispatched a password
                  reset link.
                </Alert>
                <Link
                  to="/login"
                  className={getButtonClassName({ variant: 'secondary', fullWidth: true })}
                >
                  Return to Sign In
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {formError && <Alert variant="error">{formError}</Alert>}
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldError}
                  required
                />
                <Button type="submit" fullWidth isLoading={isSubmitting}>
                  Send Recovery Link
                </Button>
                <div className="text-center">
                  <Link to="/login" className="text-xs font-medium text-charcoal-600 hover:underline">
                    Back to Sign In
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
