import { useEffect, useState } from 'react';
import { LeadershipMember, SiteContent } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { getTextFormatClasses } from '../utils/textFormat';

interface TeamSectionProps {
  content: SiteContent;
  onScheduleClick: () => void;
}

function MemberAvatar({ member }: { member: LeadershipMember }) {
  const [failed, setFailed] = useState(false);
  const src = resolveAssetUrl(member.photo);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={member.name}
        onError={() => setFailed(true)}
        className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 rounded-xl object-cover object-top border-2 border-[#D6B65D]/65 shadow-sm"
      />
    );
  }

  return (
    <div className="flex h-28 w-28 sm:h-32 sm:w-32 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#102B70] to-[#1686CF] text-white border-2 border-[#D6B65D]/70">
      <span className="font-display text-2xl font-semibold tracking-wider">
        {member.monogram}
      </span>
    </div>
  );
}

export function TeamSection({ content, onScheduleClick }: TeamSectionProps) {
  return (
    <section
      id="equipe"
      className="w-full bg-[#F4F7F9] py-20 md:py-28 scroll-mt-20 border-t border-[#102B70]/8"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p
              className={`text-xs font-semibold tracking-[0.14em] text-[#1686CF] mb-3 ${getTextFormatClasses(content.textFormats, 'team.eyebrow')}`}
            >
              Liderança e equipe multidisciplinar
            </p>
            <h2
              className={`font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#102B70] ${getTextFormatClasses(content.textFormats, 'team.heading')}`}
            >
              Profissionais habilitados, unidos por um propósito real.
            </h2>
            <p
              className={`mt-4 text-base text-[#52627A] leading-relaxed ${getTextFormatClasses(content.textFormats, 'team.subtitle')}`}
            >
              Nossa equipe multiprofissional é composta por especialistas
              registrados em seus respectivos Conselhos de Classe, em constante
              diálogo clínico para elaborar planos terapêuticos individualizados
              e acompanhar a evolução de cada paciente.
            </p>
          </div>
          <button
            type="button"
            onClick={onScheduleClick}
            className="self-start lg:self-auto rounded-md border border-[#102B70]/25 bg-white px-5 py-2.5 text-sm font-medium text-[#102B70] whitespace-nowrap transition-colors hover:bg-[#102B70] hover:text-white cursor-pointer"
          >
            Falar com a direção
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {content.leadership.map((member) => (
            <article
              key={member.id}
              className="flex flex-col sm:flex-row items-start gap-6 rounded-xl bg-white border border-[#102B70]/10 p-7"
            >
              <MemberAvatar member={member} />

              <div className="flex-1">
                <p
                  className={`text-xs font-semibold text-[#1686CF] ${getTextFormatClasses(content.textFormats, `member.${member.id}.role`)}`}
                >
                  {member.role}
                </p>
                <h3
                  className={`mt-1 font-display text-xl font-semibold text-[#102B70] ${getTextFormatClasses(content.textFormats, `member.${member.id}.name`)}`}
                >
                  {member.name}
                </h3>
                {member.credentials && (
                  <p
                    className={`mt-0.5 text-xs font-medium text-[#52627A] tabular-nums ${getTextFormatClasses(content.textFormats, `member.${member.id}.credentials`)}`}
                  >
                    {member.credentials}
                  </p>
                )}
                <p
                  className={`mt-3 text-sm leading-relaxed text-[#52627A] ${getTextFormatClasses(content.textFormats, `member.${member.id}.bio`)}`}
                >
                  {member.bio}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
