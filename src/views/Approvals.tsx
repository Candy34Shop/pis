import { useState } from 'react';
import type { Ctx } from '../ctx';
import { balanceFor, fmtDate, fmtDays, todayISO, overlaps, LEAVE_TYPES, canApprove } from '../lib';
import type { LeaveRequest, Status } from '../lib';
import { C, s, Btn, StatusBadge, TypeTag, Avatar, Icon } from '../ui';
import { requestMail } from '../notify';
import { useT } from '../i18n';
const MailIcon = <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><path d="M2.5 4.5L8 9l5.5-4.5" stroke="currentColor" strokeWidth="1.6" /></svg>;

export default function Approvals({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const { me, reqs, emps, empById, upsertReq } = ctx;
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'bekliyor' | 'tumu'>('bekliyor');

  const scope = emps.filter((e) => reqs.some((r) => r.employeeId === e.id)).map((e) => e.id);
  const list = reqs.filter((r) => scope.includes(r.employeeId) && canApprove(me, r, empById.get(r.employeeId)) && (filter === 'tumu' || r.status === 'bekliyor'))
    .sort((a, b) => (a.status === 'bekliyor' ? -1 : 1) - (b.status === 'bekliyor' ? -1 : 1) || b.createdAt.localeCompare(a.createdAt));

  const decide = (r: LeaveRequest, status: Status) => {
    const next = { ...r, status, decidedBy: me.id, decidedAt: todayISO(), decisionNote: notes[r.id]?.trim() || undefined };
    return upsertReq(next, status === 'onaylandi' ? `${empById.get(r.employeeId)?.name ?? tr('unknown_employee')} ${tr('leave_approved_for')}` : tr('request_rejected'), r);
  };

  return (
    <div>
      <h2 style={s.h2}>{tr('approvals_title')}</h2>
      <p style={s.sub}>{me.role === 'ik' ? tr('approvals_sub_hr') : tr('approvals_sub_manager')}</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <Btn small kind={filter === 'bekliyor' ? 'primary' : 'ghost'} onClick={() => setFilter('bekliyor')}>{tr('filter_pending')}</Btn>
        <Btn small kind={filter === 'tumu' ? 'primary' : 'ghost'} onClick={() => setFilter('tumu')}>{tr('filter_all_history')}</Btn>
      </div>
      {list.length === 0 && <div style={{ ...s.empty, ...s.card }}>{tr('no_pending_for_you')}</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {list.map((r) => {
          const e = empById.get(r.employeeId);
          const bal = e ? balanceFor(e, reqs) : null;
          const teamClash = reqs.filter((o) => o.id !== r.id && o.status === 'onaylandi' && overlaps(o.start, o.end, r.start, r.end) && empById.get(o.employeeId)?.department === e?.department);
          return (
            <div key={r.id} style={s.card}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <Avatar name={e?.name ?? '?'} size={36} />
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14.5 }}>{e?.name ?? tr('unknown_employee')} <span style={{ fontWeight: 400, color: C.muted, fontSize: 13 }}>· {e?.department}</span></div>
                  <div style={{ fontSize: 13.5, marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TypeTag type={r.type} /><span>{fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''}{r.halfDay ? ' (yarım gün)' : ''}</span><b>{fmtDays(r.days)} {tr('work_days_unit')}</b>
                  </div>
                  {r.reason && <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>“{r.reason}”</div>}
                  {r.approverId && <div style={{ fontSize: 12.5, color: C.teal, marginTop: 4 }}>{tr('custom_approver_selected')}: {empById.get(r.approverId)?.name ?? '-'}</div>}
                  <div style={{ fontSize: 12.5, color: C.muted, marginTop: 6 }}>
                    {bal && LEAVE_TYPES[r.type].deducts && <>{tr('remaining_annual_leave')}: <b style={{ color: C.ink }}>{fmtDays(bal.remaining)}</b> {tr('days_unit')} · </>}
                    {tr('request_date')}: {fmtDate(r.createdAt)}
                  </div>
                  {teamClash.length > 0 && r.status === 'bekliyor' && <div style={{ fontSize: 12.5, color: C.amber, marginTop: 6 }}>{tr('dept_on_leave_same_dates')}: {teamClash.map((o) => empById.get(o.employeeId)?.name).join(', ')}</div>}
                </div>
                <div style={{ flex: '0 0 auto' }}><StatusBadge status={r.status} /></div>
              </div>
              {r.status === 'bekliyor' ? (
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input aria-label={tr('decision_note_placeholder')} style={{ ...s.input, flex: '1 1 220px', width: 'auto' }} placeholder={tr('decision_note_placeholder')} value={notes[r.id] ?? ''} onChange={(ev) => setNotes({ ...notes, [r.id]: ev.target.value })} />
                  <Btn onClick={() => decide(r, 'onaylandi')}>{Icon.check}{tr('approve')}</Btn>
                  <Btn kind="danger" onClick={() => decide(r, 'reddedildi')}>{Icon.x}{tr('reject')}</Btn>
                  <Btn kind="ghost" title={tr('email_tooltip')} onClick={() => requestMail(r, e, me)}>{MailIcon}{tr('email_btn')}</Btn>
                </div>
              ) : r.decidedBy && (
                <div style={{ fontSize: 12.5, color: C.muted, marginTop: 8, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Btn small kind="ghost" title={tr('email_decision_tooltip')} onClick={() => requestMail(r, e, me)}>{MailIcon}{tr('email_decision_btn')}</Btn>
                  <span>{tr('decision_label')}: {empById.get(r.decidedBy)?.name ?? '-'}{r.decidedAt ? `, ${fmtDate(r.decidedAt)}` : ''}{r.decisionNote ? ` · ${r.decisionNote}` : ''}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
