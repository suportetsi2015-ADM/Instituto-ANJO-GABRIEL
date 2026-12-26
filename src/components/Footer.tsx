import { Lock } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/instituteConfig';
import { SiteContent } from '../types';
import { resolveLogoForDarkBg } from '../utils/assets';
import { getTextFormatClasses } from '../utils/textFormat';

interface FooterProps {
  content: SiteContent;
  onOpenPrivacy: () => void;
  onOpenAdmin: () => void;
}

const FOOTER_LINKS = [
  { href: '#inicio', label: 'Início' },
  { href: '#historia', label: 'Nossa História' },
  { href: '#especialidades', label: 'Especialidades' },
  { href: '#metodos', label: 'Métodos' },
  { href: '#estrutura', label: 'Estrutura' },
  { href: '#equipe', label: 'Equipe' },
  { href: '#parceiros', label: 'Credenciamento' },
  { href: '#agendamento', label: 'Agendamento' },
];

export function Footer({ content, onOpenPrivacy, onOpenAdmin }: FooterProps) {
  return (
    <footer className="w-full bg-[#102B70] text-white">
      <div className="mx-auto max-w-7xl px-5 md:px-8 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          {/* Identidade institucional */}
          <div className="md:col-span-5">
            <img
              src={resolveLogoForDarkBg(content.logoImage)}
              alt={content.fullName}
              referrerPolicy="no-referrer"
              className="h-16 md:h-20 w-auto object-contain"
            />
            <p
              className={`mt-4 font-display text-base text-[#D6B65D] ${getTextFormatClasses(content.textFormats, 'footer.closingPhrase')}`}
            >
              “{content.closingPhrase}”
            </p>
            <p
              className={`mt-2 text-sm text-white/80 max-w-md leading-relaxed tabular-nums ${getTextFormatClasses(content.textFormats, 'footer.address')}`}
            >
              {content.fullName}
              <br />
              CNPJ: {content.cnpj}
              <br />
              {content.footerAddress}
            </p>
          </div>

          {/* Navegação */}
          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Navegação
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-white/80">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="hover:text-[#72DCD8] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contato */}
          <div className="md:col-span-3 space-y-2.5 text-sm text-white/80">
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Atendimento
            </h3>
            <p className="tabular-nums">{content.phoneDisplay}</p>
            <p>
              <a
                href={content.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#72DCD8] transition-colors"
              >
                {content.instagramHandle}
              </a>
            </p>
            <div className="pt-1">
              <a
                href={buildWhatsAppUrl(
                  content.defaultWhatsAppMessage,
                  content.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#72DCD8] font-medium hover:text-white transition-colors"
              >
                WhatsApp Business
              </a>
            </div>
          </div>
        </div>

        {/* Rodapé legal */}
        <div className="pt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-white/70">
          <p>{content.copyrightText}</p>
          <div className="flex items-center gap-3">
            {/* Sem sublinhado conforme item (f) */}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {content.privacyLabel}
            </button>
            {/* Micro botão único (micro-cadeado): Painel do Usuário */}
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Painel do Usuário"
              title="Painel do Usuário"
              className="inline-flex h-4 w-4 items-center justify-center rounded text-white/15 transition-colors hover:text-white/55 cursor-pointer"
            >
              <Lock className="w-2.5 h-2.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
