import { useEffect, useState } from 'react';
import type { Photo } from '../../types/models';
import { Dialog } from '../ui/Dialog';

export function useObjectUrl(blob: Blob | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

interface PhotoThumbProps {
  photo: Photo;
  onRemove?: () => void;
  onOpen?: () => void;
}

export function PhotoThumb({ photo, onRemove, onOpen }: PhotoThumbProps) {
  const url = useObjectUrl(photo.blob);
  return (
    <div className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-raised ring-1 ring-line/60">
      {url ? (
        <button type="button" onClick={onOpen} className="h-full w-full" aria-label="View photo">
          <img src={url} alt="" className="h-full w-full object-cover" />
        </button>
      ) : (
        <span className="flex h-full w-full items-center justify-center text-muted">…</span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove photo"
          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#15161D]/75 text-white"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function PhotoViewer({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const url = useObjectUrl(photo.blob);
  return (
    <Dialog title="Photo" onClose={onClose}>
      {url ? <img src={url} alt="" className="mt-3 max-h-[65dvh] w-full rounded-2xl object-contain" /> : null}
    </Dialog>
  );
}
