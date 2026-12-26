import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Lock,
  LogOut,
  Maximize2,
  MessageCircle,
  Minimize2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { VISIT_TYPES, buildWhatsAppUrl } from '../data/instituteConfig';
import {
  PreferredTimeSlot,
  SiteContent,
  VisitRequest,
  VisitStatus,
  VisitType,
} from '../types';
import { exportRequestsToExcel, exportRequestsToPdf } from '../utils/reports';
import {
  formatBrazilianPhone,
  formatDisplayDate,
  generateProtocol,
  getTodayIso,
} from '../utils/storage';
import { generateSafeDocId } from '../utils/visitRequestsDb';

const USER_PANEL_PASSWORD = String.fromCharCode(
  71, 97, 98, 114, 105, 101, 108, 64, 50, 55
); // "Gabriel@27"

const ADMIN_PANEL_PASSWORD = String.fromCharCode(
  65, 100, 109, 105, 110, 49, 50, 51
); // "Admin123"

interface UserPanelModalProps {
  open: boolean;
  requests: VisitRequest[];
  content: SiteContent;
  authReady: boolean;
  authUserEmail: string | null;
  isCloudAdmin: boolean;
  cloudAdminChecking: boolean;
  cloudLoading: boolean;
  cloudSyncError: string | null;
  pendingLocalCount: number;
  onClose: () => void;
  onOpenAdmin: (alreadyUnlocked?: boolean) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onRefreshCloud: () => Promise<number>;
  onMigrateLocalRequests: () => Promise<number>;
  onCreateRequest: (
    request: VisitRequest
  ) => Promise<{ saved: VisitRequest; syncedToCloud: boolean }>;
  onUpdateStatus: (id: string, status: VisitStatus) => Promise<void>;
  onUpdateNotes: (id: string, notes: string) => Promise<void>;
  onDeleteRequest: (id: string) => Promise<void>;
}

const ALL_STATUSES: VisitStatus[] = [
  'Recebido',
  'Em análise',
  'Confirmado',
  'Reagendado',
  'Cancelado',
];

const STATUS_STYLE_MAP: Record<VisitStatus, string> = {
  Recebido: 'text-[#1686CF]',
  'Em análise': 'text-[#8A6D1D]',
  Confirmado: 'text-[#0F766E]',
  Reagendado: 'text-[#102B70]',
  Cancelado: 'text-[#991B1B]',
};

const TIME_SLOTS: PreferredTimeSlot[] = [
  'Manhã (08h00 às 12h00)',
  'Tarde (13h00 às 17h00)',
  'Final da tarde (17h00 às 19h00)',
];

export function UserPanelModal({
  open,
  requests,
  content,
  authReady,
  authUserEmail,
  isCloudAdmin,
  cloudAdminChecking,
  cloudLoading,
  cloudSyncError,
  pendingLocalCount,
  onClose,
  onOpenAdmin,
  onGoogleSignIn,
  onGoogleSignOut,
  onRefreshCloud,
  onMigrateLocalRequests,
  onCreateRequest,
  onUpdateStatus,
  onUpdateNotes,
  onDeleteRequest,
}: UserPanelModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const [statusFilter, setStatusFilter] = useState<'Todos' | VisitStatus>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [savingNotesId, setSavingNotesId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Formulário para inserir agendamento manualmente
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);
  const [savingNewReq, setSavingNewReq] = useState(false);
  const [newReqName, setNewReqName] = useState('');
  const [newReqPhone, setNewReqPhone] = useState('');
  const [newReqEmail, setNewReqEmail] = useState('');
  const [newReqType, setNewReqType] = useState<VisitType>('Conhecer o instituto');
  const [newReqVisitors, setNewReqVisitors] = useState(1);
  const [newReqDate, setNewReqDate] = useState(getTodayIso());
  const [newReqTime, setNewReqTime] = useState<PreferredTimeSlot>(TIME_SLOTS[0]);
  const [newReqMessage, setNewReqMessage] = useState('');

  useEffect(() => {
    if (!open) {
      setPasswordInput('');
      setAuthError('');
      setConfirmDeleteId(null);
      setFeedback(null);
      setIsFullscreen(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const counts = useMemo(() => {
    const map: Record<VisitStatus, number> = {
      Recebido: 0,
      'Em análise': 0,
      Confirmado: 0,
      Reagendado: 0,
      Cancelado: 0,
    };
    requests.forEach((req) => {
      map[req.status] = (map[req.status] ?? 0) + 1;
    });
    return map;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests
      .filter((req) => statusFilter === 'Todos' || req.status === statusFilter)
      .filter((req) => {
        if (!q) return true;
        return (
          req.fullName.toLowerCase().includes(q) ||
          req.protocol.toLowerCase().includes(q) ||
          req.email.toLowerCase().includes(q) ||
          req.visitType.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [requests, statusFilter, searchTerm]);

  const filterDescription =
    statusFilter === 'Todos'
      ? searchTerm.trim()
        ? `Busca: "${searchTerm.trim()}"`
        : 'Todos os registros'
      : `Status: ${statusFilter}${
          searchTerm.trim() ? ` · Busca: "${searchTerm.trim()}"` : ''
        }`;

  const handleUnlockSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordInput === USER_PANEL_PASSWORD) {
      setUnlocked(true);
      setAuthError('');
      setPasswordInput('');
    } else if (passwordInput === ADMIN_PANEL_PASSWORD) {
      setAuthError('');
      setPasswordInput('');
      onClose();
      onOpenAdmin(true);
    } else {
      setAuthError('Senha incorreta. Tente novamente.');
    }
  };

  const handleLogout = () => {
    setUnlocked(false);
    setPasswordInput('');
    setAuthError('');
    setIsFullscreen(false);
    onClose();
  };

  const handleGoogleConnect = async () => {
    if (cloudBusy) return;
    setCloudBusy(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('popup-closed')) {
        setFeedback('Janela de login fechada antes da conclusão.');
      } else if (msg.includes('popup-blocked')) {
        setFeedback(
          'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.'
        );
      } else {
        setFeedback(
          'Não foi possível conectar com a conta Google agora. Tente novamente.'
        );
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    if (cloudBusy) return;
    setCloudBusy(true);
    try {
      await onGoogleSignOut();
      setNoteDrafts({});
      setFeedback('Conta Google desconectada.');
    } catch {
      setFeedback('Não foi possível desconectar a conta Google.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleRefreshClick = async () => {
    if (cloudBusy || !isCloudAdmin) return;
    setCloudBusy(true);
    try {
      const count = await onRefreshCloud();
      setFeedback(
        count === 0
          ? 'Lista atualizada: nenhum agendamento encontrado na nuvem ainda.'
          : `Lista atualizada: ${count} ${count === 1 ? 'agendamento encontrado' : 'agendamentos encontrados'}.`
      );
    } catch {
      setFeedback(
        'Não foi possível atualizar agora. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setCloudBusy(false);
    }
  };

  const handleMigrateClick = async () => {
    if (cloudBusy || pendingLocalCount === 0) return;
    setCloudBusy(true);
    try {
      const migrated = await onMigrateLocalRequests();
      if (migrated > 0) {
        setFeedback(
          `${migrated} ${migrated === 1 ? 'agendamento local enviado' : 'agendamentos locais enviados'} para a nuvem.`
        );
      } else {
        setFeedback('Não foi possível migrar os registros locais agora.');
      }
    } catch {
      setFeedback('Erro ao migrar registros locais para a nuvem.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCreateManualRequest = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (savingNewReq || newReqName.trim().length < 2) return;
    const nowIso = new Date().toISOString();
    setSavingNewReq(true);
    try {
      const result = await onCreateRequest({
        id: generateSafeDocId(),
        protocol: generateProtocol(),
        fullName: newReqName.trim().slice(0, 120),
        phone: (newReqPhone.trim() || '(00) 00000-0000').slice(0, 30),
        email: (
          newReqEmail.trim().toLowerCase() || 'nao-informado@instituto.local'
        ).slice(0, 120),
        visitType: newReqType,
        visitorsCount: Math.max(
          1,
          Math.min(20, Math.trunc(Number(newReqVisitors) || 1))
        ),
        preferredDate: newReqDate || getTodayIso(),
        preferredTime: newReqTime,
        message: newReqMessage.trim().slice(0, 600),
        lgpdAccepted: true,
        status: 'Recebido',
        adminNotes: 'Inserido manualmente pelo Painel do Usuário.',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setNewReqName('');
      setNewReqPhone('');
      setNewReqEmail('');
      setNewReqVisitors(1);
      setNewReqMessage('');
      setShowNewRequestForm(false);
      setFeedback(
        result.syncedToCloud
          ? 'Agendamento salvo na nuvem e sincronizado em tempo real.'
          : 'Agendamento salvo localmente. Conecte sua conta Google para sincronizar na nuvem.'
      );
    } catch {
      setFeedback(
        'Não foi possível salvar o agendamento agora. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setSavingNewReq(false);
    }
  };

  const handleStatusChange = async (id: string, status: VisitStatus) => {
    try {
      await onUpdateStatus(id, status);
      setFeedback(`Status atualizado para "${status}".`);
    } catch {
      setFeedback('Erro ao atualizar o status. Verifique sua conexão.');
    }
  };

  const handleSaveNotes = async (req: VisitRequest) => {
    const draft = noteDrafts[req.id];
    if (draft === undefined || draft === req.adminNotes) return;
    setSavingNotesId(req.id);
    try {
      await onUpdateNotes(req.id, draft);
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
      setFeedback('Observação interna salva.');
    } catch {
      setFeedback('Erro ao salvar a observação. Verifique sua conexão.');
    } finally {
      setSavingNotesId(null);
    }
  };

  const handleDeleteConfirm = async (id: string) => {
    try {
      await onDeleteRequest(id);
      setConfirmDeleteId(null);
      setFeedback('Agendamento excluído.');
    } catch {
      setFeedback('Erro ao excluir o agendamento. Verifique sua conexão.');
    }
  };

  const handleExportExcel = () => {
    exportRequestsToExcel(filteredRequests, content, filterDescription);
    setFeedback('Planilha Excel (.xlsx) gerada com sucesso.');
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportRequestsToPdf(filteredRequests, content, filterDescription);
      setFeedback('Relatório PDF personalizado gerado com sucesso.');
    } catch {
      setFeedback('Não foi possível gerar o PDF neste momento.');
    } finally {
      setExportingPdf(false);
    }
  };

  if (!open) return null;

  // Tela de bloqueio por senha
  if (!unlocked) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#102B70]/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-lock-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[#102B70]/10 px-6 py-4">
            <div className="flex items-center gap-2.5 text-[#102B70]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#102B70]/8">
                <Lock className="h-4 w-4 text-[#1686CF]" />
              </span>
              <h2
                id="user-lock-title"
                className="font-display text-lg font-semibold"
              >
                Painel do Usuário
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-[#52627A] hover:bg-[#F4F7F9] hover:text-[#102B70] cursor-pointer"
              aria-label="Fechar janela de acesso"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleUnlockSubmit} className="p-6 space-y-4">
            <p className="text-sm text-[#52627A] leading-relaxed">
              Informe a senha para o gerenciamento de agendamentos de visitas e
              exportação de relatórios.
            </p>

            <div>
              <label
                htmlFor="user-panel-password"
                className="block text-xs font-semibold text-[#102B70] mb-1.5"
              >
                Senha de acesso
              </label>
              <div className="relative">
                <input
                  id="user-panel-password"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Digite a senha"
                  className="w-full rounded-md border border-[#102B70]/25 px-3.5 py-2.5 pr-10 text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52627A] hover:text-[#102B70] cursor-pointer"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {authError && (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-red-700"
                >
                  {authError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#102B70]/20 px-4 py-2 text-sm font-medium text-[#102B70] hover:bg-[#F4F7F9] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#102B70] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1686CF] transition-colors cursor-pointer"
              >
                Entrar
              </button>
            </div>

            <div className="pt-3 border-t border-[#102B70]/10 text-[11px] text-[#52627A]">
              <span>
                Back-Up de Dados 100% local. Dúvidas/Suporte: (92) 98104-5023
              </span>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#102B70]/80 backdrop-blur-sm ${
        isFullscreen ? 'p-0' : 'p-2 md:p-5'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-panel-title"
      onClick={onClose}
    >
      <div
        className={`flex flex-col overflow-hidden bg-white shadow-2xl transition-all duration-150 ${
          isFullscreen
            ? 'h-screen w-screen max-w-none rounded-none'
            : 'h-[90vh] w-full max-w-6xl rounded-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#102B70]/10 px-5 md:px-6 py-4 bg-[#102B70] text-white">
          <div>
            <h2
              id="user-panel-title"
              className="font-display text-lg md:text-xl font-semibold"
            >
              Painel do Usuário · Agendamentos
            </h2>
            <p className="text-xs text-white/75 mt-0.5">
              Acompanhamento de visitas, atualização de status e exportação em
              Excel ou PDF personalizado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D6B65D] px-3.5 py-2 text-xs font-semibold text-[#102B70] hover:bg-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              {exportingPdf ? 'Gerando PDF...' : 'PDF (personalizado)'}
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
              title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
              aria-pressed={isFullscreen}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Reduzir
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Tela Cheia
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-red-600/85 hover:border-red-500 transition-colors cursor-pointer"
              title="Sair e exigir senha novamente"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-white hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Fechar painel do usuário"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Barra de sincronização em nuvem (Google Auth + Firestore) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 md:px-6 py-2.5 text-xs ${
            isCloudAdmin
              ? 'bg-[#0F766E]/8 border-[#0F766E]/20 text-[#0F766E]'
              : 'bg-[#FFF8E7] border-[#D6B65D]/40 text-[#6B4F0A]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isCloudAdmin ? (
              <Cloud className="h-4 w-4 shrink-0" />
            ) : (
              <CloudOff className="h-4 w-4 shrink-0" />
            )}
            <span className="leading-snug">
              {!authReady || cloudAdminChecking
                ? 'Verificando conexão com o banco em nuvem...'
                : isCloudAdmin
                  ? `Banco em nuvem conectado em tempo real · ${authUserEmail}`
                  : authUserEmail
                    ? `A conta ${authUserEmail} não tem permissão para ler agendamentos. Conecte a conta Google autorizada da clínica.`
                    : 'Conecte sua conta Google autorizada para receber em tempo real os agendamentos feitos por celulares e outros navegadores.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isCloudAdmin && (
              <button
                type="button"
                disabled={cloudBusy || cloudLoading}
                onClick={handleRefreshClick}
                className="inline-flex items-center gap-1 rounded-md border border-current/25 bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-white disabled:opacity-60 cursor-pointer"
                title="Buscar agendamentos mais recentes no servidor"
              >
                <RefreshCw
                  className={`h-3 w-3 ${cloudBusy || cloudLoading ? 'animate-spin' : ''}`}
                />
                {cloudBusy || cloudLoading ? 'Atualizando...' : 'Atualizar'}
              </button>
            )}
            {isCloudAdmin && pendingLocalCount > 0 && (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleMigrateClick}
                className="inline-flex items-center gap-1 rounded-md bg-[#1686CF] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#102B70] disabled:opacity-60 cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                Enviar {pendingLocalCount} local(is)
              </button>
            )}
            {isCloudAdmin || authUserEmail ? (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={isCloudAdmin ? handleGoogleDisconnect : handleGoogleConnect}
                className="rounded-md border border-current/25 bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-white disabled:opacity-60 cursor-pointer"
              >
                {isCloudAdmin ? 'Desconectar Google' : 'Trocar conta Google'}
              </button>
            ) : (
              <button
                type="button"
                disabled={cloudBusy || !authReady}
                onClick={handleGoogleConnect}
                className="rounded-md bg-[#102B70] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1686CF] disabled:opacity-60 cursor-pointer"
              >
                {cloudBusy ? 'Conectando...' : 'Conectar com Google'}
              </button>
            )}
          </div>
        </div>

        {cloudSyncError && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-2 text-xs font-medium text-red-800">
            {cloudSyncError}
          </div>
        )}

        {feedback && (
          <div className="bg-[#72DCD8]/25 border-b border-[#1686CF]/20 px-6 py-2 text-xs font-medium text-[#102B70]">
            {feedback}
          </div>
        )}

        {/* Resumo numérico */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 border-b border-[#102B70]/10 bg-[#F4F7F9] px-5 md:px-6 py-4">
          <div>
            <p className="text-xs text-[#52627A]">Total</p>
            <p className="font-display text-xl font-semibold text-[#102B70] tabular-nums">
              {requests.length}
            </p>
          </div>
          {ALL_STATUSES.map((status) => (
            <div key={status}>
              <p className="text-xs text-[#52627A]">{status}</p>
              <p className="font-display text-xl font-semibold text-[#102B70] tabular-nums">
                {counts[status]}
              </p>
            </div>
          ))}
        </div>

        {/* Busca, inserção e filtros */}
        <div className="border-b border-[#102B70]/10 px-5 md:px-6 py-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52627A]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, protocolo, e-mail ou tipo..."
                className="w-full rounded-md border border-[#102B70]/20 pl-9 pr-3 py-2 text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowNewRequestForm((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1686CF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B70] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Inserir agendamento
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['Todos', ...ALL_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#102B70] text-white'
                    : 'bg-[#F4F7F9] text-[#52627A] hover:text-[#102B70]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-4">
          {showNewRequestForm && (
            <form
              onSubmit={handleCreateManualRequest}
              className="rounded-xl border border-[#1686CF]/30 bg-[#F4F7F9] p-5 space-y-4"
            >
              <h3 className="font-display text-base font-semibold text-[#102B70]">
                Novo agendamento manual
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newReqName}
                  onChange={(e) => setNewReqName(e.target.value)}
                  placeholder="Nome completo *"
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                />
                <input
                  type="tel"
                  value={newReqPhone}
                  onChange={(e) =>
                    setNewReqPhone(formatBrazilianPhone(e.target.value))
                  }
                  placeholder="Telefone / WhatsApp"
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] tabular-nums"
                />
                <input
                  type="email"
                  value={newReqEmail}
                  onChange={(e) => setNewReqEmail(e.target.value)}
                  placeholder="E-mail"
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                />
                <select
                  value={newReqType}
                  onChange={(e) => setNewReqType(e.target.value as VisitType)}
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                >
                  {VISIT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newReqDate}
                  onChange={(e) => setNewReqDate(e.target.value)}
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] tabular-nums"
                />
                <select
                  value={newReqTime}
                  onChange={(e) =>
                    setNewReqTime(e.target.value as PreferredTimeSlot)
                  }
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newReqVisitors}
                  onChange={(e) =>
                    setNewReqVisitors(Number(e.target.value) || 1)
                  }
                  placeholder="Nº visitantes"
                  className="rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] tabular-nums"
                />
                <input
                  type="text"
                  value={newReqMessage}
                  onChange={(e) => setNewReqMessage(e.target.value)}
                  placeholder="Mensagem / observação"
                  className="md:col-span-2 rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewRequestForm(false)}
                  className="rounded-md border border-[#102B70]/20 bg-white px-4 py-2 text-xs font-medium text-[#102B70] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingNewReq}
                  className="rounded-md bg-[#102B70] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1686CF] disabled:opacity-60 cursor-pointer"
                >
                  {savingNewReq ? 'Salvando...' : 'Salvar agendamento'}
                </button>
              </div>
            </form>
          )}

          {filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#102B70]/20 py-14 px-4 text-center">
              <p className="font-display text-base font-medium text-[#102B70]">
                {cloudLoading && isCloudAdmin
                  ? 'Carregando agendamentos da nuvem...'
                  : requests.length === 0
                    ? 'Nenhuma solicitação registrada ainda.'
                    : 'Nenhum resultado para o filtro atual.'}
              </p>
              <p className="mt-1 text-xs text-[#52627A] max-w-lg mx-auto leading-relaxed">
                {cloudLoading && isCloudAdmin
                  ? 'Aguarde alguns instantes enquanto sincronizamos com o banco de dados.'
                  : 'Os agendamentos enviados pelo formulário da versão publicada aparecem aqui em tempo real e podem ser exportados em Excel ou PDF.'}
              </p>
            </div>
          ) : (
            filteredRequests.map((req) => (
              <article
                key={req.id}
                className="rounded-xl border border-[#102B70]/12 bg-white p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52627A]">
                      <span className="font-semibold text-[#102B70] tabular-nums">
                        {req.protocol}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{req.visitType}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${STATUS_STYLE_MAP[req.status]}`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#102B70]">
                      {req.fullName}
                    </h3>
                    <p className="text-sm text-[#52627A] tabular-nums">
                      {req.phone} · {req.email}
                    </p>
                    <p className="text-sm text-[#102B70] tabular-nums">
                      Data:{' '}
                      <strong>{formatDisplayDate(req.preferredDate)}</strong> ·{' '}
                      {req.preferredTime} · {req.visitorsCount}{' '}
                      {req.visitorsCount === 1 ? 'visitante' : 'visitantes'}
                    </p>
                    {req.message && (
                      <p className="pt-1 text-sm text-[#52627A]">
                        Mensagem: {req.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 min-w-[190px]">
                    <label
                      htmlFor={`status-${req.id}`}
                      className="text-xs font-medium text-[#52627A]"
                    >
                      Atualizar status
                    </label>
                    <select
                      id={`status-${req.id}`}
                      value={req.status}
                      onChange={(e) =>
                        handleStatusChange(req.id, e.target.value as VisitStatus)
                      }
                      className="rounded-md border border-[#102B70]/20 bg-[#F4F7F9] px-3 py-2 text-sm font-medium text-[#102B70]"
                    >
                      {ALL_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#102B70]/10 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-8">
                    <label
                      htmlFor={`notes-${req.id}`}
                      className="block text-xs font-medium text-[#52627A] mb-1"
                    >
                      Observações internas
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id={`notes-${req.id}`}
                        type="text"
                        maxLength={1000}
                        value={noteDrafts[req.id] ?? req.adminNotes}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleSaveNotes(req)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleSaveNotes(req);
                          }
                        }}
                        placeholder="Ex.: Retorno agendado com coordenação..."
                        className="w-full rounded-md border border-[#102B70]/15 bg-[#F4F7F9] px-3 py-2 text-sm text-[#102B70]"
                      />
                      {noteDrafts[req.id] !== undefined &&
                        noteDrafts[req.id] !== req.adminNotes && (
                          <button
                            type="button"
                            disabled={savingNotesId === req.id}
                            onClick={() => handleSaveNotes(req)}
                            className="shrink-0 rounded-md bg-[#1686CF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#102B70] disabled:opacity-60 cursor-pointer"
                          >
                            {savingNotesId === req.id ? 'Salvando...' : 'Salvar'}
                          </button>
                        )}
                    </div>
                  </div>

                  <div className="md:col-span-4 flex flex-wrap items-center md:justify-end gap-2">
                    <a
                      href={buildWhatsAppUrl(
                        `Olá, ${req.fullName}! Retornamos sobre sua solicitação de visita (${req.protocol}) no ${content.fullName} para o dia ${formatDisplayDate(req.preferredDate)}. Status atual: ${req.status}.`,
                        content.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#1686CF]/30 px-3 py-2 text-xs font-medium text-[#1686CF] hover:bg-[#1686CF] hover:text-white transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Contatar
                    </a>
                    {confirmDeleteId === req.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteConfirm(req.id)}
                          className="rounded-md bg-red-600 px-2.5 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[#102B70]/20 bg-white px-2.5 py-2 text-xs font-medium text-[#102B70] cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(req.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#102B70]/15 bg-white px-3 py-2 text-xs font-medium text-[#52627A] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                        aria-label={`Excluir agendamento ${req.protocol}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
