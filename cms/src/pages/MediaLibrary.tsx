import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchArtworks, getImageUrl, deleteArtwork, type Artwork } from '../api/client';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Trash2 } from 'lucide-react';

export default function MediaLibrary() {
  const queryClient = useQueryClient();
  const { data: artworks, isLoading } = useQuery<Artwork[]>({
    queryKey: ['all-artworks'],
    queryFn: () => fetchArtworks({ page: 1, page_size: 500 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteArtwork(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-artworks'] });
      setSelectedArt(null);
    },
  });

  const [filter, setFilter] = useState<string>('all');
  const [selectedArt, setSelectedArt] = useState<Artwork | null>(null);

  if (isLoading) {
    return <div className="p-8">Loading media library...</div>;
  }

  const filteredArtworks = filter === 'all' 
    ? artworks 
    : artworks?.filter(a => a.artwork_type === filter);

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Media Library</h1>
          <p className="text-muted-foreground mt-1">Manage all uploaded artwork assets.</p>
        </div>
        
        <div className="flex bg-muted/50 p-1 rounded-md">
          {['all', 'banner', 'poster', 'thumbnail'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 text-sm font-medium rounded-sm capitalize transition-colors ${
                filter === f ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filteredArtworks?.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed">
          <p className="text-muted-foreground">No media files found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredArtworks?.map((art) => (
            <Card 
              key={art.id} 
              className="overflow-hidden group border-muted shadow-sm hover:shadow-md transition-all cursor-pointer"
              onClick={() => setSelectedArt(art)}
            >
              <div className="aspect-video bg-muted relative border-b border-muted">
                <img
                  src={art.url ? getImageUrl(art.url) : getImageUrl(art.storage_path)}
                  alt={art.original_filename || 'Artwork'}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute top-2 right-2 flex gap-1">
                  <Badge variant="secondary" className="text-[10px] uppercase shadow-sm bg-background/80 backdrop-blur-sm border-none font-bold">
                    {art.artwork_type}
                  </Badge>
                </div>
              </div>
              <CardContent className="p-3">
                <div className="text-xs font-semibold truncate mb-1 text-foreground" title={art.original_filename || art.storage_path}>
                  {art.original_filename || art.storage_path.split('/').pop()}
                </div>
                <div className="flex justify-between items-center text-[10px] text-muted-foreground font-medium">
                  <span>{art.width}x{art.height}</span>
                  <span>{Math.round(art.file_size_bytes / 1024)} KB</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedArt} onOpenChange={(open) => !open && setSelectedArt(null)}>
        <DialogContent className="sm:max-w-3xl p-6">
          {selectedArt && (
            <>
              <DialogHeader className="mb-4 flex flex-row items-center justify-between">
                <DialogTitle className="truncate text-xl">
                  {selectedArt.original_filename || selectedArt.storage_path.split('/').pop()}
                </DialogTitle>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => deleteMutation.mutate(selectedArt.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </DialogHeader>
              <div className="flex flex-col gap-6">
                <div className="bg-muted/30 rounded-lg overflow-hidden border border-muted flex items-center justify-center relative min-h-[200px]">
                  <img
                    src={selectedArt.url ? getImageUrl(selectedArt.url) : getImageUrl(selectedArt.storage_path)}
                    alt={selectedArt.original_filename || 'Artwork'}
                    className="max-h-[60vh] object-contain w-full"
                  />
                  <div className="absolute top-3 right-3 flex gap-2">
                    <Badge variant="secondary" className="uppercase shadow-sm bg-background/90 backdrop-blur-sm border-none font-bold">
                      {selectedArt.artwork_type}
                    </Badge>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-muted/20 p-4 rounded-lg border border-muted">
                  <div>
                    <p className="text-muted-foreground font-medium mb-1">Resolution</p>
                    <p className="font-semibold">{selectedArt.width} x {selectedArt.height}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-medium mb-1">File Size</p>
                    <p className="font-semibold">{Math.round(selectedArt.file_size_bytes / 1024)} KB</p>
                  </div>
                  <div className="col-span-2 md:col-span-4">
                    <p className="text-muted-foreground font-medium mb-1">Storage Path</p>
                    <p className="break-all font-mono text-xs p-3 bg-muted/50 rounded-md border border-muted/50 selection:bg-primary/20">
                      {selectedArt.storage_path}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
