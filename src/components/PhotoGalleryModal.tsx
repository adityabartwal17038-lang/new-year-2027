import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { GalleryPhotoItem } from '@/src/hooks/useUserPhotos';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  photos: readonly GalleryPhotoItem[];
  storageNotice: string | null;
  onAddFiles: (files: FileList | File[]) => void;
  onUpdateMeta: (id: string, title: string, caption: string) => void;
  onRemovePhoto: (id: string) => void;
  onClose: () => void;
  initialSelectedIndex?: number | null;
}

/**
 * Couple Photo Gallery modal where visitors can browse all memories and
 * upload/add their own photos directly (automatically saved in localStorage
 * and displayed live on the 3D Photo Gallery Pavilion wall frames!).
 */
export function PhotoGalleryModal({
  isOpen,
  photos,
  storageNotice,
  onAddFiles,
  onUpdateMeta,
  onRemovePhoto,
  onClose,
  initialSelectedIndex = null,
}: PhotoGalleryModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(initialSelectedIndex);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedIdx(initialSelectedIndex);
    }
  }, [isOpen, initialSelectedIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedIdx !== null) setSelectedIdx(null);
        else onClose();
      } else if (selectedIdx !== null && e.key === 'ArrowRight') {
        setSelectedIdx((selectedIdx + 1) % photos.length);
      } else if (selectedIdx !== null && e.key === 'ArrowLeft') {
        setSelectedIdx((selectedIdx - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, selectedIdx, photos.length, onClose]);

  if (!isOpen) return null;

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
      e.target.value = '';
    }
  };

  const activePhoto = selectedIdx !== null ? photos[selectedIdx] ?? null : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050516]/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Our Photo Gallery"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#f5d583]/42 bg-gradient-to-b from-[#171238] via-[#110d2a] to-[#0a081d] shadow-[0_28px_90px_rgba(0,0,0,0.88)]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4 sm:px-7">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.28em] text-[#e7c77a] uppercase">
              <Images className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Island Memories</span>
            </div>
            <h3 className="font-serif text-[25px] font-normal leading-tight text-[#fff5d9]">
              Our Photo Gallery
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#f5d583]/65 bg-[#dfb45e]/22 px-4 text-[11px] font-semibold tracking-[0.1em] text-[#fff6dc] uppercase transition-colors hover:border-[#ffe59e] hover:bg-[#dfb45e]/34"
            >
              <Plus className="h-4 w-4 text-[#ffe08d]" strokeWidth={2} aria-hidden="true" />
              <span>Add Photos</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo gallery"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#dfd9ed] transition-colors hover:border-[#f5d583]/60 hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {storageNotice && (
          <div className="border-b border-[#f5d583]/25 bg-[#dfb45e]/12 px-6 py-2 text-[12px] text-[#ffe9b5]">
            {storageNotice}
          </div>
        )}

        {/* Active Lightbox View OR Grid */}
        {activePhoto && selectedIdx !== null ? (
          <div className="flex flex-1 flex-col overflow-y-auto sm:flex-row">
            <div className="relative flex aspect-[4/5] w-full shrink-0 items-center justify-center bg-[#09071a] sm:aspect-auto sm:w-[58%]">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                className="max-h-[60dvh] w-full object-contain sm:h-full"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-6">
              <div>
                <p className="mb-1 text-[10px] font-medium tracking-[0.26em] text-[#e7c77a] uppercase">
                  Photo {selectedIdx + 1} of {photos.length} · {activePhoto.date}
                </p>

                {activePhoto.isUserAdded ? (
                  <div className="mt-2 space-y-2.5">
                    <input
                      type="text"
                      value={activePhoto.title}
                      onChange={(e) =>
                        onUpdateMeta(activePhoto.id, e.target.value, activePhoto.caption)
                      }
                      aria-label="Photo title"
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 font-serif text-[20px] text-[#fff5d9] focus:border-[#f5d583]/65 focus:outline-none"
                    />
                    <textarea
                      value={activePhoto.caption}
                      rows={3}
                      onChange={(e) =>
                        onUpdateMeta(activePhoto.id, activePhoto.title, e.target.value)
                      }
                      aria-label="Photo caption"
                      className="w-full resize-none rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[13px] leading-relaxed text-[#dfd9ed] focus:border-[#f5d583]/65 focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <h4 className="font-serif text-[24px] text-[#fff5d9]">{activePhoto.title}</h4>
                    <div className="my-3 h-px w-12 bg-[#f5d583]/45" />
                    <p className="text-[14px] leading-relaxed text-[#dfd9ed]">
                      {activePhoto.caption}
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIdx((selectedIdx - 1 + photos.length) % photos.length)
                    }
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3 text-[11px] text-[#dfd9ed] hover:border-[#f5d583]/50"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIdx((selectedIdx + 1) % photos.length)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3 text-[11px] text-[#dfd9ed] hover:border-[#f5d583]/50"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {activePhoto.isUserAdded && (
                    <button
                      type="button"
                      onClick={() => {
                        onRemovePhoto(activePhoto.id);
                        setSelectedIdx(null);
                      }}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 text-[11px] text-rose-200 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(null)}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full border border-white/15 px-3.5 text-[11px] text-[#dfd9ed] hover:border-white/40"
                  >
                    All Photos
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
              {photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className="group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-2xl border border-[#f5d583]/28 bg-[#18133b] text-left transition-transform hover:-translate-y-0.5 hover:border-[#ffe59e]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe39a]"
                >
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070618]/92 via-[#070618]/55 to-transparent px-3 pb-2.5 pt-8">
                    <p className="truncate font-serif text-[13px] text-[#fff5d9]">{photo.title}</p>
                    <p className="text-[10px] text-[#d6c99d]/85">{photo.date}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
