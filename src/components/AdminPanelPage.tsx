import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AlignLeft,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  HardDrive,
  Image as ImageIcon,
  Layers,
  LogOut,
  MapPin,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import {
  BackupSnapshot,
  ClinicalMethod,
  LeadershipMember,
  SiteContent,
  StructurePhoto,
  TextFormat,
  TherapyModality,
  VisitRequest,
} from '../types';
import { exportFullBackupToExcel } from '../utils/reports';
import { resolveAssetUrl, resolveLogoForDarkBg } from '../utils/assets';
import { updateTextFormatMap } from '../utils/textFormat';
import {
  exportBackupToJson,
  parseBackupJsonFile,
  readImageFileAsDataUrl,
  saveSiteContent,
  saveVisitRequests,
} from '../utils/storage';
import { TextFormatToolbar } from './TextFormatToolbar';

const ADMIN_PASSWORD = String.fromCharCode(
  65, 100, 109, 105, 110, 49, 50, 51
); // "Admin123"

interface AdminPanelPageProps {
  content: SiteContent;
  requests: VisitRequest[];
  backups: BackupSnapshot[];
  autoBackupEnabled: boolean;
  lastBackupSavedAt: string | null;
  initialUnlocked?: boolean;
  authReady: boolean;
  authUserEmail: string | null;
  isCloudAdmin: boolean;
  cloudAdminChecking: boolean;
  onBackToSite?: () => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onPublishContentToCloud: (next: SiteContent) => Promise<void>;
  onUpdateContent: (next: SiteContent) => void;
  onResetContent: () => void;
  onToggleAutoBackup: (enabled: boolean) => void;
  onCreateManualBackup: (label?: string) => boolean;
  onRestoreBackup: (snapshot: BackupSnapshot) => void;
  onRestoreFromJson: (data: {
    content: SiteContent;
    requests: VisitRequest[];
  }) => void;
  onDeleteBackup: (id: string) => void;
}

type AdminTab =
  | 'capa3d'
  | 'institucional'
  | 'especialidades'
  | 'fotos'
  | 'metodosEquipe'
  | 'contato'
  | 'alinhamento'
  | 'backup';

const THERAPY_CATEGORY_OPTIONS: TherapyModality['category'][] = [
  'Comunicação e Aprendizagem',
  'Desenvolvimento Motor',
  'Saúde Emocional',
  'Nutrição e Cuidado',
];

const PHOTO_CATEGORY_OPTIONS: StructurePhoto['category'][] = [
  'Fachada',
  'Recepção',
  'Consultórios',
  'Apoio e Acesso',
];

const TABS: { id: AdminTab; label: string; icon: typeof Sparkles }[] = [
  { id: 'capa3d', label: 'Capa e 3D', icon: Sparkles },
  { id: 'institucional', label: 'Cabeçalho, História e Rodapé', icon: Type },
  { id: 'especialidades', label: 'Especialidades', icon: Layers },
  { id: 'fotos', label: 'Fotos e Estrutura', icon: ImageIcon },
  { id: 'metodosEquipe', label: 'Métodos e Equipe', icon: Users },
  { id: 'contato', label: 'Contato e Localização', icon: MapPin },
  { id: 'alinhamento', label: 'Alinhamento', icon: AlignLeft },
  { id: 'backup', label: 'Backup e Dados', icon: Database },
];

const STATIC_FORMAT_GROUPS: {
  group: string;
  items: { key: string; label: string }[];
}[] = [
  {
    group: 'História — Rótulo e Pilares (01, 02 e 03)',
    items: [
      { key: 'history.eyebrow', label: 'Rótulo acima do título' },
      { key: 'history.pillar.0.title', label: 'Pilar 01 — Título (Propósito)' },
      { key: 'history.pillar.0.text', label: 'Pilar 01 — Descrição' },
      { key: 'history.pillar.1.title', label: 'Pilar 02 — Título (Atuação Interdisciplinar)' },
      { key: 'history.pillar.1.text', label: 'Pilar 02 — Descrição' },
      { key: 'history.pillar.2.title', label: 'Pilar 03 — Título (Legado de Amor)' },
      { key: 'history.pillar.2.text', label: 'Pilar 03 — Descrição' },
    ],
  },
  {
    group: 'Especialidades — Cabeçalho da seção',
    items: [
      { key: 'therapies.eyebrow', label: 'Rótulo acima do título' },
      { key: 'therapies.heading', label: 'Título da seção' },
      { key: 'therapies.subtitle', label: 'Subtítulo / descrição' },
    ],
  },
  {
    group: 'Métodos e Técnicas — Cabeçalho da seção',
    items: [
      { key: 'methods.eyebrow', label: 'Rótulo acima do título' },
      { key: 'methods.heading', label: 'Título da seção' },
      { key: 'methods.subtitle', label: 'Subtítulo / descrição' },
    ],
  },
  {
    group: 'Nossa Estrutura — Cabeçalho da seção',
    items: [
      { key: 'structure.eyebrow', label: 'Rótulo acima do título' },
      { key: 'structure.heading', label: 'Título da seção' },
      { key: 'structure.subtitle', label: 'Subtítulo / descrição' },
    ],
  },
  {
    group: 'Equipe e Liderança — Cabeçalho da seção',
    items: [
      { key: 'team.eyebrow', label: 'Rótulo acima do título' },
      { key: 'team.heading', label: 'Título da seção' },
      { key: 'team.subtitle', label: 'Subtítulo / descrição' },
    ],
  },
  {
    group: 'Credenciamento e Parcerias',
    items: [
      { key: 'partners.eyebrow', label: 'Rótulo acima do título' },
      { key: 'partners.heading', label: 'Título da seção' },
      { key: 'partners.subtitle', label: 'Subtítulo / descrição' },
      { key: 'partners.pillar.0.title', label: '01 — Título (Operadoras)' },
      { key: 'partners.pillar.0.text', label: '01 — Descrição' },
      { key: 'partners.pillar.1.title', label: '02 — Título (Escolas)' },
      { key: 'partners.pillar.1.text', label: '02 — Descrição' },
      { key: 'partners.pillar.2.title', label: '03 — Título (Profissionais)' },
      { key: 'partners.pillar.2.text', label: '03 — Descrição' },
    ],
  },
  {
    group: 'Agendamento de Visitas',
    items: [
      { key: 'scheduling.eyebrow', label: 'Rótulo acima do título' },
      { key: 'scheduling.heading', label: 'Título da seção' },
      { key: 'scheduling.subtitle', label: 'Subtítulo / descrição' },
      { key: 'scheduling.confirmationTitle', label: 'Confirmação — Título' },
      { key: 'scheduling.confirmationText', label: 'Confirmação — Descrição' },
      { key: 'scheduling.lgpdTitle', label: 'LGPD — Título' },
      { key: 'scheduling.lgpdText', label: 'LGPD — Descrição' },
    ],
  },
  {
    group: 'Contato e Localização — Cabeçalho da seção',
    items: [
      { key: 'contact.eyebrow', label: 'Rótulo acima do título' },
      { key: 'contact.heading', label: 'Título da seção' },
      { key: 'contact.subtitle', label: 'Subtítulo / descrição' },
    ],
  },
];

export function AdminPanelPage({
  content,
  requests,
  backups,
  autoBackupEnabled,
  lastBackupSavedAt,
  initialUnlocked = false,
  authReady,
  authUserEmail,
  isCloudAdmin,
  cloudAdminChecking,
  onBackToSite,
  onGoogleSignIn,
  onGoogleSignOut,
  onPublishContentToCloud,
  onUpdateContent,
  onResetContent,
  onToggleAutoBackup,
  onCreateManualBackup,
  onRestoreBackup,
  onRestoreFromJson,
  onDeleteBackup,
}: AdminPanelPageProps) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (initialUnlocked) {
      setUnlocked(true);
    }
  }, [initialUnlocked]);

  const [activeTab, setActiveTab] = useState<AdminTab>('capa3d');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [manualBackupLabel, setManualBackupLabel] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [savingAll, setSavingAll] = useState(false);

  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const adminExternalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${normalizedBase}admin.html`
      : `${normalizedBase}admin.html`;

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!linkCopied) return;
    const timer = window.setTimeout(() => setLinkCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [linkCopied]);

  const updateField = <K extends keyof SiteContent>(
    key: K,
    value: SiteContent[K]
  ) => {
    onUpdateContent({ ...content, [key]: value });
  };

  const setTextFormat = (key: string, patch: Partial<TextFormat>) => {
    updateField(
      'textFormats',
      updateTextFormatMap(content.textFormats, key, patch)
    );
  };

  const handleImageUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onLoaded(dataUrl);
      setFeedback('Imagem carregada e salva localmente com sucesso.');
    } catch {
      setFeedback('Não foi possível ler a imagem selecionada.');
    } finally {
      event.target.value = '';
    }
  };

  const handleRestoreJsonFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseBackupJsonFile(file);
      onRestoreFromJson(parsed);
      setFeedback(
        `Backup restaurado com sucesso (${parsed.requests.length} agendamentos e configurações).`
      );
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : 'Erro ao importar o arquivo de backup.'
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleUnlockSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setUnlocked(true);
      setAuthError('');
      setPasswordInput('');
    } else {
      setAuthError('Senha incorreta. Tente novamente.');
    }
  };

  const handleCopyAdminLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(adminExternalUrl).then(
        () => setLinkCopied(true),
        () => setFeedback('Copie o endereço exibido na barra do navegador.')
      );
    } else {
      setFeedback('Copie o endereço exibido na barra do navegador.');
    }
  };

  const handleGoToMainSite = () => {
    if (onBackToSite) {
      onBackToSite();
      return;
    }
    window.location.href = `${window.location.origin}${normalizedBase}`;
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
          'O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.'
        );
      } else {
        setFeedback(
          'Não foi possível conectar a conta Google agora. Tente novamente.'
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
      setFeedback('Conta Google desconectada.');
    } catch {
      setFeedback('Não foi possível desconectar a conta Google.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveAll = async () => {
    if (savingAll) return;
    setSavingAll(true);
    const contentSaved = saveSiteContent(content);
    saveVisitRequests(requests);

    let publishedToCloud = false;
    let cloudError: string | null = null;
    if (isCloudAdmin) {
      try {
        await onPublishContentToCloud(content);
        publishedToCloud = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('quota')) {
          cloudError =
            'Limite diário gratuito do banco de dados atingido. Salvo localmente neste navegador.';
        } else if (msg.includes('offline')) {
          cloudError =
            'Sem conexão com a internet para publicar na nuvem. Salvo localmente.';
        } else {
          cloudError =
            'Não foi possível publicar na nuvem agora. Verifique sua conexão e permissões.';
        }
      }
    }

    onCreateManualBackup(
      `Salvamento manual (${new Date().toLocaleString('pt-BR')})`
    );
    setSavingAll(false);

    if (publishedToCloud) {
      setFeedback(
        contentSaved
          ? 'Todas as alterações (cabeçalho, rodapé e textos) foram salvas e publicadas para todos os navegadores!'
          : 'Publicado para todos os navegadores! (Atenção: limite local atingido para fotos base64 muito grandes.)'
      );
      return;
    }

    if (cloudError) {
      setFeedback(cloudError);
      return;
    }

    if (!contentSaved) {
      setFeedback(
        'Atenção: limite de armazenamento local atingido. Conecte sua conta Google acima para publicar textos/rodapé na nuvem.'
      );
      return;
    }

    setFeedback(
      'Salvo apenas neste navegador. Conecte sua conta Google na barra acima para publicar em todos os navegadores.'
    );
  };

  const handleLogout = async () => {
    saveSiteContent(content);
    saveVisitRequests(requests);
    if (isCloudAdmin) {
      try {
        await onPublishContentToCloud(content);
      } catch {
        // Mantém salvo localmente mesmo se offline ao sair
      }
    }
    setUnlocked(false);
    setPasswordInput('');
    setAuthError('');
    handleGoToMainSite();
  };

  // Tela de login independente do Administrador
  if (!unlocked) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#0A1A44] via-[#102B70] to-[#115091] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="bg-[#F4F7F9] border-b border-[#102B70]/10 px-7 py-6 text-center">
            <img
              src={resolveAssetUrl(content.logoImage)}
              alt={content.fullName}
              className="mx-auto h-14 w-auto object-contain"
            />
            <div className="mt-4 flex items-center justify-center gap-2 text-[#102B70]">
              <ShieldCheck className="h-5 w-5 text-[#1686CF]" />
              <h1 className="font-display text-xl font-semibold">
                Painel do Administrador
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#52627A]">
              Acesso externo independente · Gerenciamento e Backup
            </p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="p-7 space-y-5">
            <div>
              <label
                htmlFor="admin-page-password"
                className="block text-xs font-semibold text-[#102B70] mb-1.5"
              >
                Senha do Administrador
              </label>
              <div className="relative">
                <input
                  id="admin-page-password"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Digite a senha administrativa"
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

            <button
              type="submit"
              className="w-full rounded-md bg-[#102B70] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1686CF] transition-colors cursor-pointer"
            >
              Acessar Painel
            </button>

            <div className="pt-3 border-t border-[#102B70]/10 flex items-center justify-between text-xs text-[#52627A]">
              <span>Acesso restrito</span>
              <button
                type="button"
                onClick={handleGoToMainSite}
                className="inline-flex items-center gap-1 font-medium text-[#1686CF] hover:text-[#102B70] cursor-pointer"
              >
                <span>Voltar ao site</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </form>
        </div>
        <p className="mt-5 text-[11px] text-white/65 text-center max-w-sm">
          Aviso: proteção local no navegador. As configurações e backups ficam
          armazenados neste dispositivo.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F4F7F9] text-[#102B70] flex flex-col">
      {/* Cabeçalho principal */}
      <header className="sticky top-0 z-30 bg-[#102B70] text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={resolveLogoForDarkBg(content.logoImage)}
              alt={content.fullName}
              className="hidden sm:block h-10 w-auto object-contain"
            />
            <div>
              <h1 className="font-display text-base md:text-lg font-semibold leading-tight">
                Painel do Administrador
              </h1>
              <p className="text-[11px] text-white/75">
                Infraestrutura da Página (One Page) · Backup em tempo real:{' '}
                <strong className="text-[#72DCD8]">
                  {autoBackupEnabled ? 'Ativo' : 'Pausado'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirmReset ? (
              <div className="flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5">
                <span className="text-xs text-white">Restaurar original?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetContent();
                    setConfirmReset(false);
                    setFeedback('Conteúdo restaurado para o padrão oficial.');
                  }}
                  className="rounded bg-[#D6B65D] px-2.5 py-1 text-xs font-semibold text-[#102B70] hover:bg-white cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-white/30 px-2 py-1 text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar padrões
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={savingAll}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors disabled:opacity-60 cursor-pointer"
              title="Salvar todas as alterações e publicar na nuvem"
            >
              <Save className="h-3.5 w-3.5" />
              {savingAll ? 'Salvando...' : 'Salvar'}
            </button>

            <button
              type="button"
              onClick={handleGoToMainSite}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver site
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D6B65D] px-3.5 py-1.5 text-xs font-semibold text-[#102B70] hover:bg-white transition-colors cursor-pointer"
              title="Sair do Painel do Administrador e voltar ao site"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Barra de publicação em nuvem (sincroniza cabeçalho, rodapé e textos em todos os navegadores) */}
        <div
          className={`border-t px-4 md:px-6 py-2 text-[11px] ${
            isCloudAdmin
              ? 'bg-[#0F766E]/90 border-white/10 text-white'
              : 'bg-[#FFF8E7] border-[#D6B65D]/40 text-[#6B4F0A]'
          }`}
        >
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isCloudAdmin ? (
                <Cloud className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="leading-snug">
                {!authReady || cloudAdminChecking
                  ? 'Verificando conexão com a nuvem...'
                  : isCloudAdmin
                    ? `Publicação global ativa (${authUserEmail}) — clique em "Salvar" para atualizar cabeçalho, rodapé e textos em todos os navegadores.`
                    : authUserEmail
                      ? `A conta ${authUserEmail} não tem permissão para publicar alterações globais. Use a conta autorizada da clínica.`
                      : 'Sem conexão Google: alterações ficam apenas neste navegador. Conecte a conta autorizada para atualizar cabeçalho, rodapé e textos em todos os navegadores.'}
              </span>
            </div>

            <button
              type="button"
              disabled={cloudBusy || !authReady}
              onClick={
                isCloudAdmin ? handleGoogleDisconnect : handleGoogleConnect
              }
              className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:opacity-60 cursor-pointer ${
                isCloudAdmin
                  ? 'border border-white/30 bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#102B70] text-white hover:bg-[#1686CF]'
              }`}
            >
              {cloudBusy
                ? 'Aguarde...'
                : isCloudAdmin
                  ? 'Desconectar Google'
                  : authUserEmail
                    ? 'Trocar conta Google'
                    : 'Conectar com Google'}
            </button>
          </div>
        </div>

        {/* Barra de abas */}
        <div className="border-t border-white/10 bg-[#0D235C]">
          <div className="mx-auto max-w-7xl px-4 md:px-6 py-2 flex items-center gap-1 overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setConfirmDeleteId(null);
                    setConfirmRestoreId(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#102B70]'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {feedback && (
        <div className="bg-[#72DCD8]/35 border-b border-[#1686CF]/20">
          <div className="mx-auto max-w-7xl px-4 md:px-6 py-2.5 text-xs font-semibold text-[#102B70]">
            {feedback}
          </div>
        </div>
      )}

      {/* Conteúdo principal */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 md:px-6 py-6">
        <div className="rounded-xl border border-[#102B70]/10 bg-white p-5 md:p-7 shadow-sm space-y-6">
          {/* ABA 1: CAPA E 3D */}
          {activeTab === 'capa3d' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#1686CF]/25 bg-gradient-to-r from-[#102B70] to-[#1686CF] p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Animação 3D das asas do Anjo Gabriel
                  </h2>
                  <p className="text-sm text-white/85 mt-1">
                    Ative ou pause o bater de asas na capa principal da página
                    (One Page).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateField('animateWings', !content.animateWings);
                    setFeedback(
                      !content.animateWings
                        ? 'Animação das asas ativada.'
                        : 'Animação das asas pausada.'
                    );
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    content.animateWings
                      ? 'bg-[#D6B65D] text-[#102B70] hover:bg-white'
                      : 'bg-white text-[#102B70] hover:bg-[#72DCD8]'
                  }`}
                >
                  {content.animateWings ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pausar asas (Ativa)
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Animar asas (Pausada)
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField
                  label="Conceito (acima do título)"
                  value={content.concept}
                  onChange={(v) => updateField('concept', v)}
                  format={content.textFormats?.['hero.concept']}
                  onFormatChange={(p) => setTextFormat('hero.concept', p)}
                />
                <TextField
                  label="Slogan"
                  value={content.slogan}
                  onChange={(v) => updateField('slogan', v)}
                />
                <TextField
                  label="Título principal da capa"
                  value={content.heroTitle}
                  onChange={(v) => updateField('heroTitle', v)}
                  format={content.textFormats?.['hero.title']}
                  onFormatChange={(p) => setTextFormat('hero.title', p)}
                  className="md:col-span-2"
                />
                <TextAreaField
                  label="Subtítulo da capa"
                  value={content.heroSubtitle}
                  onChange={(v) => updateField('heroSubtitle', v)}
                  format={content.textFormats?.['hero.subtitle']}
                  onFormatChange={(p) => setTextFormat('hero.subtitle', p)}
                  className="md:col-span-2"
                  rows={3}
                />
                <TextField
                  label="Botão principal"
                  value={content.heroPrimaryCta}
                  onChange={(v) => updateField('heroPrimaryCta', v)}
                />
                <TextField
                  label="Botão secundário"
                  value={content.heroSecondaryCta}
                  onChange={(v) => updateField('heroSecondaryCta', v)}
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-[#102B70]/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#102B70]">
                    Destaques da capa
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('heroHighlights', [
                        ...content.heroHighlights,
                        { title: 'Novo destaque', subtitle: 'Descrição breve' },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[#1686CF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inserir destaque
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {content.heroHighlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#102B70]/12 bg-[#F4F7F9] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#52627A]">
                          Destaque #{idx + 1}
                        </span>
                        <InlineDeleteButton
                          active={confirmDeleteId === `highlight-${idx}`}
                          onRequest={() =>
                            setConfirmDeleteId(`highlight-${idx}`)
                          }
                          onCancel={() => setConfirmDeleteId(null)}
                          onConfirm={() => {
                            updateField(
                              'heroHighlights',
                              content.heroHighlights.filter((_, i) => i !== idx)
                            );
                            setConfirmDeleteId(null);
                          }}
                          ariaLabel={`Excluir destaque ${idx + 1}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#52627A]">
                            Título
                          </span>
                          <TextFormatToolbar
                            format={
                              content.textFormats?.[`hero.highlight.${idx}.title`]
                            }
                            onChange={(p) =>
                              setTextFormat(`hero.highlight.${idx}.title`, p)
                            }
                            ariaPrefix={`Destaque ${idx + 1} título`}
                          />
                        </div>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const next = [...content.heroHighlights];
                            next[idx] = { ...next[idx], title: e.target.value };
                            updateField('heroHighlights', next);
                          }}
                          placeholder="Título"
                          className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-1.5 text-sm text-[#102B70]"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#52627A]">
                            Subtítulo
                          </span>
                          <TextFormatToolbar
                            format={
                              content.textFormats?.[
                                `hero.highlight.${idx}.subtitle`
                              ]
                            }
                            onChange={(p) =>
                              setTextFormat(`hero.highlight.${idx}.subtitle`, p)
                            }
                            ariaPrefix={`Destaque ${idx + 1} subtítulo`}
                          />
                        </div>
                        <input
                          type="text"
                          value={item.subtitle}
                          onChange={(e) => {
                            const next = [...content.heroHighlights];
                            next[idx] = {
                              ...next[idx],
                              subtitle: e.target.value,
                            };
                            updateField('heroHighlights', next);
                          }}
                          placeholder="Subtítulo"
                          className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-1.5 text-sm text-[#102B70]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: CABEÇALHO, HISTÓRIA E RODAPÉ */}
          {activeTab === 'institucional' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-display text-base font-semibold text-[#102B70]">
                  Cabeçalho, Identidade e Rodapé
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <TextField
                    label="Nome curto (marca)"
                    value={content.brandName}
                    onChange={(v) => updateField('brandName', v)}
                  />
                  <TextField
                    label="Nome institucional completo"
                    value={content.fullName}
                    onChange={(v) => updateField('fullName', v)}
                  />
                  <TextField
                    label="CNPJ"
                    value={content.cnpj}
                    onChange={(v) => updateField('cnpj', v)}
                  />
                  <TextField
                    label="Data de fundação"
                    value={content.foundedAt}
                    onChange={(v) => updateField('foundedAt', v)}
                  />
                  <TextField
                    label="Texto do botão no cabeçalho"
                    value={content.headerCtaLabel}
                    onChange={(v) => updateField('headerCtaLabel', v)}
                  />
                  <TextField
                    label="Frase de encerramento no rodapé"
                    value={content.closingPhrase}
                    onChange={(v) => updateField('closingPhrase', v)}
                    format={content.textFormats?.['footer.closingPhrase']}
                    onFormatChange={(p) =>
                      setTextFormat('footer.closingPhrase', p)
                    }
                  />
                  <TextField
                    label="Texto do link de Privacidade (LGPD)"
                    value={content.privacyLabel}
                    onChange={(v) => updateField('privacyLabel', v)}
                  />
                  <TextField
                    label="Direitos autorais (rodapé)"
                    value={content.copyrightText}
                    onChange={(v) => updateField('copyrightText', v)}
                  />
                </div>

                <div className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <img
                    src={resolveAssetUrl(content.logoImage)}
                    alt="Prévia do logo"
                    className="h-16 w-auto object-contain rounded bg-white p-2 border border-[#102B70]/10"
                  />
                  <div className="flex-1 space-y-2">
                    <TextField
                      label="URL / caminho do logotipo"
                      value={content.logoImage}
                      onChange={(v) => updateField('logoImage', v)}
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer">
                      <ImageIcon className="h-3.5 w-3.5" />
                      Enviar novo arquivo de logo
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleImageUpload(e, (url) =>
                            updateField('logoImage', url)
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-[#102B70]/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#102B70]">
                    Seção Nossa História
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('historyParagraphs', [
                        ...content.historyParagraphs,
                        'Novo parágrafo institucional.',
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[#1686CF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inserir parágrafo
                  </button>
                </div>

                <TextField
                  label="Título da seção História"
                  value={content.historyHeading}
                  onChange={(v) => updateField('historyHeading', v)}
                  format={content.textFormats?.['history.heading']}
                  onFormatChange={(p) => setTextFormat('history.heading', p)}
                />

                <div className="space-y-3">
                  {content.historyParagraphs.map((para, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#102B70]/12 bg-[#F4F7F9] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#52627A]">
                          Parágrafo {idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <TextFormatToolbar
                            format={
                              content.textFormats?.[`history.paragraph.${idx}`]
                            }
                            onChange={(p) =>
                              setTextFormat(`history.paragraph.${idx}`, p)
                            }
                            ariaPrefix={`Parágrafo ${idx + 1}`}
                          />
                          <InlineDeleteButton
                            active={confirmDeleteId === `hist-para-${idx}`}
                            onRequest={() =>
                              setConfirmDeleteId(`hist-para-${idx}`)
                            }
                            onCancel={() => setConfirmDeleteId(null)}
                            onConfirm={() => {
                              updateField(
                                'historyParagraphs',
                                content.historyParagraphs.filter(
                                  (_, i) => i !== idx
                                )
                              );
                              setConfirmDeleteId(null);
                            }}
                            ariaLabel={`Excluir parágrafo ${idx + 1}`}
                          />
                        </div>
                      </div>
                      <textarea
                        rows={3}
                        value={para}
                        onChange={(e) => {
                          const next = [...content.historyParagraphs];
                          next[idx] = e.target.value;
                          updateField('historyParagraphs', next);
                        }}
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] text-justify"
                      />
                    </div>
                  ))}
                </div>

                <TextAreaField
                  label="Citação em destaque"
                  value={content.historyQuote}
                  onChange={(v) => updateField('historyQuote', v)}
                  format={content.textFormats?.['history.quote']}
                  onFormatChange={(p) => setTextFormat('history.quote', p)}
                  rows={2}
                />

                <div className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <img
                    src={resolveAssetUrl(content.historyPhoto)}
                    alt="Prévia da foto da história"
                    className="h-24 w-32 object-cover rounded border border-[#102B70]/10 bg-white"
                  />
                  <div className="flex-1 space-y-2">
                    <TextField
                      label="URL / caminho da foto da seção História"
                      value={content.historyPhoto}
                      onChange={(v) => updateField('historyPhoto', v)}
                    />
                    <TextField
                      label="Legenda da foto"
                      value={content.historyPhotoCaption}
                      onChange={(v) => updateField('historyPhotoCaption', v)}
                      format={content.textFormats?.['history.photoCaption']}
                      onFormatChange={(p) =>
                        setTextFormat('history.photoCaption', p)
                      }
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer">
                      <ImageIcon className="h-3.5 w-3.5" />
                      Trocar foto pelo computador
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleImageUpload(e, (url) =>
                            updateField('historyPhoto', url)
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: ESPECIALIDADES */}
          {activeTab === 'especialidades' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#102B70]">
                    Especialidades e Terapias ({content.therapies.length})
                  </h2>
                  <p className="text-xs text-[#52627A]">
                    Insira, edite ou exclua especialidades e suas fotografias.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = String(
                      content.therapies.length + 1
                    ).padStart(2, '0');
                    const newItem: TherapyModality = {
                      id: `terapia-${Date.now()}`,
                      index: nextNum,
                      title: 'Nova Especialidade',
                      category: 'Comunicação e Aprendizagem',
                      summary: 'Descrição resumida do atendimento.',
                      details: 'Detalhes clínicos e abordagens utilizadas.',
                      focusAreas: ['Atendimento individualizado'],
                    };
                    updateField('therapies', [...content.therapies, newItem]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1686CF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Inserir especialidade
                </button>
              </div>

              <div className="space-y-4">
                {content.therapies.map((therapy, idx) => (
                  <div
                    key={therapy.id}
                    className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-[#102B70]">
                        {therapy.index} · {therapy.title}
                      </span>
                      <InlineDeleteButton
                        active={confirmDeleteId === `therapy-${therapy.id}`}
                        onRequest={() =>
                          setConfirmDeleteId(`therapy-${therapy.id}`)
                        }
                        onCancel={() => setConfirmDeleteId(null)}
                        onConfirm={() => {
                          updateField(
                            'therapies',
                            content.therapies.filter((t) => t.id !== therapy.id)
                          );
                          setConfirmDeleteId(null);
                        }}
                        ariaLabel={`Excluir especialidade ${therapy.title}`}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-2">
                        <TextField
                          label="Índice"
                          value={therapy.index}
                          onChange={(v) => {
                            const next = [...content.therapies];
                            next[idx] = { ...next[idx], index: v };
                            updateField('therapies', next);
                          }}
                        />
                      </div>
                      <div className="md:col-span-5">
                        <TextField
                          label="Nome"
                          value={therapy.title}
                          onChange={(v) => {
                            const next = [...content.therapies];
                            next[idx] = { ...next[idx], title: v };
                            updateField('therapies', next);
                          }}
                          format={
                            content.textFormats?.[`therapy.${therapy.id}.title`]
                          }
                          onFormatChange={(p) =>
                            setTextFormat(`therapy.${therapy.id}.title`, p)
                          }
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className="block text-xs font-semibold text-[#102B70] mb-1">
                          Categoria
                        </label>
                        <select
                          value={therapy.category}
                          onChange={(e) => {
                            const next = [...content.therapies];
                            next[idx] = {
                              ...next[idx],
                              category: e.target
                                .value as TherapyModality['category'],
                            };
                            updateField('therapies', next);
                          }}
                          className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70]"
                        >
                          {THERAPY_CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <TextAreaField
                        label="Resumo"
                        value={therapy.summary}
                        onChange={(v) => {
                          const next = [...content.therapies];
                          next[idx] = { ...next[idx], summary: v };
                          updateField('therapies', next);
                        }}
                        format={
                          content.textFormats?.[`therapy.${therapy.id}.summary`]
                        }
                        onFormatChange={(p) =>
                          setTextFormat(`therapy.${therapy.id}.summary`, p)
                        }
                        rows={2}
                        className="md:col-span-6"
                      />
                      <TextAreaField
                        label="Detalhes"
                        value={therapy.details}
                        onChange={(v) => {
                          const next = [...content.therapies];
                          next[idx] = { ...next[idx], details: v };
                          updateField('therapies', next);
                        }}
                        format={
                          content.textFormats?.[`therapy.${therapy.id}.details`]
                        }
                        onFormatChange={(p) =>
                          setTextFormat(`therapy.${therapy.id}.details`, p)
                        }
                        rows={2}
                        className="md:col-span-6"
                      />
                      <TextField
                        label="Áreas de foco (separadas por vírgula)"
                        value={therapy.focusAreas.join(', ')}
                        onChange={(v) => {
                          const next = [...content.therapies];
                          next[idx] = {
                            ...next[idx],
                            focusAreas: v
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          updateField('therapies', next);
                        }}
                        className="md:col-span-12"
                      />

                      <div className="md:col-span-12 flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                        {therapy.image ? (
                          <img
                            src={resolveAssetUrl(therapy.image)}
                            alt={therapy.title}
                            className="h-16 w-24 object-cover rounded border border-[#102B70]/15 bg-white"
                          />
                        ) : (
                          <div className="h-16 w-24 rounded border border-dashed border-[#102B70]/25 bg-white flex items-center justify-center text-[10px] text-[#52627A]">
                            Sem foto
                          </div>
                        )}
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={therapy.image ?? ''}
                            onChange={(e) => {
                              const next = [...content.therapies];
                              next[idx] = {
                                ...next[idx],
                                image: e.target.value || undefined,
                              };
                              updateField('therapies', next);
                            }}
                            placeholder="URL da imagem (ou deixe vazio para exibir o logo)"
                            className="flex-1 rounded-md border border-[#102B70]/20 bg-white px-3 py-1.5 text-xs text-[#102B70]"
                          />
                          <label className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer whitespace-nowrap">
                            <ImageIcon className="h-3.5 w-3.5" />
                            Upload foto
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) =>
                                handleImageUpload(e, (url) => {
                                  const next = [...content.therapies];
                                  next[idx] = { ...next[idx], image: url };
                                  updateField('therapies', next);
                                })
                              }
                            />
                          </label>
                          {therapy.image && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...content.therapies];
                                next[idx] = { ...next[idx], image: undefined };
                                updateField('therapies', next);
                              }}
                              className="rounded-md border border-[#102B70]/20 bg-white px-2.5 py-1.5 text-xs text-[#52627A] hover:text-red-700 cursor-pointer"
                            >
                              Limpar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA 4: FOTOS E ESTRUTURA */}
          {activeTab === 'fotos' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#102B70]">
                    Galeria da Estrutura ({content.structurePhotos.length} fotos)
                  </h2>
                  <p className="text-xs text-[#52627A]">
                    Adicione novas fotos pelo computador ou URL, edite legendas ou
                    exclua registros. Fotos enviadas ficam salvas localmente neste
                    navegador — para exibir em outros navegadores/dispositivos,
                    use URL HTTPS pública ou restaure o Backup (JSON).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-md bg-[#1686CF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer">
                    <Plus className="h-3.5 w-3.5" />
                    Inserir foto (upload)
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) =>
                        handleImageUpload(e, (url) => {
                          const nextNum = content.structurePhotos.length + 1;
                          const newPhoto: StructurePhoto = {
                            id: `foto-${Date.now()}`,
                            captionIndex: `Figura ${nextNum}`,
                            title: `Novo ambiente ${nextNum}`,
                            category: 'Consultórios',
                            description: 'Descrição do ambiente.',
                            image: url,
                          };
                          updateField('structurePhotos', [
                            ...content.structurePhotos,
                            newPhoto,
                          ]);
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextNum = content.structurePhotos.length + 1;
                      const newPhoto: StructurePhoto = {
                        id: `foto-${Date.now()}`,
                        captionIndex: `Figura ${nextNum}`,
                        title: `Novo ambiente ${nextNum}`,
                        category: 'Consultórios',
                        description: 'Descrição do ambiente.',
                        image: content.historyPhoto,
                      };
                      updateField('structurePhotos', [
                        ...content.structurePhotos,
                        newPhoto,
                      ]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#102B70] hover:bg-[#F4F7F9] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inserir por URL
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {content.structurePhotos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={resolveAssetUrl(photo.image)}
                        alt={photo.title}
                        className="h-24 w-28 shrink-0 object-cover rounded-lg border border-[#102B70]/15 bg-white"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#102B70] truncate">
                            {photo.captionIndex}
                          </span>
                          <InlineDeleteButton
                            active={confirmDeleteId === `photo-${photo.id}`}
                            onRequest={() =>
                              setConfirmDeleteId(`photo-${photo.id}`)
                            }
                            onCancel={() => setConfirmDeleteId(null)}
                            onConfirm={() => {
                              updateField(
                                'structurePhotos',
                                content.structurePhotos.filter(
                                  (p) => p.id !== photo.id
                                )
                              );
                              setConfirmDeleteId(null);
                            }}
                            ariaLabel={`Excluir foto ${photo.title}`}
                          />
                        </div>
                        <label className="inline-flex items-center gap-1 rounded-md border border-[#102B70]/20 bg-white px-2.5 py-1 text-[11px] font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer">
                          <ImageIcon className="h-3 w-3" />
                          Trocar imagem
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) =>
                              handleImageUpload(e, (url) => {
                                const next = [...content.structurePhotos];
                                next[idx] = { ...next[idx], image: url };
                                updateField('structurePhotos', next);
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <TextField
                        label="Legenda (ex: Figura 1)"
                        value={photo.captionIndex}
                        onChange={(v) => {
                          const next = [...content.structurePhotos];
                          next[idx] = { ...next[idx], captionIndex: v };
                          updateField('structurePhotos', next);
                        }}
                      />
                      <div>
                        <label className="block text-xs font-semibold text-[#102B70] mb-1">
                          Categoria
                        </label>
                        <select
                          value={photo.category}
                          onChange={(e) => {
                            const next = [...content.structurePhotos];
                            next[idx] = {
                              ...next[idx],
                              category: e.target
                                .value as StructurePhoto['category'],
                            };
                            updateField('structurePhotos', next);
                          }}
                          className="w-full rounded-md border border-[#102B70]/20 bg-white px-2.5 py-2 text-sm text-[#102B70]"
                        >
                          {PHOTO_CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <TextField
                      label="Título"
                      value={photo.title}
                      onChange={(v) => {
                        const next = [...content.structurePhotos];
                        next[idx] = { ...next[idx], title: v };
                        updateField('structurePhotos', next);
                      }}
                      format={content.textFormats?.[`photo.${photo.id}.title`]}
                      onFormatChange={(p) =>
                        setTextFormat(`photo.${photo.id}.title`, p)
                      }
                    />
                    <TextAreaField
                      label="Descrição"
                      value={photo.description}
                      onChange={(v) => {
                        const next = [...content.structurePhotos];
                        next[idx] = { ...next[idx], description: v };
                        updateField('structurePhotos', next);
                      }}
                      format={
                        content.textFormats?.[`photo.${photo.id}.description`]
                      }
                      onFormatChange={(p) =>
                        setTextFormat(`photo.${photo.id}.description`, p)
                      }
                      rows={2}
                    />
                    <TextField
                      label="URL da imagem"
                      value={photo.image}
                      onChange={(v) => {
                        const next = [...content.structurePhotos];
                        next[idx] = { ...next[idx], image: v };
                        updateField('structurePhotos', next);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA 5: MÉTODOS E EQUIPE */}
          {activeTab === 'metodosEquipe' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-[#102B70]">
                    Métodos e Técnicas ({content.methods.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const nextNum = String(content.methods.length + 1).padStart(
                        2,
                        '0'
                      );
                      const newMethod: ClinicalMethod = {
                        id: `metodo-${Date.now()}`,
                        index: nextNum,
                        title: 'Novo Método',
                        subtitle: '',
                        description: 'Descrição técnica baseada em evidências.',
                        highlights: [],
                      };
                      updateField('methods', [...content.methods, newMethod]);
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1686CF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inserir método
                  </button>
                </div>

                <div className="space-y-3">
                  {content.methods.map((method, idx) => (
                    <div
                      key={method.id}
                      className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-semibold text-[#102B70]">
                          {method.index} · {method.title}
                        </span>
                        <InlineDeleteButton
                          active={confirmDeleteId === `method-${method.id}`}
                          onRequest={() =>
                            setConfirmDeleteId(`method-${method.id}`)
                          }
                          onCancel={() => setConfirmDeleteId(null)}
                          onConfirm={() => {
                            updateField(
                              'methods',
                              content.methods.filter((m) => m.id !== method.id)
                            );
                            setConfirmDeleteId(null);
                          }}
                          ariaLabel={`Excluir método ${method.title}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-2">
                          <TextField
                            label="Índice"
                            value={method.index}
                            onChange={(v) => {
                              const next = [...content.methods];
                              next[idx] = { ...next[idx], index: v };
                              updateField('methods', next);
                            }}
                          />
                        </div>
                        <div className="md:col-span-5">
                          <TextField
                            label="Nome do método"
                            value={method.title}
                            onChange={(v) => {
                              const next = [...content.methods];
                              next[idx] = { ...next[idx], title: v };
                              updateField('methods', next);
                            }}
                            format={
                              content.textFormats?.[`method.${method.id}.title`]
                            }
                            onFormatChange={(p) =>
                              setTextFormat(`method.${method.id}.title`, p)
                            }
                          />
                        </div>
                        <div className="md:col-span-5">
                          <TextField
                            label="Subtítulo (opcional)"
                            value={method.subtitle ?? ''}
                            onChange={(v) => {
                              const next = [...content.methods];
                              next[idx] = {
                                ...next[idx],
                                subtitle: v || undefined,
                              };
                              updateField('methods', next);
                            }}
                            format={
                              content.textFormats?.[
                                `method.${method.id}.subtitle`
                              ]
                            }
                            onFormatChange={(p) =>
                              setTextFormat(`method.${method.id}.subtitle`, p)
                            }
                          />
                        </div>
                        <TextAreaField
                          label="Descrição"
                          value={method.description}
                          onChange={(v) => {
                            const next = [...content.methods];
                            next[idx] = { ...next[idx], description: v };
                            updateField('methods', next);
                          }}
                          format={
                            content.textFormats?.[
                              `method.${method.id}.description`
                            ]
                          }
                          onFormatChange={(p) =>
                            setTextFormat(`method.${method.id}.description`, p)
                          }
                          rows={2}
                          className="md:col-span-12"
                        />
                        <TextField
                          label="Destaques (separados por vírgula)"
                          value={(method.highlights ?? []).join(', ')}
                          onChange={(v) => {
                            const next = [...content.methods];
                            const arr = v
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            next[idx] = {
                              ...next[idx],
                              highlights: arr.length ? arr : undefined,
                            };
                            updateField('methods', next);
                          }}
                          className="md:col-span-12"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-[#102B70]/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#102B70]">
                    Equipe e Liderança ({content.leadership.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const newMember: LeadershipMember = {
                        id: `membro-${Date.now()}`,
                        monogram: 'AG',
                        name: 'Nome do Profissional',
                        role: 'Especialidade / Cargo',
                        credentials: '',
                        bio: 'Apresentação profissional breve.',
                      };
                      updateField('leadership', [
                        ...content.leadership,
                        newMember,
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1686CF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inserir profissional
                  </button>
                </div>

                <div className="space-y-3">
                  {content.leadership.map((member, idx) => (
                    <div
                      key={member.id}
                      className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-semibold text-[#102B70]">
                          {member.name}
                        </span>
                        <InlineDeleteButton
                          active={confirmDeleteId === `member-${member.id}`}
                          onRequest={() =>
                            setConfirmDeleteId(`member-${member.id}`)
                          }
                          onCancel={() => setConfirmDeleteId(null)}
                          onConfirm={() => {
                            updateField(
                              'leadership',
                              content.leadership.filter(
                                (m) => m.id !== member.id
                              )
                            );
                            setConfirmDeleteId(null);
                          }}
                          ariaLabel={`Excluir profissional ${member.name}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-2">
                          <TextField
                            label="Iniciais"
                            value={member.monogram}
                            onChange={(v) => {
                              const next = [...content.leadership];
                              next[idx] = {
                                ...next[idx],
                                monogram: v.slice(0, 3).toUpperCase(),
                              };
                              updateField('leadership', next);
                            }}
                          />
                        </div>
                        <div className="md:col-span-4">
                          <TextField
                            label="Nome"
                            value={member.name}
                            onChange={(v) => {
                              const next = [...content.leadership];
                              next[idx] = { ...next[idx], name: v };
                              updateField('leadership', next);
                            }}
                            format={
                              content.textFormats?.[`member.${member.id}.name`]
                            }
                            onFormatChange={(p) =>
                              setTextFormat(`member.${member.id}.name`, p)
                            }
                          />
                        </div>
                        <div className="md:col-span-3">
                          <TextField
                            label="Cargo / Função"
                            value={member.role}
                            onChange={(v) => {
                              const next = [...content.leadership];
                              next[idx] = { ...next[idx], role: v };
                              updateField('leadership', next);
                            }}
                            format={
                              content.textFormats?.[`member.${member.id}.role`]
                            }
                            onFormatChange={(p) =>
                              setTextFormat(`member.${member.id}.role`, p)
                            }
                          />
                        </div>
                        <div className="md:col-span-3">
                          <TextField
                            label="Registro (ex: CRFa)"
                            value={member.credentials ?? ''}
                            onChange={(v) => {
                              const next = [...content.leadership];
                              next[idx] = {
                                ...next[idx],
                                credentials: v || undefined,
                              };
                              updateField('leadership', next);
                            }}
                            format={
                              content.textFormats?.[
                                `member.${member.id}.credentials`
                              ]
                            }
                            onFormatChange={(p) =>
                              setTextFormat(
                                `member.${member.id}.credentials`,
                                p
                              )
                            }
                          />
                        </div>
                        <TextAreaField
                          label="Biografia"
                          value={member.bio}
                          onChange={(v) => {
                            const next = [...content.leadership];
                            next[idx] = { ...next[idx], bio: v };
                            updateField('leadership', next);
                          }}
                          format={
                            content.textFormats?.[`member.${member.id}.bio`]
                          }
                          onFormatChange={(p) =>
                            setTextFormat(`member.${member.id}.bio`, p)
                          }
                          rows={2}
                          className="md:col-span-12"
                        />
                        <div className="md:col-span-12 flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-[#102B70]/10">
                          {member.photo ? (
                            <img
                              src={resolveAssetUrl(member.photo)}
                              alt={member.name}
                              className="h-16 w-16 rounded-lg object-cover object-top border border-[#102B70]/15 bg-white"
                            />
                          ) : (
                            <div className="h-16 w-16 rounded-lg border border-dashed border-[#102B70]/25 bg-white flex items-center justify-center text-xs font-semibold text-[#52627A]">
                              {member.monogram}
                            </div>
                          )}
                          <div className="flex-1 flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={member.photo ?? ''}
                              onChange={(e) => {
                                const next = [...content.leadership];
                                next[idx] = {
                                  ...next[idx],
                                  photo: e.target.value,
                                };
                                updateField('leadership', next);
                              }}
                              placeholder="URL da foto (ou deixe vazio para exibir as iniciais)"
                              className="flex-1 rounded-md border border-[#102B70]/20 bg-white px-3 py-1.5 text-xs text-[#102B70]"
                            />
                            <label className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer whitespace-nowrap">
                              <ImageIcon className="h-3.5 w-3.5" />
                              Upload foto
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) =>
                                  handleImageUpload(e, (url) => {
                                    const next = [...content.leadership];
                                    next[idx] = { ...next[idx], photo: url };
                                    updateField('leadership', next);
                                  })
                                }
                              />
                            </label>
                            {member.photo && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...content.leadership];
                                  next[idx] = { ...next[idx], photo: '' };
                                  updateField('leadership', next);
                                }}
                                className="rounded-md border border-[#102B70]/20 bg-white px-2.5 py-1.5 text-xs text-[#52627A] hover:text-red-700 cursor-pointer"
                              >
                                Limpar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ABA 6: CONTATO E LOCALIZAÇÃO */}
          {activeTab === 'contato' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#102B70]">
                  Contato, Endereço e Localização
                </h2>
                <p className="text-xs text-[#52627A]">
                  Todas as alterações atualizam imediatamente o rodapé, o botão
                  de WhatsApp e a seção de contato.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField
                  label="Endereço completo no rodapé"
                  value={content.footerAddress}
                  onChange={(v) => updateField('footerAddress', v)}
                  format={content.textFormats?.['footer.address']}
                  onFormatChange={(p) => setTextFormat('footer.address', p)}
                  className="md:col-span-2"
                />
                <TextField
                  label="Linha de endereço (Contato)"
                  value={content.addressLine}
                  onChange={(v) => updateField('addressLine', v)}
                />
                <TextField
                  label="Cidade / UF / CEP (Contato)"
                  value={content.addressCityState}
                  onChange={(v) => updateField('addressCityState', v)}
                />
                <TextField
                  label="Telefone exibido"
                  value={content.phoneDisplay}
                  onChange={(v) => updateField('phoneDisplay', v)}
                />
                <TextField
                  label="WhatsApp exibido"
                  value={content.whatsappDisplay}
                  onChange={(v) => updateField('whatsappDisplay', v)}
                />
                <TextField
                  label="Número WhatsApp (somente dígitos com DDI 55)"
                  value={content.whatsappNumber}
                  onChange={(v) => updateField('whatsappNumber', v)}
                />
                <TextField
                  label="E-mail institucional"
                  value={content.email}
                  onChange={(v) => updateField('email', v)}
                />
                <TextField
                  label="Instagram (@usuario)"
                  value={content.instagramHandle}
                  onChange={(v) => updateField('instagramHandle', v)}
                />
                <TextField
                  label="Link do Instagram"
                  value={content.instagramUrl}
                  onChange={(v) => updateField('instagramUrl', v)}
                />
                <TextAreaField
                  label="Mensagem padrão do WhatsApp"
                  value={content.defaultWhatsAppMessage}
                  onChange={(v) => updateField('defaultWhatsAppMessage', v)}
                  rows={2}
                  className="md:col-span-2"
                />
                <TextAreaField
                  label="Horário de atendimento (uma linha por horário)"
                  value={content.openingHours.join('\n')}
                  onChange={(v) =>
                    updateField(
                      'openingHours',
                      v
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean)
                    )
                  }
                  rows={3}
                  className="md:col-span-2"
                />
                <TextField
                  label="Link Google Maps"
                  value={content.googleMapsUrl}
                  onChange={(v) => updateField('googleMapsUrl', v)}
                  className="md:col-span-2"
                />
                <TextField
                  label="URL do mapa incorporado (iframe)"
                  value={content.mapEmbedUrl}
                  onChange={(v) => updateField('mapEmbedUrl', v)}
                  className="md:col-span-2"
                />
              </div>
            </div>
          )}

          {/* ABA 7: BACKUP E DADOS */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              {/* Status do Backup em Tempo Real */}
              <div className="rounded-xl border border-[#1686CF]/25 bg-gradient-to-r from-[#102B70] to-[#1686CF] p-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-5 w-5 text-[#72DCD8]" />
                    <h2 className="font-display text-lg font-semibold">
                      Backup em Tempo Real e Manual
                    </h2>
                  </div>
                  <p className="text-sm text-white/85">
                    Salva automaticamente todas as alterações de cadastro,
                    fotos, especialidades, visitantes e agendamentos neste
                    navegador.
                  </p>
                  <p className="text-xs text-[#72DCD8] tabular-nums">
                    Último salvamento automático:{' '}
                    {lastBackupSavedAt
                      ? new Date(lastBackupSavedAt).toLocaleString('pt-BR')
                      : 'Aguardando primeira alteração'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onToggleAutoBackup(!autoBackupEnabled);
                    setFeedback(
                      !autoBackupEnabled
                        ? 'Backup automático em tempo real ativado.'
                        : 'Backup automático pausado.'
                    );
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    autoBackupEnabled
                      ? 'bg-[#D6B65D] text-[#102B70] hover:bg-white'
                      : 'bg-white text-[#102B70] hover:bg-[#72DCD8]'
                  }`}
                >
                  {autoBackupEnabled ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Automático Ativo
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Ativar Automático
                    </>
                  )}
                </button>
              </div>

              {/* Resumo de dados atuais */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Agendamentos', value: requests.length },
                  { label: 'Especialidades', value: content.therapies.length },
                  {
                    label: 'Fotos e Estrutura',
                    value: content.structurePhotos.length,
                  },
                  { label: 'Métodos', value: content.methods.length },
                  { label: 'Equipe', value: content.leadership.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-[#102B70]/12 bg-[#F4F7F9] px-4 py-3"
                  >
                    <p className="text-xs text-[#52627A]">{stat.label}</p>
                    <p className="font-display text-2xl font-semibold text-[#102B70] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Ações de Backup Manual & Exportação */}
              <div className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-5 space-y-4">
                <h3 className="font-display text-base font-semibold text-[#102B70]">
                  Criar Backup Manual / Exportar ou Importar
                </h3>

                <div className="flex flex-col md:flex-row gap-3">
                  <input
                    type="text"
                    value={manualBackupLabel}
                    onChange={(e) => setManualBackupLabel(e.target.value)}
                    placeholder="Nome opcional (ex.: Fechamento semanal)"
                    className="flex-1 rounded-md border border-[#102B70]/20 bg-white px-3.5 py-2 text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const ok = onCreateManualBackup(manualBackupLabel);
                      setManualBackupLabel('');
                      setFeedback(
                        ok
                          ? 'Backup manual salvo com sucesso no histórico.'
                          : 'Não foi possível gravar o backup (espaço local insuficiente).'
                      );
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#102B70] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1686CF] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Database className="h-3.5 w-3.5" />
                    Gerar backup agora
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#102B70]/10">
                  <button
                    type="button"
                    onClick={() => {
                      exportBackupToJson(
                        content,
                        requests,
                        manualBackupLabel || undefined
                      );
                      setFeedback('Arquivo de backup (.json) baixado.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1686CF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102B70] transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar backup completo (.json)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportFullBackupToExcel(content, requests);
                      setFeedback(
                        'Planilha Excel com todos os dados exportada.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Exportar tudo em Excel (.xlsx)
                  </button>

                  <label className="inline-flex items-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-4 py-2 text-xs font-semibold text-[#102B70] hover:bg-[#102B70]/5 transition-colors cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Restaurar de arquivo (.json)
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="sr-only"
                      onChange={handleRestoreJsonFile}
                    />
                  </label>
                </div>
              </div>

              {/* Link externo do Painel do Administrador */}
              <div className="rounded-xl border border-[#102B70]/12 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#102B70]">
                    Link independente deste Painel do Administrador
                  </p>
                  <p className="text-xs text-[#52627A] truncate mt-0.5 tabular-nums">
                    {adminExternalUrl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAdminLink}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#102B70]/20 bg-[#F4F7F9] px-3.5 py-2 text-xs font-semibold text-[#102B70] hover:bg-[#102B70] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar link
                    </>
                  )}
                </button>
              </div>

              {/* Histórico de snapshots */}
              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold text-[#102B70]">
                  Histórico de Backups ({backups.length})
                </h3>

                {backups.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#102B70]/20 py-10 text-center text-sm text-[#52627A]">
                    Nenhum snapshot salvo ainda. Clique em{' '}
                    <strong>Gerar backup agora</strong> ou faça uma edição com o
                    modo automático ativo.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {backups.map((bkp) => (
                      <div
                        key={bkp.id}
                        className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                                bkp.type === 'manual'
                                  ? 'bg-[#102B70] text-white'
                                  : 'bg-[#72DCD8]/35 text-[#102B70]'
                              }`}
                            >
                              {bkp.type === 'manual' ? 'Manual' : 'Automático'}
                            </span>
                            <span className="font-display text-sm font-semibold text-[#102B70] truncate">
                              {bkp.label}
                            </span>
                          </div>
                          <p className="text-xs text-[#52627A] tabular-nums">
                            {new Date(bkp.createdAt).toLocaleString('pt-BR')} ·{' '}
                            {bkp.stats.requestsCount} agendamentos ·{' '}
                            {bkp.stats.therapiesCount} especialidades ·{' '}
                            {bkp.stats.photosCount} fotos ·{' '}
                            {bkp.stats.methodsCount} métodos ·{' '}
                            {bkp.stats.leadershipCount} equipe
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              exportBackupToJson(
                                bkp.content,
                                bkp.requests,
                                bkp.label
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#102B70]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#102B70] hover:bg-[#102B70]/5 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            .json
                          </button>

                          {confirmRestoreId === bkp.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onRestoreBackup(bkp);
                                  setConfirmRestoreId(null);
                                  setFeedback(
                                    `Estado restaurado a partir de: ${bkp.label}.`
                                  );
                                }}
                                className="rounded-md bg-[#1686CF] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#102B70] cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(null)}
                                className="rounded-md border border-[#102B70]/20 bg-white px-2 py-1.5 text-xs text-[#102B70] cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRestoreId(bkp.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#1686CF]/35 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1686CF] hover:bg-[#1686CF] hover:text-white transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restaurar
                            </button>
                          )}

                          <InlineDeleteButton
                            active={confirmDeleteId === `bkp-${bkp.id}`}
                            onRequest={() =>
                              setConfirmDeleteId(`bkp-${bkp.id}`)
                            }
                            onCancel={() => setConfirmDeleteId(null)}
                            onConfirm={() => {
                              onDeleteBackup(bkp.id);
                              setConfirmDeleteId(null);
                            }}
                            ariaLabel={`Excluir backup ${bkp.label}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ABA 8: ALINHAMENTO E NEGRITO DOS TEXTOS FIXOS */}
          {activeTab === 'alinhamento' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#102B70]">
                    Alinhamento e Negrito dos Textos da Página
                  </h2>
                  <p className="text-xs text-[#52627A] mt-0.5">
                    Ajuste apenas alinhamento (esquerda, centro, direita,
                    justificar) e negrito sem alterar fontes, tamanhos ou
                    posições. Os textos editáveis das outras abas também já
                    possuem os botões logo acima de cada campo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateField('textFormats', {});
                    setFeedback(
                      'Formatações de alinhamento e negrito restauradas para o padrão.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#102B70]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#102B70] hover:bg-[#F4F7F9] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar padrão
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {STATIC_FORMAT_GROUPS.map((section) => (
                  <div
                    key={section.group}
                    className="rounded-xl border border-[#102B70]/12 bg-[#F4F7F9] p-4 space-y-2.5"
                  >
                    <h3 className="font-display text-xs font-semibold text-[#102B70]">
                      {section.group}
                    </h3>
                    <div className="divide-y divide-[#102B70]/10 rounded-lg border border-[#102B70]/10 bg-white">
                      {section.items.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <span className="text-xs text-[#52627A] truncate">
                            {item.label}
                          </span>
                          <TextFormatToolbar
                            format={content.textFormats?.[item.key]}
                            onChange={(p) => setTextFormat(item.key, p)}
                            ariaPrefix={`${section.group} — ${item.label}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  format?: TextFormat;
  onFormatChange?: (patch: Partial<TextFormat>) => void;
}

function TextField({
  label,
  value,
  onChange,
  className = '',
  format,
  onFormatChange,
}: TextFieldProps) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#102B70] truncate">
          {label}
        </label>
        {onFormatChange && (
          <TextFormatToolbar
            format={format}
            onChange={onFormatChange}
            ariaPrefix={label}
          />
        )}
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/15"
      />
    </div>
  );
}

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  className?: string;
  format?: TextFormat;
  onFormatChange?: (patch: Partial<TextFormat>) => void;
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
  className = '',
  format,
  onFormatChange,
}: TextAreaFieldProps) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#102B70] truncate">
          {label}
        </label>
        {onFormatChange && (
          <TextFormatToolbar
            format={format}
            onChange={onFormatChange}
            ariaPrefix={label}
          />
        )}
      </div>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-[#102B70]/20 bg-white px-3 py-2 text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/15 resize-y"
      />
    </div>
  );
}

interface InlineDeleteButtonProps {
  active: boolean;
  onRequest: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  ariaLabel: string;
}

function InlineDeleteButton({
  active,
  onRequest,
  onConfirm,
  onCancel,
  ariaLabel,
}: InlineDeleteButtonProps) {
  if (active) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
        >
          Confirmar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-[#102B70]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#102B70] cursor-pointer"
        >
          Não
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onRequest}
      className="inline-flex items-center gap-1 rounded-md border border-[#102B70]/15 bg-white px-2.5 py-1.5 text-xs font-medium text-[#52627A] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
      aria-label={ariaLabel}
    >
      <Trash2 className="h-3.5 w-3.5" />
      Excluir
    </button>
  );
}
