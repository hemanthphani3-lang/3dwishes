import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { RegisterUserSchema } from '@experience-platform/validation';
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

export function RegisterPage() {
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    displayName?: string;
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = RegisterUserSchema.safeParse({ email, password, displayName });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        displayName: flattened.displayName?.[0],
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
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            display_name: parsed.data.displayName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      if (data.session) {
        navigate('/onboarding', { replace: true });
      } else {
        setVerificationEmailSent(true);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to register account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email || !isSupabaseConfigured()) return;
    setIsSubmitting(true);
    setResendMessage(null);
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
        setResendMessage('A fresh verification link has been sent to your email.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md" elevated>
          {verificationEmailSent ? (
            <CardContent className="p-8 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <MailCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-charcoal-900">
                Verify your email
              </h2>
              <p className="text-sm text-charcoal-600 leading-relaxed">
                We sent a confirmation link to <strong className="text-charcoal-900">{email}</strong>.
                Open the link to activate your account and customize your avatar.
              </p>

              {formError && <Alert variant="error">{formError}</Alert>}
              {resendMessage && <Alert variant="success">{resendMessage}</Alert>}

              <div className="pt-2 space-y-2.5">
                <Button
                  variant="secondary"
                  fullWidth
                  isLoading={isSubmitting}
                  onClick={handleResend}
                >
                  Resend Verification Email
                </Button>
                <Link
                  to="/login"
                  className={getButtonClassName({ variant: 'ghost', fullWidth: true })}
                >
                  Return to Sign In
                </Link>
              </div>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle>Create an Account</CardTitle>
                <CardDescription>
                  Verified accounts are required for creators and visitors alike.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {formError && (
                    <Alert variant="error" title="Registration failed">
                      {formError}
                    </Alert>
                  )}

                  <Input
                    label="Display name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Elena Vance"
                    helperText="Shown above your avatar (2–30 characters)."
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    error={fieldErrors.displayName}
                    required
                  />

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

                  <Input
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    helperText="Minimum 8 characters with uppercase, lowercase, and a number."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldErrors.password}
                    required
                  />

                  <Button type="submit" fullWidth isLoading={isSubmitting}>
                    Create Account
                  </Button>
                </form>

                <p className="text-center text-sm text-charcoal-600 mt-6">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-accent-bronze hover:underline">
                    Sign in
                  </Link>
                </p>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
}
