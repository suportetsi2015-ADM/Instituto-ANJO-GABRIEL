import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
} from 'lucide-react';
import { TextAlignOption, TextFormat } from '../types';

interface TextFormatToolbarProps {
  format?: TextFormat;
  onChange: (patch: Partial<TextFormat>) => void;
  ariaPrefix?: string;
}

const ALIGN_OPTIONS: {
  value: TextAlignOption;
  label: string;
  Icon: typeof AlignLeft;
}[] = [
  { value: 'left', label: 'Alinhar à esquerda', Icon: AlignLeft },
  { value: 'center', label: 'Centralizar', Icon: AlignCenter },
  { value: 'right', label: 'Alinhar à direita', Icon: AlignRight },
  { value: 'justify', label: 'Justificar', Icon: AlignJustify },
];

/**
 * Barra compacta (alinhamento e negrito) pensada para caber na linha do rótulo
 * sem alterar o tamanho dos campos nem deformar o layout existente.
 */
export function TextFormatToolbar({
  format,
  onChange,
  ariaPrefix,
}: TextFormatToolbarProps) {
  const prefix = ariaPrefix ? `${ariaPrefix}: ` : '';
  const activeAlign = format?.align;
  const isBold = Boolean(format?.bold);

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded border border-[#102B70]/15 bg-white p-0.5 shrink-0"
      role="group"
      aria-label={`${prefix}Formatação de texto`}
    >
      {ALIGN_OPTIONS.map(({ value, label, Icon }) => {
        const active = activeAlign === value;
        return (
          <button
            key={value}
            type="button"
            title={active ? `${label} (clique para voltar ao padrão)` : label}
            aria-label={`${prefix}${label}`}
            aria-pressed={active}
            onClick={() => onChange({ align: active ? undefined : value })}
            className={`inline-flex h-5 w-5 items-center justify-center rounded transition-colors cursor-pointer ${
              active
                ? 'bg-[#102B70] text-white'
                : 'text-[#52627A] hover:bg-[#102B70]/8 hover:text-[#102B70]'
            }`}
          >
            <Icon className="h-3 w-3" strokeWidth={2} />
          </button>
        );
      })}
      <span
        aria-hidden="true"
        className="mx-0.5 h-3 w-px bg-[#102B70]/15"
      />
      <button
        type="button"
        title={isBold ? 'Negrito ativo (clique para voltar ao padrão)' : 'Negrito'}
        aria-label={`${prefix}Negrito`}
        aria-pressed={isBold}
        onClick={() => onChange({ bold: isBold ? undefined : true })}
        className={`inline-flex h-5 w-5 items-center justify-center rounded transition-colors cursor-pointer ${
          isBold
            ? 'bg-[#1686CF] text-white'
            : 'text-[#52627A] hover:bg-[#102B70]/8 hover:text-[#102B70]'
        }`}
      >
        <Bold className="h-3 w-3" strokeWidth={2.5} />
      </button>
    </div>
  );
}
