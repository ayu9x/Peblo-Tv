import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';
import { Button } from '../ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createEpisode, updateEpisode, type Episode } from '../../api/client';

const episodeSchema = z.object({
  episode_title: z.string().min(1, 'Title is required'),
  episode_number: z.number().min(1, 'Episode number is required'),
  season_number: z.number().min(0, 'Season number is required'),
  duration_seconds: z.number().optional(),
  language: z.string().min(2, 'Language code required (e.g., en, hi)'),
  content_group: z.string().min(1, 'Content group is required'),
  status: z.enum(['draft', 'published']).default('draft'),
});

type EpisodeFormValues = z.infer<typeof episodeSchema>;

interface EpisodeEditorProps {
  showId: number;
  episode?: Episode;
  onClose: () => void;
}

export function EpisodeEditor({ showId, episode, onClose }: EpisodeEditorProps) {
  const queryClient = useQueryClient();
  const isNew = !episode;

  const form = useForm<any>({
    resolver: zodResolver(episodeSchema),
    defaultValues: {
      episode_title: episode?.episode_title || '',
      episode_number: episode?.episode_number || 1,
      season_number: 1, // Episode interface lacks season_number but API requires it
      duration_seconds: episode?.duration_seconds || undefined,
      language: episode?.language || 'en',
      content_group: episode?.content_group || 'default',
      status: (episode?.status as 'draft' | 'published') || 'draft',
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: EpisodeFormValues) => {
      if (isNew) {
        return createEpisode({
          ...data,
          show_id: showId,
        });
      }
      return updateEpisode(episode.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['show', String(showId)] });
      queryClient.invalidateQueries({ queryKey: ['all-episodes'] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      onClose();
    },
    onError: (error: any) => {
      alert(error.response?.data?.detail || "An error occurred while saving the episode.");
    },
  });

  const onSubmit = (data: EpisodeFormValues) => {
    saveMutation.mutate(data);
  };

  return (
    <Card className="w-full max-w-4xl border-0 shadow-none">
      <CardHeader className="px-0 pt-0">
        <CardTitle>{isNew ? 'Create Episode' : 'Edit Episode'}</CardTitle>
        <CardDescription>Configure episode details and publishing settings.</CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <form id="episode-form" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-8">
          {/* Left Column: Basic Info */}
          <div className="flex-1 space-y-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b pb-2">Basic Info</h3>
            
            <div className="space-y-2">
              <Label htmlFor="episode_title">Episode Title <span className="text-destructive">*</span></Label>
              <Input id="episode_title" {...form.register('episode_title')} placeholder="The Beginning" />
              {form.formState.errors.episode_title && (
                <p className="text-xs text-destructive">{form.formState.errors.episode_title.message as string}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="season_number">Season Number <span className="text-destructive">*</span></Label>
                <Input id="season_number" type="number" {...form.register('season_number', { valueAsNumber: true })} />
                <p className="text-xs text-muted-foreground">0 for Trailers/Extras</p>
                {form.formState.errors.season_number && (
                  <p className="text-xs text-destructive">{form.formState.errors.season_number.message as string}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode_number">Episode Number <span className="text-destructive">*</span></Label>
                <Input id="episode_number" type="number" {...form.register('episode_number', { valueAsNumber: true })} />
                {form.formState.errors.episode_number && (
                  <p className="text-xs text-destructive">{form.formState.errors.episode_number.message as string}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration_seconds">Duration (seconds)</Label>
              <Input id="duration_seconds" type="number" {...form.register('duration_seconds', { valueAsNumber: true })} placeholder="1200" />
            </div>
          </div>

          {/* Right Column: Publishing Info */}
          <div className="flex-1 space-y-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b pb-2">Publishing</h3>
            
            <div className="space-y-2">
              <Label htmlFor="language">Language Code <span className="text-destructive">*</span></Label>
              <Select id="language" {...form.register('language')}>
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content_group">Content Group <span className="text-destructive">*</span></Label>
              <Input id="content_group" {...form.register('content_group')} placeholder="default" />
              <p className="text-xs text-muted-foreground">Identifier linking multiple languages of the same episode.</p>
              {form.formState.errors.content_group && (
                <p className="text-xs text-destructive">{form.formState.errors.content_group.message as string}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select id="status" {...form.register('status')}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </Select>
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="px-0 pt-6 flex justify-end gap-2 border-t mt-6">
        <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" form="episode-form" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? 'Saving...' : 'Save Episode'}
        </Button>
      </CardFooter>
    </Card>
  );
}
