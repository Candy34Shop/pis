import { useState } from 'react';
import type { Ctx } from '../ctx';
import { fmtDate, fmtDays, todayISO, uid, LEAVE_TYPES, inScope } from '../lib';
import type { LeaveDoc } from '../lib';
import { C, s, Btn, Field, Avatar, Icon, Stat } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

/** Çalışan: imzalı izin formunu teslim ettiğini bildirir. Yönetici/İK: teslim alındığını onaylar. */
export default function LeaveDocs({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { me, emps, reqs, empById, docs, upsertDoc } = ctx;
  const approverView = me.role !== 'calisan';
  const [reqId, setReqId] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const today = todayISO();

  const myOpenReqs = reqs.filter((r) => r.employeeId === me.id && (r.status === 'onaylandi' || r.status === 'bekliyor')).sort((a, b) => b.start.localeCompare(a.start));
  const myDocs = docs.filter((d) => d.employeeId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const scope = approverView ? docs.filter((d) => inScope(me, empById.get(d.employeeId) ?? ({} as never))) : [];
  const pendingAll = scope.filter((d) => d.status === 'teslim_edildi').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const pendingDocs = q ? pendingAll.filter((d) => (empById.get(d.employeeId)?.name ?? '').toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))) : pendingAll;
  const doneDocs = scope.filter((d) => d.status === 'alindi').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const daysWaiting = (d: LeaveDoc) => Math.round((new Date(today).getTime() - new Date(d.createdAt).getTime()) / 86400000);

  const submit = async () => {
    setErr('');
    const d: LeaveDoc = { id: uid(), employeeId: me.id, reqId: reqId || undefined, note: note.trim(), status: 'teslim_edildi', createdAt: today };
    setBusy(true);
    await upsertDoc(d, tr('doc_noted'));
    setBusy(false); setReqId(''); setNote('');
  };
  const receive = (d: LeaveDoc) => upsertDoc({ ...d, status: 'alindi', receivedBy: me.id, receivedAt: today }, tr('doc_marked_received'));

  return (
    <div>
      <h2 style={s.h2}>{tr('leave_docs_title')}</h2>
      <p style={s.sub}>{tr('leave_docs_subtitle')}</p>

      {!approverView && (
        <div style={{ ...s.card, marginBottom: 20 }}>
          <h3 style={s.h3}>{tr('doc_submit_title')}</h3>
          <div style={s.row}>
            <Field label={tr('related_request_optional')}>
              <select style={s.input} value={reqId} onChange={(e) => setReqId(e.target.value)}>
                <option value="">{tr('not_selected')}</option>
                {myOpenReqs.map((r) => <option key={r.id} value={r.id}>{trLabel(LEAVE_TYPES[r.type].label, lang)} · {fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''} ({fmtDays(r.days)} {tr('days_unit')})</option>)}
              </select>
            </Field>
            <Field label={tr('note_field')} width="100%"><input style={s.input} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={tr('doc_note_placeholder')} /></Field>
          </div>
          <div style={{ marginTop: 14 }}><Btn onClick={submit} disabled={busy}>{Icon.plus}{busy ? tr('saving') : tr('submitted_notify')}</Btn></div>
          {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginTop: 10 }}>{err}</div>}
        </div>
      )}

      {approverView && (
        <div style={{ ...s.section, marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 16 }}>
            <Stat label={tr('stat_pending_docs')} value={String(pendingAll.length)} tone={pendingAll.length ? C.amber : C.ink} />
            <Stat label={tr('stat_received_docs')} value={String(doneDocs.length)} tone={C.teal} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 style={s.h3}>{tr('docs_awaiting_receipt')}</h3>
            {pendingAll.length > 0 && <input aria-label={tr('search_personnel')} style={{ ...s.input, width: 220 }} placeholder={tr('search_personnel')} value={q} onChange={(e) => setQ(e.target.value)} />}
          </div>
          {pendingDocs.length === 0 && <div style={{ ...s.card, ...s.empty }}>{pendingAll.length === 0 ? tr('no_pending_docs') : tr('no_docs_match_search')}</div>}
          <div style={{ display: 'grid', gap: 10 }}>
            {pendingDocs.map((d) => { const e = empById.get(d.employeeId); const r = d.reqId ? reqs.find((x) => x.id === d.reqId) : undefined; const w = daysWaiting(d); return (
              <div key={d.id} style={s.card}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <Avatar name={e?.name ?? '?'} />
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ fontWeight: 600 }}>{e?.name ?? tr('unknown_employee')} <span style={{ fontWeight: 400, color: C.muted, fontSize: 13 }}>· {tr('sicil_label')} {e?.sicilNo}</span></div>
                    {r && <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{trLabel(LEAVE_TYPES[r.type].label, lang)} · {fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''} · {fmtDays(r.days)} {tr('days_unit')}</div>}
                    {d.note && <div style={{ fontSize: 13, marginTop: 4 }}>"{d.note}"</div>}
                    <div style={{ fontSize: 12, color: w >= 3 ? C.red : C.muted, marginTop: 4 }}>{tr('submission_notice_label')}: {fmtDate(d.createdAt)}{w > 0 ? ` · ${w} ${tr('days_waiting_suffix')}` : ''}</div>
                  </div>
                  <Btn onClick={() => receive(d)}>{Icon.check}{tr('i_received_it')}</Btn>
                </div>
              </div>
            ); })}
          </div>

          <h3 style={{ ...s.h3, marginTop: 24 }}>{tr('received_docs')}</h3>
          <div style={s.tableWrap}>
            <table style={s.table}>
              <thead><tr>{[tr('col_personnel'), tr('col_leave'), tr('col_submitted'), tr('col_received'), tr('col_received_by')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
              <tbody>
                {doneDocs.length === 0 && <tr><td colSpan={5} style={s.empty}>{tr('no_docs_received_yet')}</td></tr>}
                {doneDocs.map((d) => { const e = empById.get(d.employeeId); const r = d.reqId ? reqs.find((x) => x.id === d.reqId) : undefined; return (
                  <tr key={d.id}>
                    <td style={s.td}>{e?.name ?? '-'}</td>
                    <td style={s.td}>{r ? `${trLabel(LEAVE_TYPES[r.type].label, lang)}, ${fmtDate(r.start)}` : '-'}</td>
                    <td style={s.td}>{fmtDate(d.createdAt)}</td>
                    <td style={s.td}>{d.receivedAt ? fmtDate(d.receivedAt) : '-'}</td>
                    <td style={s.td}>{empById.get(d.receivedBy ?? '')?.name ?? '-'}</td>
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!approverView && (
        <div style={s.section}>
          <h3 style={s.h3}>{tr('my_submission_notices')}</h3>
          <div style={s.tableWrap}>
            <table style={s.table}>
              <thead><tr>{[tr('col_submission_date'), tr('note_field'), tr('col_status'), tr('col_received_date')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
              <tbody>
                {myDocs.length === 0 && <tr><td colSpan={4} style={s.empty}>{tr('no_submission_notices_yet')}</td></tr>}
                {myDocs.map((d) => (
                  <tr key={d.id}>
                    <td style={s.td}>{fmtDate(d.createdAt)}</td>
                    <td style={{ ...s.td, color: C.muted }}>{d.note || '-'}</td>
                    <td style={s.td}><span style={{ fontWeight: 600, color: d.status === 'alindi' ? C.teal : C.amber }}>{d.status === 'alindi' ? tr('doc_received_status') : tr('doc_pending_status')}</span></td>
                    <td style={s.td}>{d.receivedAt ? fmtDate(d.receivedAt) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {emps.length === 0 && null}
    </div>
  );
}
