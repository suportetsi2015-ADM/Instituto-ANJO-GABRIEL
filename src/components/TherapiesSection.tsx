import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { THERAPY_CATEGORIES } from '../data/instituteConfig';
import { SiteContent, TherapyModality } from '../types';
import { SafeImage } from './SafeImage';
import { resolveAssetUrl } from '../utils/assets';
import { getTextFormatClasses } from '../utils/textFormat';

interface TherapiesSectionProps {
  content: SiteContent;
  onRequestInfo: (therapyTitle: string) => void;
}

export function TherapiesSection({
  content,
  onRequestInfo,
}: TherapiesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Todas');

  const filteredModalities =
    activeCategory === 'Todas'
      ? content.therapies
      : content.therapies.filter((item) => item.category === activeCategory);

  return (
    <section
      id="especialidades"
      className="w-full bg-[#F4F7F9] py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 tabular-nums ${getTextFormatClasses(content.textFormats, 'therapies.eyebrow')}`}
            >
              Equipe multidisciplinar · {content.therapies.length} especialidades
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] ${getTextFormatClasses(content.textFormats, 'therapies.heading')}`}
            >
              Especialidades integradas para o desenvolvimento integral.
            </h2>
            <p
              className={`mt-4 text-base text-[#52627A] leading-relaxed ${getTextFormatClasses(content.textFormats, 'therapies.subtitle')}`}
            >
              Contamos com profissionais habilitados e registrados em seus
              Conselhos de Classe, atuando de forma integrada e baseada em
              evidências científicas em planos terapêuticos individualizados.
            </p>
          </div>
        </div>

        {/* Filtro interativo */}
        <div
          role="tablist"
          aria-label="Filtrar especialidades por área"
          className="flex flex-wrap items-center gap-1.5 mb-10 border-b border-[#102B70]/12 pb-3"
        >
          {THERAPY_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(category)}
                className={`rounded-md px-3.5 py-2 text-xs md:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#102B70] text-white'
                    : 'text-[#52627A] hover:bg-white hover:text-[#102B70]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Grid de cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredModalities.map((therapy: TherapyModality) => (
            <article
              key={therapy.id}
              className="group flex flex-col overflow-hidden rounded-xl bg-white border border-[#102B70]/10 transition-transform duration-200 hover:-translate-y-0.5"
            >
              {/* Foto original da clínica ou cartão editorial com logo 3D oficial */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E5F7F6]">
                {therapy.image ? (
                  <SafeImage
                    src={therapy.image}
                    alt={therapy.title}
                    fallbackTitle={therapy.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F4F7F9] via-[#E8F6F8] to-[#D4F0F2] p-8 text-center">
                    <img
                      src={resolveAssetUrl(content.logoImage)}
                      alt={content.fullName}
                      referrerPolicy="no-referrer"
                      className="h-24 w-auto object-contain mb-3"
                    />
                    <span className="text-xs font-medium text-[#102B70]/75">
                      Cuidado integrado e individualizado
                    </span>
                  </div>
                )}
              </div>

              {/* Conteúdo */}
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs text-[#52627A] mb-2">
                  <span className="tabular-nums font-semibold text-[#1686CF]">
                    {therapy.index}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{therapy.category}</span>
                </p>

                <h3
                  className={`font-display text-xl font-semibold text-[#102B70] leading-snug ${getTextFormatClasses(content.textFormats, `therapy.${therapy.id}.title`)}`}
                >
                  {therapy.title}
                </h3>

                <p
                  className={`mt-3 text-sm leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, `therapy.${therapy.id}.summary`)}`}
                >
                  {therapy.summary}
                </p>

                <p
                  className={`mt-2.5 text-xs leading-relaxed text-[#52627A]/90 flex-1 ${getTextFormatClasses(content.textFormats, `therapy.${therapy.id}.details`)}`}
                >
                  {therapy.details}
                </p>

                <p className="mt-4 pt-4 border-t border-[#102B70]/8 text-xs font-medium text-[#102B70]/80">
                  {therapy.focusAreas.join(' · ')}
                </p>

                <button
                  type="button"
                  onClick={() => onRequestInfo(therapy.title)}
                  className="mt-5 inline-flex items-center justify-between rounded-md border border-[#1686CF]/30 px-4 py-2.5 text-sm font-medium text-[#1686CF] transition-colors duration-150 hover:bg-[#1686CF] hover:text-white cursor-pointer"
                >
                  <span>Solicitar informações</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
