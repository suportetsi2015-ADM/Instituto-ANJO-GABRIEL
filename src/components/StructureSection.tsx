import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { STRUCTURE_CATEGORIES } from '../data/instituteConfig';
import { SiteContent } from '../types';
import { SafeImage } from './SafeImage';
import { getTextFormatClasses } from '../utils/textFormat';

interface StructureSectionProps {
  content: SiteContent;
}

export function StructureSection({ content }: StructureSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visiblePhotos =
    selectedCategory === 'Todos'
      ? content.structurePhotos
      : content.structurePhotos.filter(
          (photo) => photo.category === selectedCategory
        );

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxIndex(null);
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePhotos.length
        );
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, visiblePhotos.length]);

  const activePhoto =
    lightboxIndex !== null ? visiblePhotos[lightboxIndex] : null;

  return (
    <section
      id="estrutura"
      className="w-full bg-white py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 tabular-nums ${getTextFormatClasses(content.textFormats, 'structure.eyebrow')}`}
            >
              Nossa estrutura · {content.structurePhotos.length} registros fotográficos
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] ${getTextFormatClasses(content.textFormats, 'structure.heading')}`}
            >
              Um ambiente seguro, climatizado e preparado para acolher você.
            </h2>
            <p
              className={`mt-4 text-base text-[#52627A] leading-relaxed ${getTextFormatClasses(content.textFormats, 'structure.subtitle')}`}
            >
              Conheça os ambientes reais da nossa clínica em Manaus — fachada,
              recepção, consultórios terapêuticos, sala de espera infantil,
              banheiro e estacionamento amplo. Clique em qualquer foto para
              ampliar.
            </p>
          </div>
        </div>

        {/* Filtros de ambiente */}
        <div
          role="tablist"
          aria-label="Filtrar ambientes da estrutura"
          className="flex flex-wrap items-center gap-1.5 mb-8 border-b border-[#102B70]/12 pb-3"
        >
          {STRUCTURE_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setSelectedCategory(category);
                  setLightboxIndex(null);
                }}
                className={`rounded-md px-3.5 py-2 text-xs md:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#102B70] text-white'
                    : 'text-[#52627A] hover:bg-[#F4F7F9] hover:text-[#102B70]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Galeria editorial */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visiblePhotos.map((photo, index) => {
            const isFeatured = selectedCategory === 'Todos' && index === 0;
            return (
              <figure
                key={photo.id}
                className={`group flex flex-col ${
                  isFeatured ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  className={`relative w-full overflow-hidden rounded-xl bg-[#F4F7F9] text-left cursor-pointer ${
                    isFeatured ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                  aria-label={`Ampliar imagem: ${photo.title}`}
                >
                  <SafeImage
                    src={photo.image}
                    alt={photo.title}
                    fallbackTitle={photo.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#102B70]/65 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  />
                  <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-3 py-1.5 text-xs font-medium text-[#102B70] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <Maximize2 className="w-3.5 h-3.5" />
                    Ampliar
                  </span>
                </button>
                <figcaption className="mt-3 flex flex-col">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xs font-semibold text-[#D6B65D] tabular-nums">
                      {photo.captionIndex}
                    </span>
                    <h3
                      className={`font-display text-base font-semibold text-[#102B70] ${getTextFormatClasses(content.textFormats, `photo.${photo.id}.title`)}`}
                    >
                      {photo.title}
                    </h3>
                    <span className="text-xs text-[#52627A]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-[#52627A]">
                      {photo.category}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-sm text-[#52627A] leading-relaxed ${getTextFormatClasses(content.textFormats, `photo.${photo.id}.description`)}`}
                  >
                    {photo.description}
                  </p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      {/* Lightbox modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102B70]/92 p-4 md:p-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#102B70]/10 px-5 py-3.5">
              <div>
                <p className="text-xs text-[#52627A] tabular-nums">
                  {lightboxIndex + 1} / {visiblePhotos.length} ·{' '}
                  {activePhoto.category}
                </p>
                <h3 className="font-display text-lg font-semibold text-[#102B70]">
                  {activePhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="rounded-md p-2 text-[#102B70] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
                aria-label="Fechar visualização"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#0B1C48]">
              <SafeImage
                src={activePhoto.image}
                alt={activePhoto.title}
                fallbackTitle={activePhoto.title}
                className="max-h-[68vh] w-full object-contain mx-auto"
              />
              {visiblePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + visiblePhotos.length) %
                          visiblePhotos.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#102B70] shadow-md hover:bg-white transition-colors cursor-pointer"
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#102B70] shadow-md hover:bg-white transition-colors cursor-pointer"
                    aria-label="Próxima foto"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-5 py-4 bg-white">
              <p className="text-sm text-[#52627A] leading-relaxed">
                {activePhoto.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
