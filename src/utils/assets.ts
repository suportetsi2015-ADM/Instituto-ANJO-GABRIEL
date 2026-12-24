const LEGACY_PATH_PREFIXES: Array<[string, string]> = [
  ['/src/ativos/imagens/clinica/', '/src/assets/images/clinic/'],
  ['src/ativos/imagens/clinica/', '/src/assets/images/clinic/'],
];

const DARK_BG_LOGO_PATH =
  '/src/assets/images/clinic/logo_anjo_gabriel_3d_darkbg.png';
const LIGHT_BG_LOGO_PATH = '/src/assets/images/clinic/logo_anjo_gabriel_3d.png';

/**
 * Normaliza caminhos antigos gravados no localStorage para o caminho real de assets.
 */
export function sanitizeStoredImagePath(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  for (const [legacy, current] of LEGACY_PATH_PREFIXES) {
    if (trimmed.includes(legacy)) {
      return trimmed.replace(legacy, current);
    }
  }
  return trimmed;
}

/**
 * Resolve URLs de imagem para funcionar em qualquer navegador e subcaminho de publicação
 * (raiz "/" no preview/domínio próprio ou subpasta como "/Instituto-ANJO-GABRIEL/").
 */
export function resolveAssetUrl(src?: string | null): string {
  if (!src) return '';
  const cleaned = sanitizeStoredImagePath(src);
  if (!cleaned) return '';

  // URLs absolutas, data URLs, blob URLs e protocol-relative não devem receber BASE_URL
  if (
    /^(?:https?:|data:|blob:|\/\/)/i.test(cleaned)
  ) {
    return cleaned;
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  // Evita duplicação caso o caminho já inclua o BASE_URL
  if (normalizedBase !== '/' && cleaned.startsWith(normalizedBase)) {
    return cleaned;
  }

  const relativePath = cleaned.replace(/^(?:\.\/|\/)+/, '');
  return `${normalizedBase}${relativePath}`;
}

/**
 * Retorna o logotipo 3D adequado para fundos escuros (rodapé, admin e cabeçalho de PDF).
 */
export function resolveLogoForDarkBg(logoImage?: string | null): string {
  const cleaned = sanitizeStoredImagePath(logoImage || LIGHT_BG_LOGO_PATH);
  if (cleaned === LIGHT_BG_LOGO_PATH || cleaned.endsWith('/logo_anjo_gabriel_3d.png')) {
    return resolveAssetUrl(DARK_BG_LOGO_PATH);
  }
  return resolveAssetUrl(cleaned);
}
