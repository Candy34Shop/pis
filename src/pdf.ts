import jsPDF from 'jspdf';
import type { Employee, LeaveRequest } from './lib';
import { LEAVE_TYPES, fmtDate, fmtDays } from './lib';
import { downloadFile } from '@amzn/quick-pages-runtime-lib';

/** Onaylanmış bir izin talebi için basit, imza alanlı bir izin formu PDF'i üretir ve indirir.
 * Tasarım geçici: kullanıcı ileride kendi şablonunu verecek, o zaman bu yerine konacak. */
export async function downloadLeaveFormPdf(req: LeaveRequest, emp: Employee, approver?: Employee) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 56;
  let y = 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('İZİN TALEP FORMU', pageW / 2, y, { align: 'center' });
  y += 10;
  doc.setDrawColor(190, 190, 185);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageW - marginX, y);
  y += 30;

  const row = (label: string, value: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(90, 96, 104);
    doc.text(label, marginX, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(30, 33, 37);
    doc.text(value || '-', marginX + 160, y);
    y += 24;
  };

  row('Ad Soyad', emp.name);
  row('Sicil No', emp.sicilNo);
  row('Departman / Unvan', `${emp.department} / ${emp.title}`);
  row('İzin Türü', LEAVE_TYPES[req.type].label);
  row('Başlangıç Tarihi', fmtDate(req.start));
  row('Bitiş Tarihi', fmtDate(req.end));
  row('Yarım Gün', req.halfDay ? 'Evet' : 'Hayır');
  row('Toplam İş Günü', `${fmtDays(req.days)} gün`);
  row('Açıklama', req.reason || '-');
  row('Onaylayan', approver ? `${approver.name} (${approver.title})` : '-');
  row('Onay Tarihi', req.decidedAt ? fmtDate(req.decidedAt) : '-');
  if (req.decisionNote) row('Onay Notu', req.decisionNote);

  y += 20;
  doc.setDrawColor(220, 220, 215);
  doc.line(marginX, y, pageW - marginX, y);
  y += 40;

  const sigW = (pageW - marginX * 2 - 30) / 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(90, 96, 104);
  doc.text('Personel İmza', marginX, y);
  doc.text('Yönetici / İK İmza', marginX + sigW + 30, y);
  y += 6;
  doc.setDrawColor(150, 150, 145);
  doc.line(marginX, y + 36, marginX + sigW, y + 36);
  doc.line(marginX + sigW + 30, y + 36, marginX + sigW + 30 + sigW, y + 36);
  y += 36;
  doc.setFontSize(9);
  doc.text(emp.name, marginX, y + 14);
  doc.text(approver ? approver.name : '', marginX + sigW + 30, y + 14);

  doc.setFontSize(8.5);
  doc.setTextColor(140, 144, 150);
  doc.text(`Bu belge Personel İzin Yönetim Sistemi üzerinden otomatik oluşturulmuştur. Talep no: ${req.id}`, marginX, doc.internal.pageSize.getHeight() - 40);

  const blob = doc.output('blob');
  await downloadFile(`izin-formu-${emp.sicilNo}-${req.start}.pdf`, blob);
}
