import { SiteContent } from '../types';
import { getTextFormatClasses } from '../utils/textFormat';

interface MethodsSectionProps {
  content: SiteContent;
}

export function MethodsSection({ content }: MethodsSectionProps) {
  return (
    <section
      id="metodos"
      className="w-full bg-white py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Introdução */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 ${getTextFormatClasses(content.textFormats, 'methods.eyebrow')}`}
            >
              Métodos e técnicas utilizadas
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] leading-tight ${getTextFormatClasses(content.textFormats, 'methods.heading')}`}
            >
              Práticas reconhecidas e fundamentadas em evidências científicas.
            </h2>
            <p
              className={`mt-5 text-base leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, 'methods.subtitle')}`}
            >
              No {content.fullName}, a comunicação permanente entre as
              especialidades evita a fragmentação do cuidado. Os princípios da{' '}
              <strong className="font-semibold text-[#102B70]">ABA</strong>{' '}
              norteiam a atuação interdisciplinar, permitindo metas mensuráveis,
              evolução monitorada e participação ativa da família.
            </p>
          </div>

          {/* Lista editorial de métodos */}
          <div className="lg:col-span-7 divide-y divide-[#102B70]/12 border-t border-b border-[#102B70]/12">
            {content.methods.map((method) => (
              <article key={method.id} className="py-7">
                <div className="flex items-baseline gap-4">
                  <span className="font-display text-sm font-semibold text-[#D6B65D] tabular-nums shrink-0">
                    {method.index}.
                  </span>
                  <div className="flex-1">
                    <h3
                      className={`font-display text-xl font-semibold text-[#102B70] ${getTextFormatClasses(content.textFormats, `method.${method.id}.title`)}`}
                    >
                      {method.title}
                    </h3>
                    {method.subtitle && (
                      <p
                        className={`text-xs text-[#1686CF] font-medium mt-0.5 ${getTextFormatClasses(content.textFormats, `method.${method.id}.subtitle`)}`}
                      >
                        {method.subtitle}
                      </p>
                    )}
                    <p
                      className={`mt-2.5 text-sm md:text-base leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, `method.${method.id}.description`)}`}
                    >
                      {method.description}
                    </p>
                    {method.highlights && method.highlights.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs md:text-sm text-[#102B70]">
                        {method.highlights.map((item) => (
                          <li key={item} className="flex items-baseline gap-2">
                            <span
                              aria-hidden="true"
                              className="text-[#1686CF] font-semibold"
                            >
                              ·
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
