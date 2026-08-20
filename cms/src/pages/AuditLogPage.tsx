import { useQuery } from '@tanstack/react-query';
import { fetchAuditLogs, type AuditLog } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { format } from 'date-fns';

export default function AuditLogPage() {
  const { isAdmin } = useAuth();

  const { data: logs, isLoading, error } = useQuery<AuditLog[]>({
    queryKey: ['auditLogs'],
    queryFn: () => fetchAuditLogs(100),
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <div className="flex h-full items-center justify-center text-center">
        <div>
          <h2 className="text-2xl font-semibold">Permission Denied</h2>
          <p className="mt-2 text-muted-foreground">You need admin permissions to view audit logs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-muted/20">
      <div className="sticky top-0 z-10 border-b bg-background px-8 py-4">
        <h1 className="text-xl font-semibold">Audit Logs</h1>
        <p className="text-sm text-muted-foreground">Track granular changes made by editors across the catalogue.</p>
      </div>

      <div className="p-8 flex-1 overflow-y-auto">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Showing the last 100 changes.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading logs...</div>
            ) : error ? (
              <div className="p-8 text-center text-destructive">Failed to load audit logs.</div>
            ) : !logs || logs.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No audit logs found.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Changes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(log.changed_at), "MMM d, HH:mm:ss")}
                      </TableCell>
                      <TableCell className="font-medium capitalize">{log.changed_by}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            log.action === 'CREATE' ? 'success' : 
                            log.action === 'DELETE' ? 'destructive' : 
                            'secondary'
                          }
                        >
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize whitespace-nowrap">
                        {log.entity_type} #{log.entity_id}
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs md:max-w-md overflow-auto max-h-32 text-xs font-mono bg-muted p-2 rounded">
                          {log.changes ? JSON.stringify(log.changes, null, 2) : "None"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
