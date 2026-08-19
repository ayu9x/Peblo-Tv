import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { AlertCircle, UploadCloud, Image as ImageIcon, X } from 'lucide-react';
import { uploadArtwork } from '../../api/client';
import { useQueryClient } from '@tanstack/react-query';

interface ArtworkUploadCardProps {
  showId: number | string;
  type: string;
  label: string;
  ratio: string;
  dimensions: string;
  maxKb: number;
  currentUrl?: string | null;
}

export function ArtworkUploadCard({
  showId,
  type,
  label,
  ratio,
  dimensions,
  maxKb,
  currentUrl
}: ArtworkUploadCardProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    // Client-side validation: Size
    if (file.size > maxKb * 1024) {
      setError(`File size exceeds ${maxKb}KB limit.`);
      return;
    }

    // Client-side validation: Aspect Ratio
    const img = new Image();
    img.onload = async () => {
      const actualRatio = img.width / img.height;
      const [w, h] = ratio.split(':').map(Number);
      const targetRatio = w / h;
      
      // Allow slight variance
      if (Math.abs(actualRatio - targetRatio) > 0.1) {
        setError(`Incorrect aspect ratio. Expected ${ratio}, got ${img.width}:${img.height}.`);
        return;
      }

      // Valid, proceed to upload
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('show_id', String(showId));
      formData.append('artwork_type', type);

      try {
        await uploadArtwork(formData);
        queryClient.invalidateQueries({ queryKey: ['show', String(showId)] });
        setPreview(URL.createObjectURL(file));
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to upload artwork.');
      } finally {
        setIsUploading(false);
      }
    };
    img.src = URL.createObjectURL(file);
  };

  const displayUrl = preview || currentUrl;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{label}</CardTitle>
          {displayUrl ? (
            <Badge variant="success">Uploaded</Badge>
          ) : (
            <Badge variant="secondary">Missing</Badge>
          )}
        </div>
        <CardDescription>
          {ratio} ratio • {dimensions} • Max {maxKb}KB
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div 
            className={`relative rounded-md border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/30 transition-colors cursor-pointer group ${
              error ? 'border-destructive' : displayUrl ? 'border-transparent bg-transparent' : 'border-muted-foreground/25 hover:border-muted-foreground/50'
            }`}
            style={{ 
              aspectRatio: ratio.replace(':', '/'), 
              maxHeight: '300px'
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            {displayUrl ? (
              <img 
                src={displayUrl} 
                alt={`${label} artwork`} 
                className="w-full h-full object-cover" 
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
                <ImageIcon className="h-10 w-10 mb-2 opacity-50" />
                <p className="text-sm">No image uploaded</p>
              </div>
            )}
            
            {/* Hover overlay for upload */}
            <div className={`absolute inset-0 bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity ${isUploading ? 'opacity-100' : ''}`}>
              <Button 
                variant="secondary" 
                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                disabled={isUploading}
              >
                {isUploading ? 'Uploading...' : 'Replace Image'}
              </Button>
            </div>
          </div>

          {error && (
            <div className="flex items-start text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              <AlertCircle className="h-4 w-4 mr-2 mt-0.5 shrink-0" />
              <span>{error}</span>
              <button 
                className="ml-auto" 
                onClick={() => setError(null)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {!displayUrl && (
            <Button 
              className="w-full" 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              <UploadCloud className="mr-2 h-4 w-4" />
              {isUploading ? 'Uploading...' : 'Upload Image'}
            </Button>
          )}

          <input 
            type="file" 
            ref={fileInputRef}
            className="hidden" 
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
          />
        </div>
      </CardContent>
    </Card>
  );
}
