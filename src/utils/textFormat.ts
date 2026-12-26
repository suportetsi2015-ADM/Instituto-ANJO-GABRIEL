import { TextAlignOption, TextFormat, TextFormatsMap } from '../types';

const ALIGN_CLASS_MAP: Record<TextAlignOption, string> = {
  left: 'text-left!',
  center: 'text-center!',
  right: 'text-right!',
  justify: 'text-justify!',
};

/**
 * Retorna apenas classes Tailwind de alinhamento e negrito quando definidas
 * explicitamente pelo Administrador. Quando vazio, preserva 100% o visual padrão.
 */
export function getTextFormatClasses(
  formats: TextFormatsMap | undefined,
  key: string
): string {
  const fmt = formats?.[key];
  if (!fmt) return '';
  const classes: string[] = [];
  if (fmt.align && ALIGN_CLASS_MAP[fmt.align]) {
    classes.push(ALIGN_CLASS_MAP[fmt.align]);
  }
  if (fmt.bold) {
    classes.push('font-bold!');
  }
  return classes.join(' ');
}

/**
 * Atualiza (ou limpa) a formatação de uma chave específica sem alterar outras entradas.
 */
export function updateTextFormatMap(
  formats: TextFormatsMap | undefined,
  key: string,
  patch: Partial<TextFormat>
): TextFormatsMap {
  const next: TextFormatsMap = { ...(formats ?? {}) };
  const merged: TextFormat = { ...(next[key] ?? {}), ...patch };

  if (merged.align === undefined) {
    delete merged.align;
  }
  if (merged.bold !== true) {
    delete merged.bold;
  }

  if (Object.keys(merged).length === 0) {
    delete next[key];
  } else {
    next[key] = merged;
  }
  return next;
}
