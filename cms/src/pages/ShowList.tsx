import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fetchShows, type PaginatedShows } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Plus, Search, Filter } from 'lucide-react';

const SECTIONS = ['', 'featured', 'series', 'minisodes', 'songs'];
const STATUSES = ['', 'draft', 'published'];
const LANGUAGES = ['', 'en', 'hi'];

export default function ShowList() {
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const [search, setSearch] = useState('');
  const [section, setSection] = useState('');
  const [status, setStatus] = useState('');
  const [language, setLanguage] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data, isLoading, isError, error } = useQuery<PaginatedShows>({
    queryKey: ['shows', search, section, status, language, page],
    queryFn: () =>
      fetchShows({
        q: search || undefined,
        section: section || undefined,
        status: status || undefined,
        language: language || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: isEditor,
  });

  if (!isEditor) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">Permission Denied</h2>
          <p className="mt-2 text-muted-foreground">You need editor or admin permissions to view shows.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 flex flex-col h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shows</h1>
          <p className="text-muted-foreground mt-1">Manage your catalogue of shows.</p>
        </div>
        <Button onClick={() => navigate('/shows/new')}>
          <Plus className="mr-2 h-4 w-4" /> New Show
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by title..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 w-full"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-muted-foreground hidden sm:block" />
            <Select
              value={section}
              onChange={(e) => {
                setSection(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-[140px]"
            >
              <option value="">All Sections</option>
              {SECTIONS.filter(Boolean).map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-[140px]"
            >
              <option value="">All Statuses</option>
              {STATUSES.filter(Boolean).map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
            <Select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-[140px]"
            >
              <option value="">All Languages</option>
              {LANGUAGES.filter(Boolean).map((l) => (
                <option key={l} value={l}>
                  {l === 'en' ? 'English' : 'Hindi'}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border flex-1 bg-card overflow-hidden flex flex-col">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading shows...</div>
        ) : isError ? (
          <div className="p-8 text-center text-destructive">
            Error loading shows: {(error as Error)?.message}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center h-64">
            <h3 className="mt-4 text-lg font-semibold">No shows found</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Try adjusting your filters or search terms.
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Episodes</TableHead>
                  <TableHead>Languages</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((show) => (
                  <TableRow 
                    key={show.id} 
                    className="cursor-pointer"
                    onClick={() => navigate(`/shows/${show.id}`)}
                  >
                    <TableCell>
                      <div className="font-medium">{show.title}</div>
                      <div className="text-xs text-muted-foreground">{show.slug}</div>
                    </TableCell>
                    <TableCell>
                      {show.section ? (
                        <Badge variant="secondary" className="capitalize">{show.section}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={show.status === 'published' ? 'success' : 'outline'} className="capitalize">
                        {show.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{show.episode_count || 0}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {(show.languages || []).map((l) => (
                          <Badge key={l} variant="outline" className="text-xs uppercase">{l}</Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            <div className="flex items-center justify-between border-t p-4 mt-auto">
              <span className="text-sm text-muted-foreground">
                Page {data?.page} of {data?.total_pages} ({data?.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data || page >= data.total_pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

