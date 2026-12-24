import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SiteContent } from '../types';
import { resolveAssetUrl } from '../utils/assets';

interface HeaderProps {
  content: SiteContent;
  onScheduleClick: () => void;
}

const NAV_ITEMS = [
  { href: '#inicio', label: 'Início' },
  { href: '#historia', label: 'História' },
  { href: '#especialidades', label: 'Especialidades' },
  { href: '#metodos', label: 'Métodos' },
  { href: '#estrutura', label: 'Estrutura' },
  { href: '#equipe', label: 'Equipe' },
  { href: '#contato', label: 'Contato' },
];

export function Header({ content, onScheduleClick }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('inicio');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.href.slice(1))
    ).filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.3, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#102B70]/10 shadow-sm'
          : 'bg-white border-b border-[#102B70]/8'
      }`}
    >
      <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
        {/* Zona 1: Logomarca 3D oficial sem fundo */}
        <a
          href="#inicio"
          className="flex items-center whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          aria-label={content.fullName}
        >
          <img
            src={resolveAssetUrl(content.logoImage)}
            alt={content.fullName}
            referrerPolicy="no-referrer"
            className="h-11 md:h-13 w-auto object-contain"
          />
        </a>

        {/* Zona 2: Navegação limpa em linha única */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-6 xl:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.href.slice(1);
            return (
              <a
                key={item.href}
                href={item.href}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#1686CF]'
                    : 'text-[#52627A] hover:text-[#102B70]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#1686CF] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zona 3: Ação principal única */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onScheduleClick}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#1686CF] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#102B70] cursor-pointer"
          >
            {content.headerCtaLabel}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex lg:hidden items-center justify-center rounded-md p-2 text-[#102B70] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#102B70]/10 bg-white px-5 py-4 shadow-lg">
          <nav aria-label="Navegação móvel" className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-3 text-base font-medium text-[#102B70] hover:bg-[#F4F7F9] hover:text-[#1686CF] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-[#102B70]/10">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onScheduleClick();
                }}
                className="w-full rounded-md bg-[#1686CF] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102B70] transition-colors cursor-pointer"
              >
                {content.headerCtaLabel}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
