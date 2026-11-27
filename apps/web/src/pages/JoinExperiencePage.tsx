import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KeyRound, ArrowRight, AlertCircle } from 'lucide-react';

export function JoinExperiencePage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(routeCode || '');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleValidate = async (codeToValidate: string) => {
    const trimmed = codeToValidate.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter an invitation code');
      return;
    }

    setIsValidating(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/invitations/validate?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || `Invalid or expired invitation code (${res.status})`);
      }

      // Valid invitation! Redirect to the experience
      navigate(`/e/${data.data.experienceId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to validate invitation code');
    } finally {
      setIsValidating(false);
    }
  };

  // If code was passed in URL params, validate automatically on mount
  useEffect(() => {
    if (routeCode) {
      handleValidate(routeCode);
    }
  }, [routeCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleValidate(inputCode);
  };

  return (
    <div className="min-h-screen bg-ivory-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-ivory-200 shadow-xl space-y-6">
        {/* Header Icon & Title */}
        <div className="space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-terracotta-100 text-terracotta-700 flex items-center justify-center mx-auto shadow-xs">
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-neutral-900 tracking-tight">
            Enter Museum Invitation
          </h1>
          <p className="text-xs text-neutral-500 font-serif">
            Enter the private access code or link provided by your museum curator
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 text-left animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Code Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1 text-left">
            <label className="text-xs font-semibold text-neutral-700">
              Invitation Code
            </label>
            <input
              type="text"
              placeholder="e.g. MUSE-7K9P2Q"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              disabled={isValidating}
              maxLength={20}
              className="w-full px-4 py-3 rounded-xl border border-ivory-300 font-mono text-center text-lg tracking-widest text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-terracotta-500 uppercase transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isValidating || !inputCode.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-terracotta-600 hover:bg-terracotta-700 text-white rounded-xl font-semibold text-sm shadow-md shadow-terracotta-600/20 transition-all disabled:opacity-50"
          >
            {isValidating ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Verifying Access...
              </>
            ) : (
              <>
                <span>Enter Experience</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Return to home link */}
        <div className="pt-2 border-t border-ivory-100 text-xs text-neutral-500">
          Curator or creator?{' '}
          <Link to="/login" className="text-terracotta-700 font-semibold hover:underline">
            Sign in to your account
          </Link>
        </div>
      </div>
    </div>
  );
}
