import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowUpRight, Copy, Link2, Loader2 } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { useGroupsText } from '../i18n/groups';
import { pickText } from '../groups/types';
import { fetchStaffLinks, groupByCategory, type StaffLink } from '../lib/staffLinks';

const px = 'px-[calc(var(--cell)*0.3)]';

// Aba "Links" do painel do grupo: os links úteis da plataforma, só para líder e core team
const StaffLinks = () => {
  const { lang } = useI18n();
  const l = useGroupsText().staffLinks;
  const [links, setLinks] = useState<StaffLink[] | null>(null);

  useEffect(() => {
    fetchStaffLinks().then(setLinks).catch(() => setLinks([]));
  }, []);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(l.copied);
    } catch {
      toast.error(url);
    }
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Link2 size={18} /></span>
        <h3 className="title flex-1">{l.title}</h3>
      </div>
      <SnapBox className={`${px} py-3`}><p className="text-xs text-muted">{l.viewerHint}</p></SnapBox>

      {!links && <div className="h-[calc(var(--cell)*1.5)] flex items-center justify-center shadow-[inset_0_1px_0_var(--line)]"><Loader2 className="animate-spin text-primary-strong" /></div>}
      {links?.length === 0 && <p className={`${px} min-h-[var(--cell)] flex items-center text-sm text-muted shadow-[inset_0_1px_0_var(--line)]`}>{l.empty}</p>}

      {links && groupByCategory(links).map(([category, items]) => (
        <div key={category || '_'}>
          <p className={`h-[calc(var(--cell)*0.6)] flex items-center ${px} label !text-[0.65rem] uppercase tracking-widest text-muted shadow-[inset_0_1px_0_var(--line)]`}>{category || l.general}</p>
          {items.map((link) => {
            const description = pickText(link.description, lang);
            return (
              <div key={link.id} className="flex items-stretch shadow-[inset_0_1px_0_var(--line)]">
                <a href={link.url} target="_blank" rel="noopener noreferrer" className={`flex-1 min-w-0 ${px} py-3 group hover:bg-[var(--bg-hover)]`}>
                  <p className="text-sm font-medium flex items-center gap-1.5 group-hover:text-primary-strong">{pickText(link.title, lang)} <ArrowUpRight size={13} className="shrink-0" /></p>
                  {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
                  <p className="text-[0.7rem] text-muted font-mono truncate mt-1">{link.url}</p>
                </a>
                <button type="button" onClick={() => copy(link.url)} aria-label={`${l.copy}: ${pickText(link.title, lang)}`} title={l.copy}
                  className="w-[var(--cell)] shrink-0 flex items-center justify-center text-muted hover:text-primary-strong shadow-[inset_1px_0_0_var(--line)]">
                  <Copy size={16} />
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </Cell>
  );
};

export default StaffLinks;
