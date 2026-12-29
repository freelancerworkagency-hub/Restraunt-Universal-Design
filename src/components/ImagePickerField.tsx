import { useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Upload, X } from 'lucide-react';
import { DishImage } from './DishImage';

export interface AssetOption {
  url: string;
  label: string;
}

interface ImagePickerFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  token: string;
  assets: AssetOption[];
  onAssetUploaded?: (asset: AssetOption) => void;
  circular?: boolean;
}

export function ImagePickerField({
  label = 'Picture',
  value,
  onChange,
  token,
  assets,
  onAssetUploaded,
  circular = false,
}: ImagePickerFieldProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(value);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setError(null);
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setError('Use PNG, JPG, or WEBP.');
      return;
    }
    if (file.size > 2.4 * 1024 * 1024) {
      setError('Image must be under 2.4 MB.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/partner/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || 'Upload failed.');
      } else {
        onChange(data.url);
        onAssetUploaded?.({ url: data.url, label: file.name.replace(/\.[^.]+$/, '') });
      }
    } catch {
      setError('Could not upload image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const applyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('/src/assets/images/') &&
      !trimmed.startsWith('/uploads/') &&
      !/^https:\/\//i.test(trimmed)
    ) {
      setError('Enter an https:// URL or pick from the library.');
      return;
    }
    setError(null);
    onChange(trimmed);
    setUrlOpen(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#333330]">{label}</span>
        {error && <span className="text-[11px] text-red-600">{error}</span>}
      </div>
      <div className="flex items-center gap-2.5 p-2 rounded-xl border border-[#E6E6E2] bg-[#F8F8F6]">
        <div
          className={`w-14 h-14 shrink-0 overflow-hidden bg-[#ECECE8] border border-[#E0E0DC] ${
            circular ? 'rounded-full' : 'rounded-lg'
          }`}
        >
          <DishImage src={value} alt={label} className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              setGalleryOpen((v) => !v);
              setUrlOpen(false);
            }}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              galleryOpen
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#DCDCD7] bg-white text-[#111111] hover:border-[#111111]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Library</span>
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-[11px] font-semibold text-[#111111] hover:border-[#111111] inline-flex items-center gap-1 disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setUrlDraft(value);
              setUrlOpen((v) => !v);
              setGalleryOpen(false);
            }}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              urlOpen
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#DCDCD7] bg-white text-[#111111] hover:border-[#111111]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>URL</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
          />
        </div>
      </div>

      {urlOpen && (
        <div className="flex items-center gap-1.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            className="flex-1 h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs focus:outline-none focus:border-[#111111]"
          />
          <button
            type="button"
            onClick={applyUrl}
            className="h-8 px-3 rounded-lg bg-[#111111] text-white text-[11px] font-semibold"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => setUrlOpen(false)}
            aria-label="Close URL input"
            className="h-8 w-8 rounded-lg border border-[#DCDCD7] bg-white flex items-center justify-center text-[#555552]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {galleryOpen && (
        <div className="rounded-xl border border-[#E6E6E2] bg-white p-2 space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-[#555552]">
              Select photo ({assets.length})
            </span>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              className="text-[11px] text-[#6E6E6A] hover:text-[#111111]"
            >
              Done
            </button>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-48 overflow-y-auto p-0.5">
            {assets.map((asset) => {
              const active = value === asset.url;
              return (
                <button
                  key={asset.url}
                  type="button"
                  title={asset.label}
                  onClick={() => {
                    onChange(asset.url);
                    setGalleryOpen(false);
                  }}
                  className={`group relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                    active ? 'border-[var(--accent)]' : 'border-transparent hover:border-[#111111]/40'
                  }`}
                >
                  <DishImage src={asset.url} alt={asset.label} className="w-full h-full object-cover" />
                  <span className="sr-only">{asset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
