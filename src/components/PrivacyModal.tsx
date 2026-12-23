import { useEffect } from 'react';
import { X } from 'lucide-react';
import { SiteContent } from '../types';

interface PrivacyModalProps {
  open: boolean;
  content: SiteContent;
  onClose: () => void;
}

export function PrivacyModal({ open, content, onClose }: PrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102B70]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#102B70]/10 px-6 py-4">
          <h2
            id="privacy-modal-title"
            className="font-display text-xl font-semibold text-[#102B70]"
          >
            Política de Privacidade e Proteção de Dados (LGPD)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-[#102B70] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
            aria-label="Fechar política de privacidade"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6 space-y-5 text-sm leading-relaxed text-[#52627A]">
          <p>
            Esta Política de Privacidade descreve como o{' '}
            <strong className="font-semibold text-[#102B70]">
              {content.fullName}
            </strong>{' '}
            trata os dados pessoais fornecidos voluntariamente por meio deste
            site institucional, em conformidade com a Lei Geral de Proteção de
            Dados Pessoais (Lei nº 13.709/2018 – LGPD).
          </p>

          <div>
            <h3 className="font-display text-base font-semibold text-[#102B70] mb-1.5">
              1. Finalidade e coleta mínima de dados
            </h3>
            <p>
              Coletamos exclusivamente os dados necessários para responder às
              solicitações de agendamento de visitas, dúvidas institucionais e
              propostas de parceria: nome completo, telefone/WhatsApp, e-mail,
              preferência de data/horário, tipo de visita e quantidade de
              visitantes.
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#102B70] mb-1.5">
              2. Dados clínicos sensíveis
            </h3>
            <p>
              Não solicitamos nem recomendamos o envio de diagnósticos, laudos
              médicos, prontuários ou informações sensíveis de saúde por meio do
              formulário público de visita. Questões específicas devem ser
              tratadas diretamente em atendimento presencial reservado com a
              equipe autorizada.
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#102B70] mb-1.5">
              3. Consentimento e compartilhamento
            </h3>
            <p>
              O envio de solicitações depende do aceite explícito do titular. Os
              dados não são vendidos nem compartilhados com terceiros para fins
              comerciais ou publicitários.
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#102B70] mb-1.5">
              4. Retenção, segurança e controle administrativo
            </h3>
            <p>
              Nesta versão do site, os registros enviados são armazenados
              localmente no navegador para demonstração e gestão operacional.
              Para publicação definitiva em ambiente institucional, recomenda-se
              a integração com servidor seguro (HTTPS), controle de acesso
              autenticado para a equipe administrativa e política formal de
              retenção e descarte periódico.
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#102B70] mb-1.5">
              5. Direitos do titular
            </h3>
            <p>
              A qualquer momento, você pode solicitar confirmação, atualização,
              correção ou exclusão dos seus dados pessoais pelo e-mail{' '}
              <a
                href={`mailto:${content.email}`}
                className="font-semibold text-[#1686CF] hover:underline"
              >
                {content.email}
              </a>
              .
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#102B70]/10 bg-[#F4F7F9] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#102B70] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1686CF] transition-colors cursor-pointer"
          >
            Entendi e fechar
          </button>
        </div>
      </div>
    </div>
  );
}
