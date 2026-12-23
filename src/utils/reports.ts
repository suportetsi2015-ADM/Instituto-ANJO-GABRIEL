import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { SiteContent, VisitRequest, VisitStatus } from '../types';
import { formatDisplayDate, getTodayIso } from './storage';

const STATUS_LIST: VisitStatus[] = [
  'Recebido',
  'Em análise',
  'Confirmado',
  'Reagendado',
  'Cancelado',
];

function computeStatusCounts(requests: VisitRequest[]): Record<VisitStatus, number> {
  const map: Record<VisitStatus, number> = {
    Recebido: 0,
    'Em análise': 0,
    Confirmado: 0,
    Reagendado: 0,
    Cancelado: 0,
  };
  requests.forEach((req) => {
    map[req.status] = (map[req.status] ?? 0) + 1;
  });
  return map;
}

/**
 * Carrega imagem (local ou data URL) como PNG base64 com proporção preservada para inserção no PDF.
 */
function loadImageForPdf(
  src: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Exporta os agendamentos filtrados para planilha Excel (.xlsx) com abas de Agendamentos e Resumo.
 */
export function exportRequestsToExcel(
  requests: VisitRequest[],
  content: SiteContent,
  filterLabel = 'Todos os registros'
): void {
  const wb = XLSX.utils.book_new();
  const counts = computeStatusCounts(requests);
  const generatedAt = new Date().toLocaleString('pt-BR');

  // Aba 1: Agendamentos
  const rows = requests.map((req) => ({
    Protocolo: req.protocol,
    Status: req.status,
    'Nome Completo': req.fullName,
    'Telefone / WhatsApp': req.phone,
    'E-mail': req.email,
    'Tipo de Visita': req.visitType,
    Visitantes: req.visitorsCount,
    'Data Desejada': formatDisplayDate(req.preferredDate),
    'Horário Preferencial': req.preferredTime,
    Mensagem: req.message || '',
    'Observações Internas': req.adminNotes || '',
    'Registrado em': new Date(req.createdAt).toLocaleString('pt-BR'),
    'Atualizado em': new Date(req.updatedAt).toLocaleString('pt-BR'),
  }));

  const wsAgendamentos =
    rows.length > 0
      ? XLSX.utils.json_to_sheet(rows)
      : XLSX.utils.aoa_to_sheet([
          ['Protocolo', 'Status', 'Nome Completo', 'Telefone / WhatsApp', 'E-mail'],
          ['', '', 'Nenhum agendamento encontrado para o filtro selecionado.', '', ''],
        ]);

  wsAgendamentos['!cols'] = [
    { wch: 15 },
    { wch: 14 },
    { wch: 28 },
    { wch: 20 },
    { wch: 28 },
    { wch: 28 },
    { wch: 11 },
    { wch: 15 },
    { wch: 24 },
    { wch: 34 },
    { wch: 34 },
    { wch: 20 },
    { wch: 20 },
  ];

  XLSX.utils.book_append_sheet(wb, wsAgendamentos, 'Agendamentos');

  // Aba 2: Resumo Executivo
  const summaryRows = [
    ['RELATÓRIO DE AGENDAMENTOS DE VISITAS'],
    [content.fullName],
    [`CNPJ: ${content.cnpj}`],
    [`Endereço: ${content.footerAddress}`],
    [`Filtro aplicado: ${filterLabel}`],
    [`Emitido em: ${generatedAt}`],
    [],
    ['Indicador', 'Quantidade'],
    ['Total de solicitações', requests.length],
    ...STATUS_LIST.map((st) => [st, counts[st]]),
  ];
  const wsResumo = XLSX.utils.aoa_to_sheet(summaryRows);
  wsResumo['!cols'] = [{ wch: 44 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo');

  XLSX.writeFile(wb, `agendamentos-anjo-gabriel-${getTodayIso()}.xlsx`);
}

/**
 * Exporta um PDF personalizado com identidade visual do Instituto Anjo Gabriel.
 */
export async function exportRequestsToPdf(
  requests: VisitRequest[],
  content: SiteContent,
  filterLabel = 'Todos os registros'
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const counts = computeStatusCounts(requests);
  const generatedAt = new Date().toLocaleString('pt-BR');

  // Faixa superior institucional
  doc.setFillColor(16, 43, 112); // #102B70
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFillColor(214, 182, 93); // #D6B65D
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Logo 3D transparente direto sobre a faixa institucional (sem fundo branco)
  const pdfLogoSrc =
    content.logoImage === '/src/ativos/imagens/clinica/logo_anjo_gabriel_3d.png'
      ? '/src/ativos/imagens/clinica/logo_anjo_gabriel_3d_darkbg.png'
      : content.logoImage;
  const logoImg = await loadImageForPdf(pdfLogoSrc);
  let textStartX = margin;
  if (logoImg) {
    const ratio = logoImg.width / logoImg.height;
    let drawW = 44;
    let drawH = drawW / ratio;
    if (drawH > 20) {
      drawH = 20;
      drawW = drawH * ratio;
    }
    const imgY = (28 - drawH) / 2;
    doc.addImage(logoImg.dataUrl, 'PNG', margin, imgY, drawW, drawH);
    textStartX = margin + drawW + 6;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('RELATÓRIO DE AGENDAMENTOS DE VISITAS', textStartX, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(214, 232, 248);
  doc.text(
    `${content.fullName}  |  CNPJ: ${content.cnpj}`,
    textStartX,
    18
  );
  doc.text(
    `${content.footerAddress}  |  Tel/WhatsApp: ${content.phoneDisplay}`,
    textStartX,
    23
  );

  // Metadados à direita
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text(`Emitido em: ${generatedAt}`, pageWidth - margin, 12, {
    align: 'right',
  });
  doc.setTextColor(114, 220, 216); // #72DCD8
  doc.text(`Filtro: ${filterLabel}`, pageWidth - margin, 18, {
    align: 'right',
  });

  // Cartões KPI
  const kpiItems = [
    { label: 'Total', value: requests.length, color: [16, 43, 112] as [number, number, number] },
    { label: 'Recebido', value: counts.Recebido, color: [22, 134, 207] as [number, number, number] },
    { label: 'Em análise', value: counts['Em análise'], color: [138, 109, 29] as [number, number, number] },
    { label: 'Confirmado', value: counts.Confirmado, color: [15, 118, 110] as [number, number, number] },
    { label: 'Reagendado', value: counts.Reagendado, color: [16, 43, 112] as [number, number, number] },
    { label: 'Cancelado', value: counts.Cancelado, color: [153, 27, 27] as [number, number, number] },
  ];

  const cardGap = 4;
  const availableW = pageWidth - margin * 2;
  const cardW = (availableW - cardGap * (kpiItems.length - 1)) / kpiItems.length;
  const cardY = 35;

  kpiItems.forEach((item, index) => {
    const x = margin + index * (cardW + cardGap);
    doc.setFillColor(244, 247, 249);
    doc.setDrawColor(215, 224, 236);
    doc.roundedRect(x, cardY, cardW, 15, 1.5, 1.5, 'FD');

    doc.setFillColor(item.color[0], item.color[1], item.color[2]);
    doc.rect(x, cardY, cardW, 1.4, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(82, 98, 122);
    doc.text(item.label, x + 4, cardY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(item.color[0], item.color[1], item.color[2]);
    doc.text(String(item.value), x + 4, cardY + 12.5);
  });

  // Tabela personalizada
  const tableBody =
    requests.length > 0
      ? requests.map((req) => [
          req.protocol,
          req.fullName,
          `${req.phone}\n${req.email}`,
          req.visitType,
          `${formatDisplayDate(req.preferredDate)}\n${req.preferredTime}`,
          String(req.visitorsCount),
          req.status,
          req.adminNotes || req.message || '—',
        ])
      : [['—', 'Nenhum agendamento encontrado para este filtro.', '—', '—', '—', '—', '—', '—']];

  const totalPagesExp = '{total_pages_count_string}';

  autoTable(doc, {
    startY: 55,
    margin: { left: margin, right: margin, bottom: 16 },
    head: [
      [
        'Protocolo',
        'Visitante',
        'Contato',
        'Tipo de Visita',
        'Data / Horário',
        'Qtde',
        'Status',
        'Obs. / Mensagem',
      ],
    ],
    body: tableBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: { top: 3, right: 2.5, bottom: 3, left: 2.5 },
      textColor: [30, 41, 59],
      lineColor: [215, 224, 236],
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [22, 134, 207], // #1686CF
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.2,
      halign: 'left',
      valign: 'middle',
      cellPadding: { top: 3.2, right: 2.5, bottom: 3.2, left: 2.5 },
    },
    alternateRowStyles: {
      fillColor: [244, 247, 249],
    },
    // Largura útil A4 paisagem = 297 - 2*14 = 269 mm (soma exata = 269 mm)
    columnStyles: {
      0: { cellWidth: 28, halign: 'center', fontStyle: 'bold', overflow: 'visible' },
      1: { cellWidth: 38 },
      2: { cellWidth: 46 },
      3: { cellWidth: 35 },
      4: { cellWidth: 35 },
      5: { cellWidth: 15, halign: 'center', fontStyle: 'bold', overflow: 'visible' },
      6: { cellWidth: 24, halign: 'center', fontStyle: 'bold', overflow: 'visible' },
      7: { cellWidth: 48 },
    },
    didParseCell: (data) => {
      // Alinha os cabeçalhos das colunas centralizadas para manter padronização
      if (
        data.section === 'head' &&
        (data.column.index === 0 ||
          data.column.index === 5 ||
          data.column.index === 6)
      ) {
        data.cell.styles.halign = 'center';
      }
      if (data.section === 'head' && data.column.index === 5) {
        data.cell.styles.overflow = 'visible';
      }
      if (data.section === 'body' && data.column.index === 6) {
        const val = String(data.cell.raw);
        if (val === 'Confirmado') data.cell.styles.textColor = [15, 118, 110];
        else if (val === 'Recebido') data.cell.styles.textColor = [22, 134, 207];
        else if (val === 'Em análise') data.cell.styles.textColor = [138, 109, 29];
        else if (val === 'Cancelado') data.cell.styles.textColor = [153, 27, 27];
        else data.cell.styles.textColor = [16, 43, 112];
      }
    },
    didDrawPage: () => {
      const pageNum = doc.getCurrentPageInfo().pageNumber;
      const pageStr =
        typeof doc.putTotalPages === 'function'
          ? `Página ${pageNum} de ${totalPagesExp}`
          : `Página ${pageNum}`;
      doc.setDrawColor(214, 182, 93);
      doc.setLineWidth(0.4);
      doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(82, 98, 122);
      doc.text(
        `${content.fullName} — “${content.closingPhrase}”`,
        margin,
        pageHeight - 5.5
      );
      doc.text(pageStr, pageWidth - margin, pageHeight - 5.5, {
        align: 'right',
      });
    },
  });

  if (typeof doc.putTotalPages === 'function') {
    doc.putTotalPages(totalPagesExp);
  }

  doc.save(`relatorio-agendamentos-anjo-gabriel-${getTodayIso()}.pdf`);
}

/**
 * Exporta backup completo de todo o site (agendamentos + cadastro institucional) em Excel (.xlsx).
 */
export function exportFullBackupToExcel(
  content: SiteContent,
  requests: VisitRequest[]
): void {
  const wb = XLSX.utils.book_new();

  // Agendamentos
  const reqRows = requests.map((req) => ({
    Protocolo: req.protocol,
    Status: req.status,
    Nome: req.fullName,
    Telefone: req.phone,
    Email: req.email,
    Tipo: req.visitType,
    Visitantes: req.visitorsCount,
    Data: formatDisplayDate(req.preferredDate),
    Horario: req.preferredTime,
    Mensagem: req.message,
    Observacoes: req.adminNotes,
    CriadoEm: new Date(req.createdAt).toLocaleString('pt-BR'),
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(reqRows.length ? reqRows : [{ Info: 'Sem agendamentos' }]),
    'Agendamentos'
  );

  // Especialidades
  const therapyRows = content.therapies.map((t) => ({
    Indice: t.index,
    Titulo: t.title,
    Categoria: t.category,
    Resumo: t.summary,
    Detalhes: t.details,
    Focos: t.focusAreas.join(', '),
    Imagem: t.image ?? '',
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(therapyRows.length ? therapyRows : [{ Info: 'Sem especialidades' }]),
    'Especialidades'
  );

  // Fotos e Estrutura
  const photoRows = content.structurePhotos.map((p) => ({
    Legenda: p.captionIndex,
    Titulo: p.title,
    Categoria: p.category,
    Descricao: p.description,
    Imagem: p.image.startsWith('data:') ? '[Imagem embutida]' : p.image,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(photoRows.length ? photoRows : [{ Info: 'Sem fotos' }]),
    'Fotos_Estrutura'
  );

  // Métodos
  const methodRows = content.methods.map((m) => ({
    Indice: m.index,
    Titulo: m.title,
    Subtitulo: m.subtitle ?? '',
    Descricao: m.description,
    Destaques: (m.highlights ?? []).join(', '),
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(methodRows.length ? methodRows : [{ Info: 'Sem métodos' }]),
    'Metodos'
  );

  // Equipe
  const teamRows = content.leadership.map((m) => ({
    Iniciais: m.monogram,
    Nome: m.name,
    Cargo: m.role,
    Registro: m.credentials ?? '',
    Bio: m.bio,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(teamRows.length ? teamRows : [{ Info: 'Sem profissionais' }]),
    'Equipe'
  );

  // Institucional & Contato
  const infoRows = [
    ['Campo', 'Valor'],
    ['Nome curto', content.brandName],
    ['Nome completo', content.fullName],
    ['CNPJ', content.cnpj],
    ['Fundação', content.foundedAt],
    ['Conceito', content.concept],
    ['Slogan', content.slogan],
    ['Frase de encerramento', content.closingPhrase],
    ['Animação 3D das asas', content.animateWings ? 'Ligada' : 'Pausada'],
    ['Título da capa', content.heroTitle],
    ['Subtítulo da capa', content.heroSubtitle],
    ['Endereço rodapé', content.footerAddress],
    ['Endereço linha', content.addressLine],
    ['Cidade/UF/CEP', content.addressCityState],
    ['Telefone', content.phoneDisplay],
    ['WhatsApp exibição', content.whatsappDisplay],
    ['WhatsApp número', content.whatsappNumber],
    ['E-mail', content.email],
    ['Instagram', content.instagramHandle],
    ['Horários', content.openingHours.join(' | ')],
    ['Exportado em', new Date().toLocaleString('pt-BR')],
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(infoRows),
    'Institucional'
  );

  XLSX.writeFile(wb, `backup-completo-anjo-gabriel-${getTodayIso()}.xlsx`);
}
