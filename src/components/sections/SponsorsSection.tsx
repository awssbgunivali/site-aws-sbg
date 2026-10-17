import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import Placeholder from './Placeholder';
import { useI18n } from '../../i18n/context';
import { asset, pick } from '../../i18n/localized';
import { type Sponsor } from '../../data/community';
import { useGroup } from '../../groups/context';
import { featureOn, sponsorContactOf } from '../../groups/config';
import { fetchSponsorRows, toSponsor } from '../../lib/sponsors';
import { SHOW_PLACEHOLDERS } from '../../data/community';

const px = 'px-[calc(var(--cell)*0.3)]';

/** Logo em uma célula branca. `mono`: cinza por padrão, colorida no hover (usado na grade de apoio) */
const SponsorCell = ({ sponsor, mono = false }: { sponsor: Sponsor; mono?: boolean }) => {
  const img = (
    <img
      src={asset(sponsor.logo)}
      alt={sponsor.name}
      loading="lazy"
      className={`w-[72%] h-[52%] object-contain transition duration-300 group-hover:scale-105 ${mono ? 'grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100' : ''}`}
    />
  );
  const cls = 'absolute inset-0 flex items-center justify-center group';
  return sponsor.url ? (
    <a href={sponsor.url} target="_blank" rel="noreferrer" title={sponsor.name} className={cls}>
      {img}
      <ArrowUpRight size={14} className="absolute top-2 right-2 opacity-0 group-hover:opacity-60 transition-opacity" />
    </a>
  ) : (
    <div title={sponsor.name} className={cls}>{img}</div>
  );
};

const TierLabel = ({ text }: { text: string }) => (
  <Cell c={[1, 2, 3]} s={[8, 14, 20]} textPanel>
    <div className={`h-[var(--cell)] flex items-center ${px}`}><span className="eyebrow text-primary-strong">{text}</span></div>
  </Cell>
);

const SponsorsSection = () => {
  const { t, lang } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  // Vem do painel (tabela sponsors): os do grupo e os do programa
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetchSponsorRows(group.id).then((rows) => { if (!cancelled) setSponsors(rows.map(toSponsor)); }).catch(() => {});
    return () => { cancelled = true; };
  }, [group.id]);
  if (!featureOn(group, 'sponsors')) return null;
  const principal = sponsors.filter((s) => s.tier === 'principal');
  const support = sponsors.filter((s) => s.tier === 'apoio');
  const slots = sponsors.length === 0 && SHOW_PLACEHOLDERS;
  const sponsorContact = sponsorContactOf(group);
  const isMail = sponsorContact.startsWith('mailto:');

  return (
    <GridSection theme="light" id="apoiadores">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 16]} eyebrow={h.sponsorsEyebrow} eyebrowClass="text-primary-strong" title={h.sponsorsTitle} subtitle={h.sponsorsSubtitle} />
      <Spacer />

      {(principal.length > 0 || slots) && <TierLabel text={h.tierPrincipal} />}
      {principal.map((sp, i) => (
        <Cell key={sp.name} c={[1, 2 + (i % 2) * 7, 3 + (i % 4) * 5]} s={[8, 7, 5]} panel reveal={(i % 4) * 0.08} className="panel-hover">
          <div className="relative h-[calc(var(--cell)*3)] shadow-[inset_0_-1px_0_var(--line)]" style={sp.logoBg ? { backgroundColor: sp.logoBg } : undefined}>
            <SponsorCell sponsor={sp} />
          </div>
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
            <h3 className="title !text-base mb-1.5">{sp.name}</h3>
            {sp.description && <p className="text-sm text-muted leading-relaxed">{pick(sp.description, lang)}</p>}
          </SnapBox>
        </Cell>
      ))}
      {slots && [0, 1].map((i) => (
        <Cell key={`p-${i}`} c={[1, 2 + i * 7, 3 + i * 5]} s={[8, 7, 5]} rows={5}><Placeholder label={`${h.tierPrincipal} ${i + 1}`} /></Cell>
      ))}

      {(principal.length > 0 || slots) && (support.length > 0 || slots) && <Spacer />}

      {(support.length > 0 || slots) && <TierLabel text={h.tierSupport} />}
      {support.map((sp, i) => (
        <Cell key={sp.name} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + (i % 5) * 4]} s={[4, 7, 4]} rows={2} panel reveal={(i % 5) * 0.06} style={sp.logoBg ? { backgroundColor: sp.logoBg } : undefined}>
          <SponsorCell sponsor={sp} mono />
        </Cell>
      ))}
      {slots && [0, 1, 2].map((i) => (
        <Cell key={`s-${i}`} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + i * 4]} s={[4, 7, 4]} rows={2}><Placeholder label={`${h.tierSupport} ${i + 1}`} /></Cell>
      ))}

      {(sponsors.length > 0 || slots) && <Spacer rows={[1, 2, 2]} />}

      {/* Convite para apoiar: sempre visível */}
      <Cell c={[1, 2, 3]} s={[8, 14, 14]} panel reveal={0} className="t-dark">
        <SnapBox className="p-[calc(var(--cell)*0.3)]">
          <h3 className="display !text-[calc(var(--cell)*0.5)] !leading-tight mb-2">{h.sponsorCtaTitle}</h3>
          <p className="text-muted">{h.sponsorCtaText}</p>
        </SnapBox>
      </Cell>
      {sponsorContact && <Cell c={[1, 2, 17]} s={[8, 8, 6]} rows={1} reveal={0.1}>
        <a href={sponsorContact} target={isMail ? undefined : '_blank'} rel="noreferrer" className="gbtn gbtn-primary w-full">
          {h.sponsorCtaButton} <ArrowUpRight size={18} />
        </a>
      </Cell>}
    </GridSection>
  );
};

export default SponsorsSection;
