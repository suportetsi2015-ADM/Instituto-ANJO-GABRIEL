import { ArrowRight } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/instituteConfig';
import { SiteContent } from '../types';
import { getTextFormatClasses } from '../utils/textFormat';

interface PartnershipsSectionProps {
  content: SiteContent;
  onPartnerClick: () => void;
}

const COOPERATION_PILLARS = [
  {
    index: '01',
    title: 'Operadoras de Saúde e Credenciamento',
    text: 'Estrutura física completa, equipe habilitada e documentação organizada para integrar a rede credenciada com transparência e rigor assistencial.',
  },
  {
    index: '02',
    title: 'Escolas e Instituições',
    text: 'Diálogo contínuo com equipes pedagógicas e instituições de apoio para promover inclusão escolar e acompanhamento coordenado.',
  },
  {
    index: '03',
    title: 'Profissionais e Especialistas',
    text: 'Ambiente ético e colaborativo para troca técnica, encaminhamentos responsáveis e ações conjuntas voltadas às famílias.',
  },
];

export function PartnershipsSection({
  content,
  onPartnerClick,
}: PartnershipsSectionProps) {
  return (
    <section
      id="parceiros"
      className="relative w-full overflow-hidden bg-[#102B70] py-20 md:py-28 text-white scroll-mt-20"
    >
      {/* Elemento gráfico curvo inspirado em asas */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 400"
        fill="none"
        className="pointer-events-none absolute -top-10 right-0 h-full w-full max-w-4xl opacity-15"
      >
        <path
          d="M1200 40C920 60 640 160 320 340"
          stroke="#72DCD8"
          strokeWidth="2"
        />
        <path
          d="M1200 120C950 135 710 220 420 390"
          stroke="#D6B65D"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#72DCD8] mb-3 ${getTextFormatClasses(content.textFormats, 'partners.eyebrow')}`}
            >
              Credenciamento e parcerias
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-white leading-tight ${getTextFormatClasses(content.textFormats, 'partners.heading')}`}
            >
              Juntos podemos transformar mais vidas.
            </h2>
            <p
              className={`mt-5 text-base leading-relaxed text-white/85 max-w-lg ${getTextFormatClasses(content.textFormats, 'partners.subtitle')}`}
            >
              Estamos plenamente preparados para atender às exigências técnicas,
              administrativas e assistenciais necessárias ao credenciamento de
              operadoras de saúde e à construção de parcerias institucionais
              sólidas.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onPartnerClick}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D6B65D] px-6 py-3.5 text-sm font-semibold text-[#102B70] whitespace-nowrap transition-colors duration-150 hover:bg-white cursor-pointer"
              >
                <span>Solicitar credenciamento</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={buildWhatsAppUrl(
                  `Olá! Tenho interesse em credenciamento ou parceria institucional com o ${content.fullName} (CNPJ ${content.cnpj}).`,
                  content.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-md border border-white/35 px-5 py-3.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-white/10"
              >
                Falar pelo WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/15 border-t border-b border-white/15">
            {COOPERATION_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.index}
                className="py-7 flex flex-col sm:flex-row sm:items-baseline gap-3 sm:gap-8"
              >
                <span className="font-display text-sm font-semibold text-[#D6B65D] tabular-nums shrink-0">
                  {pillar.index}.
                </span>
                <div className="flex-1">
                  <h3
                    className={`font-display text-xl font-semibold text-white ${getTextFormatClasses(content.textFormats, `partners.pillar.${idx}.title`)}`}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    className={`mt-2 text-sm md:text-base leading-relaxed text-white/80 ${getTextFormatClasses(content.textFormats, `partners.pillar.${idx}.text`)}`}
                  >
                    {pillar.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
