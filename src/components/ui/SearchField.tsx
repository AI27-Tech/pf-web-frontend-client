import { Search, X } from 'lucide-react';
import { cx } from '@/lib/utils';

export interface TagBusqueda {
  readonly etiqueta: string;
  readonly quitarLabel: string;
  readonly onQuitar: () => void;
}

interface SearchFieldProps {
  readonly value: string;
  readonly onChange: (valor: string) => void;
  readonly 'aria-label': string;
  readonly placeholder?: string;
  readonly clearLabel: string;
  readonly tag?: TagBusqueda | undefined;
  readonly className?: string;
}

export function SearchField({
  value,
  onChange,
  'aria-label': ariaLabel,
  placeholder,
  clearLabel,
  tag,
  className,
}: SearchFieldProps) {
  return (
    <div
      role="search"
      className={cx(
        'bg-on-surface/5 border-on-surface/15 focus-within:border-primary focus-within:ring-primary/10 flex h-9 items-center gap-2 rounded-xl border pr-2 pl-3.5 backdrop-blur-sm transition-colors focus-within:ring-2',
        className,
      )}
    >
      <Search aria-hidden="true" className="text-on-surface size-4.5 shrink-0" />
      {tag !== undefined && (
        <span className="bg-primary/15 text-primary inline-flex shrink-0 items-center gap-1 rounded-xl py-1 pr-1 pl-3 text-sm font-medium">
          {tag.etiqueta}
          <button
            type="button"
            onClick={tag.onQuitar}
            aria-label={tag.quitarLabel}
            className="hover:bg-primary/20 grid size-5 cursor-pointer place-items-center rounded-full transition-colors"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      )}
      <input
        type="search"
        value={value}
        onChange={(evento) => onChange(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key === 'Escape' && value !== '') {
            evento.preventDefault();
            onChange('');
          } else if (evento.key === 'Backspace' && value === '' && tag !== undefined) {
            tag.onQuitar();
          }
        }}
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        // El contorno de foco lo dibuja el contenedor (`focus-within`).
        className="text-on-surface placeholder:text-on-surface-variant min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value !== '' && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={clearLabel}
          className="text-on-surface hover:bg-on-surface/15 grid size-7 shrink-0 cursor-pointer place-items-center rounded-full transition-colors"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  );
}
