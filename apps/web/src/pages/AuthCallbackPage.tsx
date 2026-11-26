import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Alert, Card, CardContent, getButtonClassName, Spinner } from '../components/ui';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      if (!isSupabaseConfigured()) {
        if (active) setError('Authentication service is not configured.');
        return;
      }

      const supabase = getSupabaseClient();
      const errorDesc = searchParams.get('error_description');
      if (errorDesc) {
        if (active) setError(errorDesc);
        return;
      }

      const code = searchParams.get('code');
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          if (active) setError(exchangeError.message);
          return;
        }
      }

      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        if (active) setError(sessionError.message);
        return;
      }

      if (active) {
        if (data.session) {
          const type = searchParams.get('type');
          navigate(type === 'recovery' ? '/reset-password' : '/dashboard', { replace: true });
        } else {
          navigate('/login', { replace: true });
        }
      }
    };

    void completeAuth();
    return () => {
      active = false;
    };
  }, [navigate, searchParams]);

  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 space-y-4">
            {error ? (
              <>
                <Alert variant="error" title="Verification error">
                  {error}
                </Alert>
                <Link
                  to="/login"
                  className={getButtonClassName({ variant: 'secondary', fullWidth: true })}
                >
                  Return to Sign In
                </Link>
              </>
            ) : (
              <Spinner label="Completing email verification..." />
            )}
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
