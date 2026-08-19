import { useQuery } from '@tanstack/react-query';
import { fetchShows, fetchValidationReport } from '../api/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Film, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: showsData, isLoading: showsLoading } = useQuery({
    queryKey: ['shows', { page_size: 5 }],
    queryFn: () => fetchShows({ page_size: 5 }),
  });

  const { data: validationData, isLoading: validationLoading } = useQuery({
    queryKey: ['validation'],
    queryFn: fetchValidationReport,
  });

  const stats = [
    {
      title: "Total Shows",
      value: showsData?.total || 0,
      icon: Film,
    },
    {
      title: "Ready to Publish",
      value: validationData?.is_publishable ? "Yes" : "No",
      icon: CheckCircle,
      variant: validationData?.is_publishable ? "success" : "destructive",
    },
    {
      title: "Blocking Issues",
      value: validationData?.blocking_count || 0,
      icon: AlertCircle,
      variant: (validationData?.blocking_count || 0) > 0 ? "destructive" : "default",
    },
    {
      title: "Warnings",
      value: validationData?.warning_count || 0,
      icon: AlertTriangle,
      variant: (validationData?.warning_count || 0) > 0 ? "warning" : "default",
    }
  ];

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Content Overview</h1>
        <p className="text-muted-foreground mt-2">Peblo TV CMS Dashboard</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.variant === 'destructive' ? 'text-destructive' : stat.variant === 'success' ? 'text-green-600' : stat.variant === 'warning' ? 'text-yellow-500' : 'text-muted-foreground'}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${stat.variant === 'destructive' ? 'text-destructive' : ''}`}>
                {stat.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Content</CardTitle>
            <CardDescription>Recently updated shows</CardDescription>
          </CardHeader>
          <CardContent>
            {showsLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Show</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {showsData?.items.slice(0, 5).map((show) => (
                    <TableRow key={show.id} className="cursor-pointer" onClick={() => navigate(`/shows/${show.id}`)}>
                      <TableCell className="font-medium">{show.title}</TableCell>
                      <TableCell>
                        <Badge variant={show.status === 'published' ? 'success' : 'secondary'}>
                          {show.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDistanceToNow(new Date(show.updated_at), { addSuffix: true })}
                      </TableCell>
                    </TableRow>
                  ))}
                  {showsData?.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        No shows found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Validation Issues</CardTitle>
            <CardDescription>Issues preventing catalogue publication</CardDescription>
          </CardHeader>
          <CardContent>
            {validationLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : (
              <div className="space-y-4">
                {validationData?.issues.slice(0, 5).map((issue, i) => (
                  <div key={i} className="flex items-start justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      {issue.level === 'error' ? (
                        <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{issue.message}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {issue.show_title} {issue.episode_title ? `— ${issue.episode_title}` : ''}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/shows/${issue.show_slug}`)}>
                      Fix
                    </Button>
                  </div>
                ))}
                {validationData?.issues.length === 0 && (
                  <div className="text-sm text-muted-foreground py-4 text-center">
                    No validation issues found.
                  </div>
                )}
                {(validationData?.issues.length || 0) > 5 && (
                  <Button variant="outline" className="w-full text-muted-foreground mt-4" onClick={() => navigate('/validation')}>
                    View all issues
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
