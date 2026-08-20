import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchValidationReport } from '../api/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { CheckCircle, AlertTriangle, AlertCircle, RefreshCw } from 'lucide-react';

export default function ValidationCenter() {
  const navigate = useNavigate();
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['validation-report'],
    queryFn: fetchValidationReport,
  });

  return (
    <div className="p-8 space-y-6 flex flex-col h-full max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Validation Center</h1>
          <p className="text-muted-foreground mt-1">Review issues preventing catalogue publication.</p>
        </div>
        <Button onClick={() => refetch()} disabled={isRefetching} variant="outline">
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className={data?.is_publishable ? 'border-green-500 bg-green-50/50 dark:bg-green-950/20' : 'border-destructive bg-destructive/5 dark:bg-destructive/10'}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Publish Status</CardTitle>
            {data?.is_publishable ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data?.is_publishable ? 'Ready' : 'Blocked'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {data?.is_publishable 
                ? 'Catalogue can be published immediately.' 
                : 'Resolve blocking errors to enable publishing.'}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors (Blocking)</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {data?.blocking_count || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings (Non-blocking)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">
              {data?.warning_count || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <CardTitle>Issue Details</CardTitle>
          <CardDescription>All identified validation issues across the content library.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Running validation checks...</div>
          ) : data?.issues.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-semibold">No issues found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                The catalogue is completely valid. Outstanding job!
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Severity</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.issues.map((issue, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      {issue.level === 'error' ? (
                        <Badge variant="destructive" className="flex w-fit items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> Error
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="flex w-fit items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Warning
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{issue.show_title}</div>
                      {issue.episode_title && (
                        <div className="text-sm text-muted-foreground">↳ {issue.episode_title}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{issue.message}</div>
                      {issue.suggestion && (
                        <div className="text-xs text-muted-foreground mt-1">Hint: {issue.suggestion}</div>
                      )}
                    </TableCell>
                                        <TableCell>
                      <Button variant="outline" size="sm" onClick={() => {
                        let targetUrl = `/shows/${issue.show_id}`;
                        if (issue.episode_id) {
                          targetUrl += '?tab=episodes';
                        } else if (issue.message.toLowerCase().includes('artwork')) {
                          targetUrl += '?tab=artwork';
                        } else {
                          targetUrl += '?tab=overview';
                        }
                        navigate(targetUrl);
                      }}>
                        Resolve
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
