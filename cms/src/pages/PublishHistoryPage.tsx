import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchPublishRuns, rollbackCatalogue, publishCatalogue } from '../api/client';
import { Card, CardContent, CardFooter } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { RotateCcw, RefreshCw } from 'lucide-react';

export default function PublishHistoryPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const { data: runsData, isLoading: runsLoading } = useQuery({
    queryKey: ['publish-runs', page],
    queryFn: () => fetchPublishRuns({ page, page_size: pageSize }),
  });

  const rollbackMutation = useMutation({
    mutationFn: rollbackCatalogue,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publish-runs'] });
      alert("Catalogue successfully rolled back!");
    },
    onError: (err: any) => {
      alert(`Rollback failed: ${err?.response?.data?.detail || err.message}`);
    }
  });

  const handleRollback = (runId: number) => {
    if (confirm("Are you sure you want to rollback the live viewer catalogue to this version?")) {
      rollbackMutation.mutate(runId);
    }
  };

  const publishMutation = useMutation({
    mutationFn: publishCatalogue,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publish-runs'] });
      alert("Catalogue successfully published!");
    },
    onError: (err: any) => {
      alert(`Publish failed: ${err?.response?.data?.detail || err.message}`);
    }
  });

  const handlePushAgain = () => {
    publishMutation.mutate();
  };

  return (
    <div className="p-8 space-y-6 flex flex-col h-full max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Publish History</h1>
          <p className="text-muted-foreground mt-1">View past publication events and versions.</p>
        </div>
        
        {isAdmin && (
          <div className="flex gap-3">
            <Button 
              variant="secondary" 
              onClick={handlePushAgain}
              disabled={publishMutation.isPending}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${publishMutation.isPending ? 'animate-spin' : ''}`} /> 
              {publishMutation.isPending ? 'Pushing...' : 'Push Again'}
            </Button>
            <Button 
              onClick={handlePushAgain}
              disabled={publishMutation.isPending}
            >
              Rollout New Version
            </Button>
          </div>
        )}
      </div>

      <Card className="flex-1 flex flex-col">
        <CardContent className="pt-6">
          {runsLoading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Loading history...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Triggered By</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runsData?.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell>
                      <Badge variant={run.status === 'success' ? 'success' : run.status === 'failed' ? 'destructive' : 'secondary'}>
                        {run.status}
                      </Badge>
                    </TableCell>
                    <TableCell>v{run.catalogue_version || '-'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {run.show_count ? `${run.show_count} shows` : '-'}
                      {run.error_message ? <div className="text-xs text-destructive mt-1 max-w-[200px] truncate" title={run.error_message}>{run.error_message}</div> : null}
                    </TableCell>
                    <TableCell className="text-sm">{run.triggered_by}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(run.started_at), 'MMM d, HH:mm')}
                    </TableCell>
                    <TableCell className="text-right flex items-center justify-end gap-2">
                      {run.status === 'success' && isAdmin && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleRollback(run.id)}
                          disabled={rollbackMutation.isPending}
                        >
                          <RotateCcw className="h-4 w-4 mr-1" /> Rollback
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {runsData?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                      No publish history found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter className="flex items-center justify-between border-t p-4">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || runsLoading}
          >
            Previous
          </Button>
          <div className="text-sm text-muted-foreground">
            Page {page}
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => p + 1)}
            disabled={!runsData || runsData.length < pageSize || runsLoading}
          >
            Next
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
