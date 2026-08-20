import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useForm } from 'react-hook-form';

import { fetchShow, updateShow, createShow, deleteShow, deleteEpisode, type Show } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ArtworkUploadCard } from '../components/artwork/ArtworkUploadCard';
import { EpisodeEditor } from '../components/episodes/EpisodeEditor';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { ArrowLeft, Save, Trash2, CheckCircle2 } from 'lucide-react';

const SECTIONS = ['featured', 'series', 'minisodes', 'songs'];
const ALL_CATEGORIES = [
  'adventure', 'folk', 'friendship', 'india', 'language', 'learning',
  'maths', 'music', 'nature', 'reading', 'science', 'singalong',
  'stories', 'travel', 'values'
];

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ARTWORK_SLOTS = [
  { type: 'poster', label: 'Poster', ratio: '2:3', dimensions: '600×900px', maxKb: 200 },
  { type: 'banner', label: 'Banner', ratio: '16:9', dimensions: '1280×720px', maxKb: 200 },
  { type: 'thumbnail', label: 'Thumbnail', ratio: '16:9', dimensions: '640×360px', maxKb: 200 },
];

const showSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  synopsis: z.string().optional().nullable(),
  section: z.string().optional().nullable(),
  categories: z.array(z.string()),
  status: z.enum(['draft', 'published']),
});

type ShowFormValues = z.infer<typeof showSchema>;

export default function ShowEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const queryClient = useQueryClient();
  const { isEditor } = useAuth();
  const isNew = id === 'new';

  if (!isNew && isNaN(Number(id))) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-center">
        <div>
          <h2 className="text-2xl font-semibold text-destructive">Invalid Show ID</h2>
          <p className="mt-2 text-muted-foreground">The URL must contain a valid numeric show ID.</p>
          <Button className="mt-4" onClick={() => navigate('/shows')}>Return to Shows</Button>
        </div>
      </div>
    );
  }

  const [episodeEditorOpen, setEpisodeEditorOpen] = useState(false);
  const [selectedEpisode, setSelectedEpisode] = useState<any>(undefined);

  const { data: show, isLoading } = useQuery<Show>({
    queryKey: ['show', id],
    queryFn: () => fetchShow(Number(id)),
    enabled: !isNew && isEditor,
  });

  const form = useForm<ShowFormValues>({
    resolver: zodResolver(showSchema),
    defaultValues: {
      title: '',
      slug: '',
      synopsis: '',
      section: '',
      categories: [],
      status: 'draft',
    },
  });

  useEffect(() => {
    if (show) {
      form.reset({
        title: show.title,
        slug: show.slug,
        synopsis: show.synopsis || '',
        section: show.section || '',
        categories: show.categories || [],
        status: show.status as 'draft' | 'published',
      });
    }
  }, [show, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: ShowFormValues) => {
      const payload = {
        ...data,
        section: data.section || null,
      };
      if (isNew) {
        return createShow(payload);
      }
      return updateShow(Number(id), payload);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shows'] });
      queryClient.invalidateQueries({ queryKey: ['show', id] });
      
      if (isNew) {
        navigate(`/shows/${data.id}`, { replace: true });
      }
    },
    onError: (err: any) => {
      alert(`Failed to save show: ${err?.response?.data?.detail || err.message}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteShow(Number(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shows'] });
      navigate('/shows');
    },
    onError: (err: any) => {
      alert(`Failed to delete show: ${err?.response?.data?.detail || err.message}`);
    }
  });

  const onSubmit = (data: ShowFormValues) => {
    saveMutation.mutate(data);
  };

  const getArtworkUrl = (type: string): string | null => {
    if (!show?.artworks) return null;
    const art = show.artworks.find(
      (a) => a.artwork_type === type && !a.episode_id
    );
    if (!art) return null;
    return `${API_BASE}/storage/${art.storage_path}`;
  };

  if (!isEditor) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-center">
        <div>
          <h2 className="text-2xl font-semibold">Permission Denied</h2>
          <p className="mt-2 text-muted-foreground">You need editor permissions to edit shows.</p>
        </div>
      </div>
    );
  }

  if (isLoading && !isNew) {
    return <div className="p-8 text-center text-muted-foreground">Loading workspace...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-muted/20">
      {/* Workspace Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background px-8 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/shows')} className="-ml-2">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold leading-tight">
              {isNew ? 'New Show' : show?.title}
            </h1>
            {!isNew && (
              <p className="text-xs text-muted-foreground">ID: {show?.id} • Slug: {show?.slug}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {saveMutation.isSuccess && (
            <span className="flex items-center text-sm text-green-600 mr-2">
              <CheckCircle2 className="mr-1 h-4 w-4" /> Saved
            </span>
          )}
          {!isNew && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                // Removed native confirm() as it gets blocked in preview iframes
                deleteMutation.mutate();
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </Button>
          )}
          <Button
            size="sm"
            onClick={form.handleSubmit(onSubmit, () => {
              // Switch back to overview tab if validation fails
              const tabsList = document.querySelector('[role="tablist"]');
              if (tabsList) {
                const overviewTab = tabsList.querySelector('[value="overview"]') as HTMLElement;
                if (overviewTab) overviewTab.click();
              }
            })}
            disabled={saveMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" />
            {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="p-8 flex-1 overflow-y-auto">
        <Tabs defaultValue={activeTab} value={activeTab} onValueChange={(v) => setSearchParams({ tab: v })} className="max-w-5xl mx-auto">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="artwork" disabled={isNew}>Artwork</TabsTrigger>
            <TabsTrigger value="episodes" disabled={isNew}>Seasons & Episodes</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Configure the core details of this show.</CardDescription>
              </CardHeader>
              <CardContent>
                <form id="show-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
                      <Input id="title" {...form.register('title')} placeholder="Show Title" />
                      {form.formState.errors.title && (
                        <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="slug">Slug <span className="text-destructive">*</span></Label>
                      <Input id="slug" {...form.register('slug')} placeholder="show-title" />
                      {form.formState.errors.slug && (
                        <p className="text-sm text-destructive">{form.formState.errors.slug.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="synopsis">Synopsis</Label>
                    <Textarea 
                      id="synopsis" 
                      {...form.register('synopsis')} 
                      placeholder="Brief description of the show..."
                      className="h-24"
                    />
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="section">Section</Label>
                      <Select id="section" {...form.register('section')}>
                        <option value="">None (Cannot be published)</option>
                        {SECTIONS.filter(Boolean).map(s => (
                          <option key={s} value={s} className="capitalize">{s}</option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="status">Publish Status</Label>
                      <Select id="status" {...form.register('status')}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-base">Categories</Label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ALL_CATEGORIES.map(cat => (
                        <label
                          key={cat}
                          className="relative flex cursor-pointer items-center justify-center rounded-full border border-border bg-background px-4 py-1.5 text-sm font-medium text-muted-foreground transition-all hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary"
                        >
                          <input
                            type="checkbox"
                            value={cat}
                            {...form.register('categories')}
                            className="peer sr-only"
                          />
                          <span className="capitalize">{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="artwork">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium">Artwork Assets</h3>
                <p className="text-sm text-muted-foreground">Upload the required artwork for this show. Images are strictly validated client-side and server-side.</p>
              </div>
              
              <div className="grid gap-6 md:grid-cols-3">
                {isNew ? (
                  <div className="col-span-3 p-8 text-center bg-muted/20 border border-dashed rounded-lg">
                    <p className="text-muted-foreground">Please save the basic information for this new show first. Once saved, you will be able to upload artwork.</p>
                  </div>
                ) : (
                  show && ARTWORK_SLOTS.map(slot => (
                    <ArtworkUploadCard
                      key={slot.type}
                      showId={show.id}
                    type={slot.type}
                    label={slot.label}
                    ratio={slot.ratio}
                    dimensions={slot.dimensions}
                    maxKb={slot.maxKb}
                    currentUrl={getArtworkUrl(slot.type)}
                  />
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="episodes">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">Seasons & Episodes</h3>
                  <p className="text-sm text-muted-foreground">Manage the content hierarchy for this show.</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setSelectedEpisode(undefined);
                    setEpisodeEditorOpen(true);
                  }}
                >
                  Add Episode
                </Button>
              </div>

              {isNew ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center h-40 text-center">
                    <p className="text-muted-foreground">Please save the basic information for this new show first. Once saved, you will be able to manage seasons and episodes.</p>
                  </CardContent>
                </Card>
              ) : show?.seasons?.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center h-40 text-center">
                    <p className="text-muted-foreground">No seasons or episodes yet.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {show?.seasons?.map(season => (
                    <Card key={season.id}>
                      <CardHeader className="bg-muted/30 py-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          {season.season_number === 0 ? (
                            <><Badge variant="secondary">Season 0</Badge> Trailers & Extras</>
                          ) : (
                            `Season ${season.season_number}`
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        {season.episodes.length === 0 ? (
                          <div className="p-4 text-sm text-muted-foreground text-center">No episodes in this season.</div>
                        ) : (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-[60px]">Ep</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead>Language</TableHead>
                                <TableHead className="w-[100px]"></TableHead>
                                <TableHead>Status</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {season.episodes.map(ep => (
                                <TableRow key={ep.id}>
                                  <TableCell className="font-medium">{ep.episode_number}</TableCell>
                                  <TableCell>{ep.episode_title}</TableCell>
                                  <TableCell className="text-muted-foreground">
                                    {ep.duration_seconds ? `${Math.floor(ep.duration_seconds / 60)}:${String(ep.duration_seconds % 60).padStart(2, '0')}` : '—'}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="uppercase text-xs">{ep.language}</Badge>
                                  </TableCell>
                                  <TableCell className="text-right whitespace-nowrap">
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-8 text-xs mr-2"
                                    onClick={() => {
                                      setSelectedEpisode(ep);
                                      setEpisodeEditorOpen(true);
                                    }}
                                  >
                                    Edit
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-8 text-xs text-destructive hover:bg-destructive/10"
                                    onClick={async () => {
                                      if (confirm(`Are you sure you want to delete "${ep.episode_title}"?`)) {
                                        try {
                                          await deleteEpisode(ep.id);
                                          queryClient.invalidateQueries({ queryKey: ['show', id] });
                                        } catch (err: any) {
                                          alert(`Failed to delete episode: ${err?.response?.data?.detail || err.message}`);
                                        }
                                      }
                                    }}
                                  >
                                    Delete
                                  </Button>
                                </TableCell>
                                  <TableCell>
                                    <Badge variant={ep.status === 'published' ? 'success' : 'secondary'} className="capitalize">
                                      {ep.status}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={episodeEditorOpen} onOpenChange={setEpisodeEditorOpen}>
        <DialogContent className="max-w-2xl bg-transparent p-0 border-none shadow-none">
          {show && (
            <EpisodeEditor 
              showId={show.id} 
              episode={selectedEpisode} 
              onClose={() => setEpisodeEditorOpen(false)} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

