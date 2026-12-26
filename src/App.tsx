import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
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
import { auth, googleProvider } from './firebase';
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
import {
  saveSiteContentToCloud,
  subscribeSiteContentPublic,
} from './utils/siteContentDb';
import {
  checkUserIsAuthorizedAdmin,
  deleteVisitRequestDoc,
  fetchVisitRequestsOnce,
  submitVisitRequestToCloud,
  subscribeVisitRequests,
  updateVisitRequestNotes,
  updateVisitRequestStatus,
} from './utils/visitRequestsDb';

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
  const [localRequests, setLocalRequests] = useState<VisitRequest[]>(() =>
    loadVisitRequests()
  );
  const [cloudRequests, setCloudRequests] = useState<VisitRequest[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [cloudAdminChecking, setCloudAdminChecking] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const requests = useMemo(
    () => (isCloudAdmin ? cloudRequests : localRequests),
    [isCloudAdmin, cloudRequests, localRequests]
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
  const siteContentRef = useRef<SiteContent>(siteContent);
  const isAdminRouteRef = useRef<boolean>(isAdminRoute);
  const loadedInitialCloudSettingsRef = useRef(false);

  useEffect(() => {
    siteContentRef.current = siteContent;
  }, [siteContent]);

  useEffect(() => {
    isAdminRouteRef.current = isAdminRoute;
  }, [isAdminRoute]);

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
        setLocalRequests(loadVisitRequests());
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

  // Monitora autenticação Google para acesso administrativo seguro em nuvem
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthReady(true);
      setCloudSyncError(null);

      if (!user) {
        setIsCloudAdmin(false);
        setCloudRequests([]);
        setCloudAdminChecking(false);
        return;
      }

      setCloudAdminChecking(true);
      try {
        const authorized = await checkUserIsAuthorizedAdmin(
          user.uid,
          user.email,
          user.emailVerified
        );
        if (!active) return;
        setIsCloudAdmin(authorized);
        if (!authorized) {
          setCloudRequests([]);
        }
      } catch {
        if (!active) return;
        setIsCloudAdmin(false);
        setCloudRequests([]);
        setCloudSyncError(
          'Não foi possível validar as permissões da conta Google no momento.'
        );
      } finally {
        if (active) setCloudAdminChecking(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Escuta agendamentos em tempo real na nuvem apenas para administradores autenticados
  useEffect(() => {
    if (!authReady || !authUser || !isCloudAdmin) {
      setCloudLoading(false);
      return;
    }
    setCloudSyncError(null);
    setCloudLoading(true);
    const unsubscribe = subscribeVisitRequests(
      (items) => {
        setCloudRequests(items);
        setCloudSyncError(null);
        setCloudLoading(false);
      },
      (error) => {
        setCloudLoading(false);
        const msg = error.message.toLowerCase();
        if (msg.includes('quota')) {
          setCloudSyncError(
            'Limite diário gratuito do banco de dados atingido. Os dados voltam a sincronizar após o reset.'
          );
        } else if (msg.includes('permission') || msg.includes('insufficient')) {
          setCloudSyncError(
            'Permissão negada ao ler agendamentos. Confirme se entrou com a conta Google autorizada e com e-mail verificado.'
          );
        } else if (msg.includes('index') || msg.includes('precondition')) {
          setCloudSyncError(
            'Índice do banco de dados em preparação. Clique em "Atualizar" em alguns instantes.'
          );
        } else if (msg.includes('offline')) {
          setCloudSyncError(
            'Sem conexão com o banco de dados no momento. Verifique sua internet e clique em "Atualizar".'
          );
        } else {
          setCloudSyncError(
            `Erro ao sincronizar agendamentos em nuvem (${error.message}).`
          );
        }
      }
    );
    return unsubscribe;
  }, [authReady, authUser, isCloudAdmin]);

  // Carrega e escuta em tempo real as configurações públicas (cabeçalho, rodapé, textos)
  useEffect(() => {
    const unsubscribe = subscribeSiteContentPublic(
      () => siteContentRef.current,
      (merged) => {
        // No Painel do Administrador, aplica apenas a carga inicial para não sobrescrever digitação em andamento
        if (isAdminRouteRef.current && loadedInitialCloudSettingsRef.current) {
          return;
        }
        loadedInitialCloudSettingsRef.current = true;
        skipNextAutoBackupRef.current = true;
        setSiteContent(merged);
      }
    );
    return unsubscribe;
  }, []);

  // Persistência local (apenas registros legados / conteúdo do site / preferências)
  useEffect(() => {
    saveVisitRequests(localRequests);
  }, [localRequests]);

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

  // Envio público da One Page: grava diretamente no Firestore em nuvem
  const handlePublicRequestCreated = useCallback(
    async (newRequest: VisitRequest): Promise<VisitRequest> => {
      return submitVisitRequestToCloud(newRequest, false);
    },
    []
  );

  // Cadastro manual pelo Painel do Usuário
  const handleManualRequestCreated = useCallback(
    async (
      newRequest: VisitRequest
    ): Promise<{ saved: VisitRequest; syncedToCloud: boolean }> => {
      if (isCloudAdmin) {
        const saved = await submitVisitRequestToCloud(newRequest, true);
        return { saved, syncedToCloud: true };
      }
      setLocalRequests((prev) => [newRequest, ...prev]);
      return { saved: newRequest, syncedToCloud: false };
    },
    [isCloudAdmin]
  );

  const handleUpdateStatus = useCallback(
    async (id: string, status: VisitStatus) => {
      if (isCloudAdmin) {
        await updateVisitRequestStatus(id, status);
        return;
      }
      setLocalRequests((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item
        )
      );
    },
    [isCloudAdmin]
  );

  const handleUpdateNotes = useCallback(
    async (id: string, adminNotes: string) => {
      if (isCloudAdmin) {
        await updateVisitRequestNotes(id, adminNotes);
        return;
      }
      setLocalRequests((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, adminNotes, updatedAt: new Date().toISOString() }
            : item
        )
      );
    },
    [isCloudAdmin]
  );

  const handleDeleteRequest = useCallback(
    async (id: string) => {
      if (isCloudAdmin) {
        await deleteVisitRequestDoc(id);
        return;
      }
      setLocalRequests((prev) => prev.filter((item) => item.id !== id));
    },
    [isCloudAdmin]
  );

  const handleGoogleSignIn = useCallback(async () => {
    setCloudSyncError(null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    setCloudSyncError(null);
    await signOut(auth);
  }, []);

  const handleRefreshCloudRequests = useCallback(async (): Promise<number> => {
    if (!isCloudAdmin) return 0;
    setCloudLoading(true);
    try {
      const fresh = await fetchVisitRequestsOnce();
      setCloudRequests(fresh);
      setCloudSyncError(null);
      return fresh.length;
    } finally {
      setCloudLoading(false);
    }
  }, [isCloudAdmin]);

  const handleMigrateLocalRequests = useCallback(async (): Promise<number> => {
    if (!isCloudAdmin || localRequests.length === 0) return 0;
    const remaining: VisitRequest[] = [];
    let migrated = 0;
    for (const item of localRequests) {
      try {
        await submitVisitRequestToCloud(item, true);
        migrated += 1;
      } catch {
        remaining.push(item);
      }
    }
    setLocalRequests(remaining);
    return migrated;
  }, [isCloudAdmin, localRequests]);

  const handlePublishContentToCloud = useCallback(
    async (next: SiteContent): Promise<void> => {
      await saveSiteContentToCloud(next);
      loadedInitialCloudSettingsRef.current = true;
    },
    []
  );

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
    setLocalRequests(snapshot.requests);
  }, []);

  const handleRestoreFromJson = useCallback(
    (data: { content: SiteContent; requests: VisitRequest[] }) => {
      skipNextAutoBackupRef.current = true;
      setSiteContent(data.content);
      setLocalRequests(data.requests);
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
        authReady={authReady}
        authUserEmail={authUser?.email ?? null}
        isCloudAdmin={isCloudAdmin}
        cloudAdminChecking={cloudAdminChecking}
        onBackToSite={handleBackToSite}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onPublishContentToCloud={handlePublishContentToCloud}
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
          onRequestCreated={handlePublicRequestCreated}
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
        authReady={authReady}
        authUserEmail={authUser?.email ?? null}
        isCloudAdmin={isCloudAdmin}
        cloudAdminChecking={cloudAdminChecking}
        cloudLoading={cloudLoading}
        cloudSyncError={cloudSyncError}
        pendingLocalCount={localRequests.length}
        onClose={() => setUserPanelOpen(false)}
        onOpenAdmin={handleOpenAdmin}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onRefreshCloud={handleRefreshCloudRequests}
        onMigrateLocalRequests={handleMigrateLocalRequests}
        onCreateRequest={handleManualRequestCreated}
        onUpdateStatus={handleUpdateStatus}
        onUpdateNotes={handleUpdateNotes}
        onDeleteRequest={handleDeleteRequest}
      />
    </div>
  );
}
