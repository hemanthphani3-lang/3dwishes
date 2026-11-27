import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layers, MonitorSmartphone, RefreshCw, Users, Box } from 'lucide-react';
import type { Template } from '@experience-platform/shared-types';
import { AppLayout } from '../components/layout/AppLayout';
import { TemplatePreviewCanvas } from '../features/templates/TemplatePreviewCanvas';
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
  Dialog,
  Skeleton,
} from '../components/ui';
import { fetchPublishedTemplates } from '../services/dashboardService';

export function TemplatesPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  const {
    data: templates,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['published-templates'],
    queryFn: fetchPublishedTemplates,
  });

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal-900">
            Template Discovery
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Platform-managed 3D architectural templates ready for personal curation.
          </p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Loading templates">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-72 w-full" />
            ))}
          </div>
        )}

        {isError && (
          <Alert variant="error" title="Unable to load templates">
            <p className="mb-3">
              {error instanceof Error ? error.message : 'Failed to fetch published templates.'}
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

        {!isLoading && !isError && templates && templates.length === 0 && (
          <Card className="p-8 sm:p-12 text-center">
            <div className="max-w-md mx-auto space-y-3">
              <div className="mx-auto h-12 w-12 rounded-xl bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                No published templates found in database
              </h2>
              <p className="text-sm text-charcoal-600">
                Apply <code className="text-xs bg-ivory-200 px-1.5 py-0.5 rounded">supabase/seed/seed.sql</code> to
                populate the flagship Memory Museum template catalog.
              </p>
            </div>
          </Card>
        )}

        {!isLoading && !isError && templates && templates.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <Card key={template.id} className="flex flex-col justify-between overflow-hidden">
                <div className="h-40 bg-gradient-to-br from-ivory-200 via-ivory-300 to-ivory-200 border-b border-ivory-300 flex items-center justify-center relative">
                  <div className="text-center px-4">
                    <span className="font-serif text-xl font-semibold text-charcoal-800 block">
                      {template.name}
                    </span>
                    <span className="text-xs uppercase tracking-widest text-accent-bronze mt-1 block">
                      {template.visualStyle}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Badge variant="published">v{template.version}</Badge>
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{template.name}</CardTitle>
                    <Badge variant="accent">{template.category}</Badge>
                  </div>
                  <CardDescription>
                    {template.description || 'Architectural 3D template environment.'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-2 space-y-2 text-xs text-charcoal-600">
                  <div className="flex items-center gap-2">
                    <MonitorSmartphone className="h-3.5 w-3.5 text-accent-bronze" aria-hidden="true" />
                    <span>Desktop &amp; Mobile supported</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1">
                      <Box className="h-3.5 w-3.5" aria-hidden="true" />
                      Up to {template.maxObjects} objects
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Up to {template.maxVisitors} visitors
                    </span>
                  </div>
                </CardContent>

                <CardFooter>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => setSelectedTemplate(template)}
                  >
                    Inspect Template Details
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(selectedTemplate)}
        onClose={() => setSelectedTemplate(null)}
        title={selectedTemplate?.name || ''}
        description={`Template slug: ${selectedTemplate?.slug} (Version ${selectedTemplate?.version})`}
        footer={
          <Button variant="secondary" onClick={() => setSelectedTemplate(null)}>
            Close
          </Button>
        }
      >
        {selectedTemplate && (
          <div className="space-y-4 text-sm text-charcoal-700">
            {/* 3D Turntable Preview */}
            <TemplatePreviewCanvas className="w-full h-52 rounded-xl overflow-hidden border border-ivory-300 relative bg-ivory-200" />

            <p className="leading-relaxed">{selectedTemplate.description}</p>
            <div className="bg-ivory-100 border border-ivory-200 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-charcoal-500">Visual Style</span>
                <span className="font-medium text-charcoal-900">{selectedTemplate.visualStyle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Object Limit</span>
                <span className="font-medium text-charcoal-900">{selectedTemplate.maxObjects}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Visitor Capacity</span>
                <span className="font-medium text-charcoal-900">{selectedTemplate.maxVisitors}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Supported Devices</span>
                <span className="font-medium text-charcoal-900">Desktop &amp; Mobile Web</span>
              </div>
            </div>
            <Alert variant="info">
              3D template launching and scene creation activate in Milestones M3–M4.
            </Alert>
          </div>
        )}
      </Dialog>
    </AppLayout>
  );
}
