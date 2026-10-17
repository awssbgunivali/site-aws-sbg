import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { DateField } from './DateTimeFields';
import { Cell, SnapBox } from './grid/Grid';
import { fmt, useI18n } from '../i18n/context';
import { useGroup } from '../groups/context';
import { deletePhoto, fetchPhotos, photoUrl, setShowOnSite, uploadPhoto, type GalleryPhoto } from '../lib/gallery';

const px = 'px-[calc(var(--cell)*0.3)]';

// Painel do Dashboard (equipe): envia várias fotos de uma vez, escolhe o que aparece na galeria do
// site e remove fotos. Uma foto oculta fica guardada, mas não aparece na galeria pública.
const GalleryAdmin = () => {
  const { t } = useI18n();
  const { group } = useGroup();
  const g = t.dashboard.gallery;
  const inputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [takenAt, setTakenAt] = useState('');
  const [onSite, setOnSite] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = () =>
    fetchPhotos(group.id, 0, 60, { all: true })
      .then(({ photos }) => setPhotos(photos))
      .catch(() => toast.error(g.loadError));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;
    try {
      for (let i = 0; i < files.length; i++) {
        setProgress({ n: i + 1, total: files.length });
        await uploadPhoto(group.id, files[i], caption, takenAt, onSite);
      }
      toast.success(g.sent);
      setFiles([]);
      setCaption('');
      if (inputRef.current) inputRef.current.value = '';
      load();
    } catch (err) {
      toast.error(g.sendError + (err as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const toggleSite = async (photo: GalleryPhoto) => {
    setToggling(photo.id);
    try {
      await setShowOnSite(photo.id, !photo.show_on_site);
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, show_on_site: !photo.show_on_site } : p)));
    } catch (err) {
      toast.error(g.toggleError + (err as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const remove = async (photo: GalleryPhoto) => {
    if (!window.confirm(`${g.remove}?`)) return;
    setRemoving(photo.id);
    try {
      await deletePhoto(photo);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      toast.success(g.removed);
    } catch (err) {
      toast.error(g.removeError + (err as Error).message);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><ImagePlus size={18} /></span>
        <h3 className={`title flex-1 self-center ${px}`}>{g.title}</h3>
      </div>

      <form onSubmit={send}>
        <SnapBox className={`${px} py-[calc(var(--cell)*0.3)] grid md:grid-cols-3 gap-4`}>
          <div>
            <label className="field-label">{g.choose}</label>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              className="field file:mr-3 file:border-0 file:bg-ink file:text-white file:px-3 file:py-1.5 file:font-mono file:text-xs file:cursor-pointer"
            />
            {files.length > 0 && <p className="label text-muted mt-1">{fmt(g.chosen, { n: String(files.length) })}</p>}
          </div>
          <div>
            <label className="field-label">{g.caption}</label>
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={140} className="field" />
          </div>
          <div>
            <label className="field-label">{g.date}</label>
            <DateField value={takenAt} onChange={setTakenAt} />
          </div>
          <label className="md:col-span-3 flex items-start gap-2 cursor-pointer">
            <input type="checkbox" checked={onSite} onChange={(e) => setOnSite(e.target.checked)} className="mt-0.5 accent-[var(--primary)]" />
            <span className="text-sm">
              {g.showOnSite}
              <span className="block text-xs text-muted">{g.showOnSiteHint}</span>
            </span>
          </label>
          <p className="md:col-span-3 text-xs text-muted">{g.hint}</p>
        </SnapBox>
        <div className="flex justify-end">
          <button type="submit" disabled={files.length === 0 || !!progress} className="gbtn gbtn-primary w-full md:w-[calc(var(--cell)*6)]">
            {progress ? fmt(g.sending, { n: String(progress.n), total: String(progress.total) }) : g.send}
            {progress ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          </button>
        </div>
      </form>

      <div className="shadow-[inset_0_1px_0_var(--line)]">
        {photos.length === 0 ? (
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}><p className="text-sm text-muted">{g.empty}</p></SnapBox>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {photos.map((photo) => (
              <div key={photo.id} className="relative aspect-square group shadow-[inset_1px_1px_0_var(--line)] overflow-hidden">
                {/* Asset (fora do site) aparece inteiro, sem corte: costuma ser badge ou logo com transparência */}
                <img
                  src={photoUrl(photo.storage_path)}
                  alt={photo.caption ?? ''}
                  loading="lazy"
                  className={photo.show_on_site ? 'w-full h-full object-cover' : 'w-full h-full object-contain p-3 opacity-90'}
                />
                <button
                  onClick={() => toggleSite(photo)}
                  disabled={toggling === photo.id}
                  aria-pressed={photo.show_on_site}
                  aria-label={`${photo.show_on_site ? g.onSite : g.hiddenLabel}. ${photo.show_on_site ? g.hideFromSite : g.showOnSiteAction}`}
                  title={photo.show_on_site ? g.hideFromSite : g.showOnSiteAction}
                  className={`absolute top-0 left-0 h-[calc(var(--cell)*0.5)] px-2 flex items-center gap-1.5 label !text-[0.65rem] transition-colors ${
                    photo.show_on_site ? 'bg-ink/80 text-white hover:bg-ink' : 'bg-primary text-white hover:bg-primary-strong'
                  }`}
                >
                  {toggling === photo.id ? <Loader2 size={12} className="animate-spin" /> : photo.show_on_site ? <Eye size={12} /> : <EyeOff size={12} />}
                  {photo.show_on_site ? g.onSite : g.hiddenLabel}
                </button>
                <button
                  onClick={() => remove(photo)}
                  disabled={removing === photo.id}
                  aria-label={g.remove}
                  className="absolute top-0 right-0 w-[var(--cell)] h-[var(--cell)] flex items-center justify-center bg-ink/80 text-white hover:bg-red-600 transition-colors md:opacity-0 md:group-hover:opacity-100"
                >
                  {removing === photo.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                </button>
                {photo.caption && <span className="absolute inset-x-0 bottom-0 px-2 py-1 bg-ink/70 text-white text-[0.7rem] truncate">{photo.caption}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Cell>
  );
};

export default GalleryAdmin;
