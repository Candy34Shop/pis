import { useState } from 'react';
import type { Ctx } from '../ctx';
import { LEAVE_TYPES, balanceFor, fmtDate, fmtDays, workDays, todayISO, uid, overlaps, serviceYears, holidayOn, parseISO, toISO, seasonFor, activeSeasons, isHolidayRestricted, firstHolidayInRange } from '../lib';
import type { LeaveType, LeaveRequest } from '../lib';
import { C, FONT, s, Btn, Field, StatusBadge, TypeTag, Icon, Modal } from '../ui';
import { downloadLeaveFormPdf } from '../pdf';
import { useT } from '../i18n';

const card: React.CSSProperties = { background: C.paper, border: `1px solid ${C.line}`, borderRadius: 12, boxShadow: '0 1px 2px rgba(20,24,28,.04)', overflow: 'hidden' };
const cardHead: React.CSSProperties = { padding: '16px 20px', borderBottom: `1px solid ${C.line}`, fontSize: 15, fontWeight: 700, color: C.ink };
const modernTh: React.CSSProperties = { textAlign: 'left', padding: '10px 16px', fontSize: 11.5, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '.03em', background: '#fbfbf9', borderBottom: `1px solid ${C.line}`, whiteSpace: 'nowrap' };
const modernTd: React.CSSProperties = { padding: '12px 16px', fontSize: 13.5, color: C.ink, borderBottom: `1px solid #f0f0ec`, verticalAlign: 'middle' };

function EntitlementRow({ tone, icon, label, value }: { tone: 'info' | 'good' | 'warn'; icon: React.ReactNode; label: string; value: string }) {
  const palette = { info: { bg: '#eaf2fb', fg: '#1d5fa8', dot: '#2f7bd1' }, good: { bg: '#e8f5ec', fg: '#1f7a3d', dot: '#2fa84f' }, warn: { bg: '#fdf3e2', fg: '#8a5a00', dot: '#d99a1f' } }[tone];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 16px', borderRadius: 8, background: palette.bg }}>
      <span style={{ width: 20, height: 20, borderRadius: '50%', background: palette.dot, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: 13.5, color: palette.fg, fontWeight: 600 }}>{label}</span>
      <span style={{ marginLeft: 'auto', fontSize: 13.5, fontWeight: 700, color: palette.fg, whiteSpace: 'nowrap' }}>{value}</span>
    </div>
  );
}
const DotIcon = {
  info: <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="white" strokeWidth="1.4" /><path d="M8 7v4M8 5v.3" stroke="white" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  check: <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><path d="M4 8.3l2.6 2.6L12 5.4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  warn: <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><path d="M8 5v4M8 11v.3" stroke="white" strokeWidth="1.8" strokeLinecap="round" /></svg>,
};

export default function MyLeave({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const { me, reqs, emps, upsertReq, empById, settings } = ctx;
  const today = todayISO();
  const [type, setType] = useState<LeaveType>('yillik');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState('');
  const [approverId, setApproverId] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showHolidayBlock, setShowHolidayBlock] = useState('');

  const year = new Date().getFullYear();
  const bal = balanceFor(me, reqs, year);
  const effEnd = half ? start : end;
  const days = workDays(start, effEnd, half);
  const mine = reqs.filter((r) => r.employeeId === me.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = mine.filter((r) => (r.status === 'onaylandi' || r.status === 'bekliyor') && r.end >= today);
  const manager = me.managerId ? empById.get(me.managerId) : undefined;

  // Aynı departmanda, kendi onaylı/bekleyen talepleriyle çakışan diğer personelin talepleri
  const teammates = emps.filter((e) => e.department === me.department && e.id !== me.id).map((e) => e.id);
  const myActiveRanges = mine.filter((r) => r.status === 'onaylandi' || r.status === 'bekliyor');
  const teamClashes = reqs.filter((r) => teammates.includes(r.employeeId) && (r.status === 'onaylandi' || r.status === 'bekliyor') && r.end >= today
    && myActiveRanges.some((m) => overlaps(m.start, m.end, r.start, r.end)))
    .sort((a, b) => a.start.localeCompare(b.start));

  const seasons = activeSeasons(settings.seasons);
  const seasonActive = type !== 'yillik' || seasons.length === 0 || (!!start && !!seasonFor(start, settings.seasons));
  const potentialApprovers = emps.filter((e) => e.id !== me.id && e.active && (e.role === 'yonetici' || e.role === 'ik')).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  // Dönem tarihleriyle sınırlı giriş: açık dönemlerin en erken/en geç belirttiği tarih, yoksa ayın 1'i / son günü yaklaşık sınır
  const seasonBounds = type === 'yillik' && seasons.length > 0 ? (() => {
    const yearNow = new Date().getFullYear();
    const bounds = seasons.map((sw) => {
      const firstMonth = Math.min(...sw.months); const lastMonth = Math.max(...sw.months);
      const min = sw.startDate || `${yearNow}-${String(firstMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(yearNow, lastMonth, 0).getDate();
      const max = sw.endDate || `${yearNow}-${String(lastMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { min, max };
    });
    return { min: bounds.reduce((a, b) => (b.min < a ? b.min : a), bounds[0].min), max: bounds.reduce((a, b) => (b.max > a ? b.max : a), bounds[0].max) };
  })() : undefined;

  const holidaysIn: string[] = [];
  if (start && effEnd && effEnd >= start && !half) {
    const d = parseISO(start); const e = parseISO(effEnd);
    while (d <= e) { const iso = toISO(d); const h = holidayOn(iso); if (h) holidaysIn.push(h.name); d.setDate(d.getDate() + 1); }
  }
  const restricted = isHolidayRestricted(me, settings);
  const blockingHoliday = restricted && start && effEnd && effEnd >= start ? firstHolidayInRange(start, effEnd) : undefined;

  const submit = async () => {
    setErr('');
    if (!start || (!half && !end)) return setErr(tr('err_pick_dates'));
    if (!half && end < start) return setErr(tr('err_end_before_start'));
    if (days <= 0) return setErr(tr('err_no_workdays'));
    if (blockingHoliday) { setShowHolidayBlock(blockingHoliday.name); return; }
    if (type === 'yillik' && seasons.length > 0 && !seasonFor(start, settings.seasons)) return setErr(tr('err_season_mismatch'));
    const clash = mine.find((r) => (r.status === 'bekliyor' || r.status === 'onaylandi') && overlaps(r.start, r.end, start, effEnd));
    if (clash) return setErr(`${tr('err_clash')}: ${fmtDate(clash.start)} – ${fmtDate(clash.end)}.`);
    if (type === 'yillik' && days > bal.remaining - bal.pending) return setErr(`${tr('err_insufficient_balance')}: ${fmtDays(bal.remaining - bal.pending)} ${tr('days_unit')}.`);
    if (type === 'odul' && days > bal.bonusRemaining - bal.bonusPending) return setErr(`${tr('err_insufficient_bonus')}: ${fmtDays(bal.bonusRemaining - bal.bonusPending)} ${tr('days_unit')}.`);
    const r: LeaveRequest = { id: uid(), employeeId: me.id, type, start, end: effEnd, halfDay: half, days, reason: reason.trim(), status: 'bekliyor', createdAt: today, approverId: approverId || undefined };
    setBusy(true);
    await upsertReq(r, approverId ? tr('sent_to_approver', { name: empById.get(approverId)?.name ?? '' }) : tr('sent_to_manager'), null);
    setBusy(false);
    setStart(''); setEnd(''); setHalf(false); setReason(''); setApproverId(''); setShowForm(false);
  };

  const cancel = (r: LeaveRequest) => upsertReq({ ...r, status: 'iptal' }, tr('request_cancelled'), r);
  const [pdfBusy, setPdfBusy] = useState('');
  const downloadForm = async (r: LeaveRequest) => {
    setPdfBusy(r.id);
    try { await downloadLeaveFormPdf(r, me, r.decidedBy ? empById.get(r.decidedBy) : undefined); } catch { /* indirme başarısız */ }
    setPdfBusy('');
  };
  const nextEntitlementDate = `${me.hireDate.slice(5)}-${year + 1}`.split('-').length ? `${me.hireDate.slice(8, 10)}.${me.hireDate.slice(5, 7)}.${year + 1}` : '-';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={s.h2}>{tr('my_leave_title')}</h2>
          <p style={s.sub}>{me.name} · {tr('sicil_label')} {me.sicilNo} · {me.title} · {serviceYears(me.hireDate)} {tr('seniority_years')}{manager ? ` · ${tr('approved_by')}: ${manager.name}` : ''}</p>
        </div>
        <Btn onClick={() => setShowForm((v) => !v)}>{Icon.plus}{showForm ? tr('close_form') : tr('new_leave_request')}</Btn>
      </div>

      {showForm && (
        <Modal title={tr('new_leave_request')} onClose={() => setShowForm(false)} width={620}>
          {type === 'yillik' && seasons.length === 0 && (
            <div style={{ fontSize: 12.5, color: C.amber, marginBottom: 14, padding: '8px 10px', background: '#fdf6e3', borderRadius: 6 }}>
              {tr('no_open_season')}
            </div>
          )}
          {type === 'yillik' && seasons.length > 0 && (
            <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 14, padding: '8px 10px', background: '#f6f6f3', borderRadius: 6 }}>
              {tr('open_seasons')}: {seasons.map((sw) => sw.name).join(', ')}{seasonBounds ? ` · ${tr('selectable_range')} ${fmtDate(seasonBounds.min)} – ${fmtDate(seasonBounds.max)}` : ''}
            </div>
          )}
          <div style={s.row}>
            <Field label={tr('leave_type_label')}>
              <select style={s.input} value={type} onChange={(e) => { const t = e.target.value as LeaveType; setType(t); if (!['mazeret', 'ucretsiz_mazeret', 'ucretsiz'].includes(t)) setApproverId(''); }}>
                {(Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => <option key={t} value={t}>{LEAVE_TYPES[t].label}</option>)}
              </select>
            </Field>
            <Field label={tr('start_date')}><input type="date" style={s.input} value={start} onChange={(e) => setStart(e.target.value)} min={seasonBounds?.min} max={seasonBounds?.max} /></Field>
            <Field label={tr('end_date')}><input type="date" style={{ ...s.input, background: half ? '#f1f2f3' : '#fff' }} disabled={half} value={half ? start : end} min={start} onChange={(e) => setEnd(e.target.value)} /></Field>
            <div style={{ flex: '0 0 auto', height: 36, display: 'flex', alignItems: 'center' }}>
              <label style={{ fontSize: 13.5, display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={half} onChange={(e) => setHalf(e.target.checked)} />{tr('half_day')}</label>
            </div>
          </div>
          {start && !seasonActive && <div style={{ marginTop: 10, color: C.red, fontSize: 13 }}>{tr('date_out_of_season')}</div>}
          {blockingHoliday && <div style={{ marginTop: 10, padding: '8px 10px', background: '#f6e9ea', borderRadius: 6, color: C.red, fontSize: 13 }}>{tr('holiday_block_inline_warning', { name: blockingHoliday.name })}</div>}
          <div style={{ ...s.row, marginTop: 12 }}>
            <Field label={tr('description_label')} width="100%"><input style={s.input} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder={tr('description_placeholder')} /></Field>
          </div>
          {(type === 'mazeret' || type === 'ucretsiz_mazeret' || type === 'ucretsiz') && (
            <div style={{ ...s.row, marginTop: 12 }}>
              <Field label={tr('approver_label')} width="100%">
                <select style={s.input} value={approverId} onChange={(e) => setApproverId(e.target.value)}>
                  <option value="">{tr('approver_default')}</option>
                  {potentialApprovers.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.title}</option>)}
                </select>
              </Field>
            </div>
          )}
          {approverId && <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>{tr('approver_note')}</div>}
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            <Btn onClick={submit} disabled={busy}>{Icon.plus}{busy ? tr('sending') : tr('submit_request')}</Btn>
            {start && <span style={{ fontSize: 13.5 }}><b>{fmtDays(days)}</b> {tr('work_days_unit')} {LEAVE_TYPES[type].deducts ? tr('will_deduct_balance') : `· ${LEAVE_TYPES[type].note}`}</span>}
          </div>
          {holidaysIn.length > 0 && <div style={{ fontSize: 12.5, color: C.muted, marginTop: 8 }}>{tr('holidays_excluded')}: {Array.from(new Set(holidaysIn)).join(', ')}</div>}
          {err && <div role="alert" style={{ marginTop: 10, color: C.red, fontSize: 13.5 }}>{err}</div>}
        </Modal>
      )}

      {showHolidayBlock && (
        <Modal title={tr('holiday_block_title')} onClose={() => setShowHolidayBlock('')} width={420}>
          <p style={{ fontSize: 14, color: C.ink, lineHeight: 1.6 }}>{tr('holiday_block_message', { name: showHolidayBlock })}</p>
          <div style={{ marginTop: 16 }}><Btn onClick={() => setShowHolidayBlock('')}>{tr('understood')}</Btn></div>
        </Modal>
      )}

      <div className="myleave-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 20, alignItems: 'start' }}>
        <style>{`@media (max-width: 860px) { .myleave-grid { grid-template-columns: 1fr !important; } }`}</style>
        <div style={{ display: 'grid', gap: 20 }}>
          <div style={card}>
            <div style={cardHead}>{tr('planned_leaves_mine')}</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
                <thead><tr>{[tr('col_start'), tr('col_end'), tr('col_days'), tr('col_leave_type'), tr('col_status'), tr('col_description'), ''].map((h) => <th key={h} style={modernTh}>{h}</th>)}</tr></thead>
                <tbody>
                  {upcoming.length === 0 && <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center', color: C.muted, fontSize: 13 }}>{tr('no_planned_leave')}</td></tr>}
                  {upcoming.map((r) => (
                    <tr key={r.id}>
                      <td style={modernTd}>{fmtDate(r.start)}</td>
                      <td style={modernTd}>{fmtDate(r.end)}{r.halfDay ? ' (yarım)' : ''}</td>
                      <td style={modernTd}>{fmtDays(r.days)}</td>
                      <td style={modernTd}><TypeTag type={r.type} /></td>
                      <td style={modernTd}><StatusBadge status={r.status} /></td>
                      <td style={{ ...modernTd, color: C.muted }}>{r.reason || '-'}</td>
                      <td style={{ ...modernTd, textAlign: 'right' }}>{(r.status === 'bekliyor' || (r.status === 'onaylandi' && r.start > today)) && <Btn small kind="danger" onClick={() => cancel(r)}>{tr('cancel_btn')}</Btn>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <div style={cardHead}>{tr('dept_clashes')}</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
                <thead><tr>{[tr('requester'), tr('col_start'), tr('col_end'), tr('col_days'), tr('col_leave_type'), tr('col_status')].map((h) => <th key={h} style={modernTh}>{h}</th>)}</tr></thead>
                <tbody>
                  {teamClashes.length === 0 && <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: C.muted, fontSize: 13 }}>{tr('no_dept_clash')}</td></tr>}
                  {teamClashes.map((r) => (
                    <tr key={r.id}>
                      <td style={modernTd}>{empById.get(r.employeeId)?.name ?? '-'}</td>
                      <td style={modernTd}>{fmtDate(r.start)}</td>
                      <td style={modernTd}>{fmtDate(r.end)}</td>
                      <td style={modernTd}>{fmtDays(r.days)}</td>
                      <td style={modernTd}><TypeTag type={r.type} /></td>
                      <td style={modernTd}><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <div style={cardHead}>{tr('all_my_requests')}</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
                <thead><tr>{[tr('col_type'), tr('col_date'), tr('col_days'), tr('col_description'), tr('col_status'), ''].map((h) => <th key={h} style={modernTh}>{h}</th>)}</tr></thead>
                <tbody>
                  {mine.length === 0 && <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: C.muted, fontSize: 13 }}>{tr('no_requests_yet')}</td></tr>}
                  {mine.map((r) => (
                    <tr key={r.id}>
                      <td style={modernTd}><TypeTag type={r.type} /></td>
                      <td style={{ ...modernTd, whiteSpace: 'nowrap' }}>{fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''}{r.halfDay ? ' (yarım)' : ''}</td>
                      <td style={modernTd}>{fmtDays(r.days)}</td>
                      <td style={{ ...modernTd, color: C.muted }}>{r.reason || '-'}{r.approverId ? <div style={{ fontSize: 12 }}>{tr('will_approve')}: {empById.get(r.approverId)?.name ?? '-'}</div> : null}{r.decisionNote ? <div style={{ fontSize: 12 }}>{tr('note_label')}: {r.decisionNote}</div> : null}</td>
                      <td style={modernTd}><StatusBadge status={r.status} /></td>
                      <td style={{ ...modernTd, textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          {r.status === 'onaylandi' && <Btn small kind="ghost" disabled={pdfBusy === r.id} onClick={() => downloadForm(r)}>{Icon.download}{pdfBusy === r.id ? tr('preparing') : tr('download_leave_form')}</Btn>}
                          {(r.status === 'bekliyor' || (r.status === 'onaylandi' && r.start > today)) && <Btn small kind="danger" onClick={() => cancel(r)}>{tr('cancel_btn')}</Btn>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div style={card}>
          <div style={cardHead}>{tr('entitlements')}</div>
          <div style={{ display: 'grid', gap: 10, padding: 16 }}>
            <EntitlementRow tone="info" icon={DotIcon.info} label={tr('next_entitlement_date')} value={nextEntitlementDate} />
            <EntitlementRow tone="good" icon={DotIcon.check} label={`${year} ${tr('annual_entitlement')}`} value={`${fmtDays(bal.entitled)} ${tr('days_unit')}`} />
            <EntitlementRow tone="info" icon={DotIcon.info} label={tr('carryover_prev_year')} value={`${fmtDays(bal.carryover)} ${tr('days_unit')}`} />
            <EntitlementRow tone="info" icon={DotIcon.info} label={tr('total_available')} value={`${fmtDays(bal.entitled + bal.carryover)} ${tr('days_unit')}`} />
            <EntitlementRow tone="info" icon={DotIcon.info} label={tr('used_leave')} value={`${fmtDays(bal.used)} ${tr('days_unit')}`} />
            <EntitlementRow tone="warn" icon={DotIcon.warn} label={tr('total_remaining')} value={`${fmtDays(bal.remaining)} ${tr('days_unit')}`} />
            <EntitlementRow tone="warn" icon={DotIcon.warn} label={tr('pending_requests_days')} value={`${fmtDays(bal.pending)} ${tr('days_unit')}`} />
            {bal.bonusEarned > 0 && <EntitlementRow tone="good" icon={DotIcon.check} label={tr('bonus_leave_label')} value={`${fmtDays(bal.bonusRemaining)} ${tr('days_unit')}`} />}
          </div>
          {bal.extra > 0 && <div style={{ padding: '0 16px 16px', fontSize: 12, color: C.muted, fontFamily: FONT }}>{tr('entitlement_breakdown', { base: String(fmtDays(bal.base)), extra: String(fmtDays(bal.extra)) })}</div>}
        </div>
      </div>
    </div>
  );
}

