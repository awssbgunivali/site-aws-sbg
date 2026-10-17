import { Link } from '../groups/GroupLink';
import { useGroupOptional } from '../groups/context';
import { featureOn, socialLinksOf } from '../groups/config';
import { useGroupsText } from '../i18n/groups';
import SocialIcon from './SocialIcon';
import GroupLogo from './GroupLogo';
import { Cell, GridSection } from './grid/Grid';
import { usePlatform } from '../platform/context';
import { useI18n } from '../i18n/context';

// Faixa de rodapé no estilo do kit: logo numa célula, nome no bloco mesclado ao lado
const Footer: React.FC = () => {
  const { t } = useI18n();
  const platform = usePlatform();
  const group = useGroupOptional();
  const pn = useGroupsText().program.nav;
  const socialLinks = socialLinksOf(group ?? { socials: platform.settings?.socials ?? {} });
  const footerName = group ? group.name : platform.fullName;
  const footerLinks = !group ? [
    { label: pn.program, to: '/' },
    { label: pn.groups, to: '/grupos' },
    { label: pn.events, to: '/eventos' },
    { label: pn.gallery, to: '/galeria' },
    { label: pn.members, to: '/membros' },
  ] : [
    { label: t.nav.about, to: '/sobre' },
    { label: t.nav.events, to: '/eventos' },
    { label: t.nav.gallery, to: '/galeria' },
    ...(featureOn(group, 'member_wall') ? [{ label: t.nav.members, to: '/membros' }] : []),
  ];

  return (
    <GridSection as="footer" theme="dark" pt={1} pb={1}>
      <Cell c={[1, 2, 2]} s={1} rows={1} panel>
        <div className="cell-btn text-primary"><GroupLogo logoUrl={group?.logo_url} className="w-[55%] h-[55%]" /></div>
      </Cell>
      <Cell c={[2, 3, 3]} s={[7, 6, 6]} rows={1} panel>
        <div className="h-full flex items-center px-4 label !text-sm whitespace-nowrap overflow-hidden">
          <span className="hidden xl:inline">{footerName}</span>
          <span className="xl:hidden">{group ? `AWS SBG ${group.short_name}` : 'AWS SBG'}</span>
        </div>
      </Cell>

      {footerLinks.map((link, i) => (
        <Cell key={link.to} c={[1 + (i % 2) * 4, 2 + i * 3, 10 + i * 3]} s={[4, 3, 3]} rows={1} panel>
          <Link to={link.to} className="cell-btn label text-muted hover:text-primary hover:bg-[var(--bg-hover)] px-1 text-center">{link.label}</Link>
        </Cell>
      ))}

      <Cell c={1} s={[8, 16, 24]} rows={1} />

      {socialLinks.map((link, i) => (
        <Cell key={link.name} c={[1 + i, 2 + i, 2 + i]} s={1} rows={1} panel>
          <a href={link.href} target="_blank" rel="noreferrer" aria-label={link.name} className="cell-btn text-muted hover:text-primary hover:bg-[var(--bg-hover)]">
            <SocialIcon icon={link.icon} />
          </a>
        </Cell>
      ))}
      <Cell c={[1, 9, 9]} s={[8, 7, 15]} textPanel innerClassName="px-4 py-3 flex flex-col justify-center gap-1 min-h-[var(--cell)]">
        <p className="label text-muted">{t.footer.disclaimer}</p>
        <p className="label text-muted opacity-80">© {new Date().getFullYear()} {footerName}. {t.footer.rights}</p>
      </Cell>
    </GridSection>
  );
};

export default Footer;
