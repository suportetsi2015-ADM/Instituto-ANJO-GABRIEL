import { DEFAULT_SITE_CONTENT } from '../data/instituteConfig';
import { BackupSnapshot, SiteContent, VisitRequest } from '../types';

export const STORAGE_KEY = 'anjo_gabriel_visit_requests_v1';
export const CONTENT_STORAGE_KEY = 'anjo_gabriel_site_content_v1';
export const BACKUP_STORAGE_KEY = 'anjo_gabriel_backups_v1';
export const AUTO_BACKUP_PREF_KEY = 'anjo_gabriel_auto_backup_enabled_v1';

const MAX_BACKUPS = 15;

export function loadVisitRequests(): VisitRequest[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVisitRequests(requests: VisitRequest[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

function normalizeSiteContent(parsed: Partial<SiteContent>): SiteContent {
  return {
    ...DEFAULT_SITE_CONTENT,
    ...parsed,
    logoImage: parsed.logoImage || DEFAULT_SITE_CONTENT.logoImage,
    heroHighlights:
      Array.isArray(parsed.heroHighlights) && parsed.heroHighlights.length > 0
        ? parsed.heroHighlights
        : DEFAULT_SITE_CONTENT.heroHighlights,
    historyParagraphs:
      Array.isArray(parsed.historyParagraphs) &&
      parsed.historyParagraphs.length > 0
        ? parsed.historyParagraphs
        : DEFAULT_SITE_CONTENT.historyParagraphs,
    openingHours:
      Array.isArray(parsed.openingHours) && parsed.openingHours.length > 0
        ? parsed.openingHours
        : DEFAULT_SITE_CONTENT.openingHours,
    therapies: Array.isArray(parsed.therapies)
      ? parsed.therapies
      : DEFAULT_SITE_CONTENT.therapies,
    methods: Array.isArray(parsed.methods)
      ? parsed.methods
      : DEFAULT_SITE_CONTENT.methods,
    structurePhotos: Array.isArray(parsed.structurePhotos)
      ? parsed.structurePhotos
      : DEFAULT_SITE_CONTENT.structurePhotos,
    leadership: Array.isArray(parsed.leadership)
      ? parsed.leadership.map((member) => {
          if (member.photo !== undefined) return member;
          const fallback = DEFAULT_SITE_CONTENT.leadership.find(
            (m) => m.id === member.id
          );
          return fallback?.photo
            ? { ...member, photo: fallback.photo }
            : member;
        })
      : DEFAULT_SITE_CONTENT.leadership,
  };
}

export function loadSiteContent(): SiteContent {
  try {
    const raw = window.localStorage.getItem(CONTENT_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    return normalizeSiteContent(parsed);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveSiteContent(content: SiteContent): void {
  try {
    window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSiteContent(): SiteContent {
  try {
    window.localStorage.removeItem(CONTENT_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_SITE_CONTENT;
}

export function loadAutoBackupEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AUTO_BACKUP_PREF_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveAutoBackupEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTO_BACKUP_PREF_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadBackups(): BackupSnapshot[] {
  try {
    const raw = window.localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBackups(backups: BackupSnapshot[]): boolean {
  const trimmed = backups.slice(0, MAX_BACKUPS);
  try {
    window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    // Try keeping fewer snapshots when quota is tight (e.g., large uploaded photos)
    for (let keep = Math.min(trimmed.length - 1, 5); keep >= 1; keep--) {
      try {
        window.localStorage.setItem(
          BACKUP_STORAGE_KEY,
          JSON.stringify(trimmed.slice(0, keep))
        );
        return true;
      } catch {
        // continue trimming
      }
    }
    return false;
  }
}

export function createBackupSnapshot(
  content: SiteContent,
  requests: VisitRequest[],
  type: 'automatico' | 'manual',
  customLabel?: string
): BackupSnapshot {
  const nowIso = new Date().toISOString();
  const formattedTime = new Date(nowIso).toLocaleString('pt-BR');
  return {
    id: `bkp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: nowIso,
    type,
    label:
      customLabel?.trim() ||
      (type === 'automatico'
        ? `Backup automático (${formattedTime})`
        : `Backup manual (${formattedTime})`),
    stats: {
      requestsCount: requests.length,
      therapiesCount: content.therapies.length,
      photosCount: content.structurePhotos.length,
      methodsCount: content.methods.length,
      leadershipCount: content.leadership.length,
    },
    content: JSON.parse(JSON.stringify(content)) as SiteContent,
    requests: JSON.parse(JSON.stringify(requests)) as VisitRequest[],
  };
}

export function exportBackupToJson(
  content: SiteContent,
  requests: VisitRequest[],
  label?: string
): void {
  const payload = {
    app: 'ANJO GABRIEL - Instituto de Terapias',
    version: 1,
    exportedAt: new Date().toISOString(),
    label: label ?? 'Backup completo',
    stats: {
      requestsCount: requests.length,
      therapiesCount: content.therapies.length,
      photosCount: content.structurePhotos.length,
      methodsCount: content.methods.length,
      leadershipCount: content.leadership.length,
    },
    content,
    requests,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `backup-anjo-gabriel-${getTodayIso()}.json`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupJsonFile(
  file: File
): Promise<{ content: SiteContent; requests: VisitRequest[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de backup.'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          content?: Partial<SiteContent>;
          requests?: unknown;
        };
        if (!parsed || typeof parsed !== 'object' || !parsed.content) {
          reject(new Error('Arquivo de backup inválido.'));
          return;
        }
        const content = normalizeSiteContent(parsed.content);
        const requests = Array.isArray(parsed.requests)
          ? (parsed.requests as VisitRequest[])
          : [];
        resolve({ content, requests });
      } catch {
        reject(new Error('Formato JSON inválido no arquivo de backup.'));
      }
    };
    reader.readAsText(file);
  });
}

/**
 * Resize uploaded image to max 1024px JPEG data URL so it saves cleanly in localStorage.
 */
export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.onload = () => {
      const src = String(reader.result);
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function formatBrazilianPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) {
    return digits.length ? `(${digits}` : '';
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function generateProtocol(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `AG-${year}-${suffix}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}
