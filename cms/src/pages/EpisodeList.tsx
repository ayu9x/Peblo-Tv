import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '../components/ui/button';
import { Loader2 } from 'lucide-react';
import { fetchEpisodes } from '../api/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Link } from 'react-router-dom';

export default function EpisodeList() {
  const { 
    data, 
    isLoading, 
    isFetchingNextPage, 
    fetchNextPage, 
    hasNextPage 
  } = useInfiniteQuery({
    queryKey: ['all-episodes'],
    queryFn: ({ pageParam = 1 }) => fetchEpisodes({ page: pageParam, page_size: 50 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      // If the last page returned 50 items, there might be more.
      return lastPage.length === 50 ? allPages.length + 1 : undefined;
    },
  });

  const episodes = data?.pages.flat() || [];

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
                  <Link to={`/shows/${ep.show_id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3">
                    View Show
                  </Link>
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

      {hasNextPage && (
        <div className="flex justify-center mt-4 pb-8">
          <Button 
            variant="outline" 
            onClick={() => fetchNextPage()} 
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading more...</>
            ) : (
              'Show More'
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
