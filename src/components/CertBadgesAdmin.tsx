import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Award, Download, Loader2, Upload } from 'lucide-react';
import { Cell } from './grid/Grid';
import { FormCell, FormGrid, FormNote } from './grid/FormGrid';
import { supabase } from '../lib/supabase';
import { AWS_CERTS, certImage, certTitle } from '../data/awsCerts';
import { useGroupsText } from '../i18n/groups';

const BUCKET = 'certs';

/** Quais badges já existem no bucket (lista o bucket inteiro: são poucas imagens) */
async function existingBadges() {
  const { data } = await supabase.storage.from(BUCKET).list('', { limit: 200 });
  return new Set((data ?? []).map((f) => f.name.replace(/\.(webp|png)$/, '')));
}

const upload = async (id: string, blob: Blob) => {
  const { error } = await supabase.storage.from(BUCKET).upload(`${id}.webp`, blob, { contentType: blob.type || 'image/webp', upsert: true, cacheControl: '86400' });
  if (error) throw error;
};

// /admin: as imagens das certificações AWS que aparecem nos perfis (bucket público "certs")
const CertBadgesAdmin = () => {
  const c = useGroupsText().certsAdmin;
  const [present, setPresent] = useState<Set<string> | null>(null);
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  // Muda a cada envio para o navegador buscar a imagem nova (mesmo endereço)
  const [version, setVersion] = useState(0);

  const load = () => existingBadges().then(setPresent).catch(() => setPresent(new Set()));
  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  const importAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = source.trim().replace(/\/$/, '');
    if (!/^https:\/\//.test(base)) return;
    setBusy('import');
    let n = 0;
    for (const cert of AWS_CERTS) {
      try {
        const res = await fetch(`${base}/${cert.id}.webp`);
        if (!res.ok) continue;
        await upload(cert.id, await res.blob());
        n++;
      } catch {
        // segue para a próxima
      }
    }
    setBusy(null);
    toast.success(c.imported.replace('{n}', String(n)));
    setVersion((v) => v + 1);
    await load();
  };

  const uploadOne = async (id: string, file: File | undefined) => {
    if (!file) return;
    setBusy(id);
    try {
      await upload(id, file);
      toast.success(c.uploaded);
      setVersion((v) => v + 1);
      await load();
    } catch (err) {
      toast.error(c.error + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Award size={18} /></span>
        <h3 className="title flex-1">{c.title}</h3>
        {present && <span className="pr-[calc(var(--cell)*0.3)] label !text-xs text-muted">{c.count.replace('{n}', String(AWS_CERTS.filter((x) => present.has(x.id)).length)).replace('{total}', String(AWS_CERTS.length))}</span>}
      </div>
      <form onSubmit={importAll}>
        <FormGrid>
          <FormNote>{c.hint}</FormNote>
          <FormCell span="threeQuarters" label={c.importLabel} htmlFor="certs-source" hint={c.importHint}>
            <input id="certs-source" type="url" className="field font-mono !text-xs" placeholder={c.importPh} value={source} onChange={(e) => setSource(e.target.value)} />
          </FormCell>
          <FormCell span="quarter" label={<span aria-hidden="true">&nbsp;</span>}>
            <button type="submit" disabled={busy !== null || !source.trim()} className="gbtn gbtn-primary w-full">
              {busy === 'import' ? <Loader2 size={16} className="animate-spin" /> : <>{c.importButton} <Download size={16} /></>}
            </button>
          </FormCell>
        </FormGrid>
      </form>
      <ul className="grid grid-cols-2 xl:grid-cols-4 shadow-[inset_0_1px_0_var(--line)]">
        {AWS_CERTS.map((cert) => {
          const has = present?.has(cert.id);
          return (
            <li key={cert.id} className="flex items-stretch h-[calc(var(--cell)*2)] shadow-[inset_-1px_-1px_0_var(--line)]">
              <span className="w-[calc(var(--cell)*2)] shrink-0 flex items-center justify-center bg-mist/40">
                {has ? <img src={`${certImage(cert.id)}?v=${version}`} alt="" className="w-[80%] h-[80%] object-contain" /> : <Award size={20} className="text-muted" />}
              </span>
              <span className="flex-1 min-w-0 flex flex-col justify-center gap-1 px-2">
                <span className="text-xs font-medium leading-tight line-clamp-2">{certTitle(cert)}</span>
                {!has && present && <span className="text-[0.65rem] text-magenta-strong">{c.missing}</span>}
                <label className="text-[0.7rem] text-primary-strong cursor-pointer inline-flex items-center gap-1 hover:underline">
                  {busy === cert.id ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />} {c.upload}
                  <input type="file" accept="image/webp,image/png" className="sr-only" onChange={(e) => uploadOne(cert.id, e.target.files?.[0])} />
                </label>
              </span>
            </li>
          );
        })}
      </ul>
    </Cell>
  );
};

export default CertBadgesAdmin;
