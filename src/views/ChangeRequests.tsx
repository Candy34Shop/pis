import { useState } from 'react';
import type { Ctx } from '../ctx';
import { fmtDate, fmtDays, todayISO, uid, overlaps, workDays, LEAVE_TYPES, inScope, STATUS } from '../lib';
import type { ChangeRequest } from '../lib';
import { C, s, Btn, Field, StatusBadge, TypeTag, Avatar, Icon } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

/** Planlı (onaylı/bekleyen) bir izin talebinin tarihini değiştirme isteği; onaylanınca talep güncellenir. */
export default function ChangeRequests({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { me, reqs, empById, changes, upsertChange, upsertReq } = ctx;
  const today = todayISO();
  const [reqId, setReqId] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const eligible = reqs.filter((r) => r.employeeId === me.id && (r.status === 'onaylandi' || r.status === 'bekliyor') && r.end >= today && !r.halfDay).sort((a, b) => a.start.localeCompare(b.start));
  const picked = reqs.find((r) => r.id === reqId);
  const newDays = picked && newStart && newEnd ? workDays(newStart, newEnd, false) : 0;

  const mine = changes.filter((c) => c.employeeId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const forApproval = changes.filter((c) => c.status === 'bekliyor' && c.employeeId !== me.id && inScope(me, empById.get(c.employeeId) ?? ({} as never)));
  const history = changes.filter((c) => c.status !== 'bekliyor').sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''));

  const submit = async () => {
    setErr('');
    if (!picked) return setErr(tr('err_select_leave'));
    if (!newStart || !newEnd || newEnd < newStart) return setErr(tr('err_pick_new_dates'));
    if (newDays <= 0) return setErr(tr('err_no_workdays_short'));
    if (!reason.trim()) return setErr(tr('err_reason_required'));
    const clash = reqs.find((r) => r.id !== picked.id && r.employeeId === me.id && (r.status === 'bekliyor' || r.status === 'onaylandi') && overlaps(r.start, r.end, newStart, newEnd));
    if (clash) return setErr(`${tr('err_new_dates_clash')}: ${fmtDate(clash.start)} – ${fmtDate(clash.end)}.`);
    const c: ChangeRequest = { id: uid(), reqId: picked.id, employeeId: me.id, newStart, newEnd, reason: reason.trim(), status: 'bekliyor', createdAt: today };
    setBusy(true);
    await upsertChange(c, tr('change_request_sent'));
    setBusy(false); setReqId(''); setNewStart(''); setNewEnd(''); setReason('');
  };

  const decide = async (c: ChangeRequest, status: 'onaylandi' | 'reddedildi') => {
    const next = { ...c, status, decidedBy: me.id, decidedAt: today, decisionNote: notes[c.id]?.trim() || undefined };
    await upsertChange(next, status === 'onaylandi' ? tr('change_approved') : tr('change_rejected'));
    if (status === 'onaylandi') {
      const r = reqs.find((x) => x.id === c.reqId);
      if (r) await upsertReq({ ...r, start: c.newStart, end: c.newEnd, days: workDays(c.newStart, c.newEnd, r.halfDay) }, tr('request_dates_updated'), r);
    }
  };

  return (
    <div>
      <h2 style={s.h2}>{tr('change_requests_title')}</h2>
      <p style={s.sub}>{tr('change_requests_subtitle')}</p>

      <div style={{ ...s.card, marginBottom: 20 }}>
        <h3 style={s.h3}>{tr('new_change_request')}</h3>
        {eligible.length === 0 ? <div style={s.empty}>{tr('no_eligible_leave')}</div> : (
          <>
            <div style={s.row}>
              <Field label={tr('select_leave_to_change')} width="100%">
                <select style={s.input} value={reqId} onChange={(e) => { setReqId(e.target.value); setNewStart(''); setNewEnd(''); }}>
                  <option value="">{tr('select_generic')}</option>
                  {eligible.map((r) => <option key={r.id} value={r.id}>{trLabel(LEAVE_TYPES[r.type].label, lang)} · {fmtDate(r.start)} – {fmtDate(r.end)} ({fmtDays(r.days)} {tr('days_unit')}) · {trLabel(STATUS[r.status].label, lang)}</option>)}
                </select>
              </Field>
            </div>
            {picked && (
              <>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 10 }}>{tr('currently_label')}: <b style={{ color: C.ink }}>{fmtDate(picked.start)} – {fmtDate(picked.end)}</b> ({fmtDays(picked.days)} {tr('days_unit')})</div>
                <div style={{ ...s.row, marginTop: 12 }}>
                  <Field label={tr('new_start_date')}><input type="date" style={s.input} value={newStart} onChange={(e) => setNewStart(e.target.value)} /></Field>
                  <Field label={tr('new_end_date')}><input type="date" style={s.input} min={newStart} value={newEnd} onChange={(e) => setNewEnd(e.target.value)} /></Field>
                  {newStart && newEnd && <span style={{ fontSize: 13.5, alignSelf: 'center', marginTop: 18 }}><b>{fmtDays(newDays)}</b> {tr('used_to_be_days', { old: String(fmtDays(picked.days)) })}</span>}
                </div>
                <div style={{ ...s.row, marginTop: 12 }}>
                  <Field label={tr('change_reason_label')} width="100%"><input style={s.input} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder={tr('change_reason_placeholder')} /></Field>
                </div>
                <div style={{ marginTop: 14 }}><Btn onClick={submit} disabled={busy}>{Icon.plus}{busy ? tr('sending') : tr('submit_change_for_approval')}</Btn></div>
              </>
            )}
          </>
        )}
        {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginTop: 10 }}>{err}</div>}
      </div>

      {me.role !== 'calisan' && forApproval.length > 0 && (
        <div style={s.section}>
          <h3 style={s.h3}>{tr('pending_change_approvals')}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {forApproval.map((c) => { const e = empById.get(c.employeeId); const r = reqs.find((x) => x.id === c.reqId); return (
              <div key={c.id} style={s.card}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <Avatar name={e?.name ?? '?'} />
                  <div style={{ flex: '1 1 240px' }}>
                    <div style={{ fontWeight: 600 }}>{e?.name}</div>
                    {r && <div style={{ fontSize: 13, marginTop: 4 }}><TypeTag type={r.type} /> <span style={{ color: C.muted }}>{fmtDate(r.start)} – {fmtDate(r.end)}</span> → <b>{fmtDate(c.newStart)} – {fmtDate(c.newEnd)}</b></div>}
                    <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>"{c.reason}"</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <input aria-label={tr('decision_note_placeholder')} style={{ ...s.input, flex: '1 1 200px', width: 'auto' }} placeholder={tr('decision_note_placeholder')} value={notes[c.id] ?? ''} onChange={(ev) => setNotes({ ...notes, [c.id]: ev.target.value })} />
                  <Btn onClick={() => decide(c, 'onaylandi')}>{Icon.check}{tr('approve')}</Btn>
                  <Btn kind="danger" onClick={() => decide(c, 'reddedildi')}>{Icon.x}{tr('reject')}</Btn>
                </div>
              </div>
            ); })}
          </div>
        </div>
      )}

      <div style={s.section}>
        <h3 style={s.h3}>{me.role === 'calisan' ? tr('my_requests_label') : tr('all_change_requests')}</h3>
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead><tr>{[...(me.role === 'calisan' ? [] : [tr('col_personnel')]), tr('col_old_date'), tr('col_new_date'), tr('col_reason'), tr('col_status')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
            <tbody>
              {(me.role === 'calisan' ? mine : [...forApproval, ...history]).length === 0 && <tr><td colSpan={5} style={s.empty}>{tr('no_records')}</td></tr>}
              {(me.role === 'calisan' ? mine : history).map((c) => { const e = empById.get(c.employeeId); const r = reqs.find((x) => x.id === c.reqId); return (
                <tr key={c.id}>
                  {me.role !== 'calisan' && <td style={s.td}>{e?.name ?? '-'}</td>}
                  <td style={s.td}>{r ? `${fmtDate(r.start)} – ${fmtDate(r.end)}` : '-'}</td>
                  <td style={s.td}>{fmtDate(c.newStart)} – {fmtDate(c.newEnd)}</td>
                  <td style={{ ...s.td, color: C.muted }}>{c.reason}</td>
                  <td style={s.td}><StatusBadge status={c.status === 'bekliyor' ? 'bekliyor' : c.status === 'onaylandi' ? 'onaylandi' : 'reddedildi'} /></td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
