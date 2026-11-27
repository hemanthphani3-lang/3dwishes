import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Compass, Layers, Plus, RefreshCw, Users, Volume2, VolumeX } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  getButtonClassName,
  Skeleton,
} from '../components/ui';
import { fetchMyExperiences } from '../services/dashboardService';
import { useAuthStore } from '../stores/useAuthStore';

export function DashboardPage() {
  const { user, profile } = useAuthStore();

  const {
    data: experiences,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-experiences', user?.id],
    queryFn: () => fetchMyExperiences(user!.id),
    enabled: Boolean(user?.id),
  });

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-charcoal-900">
              Welcome, {profile?.displayName || 'Curator'}
            </h1>
            <p className="text-sm text-charcoal-600 mt-1">
              Manage your personal 3D environments and explore available templates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/engine-sandbox"
              className={getButtonClassName({ variant: 'secondary' })}
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>3D Engine Sandbox</span>
            </Link>
            <Link to="/templates" className={getButtonClassName()}>
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Browse Templates</span>
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Loading experiences">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-56 w-full" />
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <Alert variant="error" title="Could not load your experiences">
            <p className="mb-3">
              {error instanceof Error ? error.message : 'An unexpected error occurred.'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry
            </Button>
          </Alert>
        )}

        {/* Empty State */}
        {!isLoading && !isError && experiences && experiences.length === 0 && (
          <Card className="p-8 sm:p-12 text-center">
            <div className="max-w-md mx-auto space-y-4">
              <div className="mx-auto h-12 w-12 rounded-xl bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <Compass className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-charcoal-900">
                No experiences created yet
              </h2>
              <p className="text-sm text-charcoal-600 leading-relaxed">
                Your personal archive is ready. Discover our architectural templates to prepare your
                first Memory Museum.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link to="/templates" className={getButtonClassName()}>
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Explore Templates</span>
                </Link>
                <Link to="/profile" className={getButtonClassName({ variant: 'secondary' })}>
                  Customize Avatar
                </Link>
              </div>
            </div>
          </Card>
        )}

        {/* Experiences List */}
        {!isLoading && !isError && experiences && experiences.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {experiences.map((exp) => (
              <Card key={exp.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-1">{exp.title}</CardTitle>
                    <Badge
                      variant={
                        exp.status === 'published'
                          ? 'published'
                          : exp.status === 'archived'
                            ? 'archived'
                            : 'draft'
                      }
                    >
                      {exp.status}
                    </Badge>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {exp.description || 'No description added.'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="flex items-center gap-4 text-xs text-charcoal-500">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Max {exp.maxVisitors} visitors
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {exp.voiceEnabled ? (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {exp.voiceEnabled ? 'Voice enabled' : 'Voice muted'}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="text-xs text-charcoal-500 flex items-center justify-between">
                  <span>Updated {new Date(exp.updatedAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-2">
                    {exp.status === 'published' && (
                      <Link
                        to={`/e/${exp.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className={getButtonClassName({ size: 'sm', variant: 'secondary' })}
                      >
                        Visit
                      </Link>
                    )}
                    <Link
                      to={`/studio/${exp.id}`}
                      className={getButtonClassName({ size: 'sm', variant: 'primary' })}
                    >
                      Open Studio
                    </Link>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
