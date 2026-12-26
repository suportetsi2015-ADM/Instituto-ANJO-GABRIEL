import { SiteContent } from '../types';
import { SafeImage } from './SafeImage';
import { getTextFormatClasses } from '../utils/textFormat';

interface AboutSectionProps {
  content: SiteContent;
}

const PILLARS = [
  {
    index: '01',
    title: 'Propósito',
    text: 'Oferecer atendimento humanizado, ético e baseado em evidências científicas, promovendo desenvolvimento, autonomia e qualidade de vida.',
  },
  {
    index: '02',
    title: 'Atuação Interdisciplinar',
    text: 'Reuniões clínicas, discussão de casos e metas conjuntas garantem cuidado coordenado e sem fragmentação entre as especialidades.',
  },
  {
    index: '03',
    title: 'Legado de Amor',
    text: 'Cada atendimento é inspirado pela história de Diogo Gabriel, reafirmando o compromisso diário com acolhimento, esperança e excelência.',
  },
];

export function AboutSection({ content }: AboutSectionProps) {
  return (
    <section
      id="historia"
      className="w-full bg-white py-20 md:py-28 scroll-mt-20"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Coluna Editorial */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p
                className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 ${getTextFormatClasses(content.textFormats, 'history.eyebrow')}`}
              >
                Nossa história · Fundado em {content.foundedAt}
              </p>
              <h2
                className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] leading-tight ${getTextFormatClasses(content.textFormats, 'history.heading')}`}
              >
                {content.historyHeading}
              </h2>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-[#52627A] text-justify">
                {content.historyParagraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={getTextFormatClasses(
                      content.textFormats,
                      `history.paragraph.${idx}`
                    )}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            {/* Frase institucional */}
            <div className="mt-10 pt-8 border-t border-[#102B70]/12">
              <blockquote
                className={`font-display text-xl md:text-2xl font-medium text-[#102B70] leading-snug ${getTextFormatClasses(content.textFormats, 'history.quote')}`}
              >
                “{content.historyQuote}”
              </blockquote>
              <p className="mt-2 text-xs text-[#52627A] tabular-nums">
                {content.fullName} · CNPJ {content.cnpj}
              </p>
            </div>
          </div>

          {/* Coluna Visual com foto original */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="relative flex-1 min-h-[340px] lg:min-h-[460px] overflow-hidden rounded-xl bg-[#F4F7F9]">
              <SafeImage
                src={content.historyPhoto}
                alt={content.historyPhotoCaption}
                fallbackTitle="Recepção Anjo Gabriel – Instituto de Terapias"
                className="h-full w-full object-cover"
              />
            </div>
            <p
              className={`mt-3 text-xs text-[#52627A] ${getTextFormatClasses(content.textFormats, 'history.photoCaption')}`}
            >
              {content.historyPhotoCaption}
            </p>
          </div>
        </div>

        {/* Pilares */}
        <div className="mt-16 pt-12 border-t border-[#102B70]/12 grid grid-cols-1 md:grid-cols-3 gap-10">
          {PILLARS.map((pillar, idx) => (
            <div key={pillar.index} className="flex flex-col">
              <div className="flex items-baseline gap-3 mb-3">
                <span className="font-display text-sm font-semibold text-[#D6B65D] tabular-nums">
                  {pillar.index}.
                </span>
                <h3
                  className={`font-display text-xl font-semibold text-[#102B70] ${getTextFormatClasses(content.textFormats, `history.pillar.${idx}.title`)}`}
                >
                  {pillar.title}
                </h3>
              </div>
              <p
                className={`text-sm md:text-base leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, `history.pillar.${idx}.text`)}`}
              >
                {pillar.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
