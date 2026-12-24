import {
  ClinicalMethod,
  LeadershipMember,
  SiteContent,
  StructurePhoto,
  TherapyModality,
  VisitType,
} from '../types';

/**
 * Dados oficiais extraídos da apresentação institucional do
 * ANJO GABRIEL – Instituto de Terapias (CNPJ: 64.486.253/0001-08).
 */
export const INSTITUTE_CONFIG = {
  brandName: 'Anjo Gabriel',
  fullName: 'ANJO GABRIEL – Instituto de Terapias',
  cnpj: '64.486.253/0001-08',
  foundedAt: '27 de fevereiro de 2026',
  concept: 'Asas do Cuidado',
  slogan: 'Acolher, cuidar e transformar vidas.',
  closingPhrase: 'Cuidar de pessoas é transformar histórias.',
  logoImage: '/src/ativos/imagens/clinica/logo_anjo_gabriel_3d.png',
  whatsappNumber: '5592992898399',
  whatsappDisplay: '(92) 99289-8399',
  phoneDisplay: '(92) 99289-8399',
  email: 'instituto.anjogabriel@gmail.com',
  addressLine: 'Rua Iritama, 9 Cidade Nova',
  addressCityState: 'CEP 69097-750 · Manaus-AM',
  footerAddress: 'Rua Iritama, 9 Cidade Nova · CEP 69097-750 · Manaus-AM',
  openingHours: [
    'Segunda a Sexta: 08h00 às 19h00',
    'Sábado: 08h00 às 12h00 (sujeito a confirmação)',
  ],
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Rua+Iritama+9+Cidade+Nova+Manaus+AM+69097-750',
  mapEmbedUrl:
    'https://www.openstreetmap.org/export/embed.html?bbox=-60.025%2C-3.055%2C-59.955%2C-2.995&layer=mapnik',
  instagramHandle: '@instituto.anjogabriel',
  instagramUrl: 'https://www.instagram.com/instituto.anjogabriel/',
  defaultWhatsAppMessage:
    'Olá! Conheci o Anjo Gabriel – Instituto de Terapias pelo site e gostaria de obter mais informações.',
};

export function buildWhatsAppUrl(
  customMessage?: string,
  whatsappNumber?: string
): string {
  const number = (whatsappNumber ?? INSTITUTE_CONFIG.whatsappNumber).replace(
    /\D/g,
    ''
  );
  const message = customMessage ?? INSTITUTE_CONFIG.defaultWhatsAppMessage;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export const HERO_MEDIA = {
  image: '/src/ativos/imagens/clinica/fig02_entrada_recepcao.jpg',
  alt: 'Entrada principal e recepção do Anjo Gabriel – Instituto de Terapias, em Manaus – AM.',
};

export const VISIT_TYPES: VisitType[] = [
  'Conhecer o instituto',
  'Conhecer os serviços terapêuticos',
  'Conversar sobre atendimento',
  'Visita institucional',
  'Credenciamento / Operadoras',
  'Parcerias',
];

export const THERAPY_CATEGORIES = [
  'Todas',
  'Comunicação e Aprendizagem',
  'Desenvolvimento Motor',
  'Saúde Emocional',
  'Nutrição e Cuidado',
] as const;

export const THERAPY_MODALITIES: TherapyModality[] = [
  {
    id: 'fonoaudiologia',
    index: '01',
    title: 'Fonoaudiologia',
    category: 'Comunicação e Aprendizagem',
    summary:
      'Avaliação, prevenção, habilitação e reabilitação dos distúrbios da comunicação humana, linguagem oral e escrita, fala, voz, audição e motricidade orofacial.',
    details:
      'Atendimento direcionado a atrasos no desenvolvimento da linguagem, TEA, Apraxia de Fala na Infância, Transtorno Motor de Fala, disfagia e outras condições neurológicas, utilizando PROMPT, PODD e CAA.',
    focusAreas: ['PROMPT', 'PODD', 'CAA', 'Linguagem e fala'],
    image: '/src/ativos/imagens/clinica/fig06_consultorio_fono_psico_1.jpg',
  },
  {
    id: 'fisioterapia',
    index: '02',
    title: 'Fisioterapia',
    category: 'Desenvolvimento Motor',
    summary:
      'Prevenção, avaliação e reabilitação das alterações do movimento humano, buscando funcionalidade, mobilidade e independência.',
    details:
      'Contempla crianças com alterações neurológicas, ortopédicas e do desenvolvimento neuropsicomotor, com as abordagens Bobath e TheraSuit em consultório equipado com gaiola de habilidades.',
    focusAreas: ['TheraSuit', 'Bobath', 'Gaiola de habilidades', 'Marcha e equilíbrio'],
    image: '/src/ativos/imagens/clinica/fig05_consultorio_to_fisio.jpg',
  },
  {
    id: 'psicologia',
    index: '03',
    title: 'Psicologia',
    category: 'Saúde Emocional',
    summary:
      'Avaliação e intervenção nos aspectos emocionais, comportamentais, cognitivos e sociais, fortalecendo vínculos familiares e qualidade de vida.',
    details:
      'Desenvolve habilidades socioemocionais, regulação emocional e comportamentos adaptativos, incluindo orientações parentais e intervenções comportamentais individualizadas.',
    focusAreas: ['Regulação emocional', 'Orientação parental', 'Habilidades sociais'],
    image: '/src/ativos/imagens/clinica/fig07_consultorio_fono_psico_2.jpg',
  },
  {
    id: 'terapia-ocupacional',
    index: '04',
    title: 'Terapia Ocupacional',
    category: 'Desenvolvimento Motor',
    summary:
      'Promoção de autonomia, independência e participação ativa nas atividades do cotidiano por meio de estímulos motores, cognitivos e sensoriais.',
    details:
      'Utiliza recursos específicos, incluindo Integração Sensorial de Ayres®, apoiando alimentação, higiene, vestuário, brincadeiras, participação escolar e interação social.',
    focusAreas: ['Integração Sensorial de Ayres®', 'AVDs', 'Autonomia diária'],
    image: '/src/ativos/imagens/clinica/fig09_sala_espera.jpg',
  },
  {
    id: 'psicopedagogia',
    index: '05',
    title: 'Psicopedagogia e Neuropsicopedagogia',
    category: 'Comunicação e Aprendizagem',
    summary:
      'Avaliação e intervenções voltadas ao processo de aprendizagem: leitura, escrita, matemática, atenção, memória e funções executivas.',
    details:
      'Atendimento individualizado com estratégias pedagógicas para fortalecimento cognitivo, acadêmico e inclusão educacional, sempre em parceria com a família e a escola.',
    focusAreas: ['Funções executivas', 'Leitura e escrita', 'Inclusão escolar'],
    image: '/src/ativos/imagens/clinica/fig08_consultorio_neuropsico.jpg',
  },
  {
    id: 'nutricao-tea',
    index: '06',
    title: 'Nutrição Especializada em TEA',
    category: 'Nutrição e Cuidado',
    summary:
      'Avaliação nutricional e planejamento alimentar individualizado com foco em seletividade alimentar, alterações gastrointestinais e desenvolvimento saudável.',
    details:
      'Atuação integrada às demais especialidades com orientação às famílias, manejo da seletividade alimentar e introdução gradual de novos alimentos.',
    focusAreas: ['Seletividade alimentar', 'Orientação familiar', 'Acompanhamento no TEA'],
  },
  {
    id: 'psicomotricidade',
    index: '07',
    title: 'Psicomotricidade',
    category: 'Desenvolvimento Motor',
    summary:
      'Integração entre aspectos motores, cognitivos, emocionais e sociais, fortalecendo consciência corporal, coordenação, equilíbrio e planejamento motor.',
    details:
      'Indicada para crianças com atrasos no desenvolvimento neuropsicomotor, TEA, TDAH, dificuldades de aprendizagem, síndromes genéticas e paralisia cerebral.',
    focusAreas: ['Consciência corporal', 'TEA e TDAH', 'Paralisia cerebral'],
    image: '/src/ativos/imagens/clinica/fig01_fachada.jpg',
  },
];

export const CLINICAL_METHODS: ClinicalMethod[] = [
  {
    id: 'prompt',
    index: '01',
    title: 'PROMPT',
    subtitle: 'Prompts for Restructuring Oral Muscular Phonetic Targets',
    description:
      'Método fonoaudiológico com pistas táteis-cinestésicas aplicadas na face para auxiliar no planejamento e na execução dos movimentos necessários à produção correta dos sons da fala, controle motor oral, respiração e prosódia.',
  },
  {
    id: 'podd',
    index: '02',
    title: 'PODD',
    subtitle: 'Pragmatic Organisation Dynamic Display',
    description:
      'Sistema de Comunicação Aumentativa e Alternativa (CAA) que organiza o vocabulário de maneira funcional e dinâmica para pessoas com dificuldades complexas de comunicação expressarem pensamentos, necessidades e sentimentos.',
  },
  {
    id: 'caa',
    index: '03',
    title: 'Comunicação Aumentativa e Alternativa (CAA)',
    description:
      'Recursos de baixa e alta tecnologia — pranchas de comunicação, figuras, símbolos, aplicativos e sistemas personalizados — promovendo independência e participação social.',
  },
  {
    id: 'therasuit',
    index: '04',
    title: 'Método TheraSuit',
    description:
      'Reabilitação intensiva em fisioterapia neurológica utilizando veste terapêutica com elásticos para alinhamento biomecânico, estabilização postural e estímulos proprioceptivos. Indicado especialmente para paralisia cerebral, encefalopatias e síndromes genéticas.',
  },
  {
    id: 'bobath',
    index: '05',
    title: 'Conceito Bobath',
    description:
      'Abordagem internacionalmente reconhecida para avaliação e tratamento de alterações neurológicas, facilitando padrões normais de movimento, reduzindo padrões inadequados e estimulando o controle postural funcional.',
  },
  {
    id: 'integracao-sensorial',
    index: '06',
    title: 'Integração Sensorial',
    subtitle: 'Teoria de A. Jean Ayres',
    description:
      'Abordagem da Terapia Ocupacional voltada ao processamento das informações táteis, vestibulares, proprioceptivas, visuais e auditivas, contribuindo para atenção, autorregulação, coordenação motora e aprendizagem.',
  },
  {
    id: 'aba',
    index: '07',
    title: 'ABA — Análise do Comportamento Aplicada',
    subtitle: 'Applied Behavior Analysis',
    description:
      'Ciência fundamentada em evidências científicas que norteia toda a atuação interdisciplinar do instituto, com coleta sistemática de dados e participação ativa da família.',
    highlights: [
      'Comunicação verbal e não verbal',
      'Linguagem receptiva e expressiva',
      'Interação social e atenção compartilhada',
      'Brincadeira funcional e simbólica',
      'Habilidades acadêmicas e autonomia diária',
      'Autorregulação emocional e autocuidado',
    ],
  },
];

export const STRUCTURE_CATEGORIES = [
  'Todos',
  'Fachada',
  'Recepção',
  'Consultórios',
  'Apoio e Acesso',
] as const;

export const STRUCTURE_PHOTOS: StructurePhoto[] = [
  {
    id: 'fig01',
    captionIndex: 'Fig. 1',
    title: 'Fachada e Identificação Externa',
    category: 'Fachada',
    description:
      'Identificação visual institucional apresentando as especialidades e facilitando o reconhecimento e o acesso das famílias ao instituto.',
    image: '/src/ativos/imagens/clinica/fig01_fachada.jpg',
  },
  {
    id: 'fig02',
    captionIndex: 'Fig. 2',
    title: 'Entrada Principal e Acesso à Clínica',
    category: 'Recepção',
    description:
      'Fachada envidraçada com logomarca oficial em destaque, acesso organizado e ambiente interno climatizado desde a chegada.',
    image: '/src/ativos/imagens/clinica/fig02_entrada_recepcao.jpg',
  },
  {
    id: 'fig03',
    captionIndex: 'Fig. 3',
    title: 'Recepção e Área de Espera',
    category: 'Recepção',
    description:
      'Ambiente climatizado, iluminado e funcional com poltronas confortáveis, suporte de água e apoio aos pacientes e acompanhantes.',
    image: '/src/ativos/imagens/clinica/fig03_recepcao_espera_1.jpg',
  },
  {
    id: 'fig04',
    captionIndex: 'Fig. 4',
    title: 'Balcão de Atendimento e Nossa História',
    category: 'Recepção',
    description:
      'Balcão destinado ao atendimento administrativo, televisão para acolhimento durante a espera e painel com a história do Anjo Gabriel.',
    image: '/src/ativos/imagens/clinica/fig04_recepcao_balcao.jpg',
  },
  {
    id: 'fig05',
    captionIndex: 'Fig. 5',
    title: 'Consultório de Fisioterapia e T.O. (Gaiola de Habilidades)',
    category: 'Consultórios',
    description:
      'Consultório terapêutico climatizado e equipado com gaiola de habilidades, recursos motores, sensoriais, lúdicos e mobiliário infantil.',
    image: '/src/ativos/imagens/clinica/fig05_consultorio_to_fisio.jpg',
  },
  {
    id: 'fig06',
    captionIndex: 'Fig. 6',
    title: 'Consultório Infantil 2 — Recursos Lúdicos',
    category: 'Consultórios',
    description:
      'Sala multidisciplinar de Fonoaudiologia e Psicologia com tapete infantil, estante de recursos terapêuticos e ambiente acolhedor.',
    image: '/src/ativos/imagens/clinica/fig06_consultorio_fono_psico_1.jpg',
  },
  {
    id: 'fig07',
    captionIndex: 'Fig. 7',
    title: 'Consultório Infantil 2 — Fonoaudiologia e Psicologia',
    category: 'Consultórios',
    description:
      'Ambiente climatizado com mesa de atendimento, armário de materiais e organização pensada para o conforto durante as sessões.',
    image: '/src/ativos/imagens/clinica/fig07_consultorio_fono_psico_2.jpg',
  },
  {
    id: 'fig08',
    captionIndex: 'Fig. 8',
    title: 'Consultório de Neuropsicopedagogia e Psicopedagogia',
    category: 'Consultórios',
    description:
      'Espaço estruturado para avaliações e intervenções clínicas com mesa e cadeiras infantis, tapete numérico em EVA e armário seguro para prontuários.',
    image: '/src/ativos/imagens/clinica/fig08_consultorio_neuropsico.jpg',
  },
  {
    id: 'fig09',
    captionIndex: 'Fig. 9',
    title: 'Sala de Espera Infantil',
    category: 'Recepção',
    description:
      'Espaço lúdico com mesa e cadeiras infantis, brinquedos de faz de conta, régua de crescimento e ambiente pensado para reduzir a ansiedade antes do atendimento.',
    image: '/src/ativos/imagens/clinica/fig09_sala_espera.jpg',
  },
  {
    id: 'fig10',
    captionIndex: 'Fig. 10',
    title: 'Banheiro',
    category: 'Apoio e Acesso',
    description:
      'Ambiente higienizado, revestido em cerâmica, com lavatório com gabinete, box em vidro e ventilação natural superior.',
    image: '/src/ativos/imagens/clinica/fig10_banheiro.jpg',
  },
  {
    id: 'fig11',
    captionIndex: 'Fig. 11',
    title: 'Estacionamento Amplo',
    category: 'Apoio e Acesso',
    description:
      'Área de estacionamento com fácil acesso para pacientes, acompanhantes e colaboradores, garantindo praticidade na chegada e saída.',
    image: '/src/ativos/imagens/clinica/fig11_estacionamento_1.jpg',
  },
  {
    id: 'fig12',
    captionIndex: 'Fig. 12',
    title: 'Acesso e Área de Manobras',
    category: 'Apoio e Acesso',
    description:
      'Acesso facilitado para veículos de diferentes portes, oferecendo mais comodidade e segurança às famílias.',
    image: '/src/ativos/imagens/clinica/fig12_estacionamento_2.jpg',
  },
];

export const LEADERSHIP_MEMBERS: LeadershipMember[] = [
  {
    id: 'ariana-gomes',
    monogram: 'AG',
    name: 'Dra. Ariana Gomes da Costa',
    role: 'Fundadora e Sócia Administrativa',
    credentials: 'Fonoaudióloga · CRFa. 9-1912',
    bio: 'Mãe atípica de Diogo Gabriel, transformou sua vivência em propósito de vida e fundou o Anjo Gabriel – Instituto de Terapias em 27 de fevereiro de 2026 para acolher famílias com ciência, ética e dedicação.',
    photo: '/src/ativos/imagens/clinica/Foto_Dra._Ariana_92755298.jpg',
  },
  {
    id: 'davi-marques',
    monogram: 'DM',
    name: 'Davi Marques Pacheco',
    role: 'Sócio',
    photo: '/src/ativos/imagens/clinica/NOME_DA_FOTO_DO_DAVI.jpg',
    bio: 'Integra a liderança institucional do Anjo Gabriel – Instituto de Terapias, apoiando a gestão administrativa, estruturação e expansão de parcerias e credenciamentos.',
  },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandName: INSTITUTE_CONFIG.brandName,
  fullName: INSTITUTE_CONFIG.fullName,
  cnpj: INSTITUTE_CONFIG.cnpj,
  foundedAt: INSTITUTE_CONFIG.foundedAt,
  concept: INSTITUTE_CONFIG.concept,
  slogan: INSTITUTE_CONFIG.slogan,
  closingPhrase: INSTITUTE_CONFIG.closingPhrase,
  logoImage: INSTITUTE_CONFIG.logoImage,
  headerCtaLabel: 'Agendar visita',
  privacyLabel: 'Política de Privacidade (LGPD)',
  copyrightText: `© ${new Date().getFullYear()} ${INSTITUTE_CONFIG.fullName}. Todos os direitos reservados.`,

  animateWings: true,
  heroTitle: 'Seja bem-vindo ao Anjo Gabriel.',
  heroSubtitle:
    'Um espaço de cuidado, acolhimento e desenvolvimento, onde cada pessoa é recebida com atenção, respeito e dedicação.',
  heroPrimaryCta: 'Agende uma visita',
  heroSecondaryCta: 'Conheça nossa história',
  heroHighlights: [
    {
      title: 'Cidade Nova · Manaus',
      subtitle: 'Rua Iritama, nº 9 · Estacionamento amplo',
    },
    {
      title: '7 Especialidades',
      subtitle: 'Atendimento multiprofissional integrado',
    },
    {
      title: 'Base Científica',
      subtitle: 'PROMPT, PODD, CAA, TheraSuit, Bobath e ABA',
    },
    {
      title: '(92) 99289-8399',
      subtitle: 'Atendimento humanizado e acolhimento',
    },
  ],

  historyHeading: 'Uma história de amor, dedicação e superação.',
  historyParagraphs: [
    'O Anjo Gabriel – Instituto de Terapias foi fundado em 27 de fevereiro de 2026, com a missão de oferecer um atendimento humanizado, ético e baseado em evidências científicas, promovendo o desenvolvimento, a autonomia e a qualidade de vida de crianças, adolescentes e suas famílias.',
    'Sua fundadora, Dra. Ariana Gomes da Costa, foi mãe atípica de Diogo Gabriel, uma criança diagnosticada com Encefalopatia Crônica Não Progressiva (Paralisia Cerebral), que viveu por seis anos. Durante esse período, vivenciou de perto os desafios enfrentados pelas famílias que necessitam de acompanhamento terapêutico contínuo.',
    'Após a partida de Gabriel, a dor foi transformada em propósito. Cinco anos após sua graduação, concretizou o sonho de fundar o Anjo Gabriel – Instituto de Terapias: um espaço especializado, multidisciplinar e centrado nas necessidades de cada paciente.',
  ],
  historyQuote:
    'Mais do que uma clínica, o Anjo Gabriel representa a continuidade de um legado de amor.',
  historyPhoto: '/src/ativos/imagens/clinica/fig04_recepcao_balcao.jpg',
  historyPhotoCaption:
    'Fig. 4 — Recepção e painel institucional “Conheça a nossa História”.',

  whatsappNumber: INSTITUTE_CONFIG.whatsappNumber,
  whatsappDisplay: INSTITUTE_CONFIG.whatsappDisplay,
  phoneDisplay: INSTITUTE_CONFIG.phoneDisplay,
  email: INSTITUTE_CONFIG.email,
  addressLine: INSTITUTE_CONFIG.addressLine,
  addressCityState: INSTITUTE_CONFIG.addressCityState,
  footerAddress: INSTITUTE_CONFIG.footerAddress,
  openingHours: [...INSTITUTE_CONFIG.openingHours],
  googleMapsUrl: INSTITUTE_CONFIG.googleMapsUrl,
  mapEmbedUrl: INSTITUTE_CONFIG.mapEmbedUrl,
  instagramHandle: INSTITUTE_CONFIG.instagramHandle,
  instagramUrl: INSTITUTE_CONFIG.instagramUrl,
  defaultWhatsAppMessage: INSTITUTE_CONFIG.defaultWhatsAppMessage,

  therapies: THERAPY_MODALITIES,
  methods: CLINICAL_METHODS,
  structurePhotos: STRUCTURE_PHOTOS,
  leadership: LEADERSHIP_MEMBERS,
};
