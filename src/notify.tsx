import { useEffect, useRef, useState } from 'react';
import type { Employee, LeaveRequest, LeaveDoc, ChangeRequest } from './lib';
import { LEAVE_TYPES, STATUS, fmtDate, fmtDays, canApprove, inScope } from './lib';
import type { Notice } from './store';
import { C, FONT } from './ui';

const range = (r: LeaveRequest) => `${fmtDate(r.start)}${r.end !== r.start ? ' – ' + fmtDate(r.end) : ''}${r.halfDay ? ' (yarım gün)' : ''}`;

/** Talep işlemi için kime ne bildirim gideceğini üretir */
export function noticesFor(r: LeaveRequest, prev: LeaveRequest | null | undefined, emps: Employee[], actorId: string, mkId: () => string): Notice[] {
  const at = new Date().toISOString();
  const who = emps.find((e) => e.id === r.employeeId);
  const out: Notice[] = [];
  if (!prev && r.status === 'bekliyor') {
    emps.filter((e) => e.active && e.id !== r.employeeId && canApprove(e, r, who)).forEach((e) => out.push({ id: mkId(), to: e.id, at, read: false, reqId: r.id,
      title: `Yeni izin talebi: ${who?.name ?? 'Personel'}`, body: `${LEAVE_TYPES[r.type].label}, ${range(r)}, ${fmtDays(r.days)} iş günü${r.reason ? ` · "${r.reason}"` : ''}` }));
  } else if (prev && prev.status !== r.status) {
    if (r.employeeId !== actorId) {
      const by = emps.find((e) => e.id === r.decidedBy);
      out.push({ id: mkId(), to: r.employeeId, at, read: false, reqId: r.id, title: `İzin talebiniz: ${STATUS[r.status].label}`,
        body: `${LEAVE_TYPES[r.type].label}, ${range(r)}${by ? ` · ${by.name}` : ''}${r.decisionNote ? ` · Not: ${r.decisionNote}` : ''}` });
    } else if (r.status === 'iptal' && prev.status === 'onaylandi' && prev.decidedBy) {
      out.push({ id: mkId(), to: prev.decidedBy, at, read: false, reqId: r.id, title: `Onaylı izin iptal edildi: ${who?.name ?? 'Personel'}`, body: `${LEAVE_TYPES[r.type].label}, ${range(r)}` });
    }
  }
  return out;
}

/** Evrak teslim/alındı işlemi için bildirim üretir */
export function docNoticesFor(d: LeaveDoc, prev: LeaveDoc | null | undefined, emps: Employee[], mkId: () => string): Notice[] {
  const at = new Date().toISOString();
  const who = emps.find((e) => e.id === d.employeeId);
  const out: Notice[] = [];
  if (!prev && d.status === 'teslim_edildi') {
    emps.filter((e) => e.active && e.id !== d.employeeId && inScope(e, who ?? ({} as never))).forEach((e) => out.push({ id: mkId(), to: e.id, at, read: false,
      title: `İzin evrakı teslim edildi: ${who?.name ?? 'Personel'}`, body: d.note ? `"${d.note}"` : 'Teslim alınmayı bekliyor.' }));
  } else if (prev && prev.status !== d.status && d.status === 'alindi') {
    const by = emps.find((e) => e.id === d.receivedBy);
    out.push({ id: mkId(), to: d.employeeId, at, read: false, title: 'İzin evrakınız teslim alındı', body: by ? `${by.name} tarafından onaylandı.` : 'Onaylandı.' });
  }
  return out;
}

/** Tarih değişikliği talebi için bildirim üretir */
export function changeNoticesFor(c: ChangeRequest, prev: ChangeRequest | null | undefined, emps: Employee[], mkId: () => string): Notice[] {
  const at = new Date().toISOString();
  const who = emps.find((e) => e.id === c.employeeId);
  const out: Notice[] = [];
  if (!prev && c.status === 'bekliyor') {
    emps.filter((e) => e.active && e.id !== c.employeeId && inScope(e, who ?? ({} as never))).forEach((e) => out.push({ id: mkId(), to: e.id, at, read: false,
      title: `İzin değişiklik talebi: ${who?.name ?? 'Personel'}`, body: `Yeni tarih: ${fmtDate(c.newStart)} – ${fmtDate(c.newEnd)} · "${c.reason}"` }));
  } else if (prev && prev.status !== c.status && c.status !== 'bekliyor') {
    const by = emps.find((e) => e.id === c.decidedBy);
    out.push({ id: mkId(), to: c.employeeId, at, read: false, title: `İzin değişiklik talebiniz: ${c.status === 'onaylandi' ? 'onaylandı' : 'reddedildi'}`,
      body: `${fmtDate(c.newStart)} – ${fmtDate(c.newEnd)}${by ? ` · ${by.name}` : ''}${c.decisionNote ? ` · Not: ${c.decisionNote}` : ''}` });
  }
  return out;
}

/** E-posta programında hazır mesaj açar */
export function mailDraft(to: string, subject: string, body: string) {
  const url = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try { window.open(url, '_blank'); } catch { window.location.href = url; }
}

export function requestMail(r: LeaveRequest, emp: Employee | undefined, approver: Employee) {
  const st = STATUS[r.status].label.toLocaleLowerCase('tr');
  const body = r.status === 'bekliyor'
    ? `Merhaba ${emp?.name.split(' ')[0] ?? ''},\n\n${range(r)} tarihli ${LEAVE_TYPES[r.type].label.toLocaleLowerCase('tr')} talebiniz (${fmtDays(r.days)} iş günü) inceleniyor.\n\nİyi çalışmalar,\n${approver.name}`
    : `Merhaba ${emp?.name.split(' ')[0] ?? ''},\n\n${range(r)} tarihli ${LEAVE_TYPES[r.type].label.toLocaleLowerCase('tr')} talebiniz (${fmtDays(r.days)} iş günü) ${st}.${r.decisionNote ? `\n\nNot: ${r.decisionNote}` : ''}\n\nİyi çalışmalar,\n${approver.name}`;
  mailDraft(emp?.email ?? '', `İzin talebiniz ${st} – ${range(r)}`, body);
}

const Bell = <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M10 20a2 2 0 004 0" stroke="currentColor" strokeWidth="1.8" /></svg>;

export function NoticeBell({ items, onRead, onReadAll, onOpen }: { items: Notice[]; onRead: (n: Notice) => void; onReadAll: () => void; onOpen: (n: Notice) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const when = (iso: string) => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'şimdi' : m < 60 ? `${m} dk önce` : m < 1440 ? `${Math.round(m / 60)} sa önce` : fmtDate(iso.slice(0, 10)); };
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button aria-label={`Bildirimler, ${unread} okunmamış`} onClick={() => setOpen(!open)} style={{ position: 'relative', width: 36, height: 36, borderRadius: 6, border: `1px solid #c5cad0`, background: '#fff', color: C.ink, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {Bell}
        {unread > 0 && <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, borderRadius: 9, background: C.red, color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 42, width: 'min(360px, 90vw)', maxHeight: 440, overflowY: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.12)', zIndex: 40, fontFamily: FONT }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: `1px solid ${C.line}` }}>
            <b style={{ fontSize: 14 }}>Bildirimler</b>
            {unread > 0 && <button onClick={onReadAll} style={{ background: 'none', border: 'none', color: C.teal, fontWeight: 600, fontSize: 12.5, cursor: 'pointer' }}>Tümünü okundu say</button>}
          </div>
          {items.length === 0 && <div style={{ padding: 24, textAlign: 'center', color: C.muted, fontSize: 13 }}>Bildiriminiz yok.</div>}
          {items.slice(0, 50).map((n) => (
            <button key={n.id} onClick={() => { if (!n.read) onRead(n); onOpen(n); setOpen(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', borderBottom: `1px solid ${C.line}`, background: n.read ? '#fff' : '#f0f7f6', cursor: 'pointer', fontFamily: FONT }}>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13.5, fontWeight: n.read ? 500 : 700, color: C.ink }}>{n.title}</span>
                <span style={{ fontSize: 11.5, color: C.muted, whiteSpace: 'nowrap' }}>{when(n.at)}</span>
              </div>
              <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>{n.body}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
