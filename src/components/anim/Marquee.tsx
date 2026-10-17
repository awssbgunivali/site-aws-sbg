// Faixa de uma célula de altura com palavras passando, separadas por um "pixel".
const Marquee = ({ items, className = 'bg-primary text-ink' }: { items: string[]; className?: string }) => {
  const row = items.map((item) => (
    <span key={item} className="flex items-center gap-[calc(var(--cell)*0.4)] pr-[calc(var(--cell)*0.4)]">
      <span className="uppercase">{item}</span>
      <span className="w-2 h-2 bg-current inline-block" />
    </span>
  ));
  return (
    <div className={`marquee h-[var(--cell)] overflow-hidden flex items-center font-mono text-sm md:text-base ${className}`} aria-hidden="true">
      <div className="marquee-track flex whitespace-nowrap">
        {row}
        {row}
      </div>
    </div>
  );
};

export default Marquee;
