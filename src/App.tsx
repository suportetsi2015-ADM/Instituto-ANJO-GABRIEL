import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminPanelPage } from './components/AdminPanelPage';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MethodsSection } from './components/MethodsSection';
import { PartnershipsSection } from './components/PartnershipsSection';
import { PrivacyModal } from './components/PrivacyModal';
import { StructureSection } from './components/StructureSection';
import { TeamSection } from './components/TeamSection';
import { TherapiesSection } from './components/TherapiesSection';
import { UserPanelModal } from './components/UserPanelModal';
import { VisitSchedulingSection } from './components/VisitSchedulingSection';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import {
  BackupSnapshot,
  SiteContent,
  VisitRequest,
  VisitStatus,
  VisitType,
} from './types';
import {
  AUTO_BACKUP_PREF_KEY,
  BACKUP_STORAGE_KEY,
  CONTENT_STORAGE_KEY,
  STORAGE_KEY,
  createBackupSnapshot,
  loadAutoBackupEnabled,
  loadBackups,
  loadSiteContent,
  loadVisitRequests,
  resetSiteContent,
  saveAutoBackupEnabled,
  saveBackups,
  saveSiteContent,
  saveVisitRequests,
} from './utils/storage';

function detectAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    path.endsWith('/admin.html') ||
    path.endsWith('/admin') ||
    hash === '#/admin' ||
    hash === '#admin' ||
    params.get('painel') === 'admin'
  );
}

interface AppProps {
  forceAdminPage?: boolean;
}

export default function App({ forceAdminPage = false }: AppProps = {}) {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    () => forceAdminPage || detectAdminRoute()
  );
  const [requests, setRequests] = useState<VisitRequest[]>(() =>
    loadVisitRequests()
  );
  const [siteContent, setSiteContent] = useState<SiteContent>(() =>
    loadSiteContent()
  );
  const [backups, setBackups] = useState<BackupSnapshot[]>(() => loadBackups());
  const [autoBackupEnabled, setAutoBackupEnabled] = useState<boolean>(() =>
    loadAutoBackupEnabled()
  );
  const [lastBackupSavedAt, setLastBackupSavedAt] = useState<string | null>(
    () => loadBackups()[0]?.createdAt ?? null
  );

  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [userPanelOpen, setUserPanelOpen] = useState(false);
  const [adminUnlockedFromGate, setAdminUnlockedFromGate] = useState(false);

  const [preselectedType, setPreselectedType] = useState<VisitType | null>(
    null
  );
  const [prefilledMessage, setPrefilledMessage] = useState('');

  const didMountRef = useRef(false);
  const skipNextAutoBackupRef = useRef(false);

  const handleOpenAdmin = useCallback((alreadyUnlocked = false) => {
    setUserPanelOpen(false);
    setAdminUnlockedFromGate(alreadyUnlocked);
    setIsAdminRoute(true);
    try {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  const handleBackToSite = useCallback(() => {
    setAdminUnlockedFromGate(false);
    const baseUrl = import.meta.env.BASE_URL || '/';
    if (forceAdminPage) {
      window.location.href = `${window.location.origin}${baseUrl}`;
      return;
    }
    setIsAdminRoute(false);
    try {
      if (
        window.location.hash.toLowerCase().includes('admin') ||
        window.location.search.includes('painel=admin') ||
        window.location.pathname.toLowerCase().includes('admin')
      ) {
        window.history.replaceState({}, '', baseUrl);
      }
    } catch {
      // Ignore history restrictions in sandboxed iframes
    }
  }, [forceAdminPage]);

  // Monitora alterações de rota e atalho global (Ctrl+Shift+A / Cmd+Shift+A)
  useEffect(() => {
    if (forceAdminPage) return;
    const syncRoute = () => setIsAdminRoute(detectAdminRoute());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'a'
      ) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        event.preventDefault();
        handleOpenAdmin(false);
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [forceAdminPage, handleOpenAdmin]);

  // Sincronização entre abas (quando o Admin é aberto em link/aba separada)
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === CONTENT_STORAGE_KEY) {
        skipNextAutoBackupRef.current = true;
        setSiteContent(loadSiteContent());
      } else if (event.key === STORAGE_KEY) {
        skipNextAutoBackupRef.current = true;
        setRequests(loadVisitRequests());
      } else if (event.key === BACKUP_STORAGE_KEY) {
        const next = loadBackups();
        setBackups(next);
        setLastBackupSavedAt(next[0]?.createdAt ?? null);
      } else if (event.key === AUTO_BACKUP_PREF_KEY) {
        setAutoBackupEnabled(loadAutoBackupEnabled());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Persistência primária
  useEffect(() => {
    saveVisitRequests(requests);
  }, [requests]);

  useEffect(() => {
    saveSiteContent(siteContent);
  }, [siteContent]);

  useEffect(() => {
    saveAutoBackupEnabled(autoBackupEnabled);
  }, [autoBackupEnabled]);

  // Backup automático em tempo real (debounce de 1.2s após qualquer alteração)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (skipNextAutoBackupRef.current) {
      skipNextAutoBackupRef.current = false;
      return;
    }
    if (!autoBackupEnabled) return;

    const timer = window.setTimeout(() => {
      const snapshot = createBackupSnapshot(
        siteContent,
        requests,
        'automatico'
      );
      setBackups((prev) => {
        // Substitui o último automático se ocorreu há menos de 15s para evitar poluição
        const head = prev[0];
        const isRecentAuto =
          head &&
          head.type === 'automatico' &&
          Date.now() - new Date(head.createdAt).getTime() < 15000;
        const next = isRecentAuto
          ? [snapshot, ...prev.slice(1)]
          : [snapshot, ...prev];
        saveBackups(next);
        return next.slice(0, 15);
      });
      setLastBackupSavedAt(snapshot.createdAt);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [siteContent, requests, autoBackupEnabled]);

  const scrollToScheduling = useCallback(
    (visitType?: VisitType, customMessage?: string) => {
      if (visitType) setPreselectedType(visitType);
      if (customMessage) setPrefilledMessage(customMessage);
      const target = document.getElementById('agendamento');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    []
  );

  const handlePrefillConsumed = useCallback(() => {
    setPreselectedType(null);
    setPrefilledMessage('');
  }, []);

  const handleRequestCreated = useCallback((newRequest: VisitRequest) => {
    setRequests((prev) => [newRequest, ...prev]);
  }, []);

  const handleUpdateStatus = useCallback((id: string, status: VisitStatus) => {
    setRequests((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }, []);

  const handleUpdateNotes = useCallback((id: string, adminNotes: string) => {
    setRequests((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, adminNotes, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }, []);

  const handleDeleteRequest = useCallback((id: string) => {
    setRequests((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleUpdateContent = useCallback((next: SiteContent) => {
    setSiteContent(next);
  }, []);

  const handleResetContent = useCallback(() => {
    setSiteContent(resetSiteContent());
  }, []);

  const handleCreateManualBackup = useCallback(
    (label?: string): boolean => {
      const snapshot = createBackupSnapshot(
        siteContent,
        requests,
        'manual',
        label
      );
      const next = [snapshot, ...backups].slice(0, 15);
      const ok = saveBackups(next);
      if (ok) {
        setBackups(next);
        setLastBackupSavedAt(snapshot.createdAt);
      }
      return ok;
    },
    [siteContent, requests, backups]
  );

  const handleRestoreBackup = useCallback((snapshot: BackupSnapshot) => {
    skipNextAutoBackupRef.current = true;
    setSiteContent(snapshot.content);
    setRequests(snapshot.requests);
  }, []);

  const handleRestoreFromJson = useCallback(
    (data: { content: SiteContent; requests: VisitRequest[] }) => {
      skipNextAutoBackupRef.current = true;
      setSiteContent(data.content);
      setRequests(data.requests);
    },
    []
  );

  const handleDeleteBackup = useCallback(
    (id: string) => {
      const next = backups.filter((b) => b.id !== id);
      setBackups(next);
      saveBackups(next);
      setLastBackupSavedAt(next[0]?.createdAt ?? null);
    },
    [backups]
  );

  // Rota / tela independente: Painel do Administrador
  if (isAdminRoute) {
    return (
      <AdminPanelPage
        content={siteContent}
        requests={requests}
        backups={backups}
        autoBackupEnabled={autoBackupEnabled}
        lastBackupSavedAt={lastBackupSavedAt}
        initialUnlocked={adminUnlockedFromGate}
        onBackToSite={handleBackToSite}
        onUpdateContent={handleUpdateContent}
        onResetContent={handleResetContent}
        onToggleAutoBackup={setAutoBackupEnabled}
        onCreateManualBackup={handleCreateManualBackup}
        onRestoreBackup={handleRestoreBackup}
        onRestoreFromJson={handleRestoreFromJson}
        onDeleteBackup={handleDeleteBackup}
      />
    );
  }

  // Página institucional pública (One Page)
  return (
    <div className="min-h-screen w-full bg-white text-[#102B70] flex flex-col">
      <Header
        content={siteContent}
        onScheduleClick={() => scrollToScheduling('Conhecer o instituto')}
      />

      <main className="flex-1 w-full">
        <HeroSection
          content={siteContent}
          onScheduleClick={() => scrollToScheduling('Conhecer o instituto')}
        />

        <AboutSection content={siteContent} />

        <TherapiesSection
          content={siteContent}
          onRequestInfo={(therapyTitle) =>
            scrollToScheduling(
              'Conhecer os serviços terapêuticos',
              `Gostaria de obter informações sobre: ${therapyTitle}.`
            )
          }
        />

        <MethodsSection content={siteContent} />

        <StructureSection content={siteContent} />

        <TeamSection
          content={siteContent}
          onScheduleClick={() =>
            scrollToScheduling(
              'Conversar sobre atendimento',
              'Gostaria de agendar uma conversa com a direção do instituto.'
            )
          }
        />

        <PartnershipsSection
          content={siteContent}
          onPartnerClick={() =>
            scrollToScheduling(
              'Credenciamento / Operadoras',
              'Tenho interesse em informações sobre credenciamento ou parceria institucional.'
            )
          }
        />

        <VisitSchedulingSection
          content={siteContent}
          preselectedType={preselectedType}
          prefilledMessage={prefilledMessage}
          onPrefillConsumed={handlePrefillConsumed}
          onRequestCreated={handleRequestCreated}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />

        <ContactSection content={siteContent} />
      </main>

      <Footer
        content={siteContent}
        onOpenPrivacy={() => setPrivacyOpen(true)}
        onOpenAdmin={() => setUserPanelOpen(true)}
      />

      <WhatsAppFloatingButton
        whatsappNumber={siteContent.whatsappNumber}
        defaultMessage={siteContent.defaultWhatsAppMessage}
      />

      <PrivacyModal
        open={privacyOpen}
        content={siteContent}
        onClose={() => setPrivacyOpen(false)}
      />

      <UserPanelModal
        open={userPanelOpen}
        requests={requests}
        content={siteContent}
        onClose={() => setUserPanelOpen(false)}
        onOpenAdmin={handleOpenAdmin}
        onCreateRequest={handleRequestCreated}
        onUpdateStatus={handleUpdateStatus}
        onUpdateNotes={handleUpdateNotes}
        onDeleteRequest={handleDeleteRequest}
      />
    </div>
  );
}
