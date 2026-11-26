import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Card, CardContent, getButtonClassName } from '../components/ui';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-accent-bronze">
              404 — Page Not Found
            </span>
            <h1 className="font-serif text-3xl font-bold text-charcoal-900">
              Room not found
            </h1>
            <p className="text-sm text-charcoal-600">
              The gallery or route you requested does not exist or has moved.
            </p>
            <div className="pt-2">
              <Link to="/" className={getButtonClassName()}>
                Return Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
