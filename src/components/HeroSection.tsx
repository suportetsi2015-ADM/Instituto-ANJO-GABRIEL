import { ArrowRight } from 'lucide-react';
import { HERO_MEDIA } from '../data/instituteConfig';
import { SiteContent } from '../types';
import { AngelHeroCanvas } from './AngelHeroCanvas';
import { getTextFormatClasses } from '../utils/textFormat';

interface HeroSectionProps {
  content: SiteContent;
  onScheduleClick: () => void;
}

export function HeroSection({ content, onScheduleClick }: HeroSectionProps) {
  return (
    <section id="inicio" className="w-full bg-white">
      <div className="relative w-full min-h-[580px] lg:min-h-[680px] max-h-[840px] overflow-hidden flex items-end md:items-center bg-gradient-to-br from-[#0A1A44] via-[#102B70] to-[#115091]">
        {/* Fundo sutil arquitetônico em baixa opacidade para profundidade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_38%,rgba(114,220,216,0.22),transparent_50%),radial-gradient(circle_at_80%_28%,rgba(214,182,93,0.18),transparent_38%),radial-gradient(circle_at_15%_85%,rgba(22,134,207,0.28),transparent_50%)]"
        />

        {/* Cena 3D interativa: Anjo Gabriel batendo as asas (controlada pelo Painel Admin) */}
        <AngelHeroCanvas
          animateWings={content.animateWings}
          fallbackImage={HERO_MEDIA.image}
          fallbackAlt={HERO_MEDIA.alt}
        />

        {/* Gradiente sutil à esquerda para leitura confortável sem bloquear o anjo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A1A44]/85 via-[#0A1A44]/38 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1A44]/80 via-transparent to-transparent md:hidden"
        />

        {/* Conteúdo textual principal (sobre o canvas, sem backdrop-blur) */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 md:px-8 py-14 md:py-24 pointer-events-none">
          <div className="max-w-xl pointer-events-auto">
            <p
              className={`text-xs md:text-sm font-medium tracking-[0.16em] text-[#72DCD8] mb-4 ${getTextFormatClasses(content.textFormats, 'hero.concept')}`}
            >
              {content.concept} · Instituto de Terapias
            </p>
            <h1
              className={`font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-semibold leading-[1.1] tracking-tight text-white ${getTextFormatClasses(content.textFormats, 'hero.title')}`}
            >
              {content.heroTitle}
            </h1>
            <p
              className={`mt-5 text-base md:text-lg leading-relaxed text-white/90 max-w-lg ${getTextFormatClasses(content.textFormats, 'hero.subtitle')}`}
            >
              {content.heroSubtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onScheduleClick}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1686CF] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#D6B65D] hover:text-[#102B70] cursor-pointer"
              >
                <span>{content.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#historia"
                className="inline-flex items-center justify-center rounded-md border border-white/50 bg-[#102B70]/65 px-6 py-3.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-white hover:text-[#102B70]"
              >
                {content.heroSecondaryCta}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Faixa institucional de orientação */}
      <div className="border-b border-[#102B70]/10 bg-[#F4F7F9]">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-3 gap-x-6 text-xs md:text-sm text-[#52627A]">
            {content.heroHighlights.map((item, idx) => (
              <div key={idx} className="flex flex-col">
                <span
                  className={`font-display font-semibold text-[#102B70] tabular-nums ${getTextFormatClasses(content.textFormats, `hero.highlight.${idx}.title`)}`}
                >
                  {item.title}
                </span>
                <span
                  className={getTextFormatClasses(
                    content.textFormats,
                    `hero.highlight.${idx}.subtitle`
                  )}
                >
                  {item.subtitle}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
