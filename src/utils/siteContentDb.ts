import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { DEFAULT_SITE_CONTENT } from '../data/instituteConfig';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  ClinicalMethod,
  LeadershipMember,
  SiteContent,
  StructurePhoto,
  TextFormatsMap,
  TherapyModality,
} from '../types';
import { sanitizeStoredImagePath } from './assets';

export const SITE_SETTINGS_COLLECTION = 'siteSettings';
export const SITE_SETTINGS_DOC_ID = 'public';
const SITE_SETTINGS_PATH = `${SITE_SETTINGS_COLLECTION}/${SITE_SETTINGS_DOC_ID}`;

/**
 * Remove imagens em base64 (data URLs) antes de gravar no Firestore,
 * respeitando o limite de 1 MB por documento e mantendo apenas URLs/caminhos.
 */
function stripDataUrl(value: string | undefined, maxLen = 600): string {
  if (!value) return '';
  const cleaned = sanitizeStoredImagePath(value);
  if (!cleaned || /^data:/i.test(cleaned) || /^blob:/i.test(cleaned)) {
    return '';
  }
  return cleaned.slice(0, maxLen);
}

function clampStr(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.slice(0, maxLen) : '';
}

function sanitizeTextFormats(raw: unknown): TextFormatsMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: TextFormatsMap = {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, 200);
  for (const [key, val] of entries) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const item = val as { align?: unknown; bold?: unknown };
    const clean: { align?: 'left' | 'center' | 'right' | 'justify'; bold?: boolean } = {};
    if (
      item.align === 'left' ||
      item.align === 'center' ||
      item.align === 'right' ||
      item.align === 'justify'
    ) {
      clean.align = item.align;
    }
    if (typeof item.bold === 'boolean') {
      clean.bold = item.bold;
    }
    if (clean.align !== undefined || clean.bold !== undefined) {
      result[key.slice(0, 80)] = clean;
    }
  }
  return result;
}

function buildCloudSiteSettingsPayload(content: SiteContent) {
  const therapies = (content.therapies ?? []).slice(0, 30).map((t) => ({
    id: clampStr(t.id, 60),
    index: clampStr(t.index, 10),
    title: clampStr(t.title, 160),
    category: t.category,
    summary: clampStr(t.summary, 600),
    details: clampStr(t.details, 1000),
    focusAreas: Array.isArray(t.focusAreas)
      ? t.focusAreas.slice(0, 12).map((f) => clampStr(f, 80))
      : [],
    image: stripDataUrl(t.image),
  }));

  const methods = (content.methods ?? []).slice(0, 30).map((m) => ({
    id: clampStr(m.id, 60),
    index: clampStr(m.index, 10),
    title: clampStr(m.title, 160),
    subtitle: clampStr(m.subtitle, 240),
    description: clampStr(m.description, 1000),
    highlights: Array.isArray(m.highlights)
      ? m.highlights.slice(0, 16).map((h) => clampStr(h, 160))
      : [],
  }));

  const structurePhotos = (content.structurePhotos ?? [])
    .slice(0, 40)
    .map((p) => ({
      id: clampStr(p.id, 60),
      title: clampStr(p.title, 160),
      category: p.category,
      description: clampStr(p.description, 600),
      image: stripDataUrl(p.image),
      captionIndex: clampStr(p.captionIndex, 40),
    }));

  const leadership = (content.leadership ?? []).slice(0, 20).map((m) => ({
    id: clampStr(m.id, 60),
    monogram: clampStr(m.monogram, 6),
    name: clampStr(m.name, 140),
    role: clampStr(m.role, 160),
    credentials: clampStr(m.credentials, 160),
    bio: clampStr(m.bio, 1000),
    photo: stripDataUrl(m.photo),
  }));

  return {
    brandName: clampStr(content.brandName, 120),
    fullName: clampStr(content.fullName, 180),
    cnpj: clampStr(content.cnpj, 40),
    foundedAt: clampStr(content.foundedAt, 80),
    concept: clampStr(content.concept, 180),
    slogan: clampStr(content.slogan, 240),
    closingPhrase: clampStr(content.closingPhrase, 300),
    logoImage: stripDataUrl(content.logoImage),
    headerCtaLabel: clampStr(content.headerCtaLabel, 80),
    privacyLabel: clampStr(content.privacyLabel, 120),
    copyrightText: clampStr(content.copyrightText, 240),
    animateWings: Boolean(content.animateWings),
    heroTitle: clampStr(content.heroTitle, 200),
    heroSubtitle: clampStr(content.heroSubtitle, 600),
    heroPrimaryCta: clampStr(content.heroPrimaryCta, 80),
    heroSecondaryCta: clampStr(content.heroSecondaryCta, 80),
    heroHighlights: (content.heroHighlights ?? []).slice(0, 8).map((h) => ({
      title: clampStr(h.title, 120),
      subtitle: clampStr(h.subtitle, 160),
    })),
    historyHeading: clampStr(content.historyHeading, 240),
    historyParagraphs: (content.historyParagraphs ?? [])
      .slice(0, 20)
      .map((p) => clampStr(p, 1500)),
    historyQuote: clampStr(content.historyQuote, 400),
    historyPhoto: stripDataUrl(content.historyPhoto),
    historyPhotoCaption: clampStr(content.historyPhotoCaption, 300),
    whatsappNumber: clampStr(content.whatsappNumber, 30),
    whatsappDisplay: clampStr(content.whatsappDisplay, 40),
    phoneDisplay: clampStr(content.phoneDisplay, 40),
    email: clampStr(content.email, 120),
    addressLine: clampStr(content.addressLine, 240),
    addressCityState: clampStr(content.addressCityState, 200),
    footerAddress: clampStr(content.footerAddress, 300),
    openingHours: (content.openingHours ?? [])
      .slice(0, 10)
      .map((o) => clampStr(o, 160)),
    googleMapsUrl: clampStr(content.googleMapsUrl, 600),
    mapEmbedUrl: clampStr(content.mapEmbedUrl, 600),
    instagramHandle: clampStr(content.instagramHandle, 120),
    instagramUrl: clampStr(content.instagramUrl, 400),
    defaultWhatsAppMessage: clampStr(content.defaultWhatsAppMessage, 600),
    therapies,
    methods,
    structurePhotos,
    leadership,
    textFormats: sanitizeTextFormats(content.textFormats),
    updatedAt: serverTimestamp(),
  };
}

/**
 * Mescla o documento público da nuvem com o conteúdo atual local/padrão.
 * Todos os textos, cabeçalho, rodapé, contatos e formatação da nuvem prevalecem;
 * imagens base64 locais existentes são preservadas se a nuvem não trouxer URL.
 */
function mergeCloudSiteSettings(
  cloud: Record<string, unknown>,
  base: SiteContent
): SiteContent {
  const cloudLogo =
    typeof cloud.logoImage === 'string' && cloud.logoImage.trim()
      ? sanitizeStoredImagePath(cloud.logoImage)
      : '';
  const cloudHistoryPhoto =
    typeof cloud.historyPhoto === 'string' && cloud.historyPhoto.trim()
      ? sanitizeStoredImagePath(cloud.historyPhoto)
      : '';

  const cloudTherapies = Array.isArray(cloud.therapies)
    ? (cloud.therapies as TherapyModality[]).map((t) => {
        const localMatch = base.therapies.find((b) => b.id === t.id);
        const defaultMatch = DEFAULT_SITE_CONTENT.therapies.find(
          (d) => d.id === t.id
        );
        const cleanImg = t.image ? sanitizeStoredImagePath(t.image) : '';
        return {
          ...t,
          image: cleanImg || localMatch?.image || defaultMatch?.image || '',
        };
      })
    : base.therapies;

  const cloudPhotos = Array.isArray(cloud.structurePhotos)
    ? (cloud.structurePhotos as StructurePhoto[]).map((p) => {
        const localMatch = base.structurePhotos.find((b) => b.id === p.id);
        const defaultMatch = DEFAULT_SITE_CONTENT.structurePhotos.find(
          (d) => d.id === p.id
        );
        const cleanImg = p.image ? sanitizeStoredImagePath(p.image) : '';
        return {
          ...p,
          image: cleanImg || localMatch?.image || defaultMatch?.image || '',
        };
      })
    : base.structurePhotos;

  const cloudLeadership = Array.isArray(cloud.leadership)
    ? (cloud.leadership as LeadershipMember[]).map((m) => {
        const localMatch = base.leadership.find((b) => b.id === m.id);
        const defaultMatch = DEFAULT_SITE_CONTENT.leadership.find(
          (d) => d.id === m.id
        );
        const cleanPhoto = m.photo ? sanitizeStoredImagePath(m.photo) : '';
        return {
          ...m,
          photo: cleanPhoto || localMatch?.photo || defaultMatch?.photo || '',
        };
      })
    : base.leadership;

  const cloudMethods = Array.isArray(cloud.methods)
    ? (cloud.methods as ClinicalMethod[])
    : base.methods;

  return {
    ...base,
    brandName:
      typeof cloud.brandName === 'string' ? cloud.brandName : base.brandName,
    fullName:
      typeof cloud.fullName === 'string' ? cloud.fullName : base.fullName,
    cnpj: typeof cloud.cnpj === 'string' ? cloud.cnpj : base.cnpj,
    foundedAt:
      typeof cloud.foundedAt === 'string' ? cloud.foundedAt : base.foundedAt,
    concept: typeof cloud.concept === 'string' ? cloud.concept : base.concept,
    slogan: typeof cloud.slogan === 'string' ? cloud.slogan : base.slogan,
    closingPhrase:
      typeof cloud.closingPhrase === 'string'
        ? cloud.closingPhrase
        : base.closingPhrase,
    logoImage: cloudLogo || base.logoImage || DEFAULT_SITE_CONTENT.logoImage,
    headerCtaLabel:
      typeof cloud.headerCtaLabel === 'string'
        ? cloud.headerCtaLabel
        : base.headerCtaLabel,
    privacyLabel:
      typeof cloud.privacyLabel === 'string'
        ? cloud.privacyLabel
        : base.privacyLabel,
    copyrightText:
      typeof cloud.copyrightText === 'string'
        ? cloud.copyrightText
        : base.copyrightText,
    animateWings:
      typeof cloud.animateWings === 'boolean'
        ? cloud.animateWings
        : base.animateWings,
    heroTitle:
      typeof cloud.heroTitle === 'string' ? cloud.heroTitle : base.heroTitle,
    heroSubtitle:
      typeof cloud.heroSubtitle === 'string'
        ? cloud.heroSubtitle
        : base.heroSubtitle,
    heroPrimaryCta:
      typeof cloud.heroPrimaryCta === 'string'
        ? cloud.heroPrimaryCta
        : base.heroPrimaryCta,
    heroSecondaryCta:
      typeof cloud.heroSecondaryCta === 'string'
        ? cloud.heroSecondaryCta
        : base.heroSecondaryCta,
    heroHighlights:
      Array.isArray(cloud.heroHighlights) && cloud.heroHighlights.length > 0
        ? (cloud.heroHighlights as SiteContent['heroHighlights'])
        : base.heroHighlights,
    historyHeading:
      typeof cloud.historyHeading === 'string'
        ? cloud.historyHeading
        : base.historyHeading,
    historyParagraphs:
      Array.isArray(cloud.historyParagraphs) &&
      cloud.historyParagraphs.length > 0
        ? (cloud.historyParagraphs as string[])
        : base.historyParagraphs,
    historyQuote:
      typeof cloud.historyQuote === 'string'
        ? cloud.historyQuote
        : base.historyQuote,
    historyPhoto:
      cloudHistoryPhoto ||
      base.historyPhoto ||
      DEFAULT_SITE_CONTENT.historyPhoto,
    historyPhotoCaption:
      typeof cloud.historyPhotoCaption === 'string'
        ? cloud.historyPhotoCaption
        : base.historyPhotoCaption,
    whatsappNumber:
      typeof cloud.whatsappNumber === 'string'
        ? cloud.whatsappNumber
        : base.whatsappNumber,
    whatsappDisplay:
      typeof cloud.whatsappDisplay === 'string'
        ? cloud.whatsappDisplay
        : base.whatsappDisplay,
    phoneDisplay:
      typeof cloud.phoneDisplay === 'string'
        ? cloud.phoneDisplay
        : base.phoneDisplay,
    email: typeof cloud.email === 'string' ? cloud.email : base.email,
    addressLine:
      typeof cloud.addressLine === 'string'
        ? cloud.addressLine
        : base.addressLine,
    addressCityState:
      typeof cloud.addressCityState === 'string'
        ? cloud.addressCityState
        : base.addressCityState,
    footerAddress:
      typeof cloud.footerAddress === 'string'
        ? cloud.footerAddress
        : base.footerAddress,
    openingHours:
      Array.isArray(cloud.openingHours) && cloud.openingHours.length > 0
        ? (cloud.openingHours as string[])
        : base.openingHours,
    googleMapsUrl:
      typeof cloud.googleMapsUrl === 'string'
        ? cloud.googleMapsUrl
        : base.googleMapsUrl,
    mapEmbedUrl:
      typeof cloud.mapEmbedUrl === 'string'
        ? cloud.mapEmbedUrl
        : base.mapEmbedUrl,
    instagramHandle:
      typeof cloud.instagramHandle === 'string'
        ? cloud.instagramHandle
        : base.instagramHandle,
    instagramUrl:
      typeof cloud.instagramUrl === 'string'
        ? cloud.instagramUrl
        : base.instagramUrl,
    defaultWhatsAppMessage:
      typeof cloud.defaultWhatsAppMessage === 'string'
        ? cloud.defaultWhatsAppMessage
        : base.defaultWhatsAppMessage,
    therapies: cloudTherapies,
    methods: cloudMethods,
    structurePhotos: cloudPhotos,
    leadership: cloudLeadership,
    textFormats: sanitizeTextFormats(cloud.textFormats),
  };
}

/**
 * Publica o conteúdo institucional (cabeçalho, rodapé, textos, contato, etc.)
 * no Firestore para que todos os navegadores e celulares recebam a atualização.
 */
export async function saveSiteContentToCloud(
  content: SiteContent
): Promise<void> {
  try {
    const payload = buildCloudSiteSettingsPayload(content);
    await setDoc(
      doc(db, SITE_SETTINGS_COLLECTION, SITE_SETTINGS_DOC_ID),
      payload
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_SETTINGS_PATH);
  }
}

/**
 * Escuta em tempo real as configurações públicas da One Page (/siteSettings/public).
 * Qualquer alteração publicada pelo administrador é refletida em todos os navegadores.
 */
export function subscribeSiteContentPublic(
  getBaseContent: () => SiteContent,
  onMerged: (merged: SiteContent) => void
): () => void {
  return onSnapshot(
    doc(db, SITE_SETTINGS_COLLECTION, SITE_SETTINGS_DOC_ID),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      onMerged(mergeCloudSiteSettings(data, getBaseContent()));
    },
    (error) => {
      // Loga estruturadamente sem derrubar a página pública
      try {
        handleFirestoreError(error, OperationType.GET, SITE_SETTINGS_PATH);
      } catch {
        // Ignorado na UI pública para manter o fallback local/padrão ativo
      }
    }
  );
}
