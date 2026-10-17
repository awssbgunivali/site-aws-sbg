// "Vaga" tracejada (só em desenvolvimento, ver SHOW_PLACEHOLDERS) mostrando
// onde um conteúdo de src/data/community.ts vai entrar.
const Placeholder = ({ label }: { label: string }) => (
  <div className="absolute inset-[6px] border-2 border-dashed border-[var(--line)] flex flex-col items-center justify-center gap-1 text-center p-3">
    <span className="label uppercase tracking-widest text-muted">{label}</span>
    <span className="label text-[0.65rem] text-muted opacity-70">src/data/community.ts</span>
  </div>
);

export default Placeholder;
