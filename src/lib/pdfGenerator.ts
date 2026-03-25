import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const total = (q: any) => q.unitPrice + q.shipping;

export async function generatePurchasePDF(items: any[], unitName: string) {
  const doc = new jsPDF('l', 'pt', 'a4');

  const primaryColor: [number, number, number] = [0, 31, 63];
  const grayColor: [number, number, number] = [107, 114, 128];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('MAPA DE COLETA DE PREÇOS', 40, 50);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  
  const dat = new Date().toLocaleDateString('pt-BR');
  const reqNo = Math.floor(Math.random() * 10000).toString().padStart(5, '0');
  
  doc.text(`Unidade Requisitante: ${unitName}`, 40, 70);
  doc.text(`Data: ${dat}   |   Requisição: #${reqNo}`, 40, 85);
  doc.line(40, 95, 800, 95);

  const head = [['Item / Qtd', 'Especificação', 'Cotação 1 (Melhor)', 'Cotação 2', 'Cotação 3']];
  const body: any[] = [];
  const linkStorage: { row: number; col: number; url: string }[] = [];

  let totalDisbursement = 0;
  let totalEconomy = 0;

  items.forEach((item, rIndex) => {
    const sortedQuotes = [...item.quotes].sort((a, b) => total(a) - total(b));
    const q1 = sortedQuotes[0];
    const q2 = sortedQuotes[1];
    const q3 = sortedQuotes[2];

    if (q1) {
      const bestTot = total(q1) * item.quantity;
      totalDisbursement += bestTot;
      const worstQ = sortedQuotes[sortedQuotes.length - 1];
      if (worstQ && worstQ.id !== q1.id) {
        totalEconomy += (total(worstQ) * item.quantity) - bestTot;
      }
    }

    const formatQuote = (q: any, cIndex: number) => {
      if (!q) return { content: '-' };
      if (q.url) {
        linkStorage.push({ row: rIndex, col: cIndex, url: q.url });
      }
      return { content: `${q.supplier}\nR$ ${q.unitPrice.toFixed(2)} un + ${q.shipping>0 ? fmt(q.shipping)+' fr' : 'Frete Grátis'}\nTotal Unid: *${fmt(total(q))}*` + (q.url ? `\n\n ` : '') };
    };

    body.push([
      { content: `${item.name}\nQtd: ${item.quantity}` },
      { content: item.notes || 'Sem especificações' },
      formatQuote(q1, 2),
      formatQuote(q2, 3),
      formatQuote(q3, 4)
    ]);
  });

  autoTable(doc, {
    startY: 110,
    head: head,
    body: body,
    theme: 'grid',
    headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 8, valign: 'middle' },
    columnStyles: { 0: { cellWidth: 140 }, 1: { cellWidth: 120 }, 2: { cellWidth: 160 }, 3: { cellWidth: 160 }, 4: { cellWidth: 160 } },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 2 && data.cell.text[0] !== '-') {
        data.cell.styles.fillColor = [240, 253, 244];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = [6, 78, 59];
      }
    },
    didDrawCell: function(data) {
      if (data.section === 'body') {
        const link = linkStorage.find(l => l.row === data.row.index && l.col === data.column.index);
        if (link) {
          doc.setTextColor(37, 99, 235);
          doc.setFontSize(9);
          doc.textWithLink('[ Ver na Loja ]', data.cell.x + 15, data.cell.y + data.cell.height - 12, { url: link.url });
          doc.setFontSize(10); // Restaurar
        }
      }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY || 110;
  const metricsY = finalY > 400 ? 50 : finalY + 30; // simplify pagination logic for now
  if (finalY > 400) doc.addPage();

  // Metrics Dashboard
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(40, metricsY, 350, 70, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Valor Total Previsto para Desembolso:', 55, metricsY + 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(fmt(totalDisbursement), 55, metricsY + 50);

  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(410, metricsY, 350, 70, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Economia Total Estimada (Pior vs Melhor):', 425, metricsY + 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(fmt(totalEconomy), 425, metricsY + 50);

  const footerY = metricsY + 110;
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  doc.setFontSize(10);
  doc.text('________________________________________________________', 250, footerY + 80);
  doc.setFont('helvetica', 'bold');
  doc.text('Assinatura do Autorizador / Sócio', 330, footerY + 95);
  doc.setFont('helvetica', 'normal');
  doc.text('Data de Aprovação: ___/___/_______', 340, footerY + 115);

  const pdfUrl = doc.output('bloburl');
  window.open(pdfUrl, '_blank');
}

export async function generateRoutinePDF(items: any[], unitName: string) {
  const doc = new jsPDF('p', 'pt', 'a4');
  const primaryColor: [number, number, number] = [31, 41, 55]; // Dark gray
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('🛒 LISTA DE COMPRAS (ROTINA)', 40, 50);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(`Unidade: ${unitName}`, 40, 75);
  doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 40, 90);
  doc.line(40, 100, 550, 100);

  const head = [['[  ]', 'Item', 'Qtd', 'Un', 'Observações']];
  const body = items.map(item => [
    '[   ]',
    item.name,
    item.quantity.toString(),
    item.unit || 'un',
    item.notes || '-'
  ]);

  autoTable(doc, {
    startY: 120,
    head: head,
    body: body,
    theme: 'grid',
    headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
    styles: { fontSize: 11, cellPadding: 10 },
    columnStyles: {
      0: { cellWidth: 40, halign: 'center' },
      1: { cellWidth: 200, fontStyle: 'bold' },
      2: { cellWidth: 40, halign: 'center' },
      3: { cellWidth: 40, halign: 'center' },
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 40;
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text('Gerado via Central de Compras - Sistema Financeiro', 40, finalY);

  const pdfUrl = doc.output('bloburl');
  window.open(pdfUrl, '_blank');
}
