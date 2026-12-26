export type VisitStatus =
  | 'Recebido'
  | 'Em análise'
  | 'Confirmado'
  | 'Reagendado'
  | 'Cancelado';

export type VisitType =
  | 'Conhecer o instituto'
  | 'Conhecer os serviços terapêuticos'
  | 'Conversar sobre atendimento'
  | 'Visita institucional'
  | 'Credenciamento / Operadoras'
  | 'Parcerias';

export type PreferredTimeSlot =
  | 'Manhã (08h00 às 12h00)'
  | 'Tarde (13h00 às 17h00)'
  | 'Final da tarde (17h00 às 19h00)';

export interface VisitRequest {
  id: string;
  protocol: string;
  fullName: string;
  phone: string;
  email: string;
  visitType: VisitType;
  visitorsCount: number;
  preferredDate: string;
  preferredTime: PreferredTimeSlot;
  message: string;
  lgpdAccepted: boolean;
  status: VisitStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TherapyModality {
  id: string;
  index: string;
  title: string;
  category:
    | 'Comunicação e Aprendizagem'
    | 'Desenvolvimento Motor'
    | 'Saúde Emocional'
    | 'Nutrição e Cuidado';
  summary: string;
  details: string;
  focusAreas: string[];
  image?: string;
}

export interface ClinicalMethod {
  id: string;
  index: string;
  title: string;
  subtitle?: string;
  description: string;
  highlights?: string[];
}

export interface StructurePhoto {
  id: string;
  title: string;
  category: 'Fachada' | 'Recepção' | 'Consultórios' | 'Apoio e Acesso';
  description: string;
  image: string;
  captionIndex: string;
}

export interface LeadershipMember {
  id: string;
  monogram: string;
  name: string;
  role: string;
  credentials?: string;
  bio: string;
  photo?: string;
}

export type TextAlignOption = 'left' | 'center' | 'right' | 'justify';

export interface TextFormat {
  align?: TextAlignOption;
  bold?: boolean;
}

export type TextFormatsMap = Record<string, TextFormat>;

export interface SiteContent {
  // Cabeçalho e Identidade
  brandName: string;
  fullName: string;
  cnpj: string;
  foundedAt: string;
  concept: string;
  slogan: string;
  closingPhrase: string;
  logoImage: string;
  headerCtaLabel: string;
  privacyLabel: string;
  copyrightText: string;

  // Capa e 3D
  animateWings: boolean;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroHighlights: { title: string; subtitle: string }[];

  // Nossa História
  historyHeading: string;
  historyParagraphs: string[];
  historyQuote: string;
  historyPhoto: string;
  historyPhotoCaption: string;

  // Contato e Localização
  whatsappNumber: string;
  whatsappDisplay: string;
  phoneDisplay: string;
  email: string;
  addressLine: string;
  addressCityState: string;
  footerAddress: string;
  openingHours: string[];
  googleMapsUrl: string;
  mapEmbedUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  defaultWhatsAppMessage: string;

  // Coleções editáveis
  therapies: TherapyModality[];
  methods: ClinicalMethod[];
  structurePhotos: StructurePhoto[];
  leadership: LeadershipMember[];

  // Formatação opcional por texto (apenas alinhamento e negrito)
  textFormats?: TextFormatsMap;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  type: 'automatico' | 'manual';
  label: string;
  stats: {
    requestsCount: number;
    therapiesCount: number;
    photosCount: number;
    methodsCount: number;
    leadershipCount: number;
  };
  content: SiteContent;
  requests: VisitRequest[];
}

