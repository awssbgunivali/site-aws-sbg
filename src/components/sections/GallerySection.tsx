import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Plus, X, Loader2 } from 'lucide-react';

import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import Placeholder from './Placeholder';
import { fmt, useI18n } from '../../i18n/context';
import { SHOW_PLACEHOLDERS } from '../../data/community';
import { fetchPhotos, photoUrl, type GalleryPhoto } from '../../lib/gallery';
import { Link as RouterLink } from 'react-router-dom';
import { useGroupOptional } from '../../groups/context';

const PAGE = 8;
const px = 'px-[calc(var(--cell)*0.3)]';

const dateLabel = (iso: string | null, locale: string) =>
  iso ? new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${iso}T12:00:00`)) : '';

/** Foto ampliada, com setas do teclado e Esc */
const Lightbox = ({ photos, index, total, onClose, onMove }: {
  photos: GalleryPhoto[];
  index: number;
  total: number;
  onClose: () => void;
  onMove: (delta: number) => void;
}) => {
  const { t } = useI18n();
  const h = t.home;
  const photo = photos[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onMove(-1);
      if (e.key === 'ArrowRight') onMove(1);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, onMove]);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption || h.galleryTitle}
      className="fixed inset-0 z-[100] t-dark bg-ink flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <div className="flex items-stretch h-[var(--cell)] shadow-[0_1px_0_var(--line)] shrink-0" onClick={(e) => e.stopPropagation()}>
        <span className={`flex items-center ${px} label text-muted`}>{fmt(h.galleryCount, { n: String(index + 1), total: String(total) })}</span>
        {photo.group && (
          <RouterLink to={`/${photo.group.slug}`} className={`flex items-center ${px} label hover:text-primary`}>{photo.group.short_name}</RouterLink>
        )}
        <button onClick={onClose} aria-label={h.galleryClose} className="ml-auto w-[var(--cell)] flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-primary hover:text-ink">
          <X size={20} />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 md:p-[var(--cell)]">
        <AnimatePresence mode="wait">
          <motion.img
            key={photo.id}
            src={photoUrl(photo.storage_path)}
            alt={photo.caption ?? ''}
            className="max-w-full max-h-full object-contain shadow-2xl"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          />
        </AnimatePresence>
      </div>

      <div className="flex items-stretch min-h-[var(--cell)] shadow-[0_-1px_0_var(--line)] shrink-0" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => onMove(-1)} aria-label={h.galleryPrev} className="w-[var(--cell)] shrink-0 flex items-center justify-center hover:bg-primary hover:text-ink">
          <ArrowLeft size={18} />
        </button>
        <p className={`flex-1 self-center ${px} py-2 text-sm text-center`}>
          {photo.caption}
          {photo.taken_at && <span className="text-muted"> · {dateLabel(photo.taken_at, t.locale)}</span>}
        </p>
        <button onClick={() => onMove(1)} aria-label={h.galleryNext} className="w-[var(--cell)] shrink-0 flex items-center justify-center hover:bg-primary hover:text-ink">
          <ArrowRight size={18} />
        </button>
      </div>
    </motion.div>,
    document.body,
  );
};

/** intro=false: a página própria já mostra o título no topo (PageHero) */
const GallerySection = ({ intro = true }: { intro?: boolean }) => {
  const { t } = useI18n();
  const h = t.home;
  const group = useGroupOptional();
  const groupId = group?.id ?? null;
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    fetchPhotos(groupId, 0, PAGE)
      .then(({ photos, total }) => {
        setPhotos(photos);
        // Sem o total (count), considera que há mais quando a página veio cheia
        setHasMore(total ? photos.length < total : photos.length === PAGE);
      })
      .catch(() => { /* sem galeria (tabela ainda não criada ou offline): mostra o estado vazio */ })
      .finally(() => setLoading(false));
  }, [groupId]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await fetchPhotos(groupId, photos.length, PAGE);
      const loaded = photos.length + next.photos.length;
      setPhotos((prev) => [...prev, ...next.photos]);
      setHasMore(next.total ? loaded < next.total : next.photos.length === PAGE);
    } finally {
      setLoadingMore(false);
    }
  };

  // Navega entre as fotos já carregadas (dá a volta no fim/início)
  const move = useCallback((delta: number) => {
    setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length));
  }, [photos.length]);
  const close = useCallback(() => setOpen(null), []);

  const showSlots = !loading && photos.length === 0 && SHOW_PLACEHOLDERS;

  return (
    <GridSection theme="light" id="galeria">
      {intro && (
        <>
          <SectionIntro c={[1, 2, 3]} s={[8, 14, 16]} eyebrow={h.galleryEyebrow} eyebrowClass="text-primary-strong" title={h.galleryTitle} subtitle={h.gallerySubtitle} />
          <Spacer />
        </>
      )}

      {photos.map((photo, i) => (
        <Cell key={photo.id} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + (i % 4) * 5]} s={[4, 7, 5]} rows={[4, 5, 4]} reveal={(i % 4) * 0.06} className="overflow-hidden bg-ink">
          <button onClick={() => setOpen(i)} aria-label={`${h.galleryOpen}${photo.caption ? `: ${photo.caption}` : ''}`} className="absolute inset-0 group">
            <img
              src={photoUrl(photo.storage_path)}
              alt={photo.caption ?? ''}
              loading="lazy"
              className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
            />
            {photo.group && <span className="absolute top-2 left-2 badge bg-ink text-white">{photo.group.short_name}</span>}
            {(photo.caption || photo.taken_at) && (
              <span className="absolute inset-x-0 bottom-0 text-left px-3 pt-8 pb-2 bg-gradient-to-t from-ink/90 to-transparent text-white text-xs md:text-sm leading-snug opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                {photo.caption}
                {photo.taken_at && <span className="block text-[0.7rem] text-white/70 font-mono mt-0.5">{dateLabel(photo.taken_at, t.locale)}</span>}
              </span>
            )}
          </button>
        </Cell>
      ))}

      {loading && (
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={3}>
          <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" /></div>
        </Cell>
      )}

      {showSlots && [0, 1, 2, 3].map((i) => (
        <Cell key={`slot-${i}`} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + i * 5]} s={[4, 7, 5]} rows={[4, 5, 4]}>
          <Placeholder label={`${h.galleryEyebrow} ${i + 1}`} />
        </Cell>
      ))}

      {!loading && photos.length === 0 && !showSlots && (
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.5)]">
          <SnapBox><p className="text-muted">{h.galleryEmpty}</p></SnapBox>
        </Cell>
      )}

      {hasMore && (
        <>
          <Spacer />
          <Cell c={[1, 2, 3]} s={[8, 7, 6]} rows={1}>
            <button onClick={loadMore} disabled={loadingMore} className="gbtn gbtn-ink w-full">
              {h.galleryMore} {loadingMore ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            </button>
          </Cell>
        </>
      )}

      <AnimatePresence>
        {open !== null && photos[open] && (
          <Lightbox photos={photos} index={open} total={photos.length} onClose={close} onMove={move} />
        )}
      </AnimatePresence>
    </GridSection>
  );
};

export default GallerySection;
