import { FontAwesomeIcon, faDiscord, faGithub, faInstagram, faLinkedinIn, faMeetup, faWhatsapp, faYoutube } from '../lib/brandIcons';
import type { SocialLink } from '../data/site';

const icons = {
  github: faGithub,
  linkedin: faLinkedinIn,
  instagram: faInstagram,
  whatsapp: faWhatsapp,
  youtube: faYoutube,
  meetup: faMeetup,
  discord: faDiscord,
};

const SocialIcon = ({ icon, className }: { icon: SocialLink['icon']; className?: string }) => (
  <FontAwesomeIcon icon={icons[icon]} className={className} />
);

export default SocialIcon;
