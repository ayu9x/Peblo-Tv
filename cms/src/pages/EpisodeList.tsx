import { useQuery } from '@tanstack/react-query';
import { fetchEpisodes, type Episode } from '../api/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

export default function EpisodeList() {
  const { data: episodes, isLoading } = useQuery<Episode[]>({
    queryKey: ['all-episodes'],
    queryFn: () => fetchEpisodes(), // if fetchEpisodes takes no args, wait, does it?
  });

  if (isLoading) {
    return <div className="p-8">Loading episodes...</div>;
  }

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto h-full flex flex-col">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">All Episodes</h1>
        <p className="text-muted-foreground mt-1">Manage all episodes across the platform.</p>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Ep #</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {episodes?.map((ep) => (
              <TableRow key={ep.id}>
                <TableCell className="font-medium">{ep.episode_title}</TableCell>
                <TableCell>{ep.episode_number}</TableCell>
                <TableCell className="uppercase text-xs font-semibold">{ep.language}</TableCell>
                <TableCell>
                  <Badge variant={ep.status === 'published' ? 'success' : 'secondary'}>
                    {ep.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/shows/${ep.show_id}`}>View Show</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {episodes?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No episodes found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
