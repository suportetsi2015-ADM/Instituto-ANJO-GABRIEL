import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { VISIT_TYPES, buildWhatsAppUrl } from '../data/instituteConfig';
import {
  PreferredTimeSlot,
  SiteContent,
  VisitRequest,
  VisitType,
} from '../types';
import {
  formatBrazilianPhone,
  formatDisplayDate,
  generateProtocol,
  getTodayIso,
  isValidEmail,
} from '../utils/storage';
import { getTextFormatClasses } from '../utils/textFormat';
import { generateSafeDocId } from '../utils/visitRequestsDb';

interface VisitSchedulingSectionProps {
  content: SiteContent;
  preselectedType?: VisitType | null;
  prefilledMessage?: string;
  onPrefillConsumed: () => void;
  onRequestCreated: (request: VisitRequest) => Promise<VisitRequest>;
  onOpenPrivacy: () => void;
}

const TIME_SLOTS: PreferredTimeSlot[] = [
  'Manhã (08h00 às 12h00)',
  'Tarde (13h00 às 17h00)',
  'Final da tarde (17h00 às 19h00)',
];

export function VisitSchedulingSection({
  content,
  preselectedType,
  prefilledMessage,
  onPrefillConsumed,
  onRequestCreated,
  onOpenPrivacy,
}: VisitSchedulingSectionProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitType, setVisitType] = useState<VisitType>('Conhecer o instituto');
  const [visitorsCount, setVisitorsCount] = useState<number>(1);
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState<PreferredTimeSlot>(
    TIME_SLOTS[0]
  );
  const [message, setMessage] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  // Campo honeypot para proteção básica contra spam
  const [websiteTrap, setWebsiteTrap] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<VisitRequest | null>(
    null
  );

  useEffect(() => {
    if (preselectedType || prefilledMessage) {
      if (preselectedType) setVisitType(preselectedType);
      if (prefilledMessage) setMessage(prefilledMessage);
      setSubmittedRequest(null);
      onPrefillConsumed();
    }
  }, [preselectedType, prefilledMessage, onPrefillConsumed]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    // Proteção anti-spam silenciosa
    if (websiteTrap.trim().length > 0) {
      return;
    }

    if (fullName.trim().length < 3) {
      setError('Por favor, informe seu nome completo.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setError('Informe um telefone ou WhatsApp válido com DDD.');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (!preferredDate) {
      setError('Selecione uma data desejada para a visita.');
      return;
    }

    if (!lgpdAccepted) {
      setError(
        'Para enviar a solicitação, confirme o aceite da Política de Privacidade (LGPD).'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const newRequest: VisitRequest = {
      id: generateSafeDocId(),
      protocol: generateProtocol(),
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 30),
      email: email.trim().toLowerCase().slice(0, 120),
      visitType,
      visitorsCount: Math.max(1, Math.min(10, Math.trunc(Number(visitorsCount) || 1))),
      preferredDate,
      preferredTime,
      message: message.trim().slice(0, 600),
      lgpdAccepted: true,
      status: 'Recebido',
      adminNotes: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setSubmitting(true);
    try {
      const saved = await onRequestCreated(newRequest);
      setSubmittedRequest(saved);
      setFullName('');
      setPhone('');
      setEmail('');
      setVisitorsCount(1);
      setPreferredDate('');
      setMessage('');
      setLgpdAccepted(false);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '';
      if (rawMessage.toLowerCase().includes('offline')) {
        setError(
          'Sem conexão com a internet no momento. Verifique sua rede e tente enviar novamente.'
        );
      } else if (rawMessage.toLowerCase().includes('quota')) {
        setError(
          'O sistema atingiu temporariamente o limite diário de registros. Por favor, envie seu agendamento pelo WhatsApp.'
        );
      } else {
        setError(
          'Não foi possível registrar sua solicitação agora. Tente novamente em instantes ou fale conosco pelo WhatsApp.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="agendamento"
      className="w-full bg-white py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Orientações laterais */}
          <div className="lg:col-span-5">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 ${getTextFormatClasses(content.textFormats, 'scheduling.eyebrow')}`}
            >
              Agendamento de visitas
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] leading-tight ${getTextFormatClasses(content.textFormats, 'scheduling.heading')}`}
            >
              Venha conhecer o Anjo Gabriel.
            </h2>
            <p
              className={`mt-5 text-base leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, 'scheduling.subtitle')}`}
            >
              Será um prazer receber você, apresentar nossa estrutura, explicar
              nossa proposta de atendimento e esclarecer suas dúvidas.
            </p>

            <div className="mt-8 pt-6 border-t border-[#102B70]/12 space-y-5 text-sm text-[#52627A]">
              <div>
                <h3
                  className={`font-display font-semibold text-[#102B70] mb-1 ${getTextFormatClasses(content.textFormats, 'scheduling.confirmationTitle')}`}
                >
                  Confirmação pela equipe
                </h3>
                <p
                  className={`leading-relaxed ${getTextFormatClasses(content.textFormats, 'scheduling.confirmationText')}`}
                >
                  O envio do formulário registra uma solicitação de visita. A
                  data e o horário somente serão confirmados após contato direto
                  da nossa equipe de acolhimento.
                </p>
              </div>
              <div>
                <h3
                  className={`font-display font-semibold text-[#102B70] mb-1 ${getTextFormatClasses(content.textFormats, 'scheduling.lgpdTitle')}`}
                >
                  Privacidade e proteção de dados (LGPD)
                </h3>
                <p
                  className={`leading-relaxed ${getTextFormatClasses(content.textFormats, 'scheduling.lgpdText')}`}
                >
                  Coletamos apenas o mínimo necessário para o contato inicial.
                  Por segurança,{' '}
                  <strong className="font-semibold text-[#102B70]">
                    não informe diagnósticos, laudos ou dados clínicos sensíveis
                  </strong>{' '}
                  neste formulário público.
                </p>
              </div>
            </div>
          </div>

          {/* Formulário ou recibo de solicitação */}
          <div className="lg:col-span-7">
            <div className="rounded-xl bg-[#F4F7F9] border border-[#102B70]/10 p-6 md:p-9">
              {submittedRequest ? (
                <div className="py-4">
                  <div className="flex items-center gap-3 text-[#1686CF] mb-4">
                    <CheckCircle2 className="w-7 h-7 shrink-0" />
                    <span className="text-xs font-semibold tracking-[0.12em]">
                      Solicitação recebida · Aguardando confirmação
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#102B70]">
                    Obrigado, {submittedRequest.fullName.split(' ')[0]}.
                  </h3>
                  <p className="mt-3 text-sm md:text-base leading-relaxed text-[#52627A]">
                    Sua solicitação de visita foi registrada com o protocolo{' '}
                    <strong className="font-semibold text-[#102B70] tabular-nums">
                      {submittedRequest.protocol}
                    </strong>
                    . Atenção: este registro ainda{' '}
                    <strong className="font-semibold text-[#102B70]">
                      não representa uma visita confirmada
                    </strong>{' '}
                    até que nossa equipe valide a disponibilidade.
                  </p>

                  <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-[#102B70]/12 py-5 text-sm">
                    <div>
                      <dt className="text-xs text-[#52627A]">Tipo de visita</dt>
                      <dd className="font-semibold text-[#102B70] mt-0.5">
                        {submittedRequest.visitType}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#52627A]">
                        Data e horário desejados
                      </dt>
                      <dd className="font-semibold text-[#102B70] mt-0.5 tabular-nums">
                        {formatDisplayDate(submittedRequest.preferredDate)} ·{' '}
                        {submittedRequest.preferredTime}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#52627A]">Status atual</dt>
                      <dd className="font-semibold text-[#1686CF] mt-0.5">
                        {submittedRequest.status}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#52627A]">Visitantes</dt>
                      <dd className="font-semibold text-[#102B70] mt-0.5 tabular-nums">
                        {submittedRequest.visitorsCount}{' '}
                        {submittedRequest.visitorsCount === 1
                          ? 'pessoa'
                          : 'pessoas'}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href={buildWhatsAppUrl(
                        `Olá! Acabei de enviar uma solicitação de visita no site do ${content.fullName}.\nProtocolo: ${submittedRequest.protocol}\nTipo: ${submittedRequest.visitType}\nData desejada: ${formatDisplayDate(submittedRequest.preferredDate)} (${submittedRequest.preferredTime}).`,
                        content.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1686CF] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#102B70]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Enviar protocolo pelo WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedRequest(null)}
                      className="rounded-md border border-[#102B70]/20 bg-white px-5 py-3 text-sm font-medium text-[#102B70] transition-colors hover:bg-[#102B70]/5 cursor-pointer"
                    >
                      Fazer nova solicitação
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Campo honeypot anti-spam oculto para humanos */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="website_trap">Não preencha este campo</label>
                    <input
                      id="website_trap"
                      name="ag_hp_field"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-form-type="other"
                      value={websiteTrap}
                      onChange={(e) => setWebsiteTrap(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-sm font-semibold text-[#102B70] mb-1.5"
                    >
                      Nome completo <span className="text-[#1686CF]">*</span>
                    </label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Como podemos chamar você?"
                      className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] placeholder:text-[#52627A]/60 focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        Telefone / WhatsApp{' '}
                        <span className="text-[#1686CF]">*</span>
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) =>
                          setPhone(formatBrazilianPhone(e.target.value))
                        }
                        placeholder="(00) 00000-0000"
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] tabular-nums placeholder:text-[#52627A]/60 focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        E-mail <span className="text-[#1686CF]">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        maxLength={120}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] placeholder:text-[#52627A]/60 focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="visitType"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        Tipo de visita
                      </label>
                      <select
                        id="visitType"
                        value={visitType}
                        onChange={(e) =>
                          setVisitType(e.target.value as VisitType)
                        }
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      >
                        {VISIT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="visitorsCount"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        Visitantes
                      </label>
                      <input
                        id="visitorsCount"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={10}
                        value={visitorsCount}
                        onChange={(e) =>
                          setVisitorsCount(Number(e.target.value) || 1)
                        }
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] tabular-nums focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="preferredDate"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        Data desejada <span className="text-[#1686CF]">*</span>
                      </label>
                      <input
                        id="preferredDate"
                        type="date"
                        required
                        min={getTodayIso()}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] tabular-nums focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="preferredTime"
                        className="block text-sm font-semibold text-[#102B70] mb-1.5"
                      >
                        Horário preferencial
                      </label>
                      <select
                        id="preferredTime"
                        value={preferredTime}
                        onChange={(e) =>
                          setPreferredTime(e.target.value as PreferredTimeSlot)
                        }
                        className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="message"
                      className="block text-sm font-semibold text-[#102B70] mb-1.5"
                    >
                      Mensagem adicional (opcional)
                    </label>
                    <textarea
                      id="message"
                      rows={3}
                      maxLength={600}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Conte brevemente o motivo da visita (sem incluir dados clínicos sensíveis)."
                      className="w-full rounded-md border border-[#102B70]/20 bg-white px-4 py-2.5 text-base sm:text-sm text-[#102B70] placeholder:text-[#52627A]/60 focus:border-[#1686CF] focus:outline-none focus:ring-2 focus:ring-[#1686CF]/20 resize-y"
                    />
                  </div>

                  <div className="flex items-start gap-3 pt-1">
                    <input
                      id="lgpdAccepted"
                      type="checkbox"
                      checked={lgpdAccepted}
                      onChange={(e) => setLgpdAccepted(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-[#102B70]/30 text-[#1686CF] focus:ring-[#1686CF]"
                    />
                    <label
                      htmlFor="lgpdAccepted"
                      className="text-xs leading-relaxed text-[#52627A]"
                    >
                      Concordo com o uso dos dados informados exclusivamente
                      para retorno sobre esta solicitação de visita, conforme a{' '}
                      <button
                        type="button"
                        onClick={onOpenPrivacy}
                        className="font-semibold text-[#1686CF] hover:text-[#102B70] cursor-pointer"
                      >
                        Política de Privacidade (LGPD)
                      </button>
                      .
                    </label>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                    >
                      {error}
                    </div>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center rounded-md bg-[#1686CF] px-7 py-3.5 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#102B70] disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                    >
                      {submitting
                        ? 'Enviando solicitação...'
                        : 'Solicitar agendamento de visita'}
                    </button>
                    <p className="text-xs text-[#52627A]">
                      Sujeito à confirmação da equipe.
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
