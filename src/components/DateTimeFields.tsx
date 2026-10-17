import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';

// Campos de data (DD/MM/AAAA) e hora (24h, HH:MM) no formato brasileiro. O <input type="date">
// nativo segue o idioma do NAVEGADOR (num Chrome em inglês aparece MM/DD/AAAA e 07:00 PM), então
// digitamos num campo de texto com máscara; o calendário nativo continua disponível no botão.
// Os valores entram e saem como 'AAAA-MM-DD' e 'HH:MM' (o mesmo formato de antes).

const digits = (s: string, max: number) => s.replace(/\D/g, '').slice(0, max);

/** 'AAAA-MM-DD' -> 'DD/MM/AAAA' */
const isoToBr = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

/** 'DD/MM/AAAA' -> 'AAAA-MM-DD' (null se incompleta ou se o dia não existe, ex.: 31/02) */
const brToIso = (br: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
};

const maskDate = (s: string) => {
  const v = digits(s, 8);
  return [v.slice(0, 2), v.slice(2, 4), v.slice(4)].filter(Boolean).join('/');
};

const maskTime = (s: string) => {
  const v = digits(s, 4);
  return v.length > 2 ? `${v.slice(0, 2)}:${v.slice(2)}` : v;
};

const validTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

interface FieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  'aria-label'?: string;
  title?: string;
}

export function DateField({ id, value, onChange, required, className = 'field', title, ...rest }: FieldProps) {
  const [text, setText] = useState(() => isoToBr(value));
  const nativeRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Valor trocado de fora (abrir outro evento, escolher no calendário)
  useEffect(() => {
    if (brToIso(text) !== value && !(value === '' && text !== '' && !brToIso(text))) setText(isoToBr(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const change = (raw: string) => {
    const masked = maskDate(raw);
    setText(masked);
    const iso = brToIso(masked);
    inputRef.current?.setCustomValidity(masked && !iso ? 'Data inválida. Use DD/MM/AAAA.' : '');
    if (iso) onChange(iso);
    else if (!masked) onChange('');
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/AAAA"
        value={text}
        onChange={(e) => change(e.target.value)}
        required={required}
        pattern="\d{2}/\d{2}/\d{4}"
        title={title}
        className={`${className} pr-11`}
        {...rest}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => nativeRef.current?.showPicker?.()}
        aria-hidden="true"
        className="absolute right-0 inset-y-0 w-10 flex items-center justify-center text-muted hover:text-primary"
      >
        <CalendarDays size={16} />
      </button>
      {/* Só para abrir o calendário do navegador; o valor vai para o campo de texto */}
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(e) => { setText(isoToBr(e.target.value)); onChange(e.target.value); }}
        className="absolute right-0 bottom-0 w-px h-px opacity-0 pointer-events-none"
      />
    </div>
  );
}

export function TimeField({ id, value, onChange, required, className = 'field', title, ...rest }: FieldProps) {
  const [text, setText] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value !== text && (validTime(value) || value === '')) setText(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const change = (raw: string) => {
    const masked = maskTime(raw);
    setText(masked);
    inputRef.current?.setCustomValidity(masked && !validTime(masked) ? 'Horário inválido. Use HH:MM (24h).' : '');
    if (validTime(masked)) onChange(masked);
    else if (!masked) onChange('');
  };

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="HH:MM"
      value={text}
      onChange={(e) => change(e.target.value)}
      required={required}
      pattern="\d{2}:\d{2}"
      title={title}
      className={className}
      {...rest}
    />
  );
}
