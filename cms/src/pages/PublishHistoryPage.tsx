import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchPublishRuns } from '../api/client';
import { Card, CardContent, CardFooter } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { format } from 'date-fns';

export default function PublishHistoryPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data: runsData, isLoading: runsLoading } = useQuery({
    queryKey: ['publish-runs', page],
    queryFn: () => fetchPublishRuns({ page, page_size: pageSize }),
  });

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Publish History</h1>
        <p className="text-muted-foreground mt-1">View past publication events and versions.</p>
      </div>

      <Card>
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
                  <TableHead className="text-right">Time</TableHead>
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
                    </TableCell>
                    <TableCell className="text-sm">{run.triggered_by}</TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {format(new Date(run.started_at), 'MMM d, HH:mm')}
                    </TableCell>
                  </TableRow>
                ))}
                {runsData?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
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
