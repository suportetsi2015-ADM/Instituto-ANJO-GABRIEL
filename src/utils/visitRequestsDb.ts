import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  PreferredTimeSlot,
  VisitRequest,
  VisitStatus,
  VisitType,
} from '../types';
import { OperationType, db, handleFirestoreError } from '../firebase';

export const VISIT_REQUESTS_COLLECTION = 'visitRequests';
export const ADMINS_COLLECTION = 'admins';
export const BOOTSTRAP_ADMIN_EMAIL = 'suporte.chofermanaus@gmail.com';

// Constantes e regex sincronizados com firebase-blueprint.json
const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const PROTOCOL_RE = /^AG-[0-9]{4}-[0-9]{4}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const VISIT_TYPE_ALLOWLIST: VisitType[] = [
  'Conhecer o instituto',
  'Conhecer os serviços terapêuticos',
  'Conversar sobre atendimento',
  'Visita institucional',
  'Credenciamento / Operadoras',
  'Parcerias',
];

const PREFERRED_TIME_ALLOWLIST: PreferredTimeSlot[] = [
  'Manhã (08h00 às 12h00)',
  'Tarde (13h00 às 17h00)',
  'Final da tarde (17h00 às 19h00)',
];

const VISIT_STATUS_ALLOWLIST: VisitStatus[] = [
  'Recebido',
  'Em análise',
  'Confirmado',
  'Reagendado',
  'Cancelado',
];

export function generateSafeDocId(): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const candidate = `vr-${Date.now()}-${randomPart}`.replace(
    /[^a-zA-Z0-9_\-]/g,
    ''
  );
  return candidate.slice(0, 64);
}

function sanitizeDocId(rawId?: string): string {
  if (rawId && rawId.length <= 128 && VALID_ID_RE.test(rawId)) {
    return rawId;
  }
  return generateSafeDocId();
}

function generateValidProtocol(candidate?: string): string {
  if (candidate && candidate.length <= 20 && PROTOCOL_RE.test(candidate)) {
    return candidate;
  }
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `AG-${year}-${suffix}`;
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function normalizeVisitType(value: unknown): VisitType {
  return VISIT_TYPE_ALLOWLIST.includes(value as VisitType)
    ? (value as VisitType)
    : 'Conhecer o instituto';
}

function normalizePreferredTime(value: unknown): PreferredTimeSlot {
  return PREFERRED_TIME_ALLOWLIST.includes(value as PreferredTimeSlot)
    ? (value as PreferredTimeSlot)
    : 'Manhã (08h00 às 12h00)';
}

function normalizeVisitStatus(value: unknown): VisitStatus {
  return VISIT_STATUS_ALLOWLIST.includes(value as VisitStatus)
    ? (value as VisitStatus)
    : 'Recebido';
}

function mapDocToVisitRequest(
  id: string,
  data: Record<string, unknown>
): VisitRequest {
  return {
    id,
    protocol: String(data.protocol ?? ''),
    fullName: String(data.fullName ?? ''),
    phone: String(data.phone ?? ''),
    email: String(data.email ?? ''),
    visitType: normalizeVisitType(data.visitType),
    visitorsCount: Number(data.visitorsCount) || 1,
    preferredDate: String(data.preferredDate ?? ''),
    preferredTime: normalizePreferredTime(data.preferredTime),
    message: String(data.message ?? ''),
    lgpdAccepted: Boolean(data.lgpdAccepted),
    status: normalizeVisitStatus(data.status),
    adminNotes: String(data.adminNotes ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function isBootstrapAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean | undefined
): boolean {
  return (
    emailVerified === true &&
    typeof email === 'string' &&
    email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

export async function checkUserIsAuthorizedAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean | undefined
): Promise<boolean> {
  if (isBootstrapAdminEmail(email, emailVerified)) {
    return true;
  }
  if (!emailVerified) return false;
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists();
  } catch (error) {
    // Se não for admin, o próprio Firestore pode negar a leitura; trata como não autorizado
    const message = error instanceof Error ? error.message.toLowerCase() : '';
    if (
      message.includes('permission') ||
      message.includes('insufficient')
    ) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface SubmitVisitRequestPayload {
  request: VisitRequest;
  isAdminAction?: boolean;
}

/**
 * Grava uma nova solicitação de agendamento diretamente no Firestore.
 * Funciona de forma anônima em qualquer dispositivo móvel ou desktop
 * (Chrome, Firefox, Safari, Brave, Opera GX, Edge etc.).
 */
export async function submitVisitRequestToCloud(
  input: VisitRequest,
  isAdminAction = false
): Promise<VisitRequest> {
  const safeId = sanitizeDocId(input.id);
  const protocol = generateValidProtocol(input.protocol);
  const fullName = input.fullName.trim().slice(0, 120);
  const phone = input.phone.trim().slice(0, 30);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const visitType = normalizeVisitType(input.visitType);
  const maxVisitors = isAdminAction ? 20 : 10;
  const visitorsCount = Math.max(
    1,
    Math.min(maxVisitors, Math.trunc(Number(input.visitorsCount) || 1))
  );
  const preferredDate = DATE_RE.test(input.preferredDate)
    ? input.preferredDate
    : new Date().toISOString().slice(0, 10);
  const preferredTime = normalizePreferredTime(input.preferredTime);
  const message = (input.message || '').trim().slice(0, 600);
  const status: VisitStatus = isAdminAction
    ? normalizeVisitStatus(input.status)
    : 'Recebido';
  const adminNotes = isAdminAction
    ? (input.adminNotes || '').trim().slice(0, 1000)
    : '';

  if (fullName.length < 2) {
    throw new Error('Por favor, informe seu nome completo.');
  }
  if (phone.length < 8 || !/\d/.test(phone)) {
    throw new Error('Informe um telefone ou WhatsApp válido com DDD.');
  }
  if (!EMAIL_RE.test(email)) {
    throw new Error('Informe um endereço de e-mail válido.');
  }

  const docPath = `${VISIT_REQUESTS_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, VISIT_REQUESTS_COLLECTION, safeId), {
      protocol,
      fullName,
      phone,
      email,
      visitType,
      visitorsCount,
      preferredDate,
      preferredTime,
      message,
      lgpdAccepted: true,
      status,
      adminNotes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  const nowIso = new Date().toISOString();
  return {
    id: safeId,
    protocol,
    fullName,
    phone,
    email,
    visitType,
    visitorsCount,
    preferredDate,
    preferredTime,
    message,
    lgpdAccepted: true,
    status,
    adminNotes,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

function sortVisitRequestsDesc(items: VisitRequest[]): VisitRequest[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Busca manualmente os agendamentos diretamente no servidor Firestore.
 * Útil para confirmação imediata ou diagnóstico caso a escuta em tempo real
 * esteja sujeita a bloqueios de rede.
 */
export async function fetchVisitRequestsOnce(): Promise<VisitRequest[]> {
  try {
    const q = query(
      collection(db, VISIT_REQUESTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(150)
    );
    const snap = await getDocsFromServer(q);
    return sortVisitRequestsDesc(
      snap.docs.map((docSnap) =>
        mapDocToVisitRequest(
          docSnap.id,
          docSnap.data() as Record<string, unknown>
        )
      )
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    const isIndexIssue =
      msg.includes('index') ||
      msg.includes('failed-precondition') ||
      msg.includes('precondition');
    if (isIndexIssue) {
      try {
        const fallbackQ = query(
          collection(db, VISIT_REQUESTS_COLLECTION),
          limit(150)
        );
        const snap = await getDocsFromServer(fallbackQ);
        return sortVisitRequestsDesc(
          snap.docs.map((docSnap) =>
            mapDocToVisitRequest(
              docSnap.id,
              docSnap.data() as Record<string, unknown>
            )
          )
        );
      } catch (fallbackError) {
        handleFirestoreError(
          fallbackError,
          OperationType.LIST,
          VISIT_REQUESTS_COLLECTION
        );
      }
    }
    handleFirestoreError(error, OperationType.LIST, VISIT_REQUESTS_COLLECTION);
  }
}

/**
 * Escuta em tempo real os agendamentos na nuvem (apenas para admin autenticado).
 * Limitado a 150 registros mais recentes para eficiência de cota, com fallback
 * automático sem orderBy caso o índice não esteja disponível no ambiente.
 */
export function subscribeVisitRequests(
  onData: (items: VisitRequest[]) => void,
  onError?: (error: Error) => void
): () => void {
  let active = true;
  let activeUnsubscribe: (() => void) | null = null;
  let usedFallback = false;

  const attachListener = (withOrderBy: boolean) => {
    const q = withOrderBy
      ? query(
          collection(db, VISIT_REQUESTS_COLLECTION),
          orderBy('createdAt', 'desc'),
          limit(150)
        )
      : query(collection(db, VISIT_REQUESTS_COLLECTION), limit(150));

    activeUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!active) return;
        const items = sortVisitRequestsDesc(
          snapshot.docs.map((docSnap) =>
            mapDocToVisitRequest(
              docSnap.id,
              docSnap.data() as Record<string, unknown>
            )
          )
        );
        onData(items);
      },
      (error) => {
        if (!active) return;
        const msg = error.message.toLowerCase();
        const isIndexIssue =
          msg.includes('index') ||
          msg.includes('failed-precondition') ||
          msg.includes('precondition');

        if (withOrderBy && !usedFallback && isIndexIssue) {
          usedFallback = true;
          if (activeUnsubscribe) activeUnsubscribe();
          attachListener(false);
          return;
        }

        if (onError) {
          onError(error);
        }
        try {
          handleFirestoreError(
            error,
            OperationType.LIST,
            VISIT_REQUESTS_COLLECTION
          );
        } catch {
          // Error já logado estruturadamente para diagnóstico sem derrubar a tela
        }
      }
    );
  };

  attachListener(true);

  return () => {
    active = false;
    if (activeUnsubscribe) activeUnsubscribe();
  };
}

export async function updateVisitRequestStatus(
  id: string,
  status: VisitStatus
): Promise<void> {
  const safeId = sanitizeDocId(id);
  const safeStatus = normalizeVisitStatus(status);
  const docPath = `${VISIT_REQUESTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, VISIT_REQUESTS_COLLECTION, safeId), {
      status: safeStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateVisitRequestNotes(
  id: string,
  adminNotes: string
): Promise<void> {
  const safeId = sanitizeDocId(id);
  const safeNotes = adminNotes.slice(0, 1000);
  const docPath = `${VISIT_REQUESTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, VISIT_REQUESTS_COLLECTION, safeId), {
      adminNotes: safeNotes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteVisitRequestDoc(id: string): Promise<void> {
  const safeId = sanitizeDocId(id);
  const docPath = `${VISIT_REQUESTS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, VISIT_REQUESTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
