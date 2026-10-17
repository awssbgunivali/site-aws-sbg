import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { useProgramContent } from '../../platform/content';

const px = 'px-[calc(var(--cell)*0.3)]';

const FaqItem = ({ q, a, c, s, delay }: { q: string; a: string; c: [number, number, number]; s: [number, number, number]; delay: number }) => {
  const [open, setOpen] = useState(false);
  return (
    <Cell c={c} s={s} panel reveal={delay} className={open ? '[--panel-fill:var(--bg-hover)]' : ''}>
      <SnapBox>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-stretch text-left group min-h-[var(--cell)]">
          <span className={`flex-1 py-3 ${px} self-center font-medium group-hover:text-primary-strong`}>{q}</span>
          <span className={`w-[var(--cell)] shrink-0 flex items-center justify-center transition-colors ${open ? 'bg-primary text-ink' : 'text-primary-strong group-hover:bg-primary/10'}`}>
            {open ? <Minus size={18} /> : <Plus size={18} />}
          </span>
        </button>
      </SnapBox>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className={`${px} pb-4 pr-[var(--cell)] text-sm text-muted leading-relaxed`}>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Cell>
  );
};

// Perguntas do programa (página inicial da plataforma)
const FaqSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const items = useProgramContent().faq;

  return (
    <GridSection theme="light" id="faq">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.faqEyebrow} eyebrowClass="text-primary-strong" title={h.faqTitle} subtitle={h.faqSubtitle} />
      <Spacer />
      {items.map((item, i) => (
        <FaqItem key={item.q} {...item} c={[1, 2, 3 + (i % 2) * 10]} s={[8, 14, 10]} delay={(i % 2) * 0.06} />
      ))}
    </GridSection>
  );
};

export default FaqSection;
