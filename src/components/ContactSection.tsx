import {
  Clock,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/instituteConfig';
import { SiteContent } from '../types';
import { getTextFormatClasses } from '../utils/textFormat';

interface ContactSectionProps {
  content: SiteContent;
}

export function ContactSection({ content }: ContactSectionProps) {
  return (
    <section
      id="contato"
      className="w-full bg-[#F4F7F9] py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl mb-12">
          <p
            className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 ${getTextFormatClasses(content.textFormats, 'contact.eyebrow')}`}
          >
            Contato e localização
          </p>
          <h2
            className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] ${getTextFormatClasses(content.textFormats, 'contact.heading')}`}
          >
            Estamos esperando por você.
          </h2>
          <p
            className={`mt-4 text-base text-[#52627A] leading-relaxed ${getTextFormatClasses(content.textFormats, 'contact.subtitle')}`}
          >
            Entre em contato pelos nossos canais oficiais para dúvidas sobre
            atendimento, agendamento de visitas ou parcerias institucionais.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Canais de contato */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#102B70]/10 p-6 md:p-8 flex flex-col justify-between">
            <dl className="space-y-6 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#1686CF] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    Endereço
                  </dt>
                  <dd className="mt-1 text-[#52627A] leading-relaxed tabular-nums">
                    {content.addressLine}
                    <br />
                    {content.addressCityState}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#1686CF] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    Telefone
                  </dt>
                  <dd className="mt-1 text-[#52627A] tabular-nums">
                    {content.phoneDisplay}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MessageCircle className="w-5 h-5 text-[#25D366] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    WhatsApp Business
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={buildWhatsAppUrl(
                        content.defaultWhatsAppMessage,
                        content.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1686CF] font-medium hover:text-[#102B70] transition-colors"
                    >
                      Iniciar conversa no WhatsApp
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#1686CF] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    E-mail institucional
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={`mailto:${content.email}`}
                      className="text-[#52627A] hover:text-[#1686CF] transition-colors break-all"
                    >
                      {content.email}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#1686CF] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    Horário de funcionamento
                  </dt>
                  <dd className="mt-1 text-[#52627A] space-y-0.5 tabular-nums">
                    {content.openingHours.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Instagram className="w-5 h-5 text-[#1686CF] shrink-0 mt-0.5" />
                <div>
                  <dt className="font-display font-semibold text-[#102B70]">
                    Redes sociais
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={content.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#52627A] hover:text-[#1686CF] transition-colors"
                    >
                      {content.instagramHandle}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-8 pt-6 border-t border-[#102B70]/10">
              <a
                href={content.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#102B70] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1686CF]"
              >
                <span>Abrir no Google Maps</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Mapa interativo */}
          <div className="lg:col-span-7 flex flex-col overflow-hidden rounded-xl border border-[#102B70]/10 bg-white min-h-[380px]">
            <iframe
              title={`Mapa de localização — ${content.footerAddress}`}
              src={content.mapEmbedUrl}
              loading="lazy"
              className="flex-1 w-full min-h-[340px] border-0"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="border-t border-[#102B70]/10 px-5 py-3 text-xs text-[#52627A] bg-white tabular-nums">
              {content.footerAddress} · CNPJ {content.cnpj}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
