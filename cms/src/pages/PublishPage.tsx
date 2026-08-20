import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { publishCatalogue, fetchValidationReport, fetchShows, publishDryRun } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { AlertTriangle, CheckCircle, UploadCloud, Lock } from 'lucide-react';

export default function PublishPage() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: validationData, isLoading: validationLoading } = useQuery({
    queryKey: ['validation-report'],
    queryFn: fetchValidationReport,
  });

  const { data: showsData } = useQuery({
    queryKey: ['published-shows-preview'],
    queryFn: () => fetchShows({ status: 'published', page_size: 100 }),
  });

  const publishMutation = useMutation({
    mutationFn: publishCatalogue,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publish-runs'] });
      queryClient.invalidateQueries({ queryKey: ['validation-report'] });
      navigate('/publish/history');
    },
  });

  const [dryRunDiff, setDryRunDiff] = useState<string | null>(null);
  const dryRunMutation = useMutation({
    mutationFn: publishDryRun,
    onSuccess: (data) => setDryRunDiff(data.diff),
  });

  if (!isAdmin) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <Lock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold">Admin Access Required</h2>
          <p className="mt-2 text-muted-foreground">Only administrators can publish the catalogue to the viewer application.</p>
        </div>
      </div>
    );
  }

  const isPublishable = validationData?.is_publishable ?? false;

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Publishing</h1>
        <p className="text-muted-foreground mt-1">Publish the content catalogue to the viewer app.</p>
      </div>

      <Card className={isPublishable ? 'border-primary' : 'border-destructive'}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Catalogue Status</CardTitle>
              <CardDescription>
                {isPublishable 
                  ? 'All checks passed. The catalogue is ready to be published.'
                  : 'Cannot publish. There are blocking validation issues.'}
              </CardDescription>
            </div>
            {isPublishable ? (
              <CheckCircle className="h-8 w-8 text-green-500" />
            ) : (
              <AlertTriangle className="h-8 w-8 text-destructive" />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!validationLoading && !isPublishable && (
            <div className="rounded-md bg-destructive/10 p-4 border border-destructive/20 text-sm">
              <div className="flex font-medium text-destructive mb-2">
                <AlertTriangle className="mr-2 h-4 w-4" />
                {validationData?.blocking_count} blocking issues found
              </div>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                {validationData?.issues.filter(i => i.level === 'error').slice(0, 3).map((issue, i) => (
                  <li key={i}>{issue.show_title}: {issue.message}</li>
                ))}
                {(validationData?.blocking_count || 0) > 3 && (
                  <li>...and {(validationData?.blocking_count || 0) - 3} more.</li>
                )}
              </ul>
              <Button variant="outline" className="mt-4 text-destructive" onClick={() => window.location.href='/validation'}>
                Go to Validation Center →
              </Button>
            </div>
          )}
          {isPublishable && (
            <div className="rounded-md bg-green-500/10 p-4 border border-green-500/20 text-sm">
              <div className="flex font-medium text-green-700 dark:text-green-400 mb-2">
                These shows will be included in the live viewer catalogue:
              </div>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground grid grid-cols-1 sm:grid-cols-2">
                {showsData ? (
                  showsData.items.map(show => (
                    <li key={show.id} className="font-semibold text-foreground">
                      {show.title} <span className="font-normal text-xs text-muted-foreground ml-1">({show.section})</span>
                    </li>
                  ))
                ) : (
                  <span className="text-xs italic text-muted-foreground">Fetching live catalogue preview...</span>
                )}
              </ul>
            </div>
          )}
        </CardContent>
        <CardFooter className="bg-muted/50 py-4 border-t flex gap-4">
          <Button 
            variant="outline"
            size="lg"
            disabled={!isPublishable || dryRunMutation.isPending}
            onClick={() => dryRunMutation.mutate()}
          >
            {dryRunMutation.isPending ? 'Computing Diff...' : 'Preview Changes'}
          </Button>
          <Button 
            className="flex-1 sm:flex-none" 
            size="lg"
            disabled={!isPublishable || publishMutation.isPending}
            onClick={() => publishMutation.mutate()}
          >
            {publishMutation.isPending ? (
              <span className="flex items-center">
                <UploadCloud className="mr-2 h-4 w-4 animate-pulse" /> Publishing...
              </span>
            ) : (
              <span className="flex items-center">
                <UploadCloud className="mr-2 h-4 w-4" /> Publish Now
              </span>
            )}
          </Button>
        </CardFooter>
      </Card>

      {dryRunDiff !== null && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Dry Run Diff</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setDryRunDiff(null)}>Close</Button>
            </div>
            <CardDescription>Lines starting with + will be added, lines with - will be removed.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="text-xs font-mono bg-muted p-4 rounded overflow-auto max-h-[500px]">
              {dryRunDiff || 'No changes detected. Catalogue is identical.'}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
