import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LoginUserSchema } from '@experience-platform/validation';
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

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const returnTo = searchParams.get('returnTo');
  const safeRedirect = returnTo && returnTo.startsWith('/') ? returnTo : '/dashboard';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setNeedsVerification(false);
    setResendSuccess(false);

    const parsed = LoginUserSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError('Authentication service is not configured in this environment.');
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setNeedsVerification(true);
          setFormError('Please verify your email address before signing in.');
        } else {
          setFormError(error.message);
        }
        return;
      }

      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email || !isSupabaseConfigured()) return;
    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setFormError(error.message);
      } else {
        setResendSuccess(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md" elevated>
          <CardHeader>
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>
              Sign in to manage your personal experiences or enter an invited museum.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {formError && (
                <Alert variant="error" title="Sign in failed">
                  <p>{formError}</p>
                  {needsVerification && (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="mt-2 underline font-medium text-xs"
                    >
                      Resend verification email
                    </button>
                  )}
                </Alert>
              )}

              {resendSuccess && (
                <Alert variant="success">
                  Verification link sent to {email}. Check your inbox.
                </Alert>
              )}

              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />

              <div className="space-y-1">
                <Input
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                  required
                />
                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-accent-bronze hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button type="submit" fullWidth isLoading={isSubmitting}>
                Sign In
              </Button>
            </form>

            <p className="text-center text-sm text-charcoal-600 mt-6">
              New to Memory Museum?{' '}
              <Link to="/register" className="font-medium text-accent-bronze hover:underline">
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
