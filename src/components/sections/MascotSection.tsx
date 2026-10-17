import { motion } from 'framer-motion';
import { Block, Cell, GridSection, SnapBox } from '../grid/Grid';
import { fmt, useI18n } from '../../i18n/context';
import { asset, pick } from '../../i18n/localized';
import { useGroup } from '../../groups/context';
import { mascotOf } from '../../groups/config';

const px = 'px-[calc(var(--cell)*0.3)]';

const MascotSection = () => {
  const { t, lang } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const mascot = mascotOf(group);
  if (!mascot) return null;

  const title = mascot.name ? fmt(h.mascotNamed, { name: mascot.name }) : h.mascotTitle;
  const facts = mascot.facts ?? [];

  return (
    <GridSection theme="orange" id="mascote" className="overflow-hidden">
      {/* Imagem direto sobre a grade (fundo transparente), flutuando de leve */}
      <Cell c={[2, 2, 3]} s={[6, 7, 8]} rows={[6, 7, 8]} reveal={0}>
        {mascot.image && (
        <motion.img
            src={asset(mascot.image)}
            alt={mascot.name || h.mascotTitle}
            loading="lazy"
            className="absolute inset-[calc(var(--cell)*0.25)] w-[calc(100%-var(--cell)*0.5)] h-[calc(100%-var(--cell)*0.5)] object-contain drop-shadow-[0_18px_28px_rgba(22,29,38,0.35)]"
            animate={{ y: [0, -10, 0], rotate: [0, -2, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={{ scale: 1.05, rotate: 3 }}
          />
        )}
      </Cell>

      <Cell c={[1, 1, 1]} s={[8, 16, 24]} rows={1} show={[true, false, false]} />

      <Cell c={[1, 9, 12]} s={[8, 7, 11]} reveal={0.1} textPanel="roomy" innerClassName={px}>
        <div className="h-[var(--cell)] flex items-center"><span className="eyebrow">{h.mascotEyebrow}</span></div>
        <SnapBox><h2 className="display">{title}</h2></SnapBox>
        <SnapBox className="py-3">
          <p className="text-base md:text-lg leading-relaxed">{pick(mascot.description, lang)}</p>
          {facts.length > 0 && (
            <ul className="mt-4 space-y-2">
              {facts.map((fact, i) => (
                <li key={i} className="flex gap-3 text-muted">
                  <span className="w-2.5 h-2.5 bg-ink shrink-0 mt-2" /> {pick(fact, lang)}
                </li>
              ))}
            </ul>
          )}
        </SnapBox>
      </Cell>

      {/* No tablet o texto desce até a base à direita, então os blocos ficam no canto esquerdo */}
      <Block x={[0, 0, 21]} y={1} w={[0, 1, 2]} h={[0, 1, 2]} fromBottom show={[false, true, true]} delay={0.1} className="bg-ink" />
      <Block x={[0, 1, 20]} y={0} w={1} h={1} fromBottom show={[false, true, true]} delay={0.25} className="bg-paper" />
    </GridSection>
  );
};

export default MascotSection;

