import { useCallback, useEffect, useMemo, useState } from 'react';
import { PERSONALIZATION_CONFIG, type MemoryPhoto } from '@/src/config/personalization';
import { resolveMemoryImageUrl } from '@/src/utils/memoryArt';

const STORAGE_KEY = 'ny2027_couple_gallery_v1';

export interface GalleryPhotoItem {
  id: string;
  title: string;
  date: string;
  caption: string;
  imageUrl: string;
  isUserAdded: boolean;
}

/** Downscales uploaded image files so localStorage stays fast and spacious. */
function compressImageToDataUrl(file: File, maxDim = 960, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function loadSavedUserPhotos(): GalleryPhotoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GalleryPhotoItem =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.imageUrl === 'string',
    );
  } catch {
    return [];
  }
}

function persistUserPhotos(items: GalleryPhotoItem[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

/**
 * Manages the combined photo gallery (default keepsakes + personal photos
 * uploaded by the user directly inside the app and persisted in localStorage).
 */
export function useUserPhotos() {
  const [userPhotos, setUserPhotos] = useState<GalleryPhotoItem[]>(() => loadSavedUserPhotos());
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  const defaultPhotos = useMemo<GalleryPhotoItem[]>(
    () =>
      PERSONALIZATION_CONFIG.photos.map((p: MemoryPhoto) => ({
        id: p.id,
        title: p.title,
        date: p.date,
        caption: p.caption,
        imageUrl: resolveMemoryImageUrl(p),
        isUserAdded: false,
      })),
    [],
  );

  // User-uploaded photos lead the gallery so they immediately shine on the 3D wall frames!
  const allPhotos = useMemo(
    () => [...userPhotos, ...defaultPhotos],
    [userPhotos, defaultPhotos],
  );

  useEffect(() => {
    if (!storageNotice) return;
    const t = window.setTimeout(() => setStorageNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [storageNotice]);

  const addPhotoFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      setStorageNotice('Please choose image files (JPG, PNG, or WebP).');
      return;
    }

    const created: GalleryPhotoItem[] = [];
    for (const file of list.slice(0, 12)) {
      try {
        const dataUrl = await compressImageToDataUrl(file);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        created.push({
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanName ? cleanName.slice(0, 38) : 'Our Memory',
          date: new Date().toLocaleDateString(undefined, { month: 'short', year: 'numeric' }),
          caption: 'A favorite moment together.',
          imageUrl: dataUrl,
          isUserAdded: true,
        });
      } catch {
        // Skip unreadable image file gracefully
      }
    }

    if (created.length === 0) return;

    setUserPhotos((prev) => {
      const next = [...created, ...prev];
      const ok = persistUserPhotos(next);
      if (!ok) {
        setStorageNotice('Browser storage is full — try removing an older photo first.');
        return prev;
      }
      setStorageNotice(`Added ${created.length} photo${created.length > 1 ? 's' : ''} to your gallery.`);
      return next;
    });
  }, []);

  const updatePhotoMeta = useCallback((id: string, title: string, caption: string) => {
    setUserPhotos((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, title, caption } : p));
      persistUserPhotos(next);
      return next;
    });
  }, []);

  const removeUserPhoto = useCallback((id: string) => {
    setUserPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistUserPhotos(next);
      return next;
    });
  }, []);

  return {
    allPhotos,
    userPhotos,
    storageNotice,
    addPhotoFiles,
    updatePhotoMeta,
    removeUserPhoto,
  };
}
