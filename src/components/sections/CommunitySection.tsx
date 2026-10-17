import { Link } from '../../groups/GroupLink';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import SocialIcon from '../SocialIcon';
import { useI18n } from '../../i18n/context';
import { useGroup, useGroupBase } from '../../groups/context';
import { memberAreaEnabled, socialLinksOf } from '../../groups/config';

const px = 'px-[calc(var(--cell)*0.3)]';

// "Sign up. Level up.": chamada para o Meetup + redes oficiais
const CommunitySection = () => {
  const { t } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const base = useGroupBase() ?? '';
  const MEMBER_AREA_ENABLED = memberAreaEnabled(group);
  const socialLinks = socialLinksOf(group);
  const meetupUrl = group.socials.meetup ?? '';
  const communityText = MEMBER_AREA_ENABLED ? h.communityTextMemberArea : h.communityText;
  const ctaClass = 'gbtn gbtn-ink w-[calc(100%_+_var(--cell)*0.6)] md:w-[calc(var(--cell)*6)] -ml-[calc(var(--cell)*0.3)]';

  return (
    <GridSection theme="green" id="comunidade" className="overflow-hidden">
      <Cell c={[1, 2, 3]} s={[8, 14, 10]} textPanel="roomy" innerClassName={px}>
        <div className="h-[var(--cell)] flex items-center"><span className="eyebrow">{h.communityEyebrow}</span></div>
        <SnapBox><h2 className="display-xl">Sign up.<br />Level up.</h2></SnapBox>
        <SnapBox className="pt-3">
          <p className="text-muted text-base md:text-lg leading-relaxed max-w-lg">{communityText}</p>
        </SnapBox>
        <div className="h-[var(--cell)]" />
        {MEMBER_AREA_ENABLED ? (
          <Link to={`/login?join=${group.slug}&next=${base || '/'}`} className={ctaClass}>
            <span className="truncate">{h.communityCta}</span> <ArrowRight size={18} className="shrink-0" />
          </Link>
        ) : meetupUrl ? (
          <a href={meetupUrl} target="_blank" rel="noreferrer" className={ctaClass}>
            <span className="truncate">{h.communityCta}</span> <ArrowUpRight size={18} className="shrink-0" />
          </a>
        ) : (
          <Link to={`/login?join=${group.slug}&next=${base}/membros`} className={ctaClass}>
            <span className="truncate">{h.communityCta}</span> <ArrowRight size={18} className="shrink-0" />
          </Link>
        )}
      </Cell>

      <Spacer show={[true, true, false]} />

      <Cell c={[1, 2, 15]} s={[8, 14, 8]} panel reveal={0.1}>
        {socialLinks.map((link, i) => (
          <a
            key={link.name}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className={`group flex min-h-[calc(var(--cell)*2)] hover:bg-[var(--bg-hover)] ${i > 0 ? 'shadow-[inset_0_1px_0_var(--line)]' : ''}`}
          >
            <span className="w-[var(--cell)] h-[var(--cell)] shrink-0 bg-ink text-white flex items-center justify-center transition-colors group-hover:bg-primary group-hover:text-ink">
              <SocialIcon icon={link.icon} />
            </span>
            <span className="px-4 py-3">
              <span className="title !text-base flex items-center gap-2">{link.name} <ArrowUpRight size={14} /></span>
              <span className="block text-sm text-muted mt-1 leading-relaxed">{h.socials[link.key]}</span>
            </span>
          </a>
        ))}
      </Cell>

      <Block x={[0, 0, 22]} y={1} w={1} h={1} fromBottom show={[false, false, true]} delay={0.2} className="bg-ink" />
      <Block x={[0, 0, 23]} y={0} w={1} h={1} fromBottom show={[false, false, true]} delay={0.35} className="bg-paper" />
    </GridSection>
  );
};

export default CommunitySection;
