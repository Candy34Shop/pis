import { useState } from 'react';
import type { Ctx } from '../ctx';
import { LEAVE_TYPES, MONTH_NAMES, holidayOn, toISO, todayISO, fmtDate } from '../lib';
import type { LeaveType } from '../lib';
import { C, s, Btn, Icon } from '../ui';
import { useT, useLang, monthName, dowShort, trLabel } from '../i18n';

export default function TeamCalendar({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs, me } = ctx;
  if (me.role === 'calisan') return <div style={{ ...s.card, ...s.empty }}>{tr('team_calendar_only_managers')}</div>;
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [dept, setDept] = useState('');
  const [showPending, setShowPending] = useState(true);
  const depts = Array.from(new Set(emps.map((e) => e.department))).sort((a, b) => a.localeCompare(b, 'tr'));
  const people = emps.filter((e) => e.active && (!dept || e.department === dept)).sort((a, b) => a.department.localeCompare(b.department, 'tr') || a.name.localeCompare(b.name, 'tr'));
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => new Date(ym.y, ym.m, i + 1));
  const today = todayISO();
  const shift = (d: number) => { const t = new Date(ym.y, ym.m + d, 1); setYm({ y: t.getFullYear(), m: t.getMonth() }); };
  const active = reqs.filter((r) => r.status === 'onaylandi' || (showPending && r.status === 'bekliyor'));
  const monthHolidays = days.map(toISO).map((d) => ({ d, h: holidayOn(d) })).filter((x) => x.h);

  return (
    <div>
      <h2 style={s.h2}>{tr('team_calendar_title')}</h2>
      <p style={s.sub}>{tr('team_calendar_subtitle')}</p>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
        <Btn small kind="ghost" onClick={() => shift(-1)} title={tr('prev_month')}>{Icon.left}</Btn>
        <div style={{ fontWeight: 600, fontSize: 15, minWidth: 120, textAlign: 'center' }}>{monthName(MONTH_NAMES[ym.m], lang)} {ym.y}</div>
        <Btn small kind="ghost" onClick={() => shift(1)} title={tr('next_month')}>{Icon.right}</Btn>
        <Btn small kind="plain" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>{tr('today')}</Btn>
        <label style={{ fontSize: 13, color: C.muted, display: 'flex', gap: 6, alignItems: 'center' }}>{tr('department_label')}
          <select style={{ ...s.input, width: 170, height: 32 }} value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">{tr('all')}</option>{depts.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showPending} onChange={(e) => setShowPending(e.target.checked)} />{tr('show_pending')}</label>
      </div>

      <div style={{ ...s.tableWrap }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 12, tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <th style={{ ...s.th, position: 'sticky', left: 0, zIndex: 2, width: 170, minWidth: 170 }}>{tr('col_personnel')}</th>
              {days.map((d) => {
                const iso = toISO(d); const we = d.getDay() === 0 || d.getDay() === 6; const h = holidayOn(iso);
                return <th key={iso} title={h?.name} style={{ ...s.th, padding: '4px 0', width: 30, minWidth: 30, textAlign: 'center', background: iso === today ? C.tealSoft : h ? '#f6e9ea' : we ? '#f0f0ec' : '#fafaf8', color: h ? C.red : C.muted }}>
                  <div style={{ fontWeight: 700, color: h ? C.red : C.ink }}>{d.getDate()}</div><div style={{ fontWeight: 400, fontSize: 11 }}>{dowShort(d.getDay(), lang)}</div>
                </th>;
              })}
            </tr>
          </thead>
          <tbody>
            {people.length === 0 && <tr><td colSpan={daysInMonth + 1} style={s.empty}>{tr('no_staff_in_dept')}</td></tr>}
            {people.map((e) => (
              <tr key={e.id}>
                <td style={{ ...s.td, position: 'sticky', left: 0, background: '#fff', zIndex: 1, padding: '6px 10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{e.name}</div><div style={{ color: C.muted, fontSize: 11 }}>{e.department}</div>
                </td>
                {days.map((d) => {
                  const iso = toISO(d); const we = d.getDay() === 0 || d.getDay() === 6; const h = holidayOn(iso);
                  const r = active.find((x) => x.employeeId === e.id && x.start <= iso && x.end >= iso);
                  const col = r ? LEAVE_TYPES[r.type].color : '';
                  const pend = r?.status === 'bekliyor';
                  return <td key={iso} title={r ? `${trLabel(LEAVE_TYPES[r.type].label, lang)}${pend ? ` ${tr('pending_approval_suffix')}` : ''}${r.halfDay ? `, ${tr('half_day').toLowerCase()}` : ''}` : h?.name} style={{ borderBottom: `1px solid ${C.line}`, borderLeft: '1px solid #f0f0ec', padding: 2, background: h && !h.half ? '#f6e9ea' : we ? '#f0f0ec' : '#fff' }}>
                    {r && !we && !(h && !h.half) && <div style={{ height: 22, borderRadius: 3, background: pend ? `repeating-linear-gradient(45deg, ${col}33, ${col}33 3px, #fff 3px, #fff 6px)` : col, border: pend ? `1px solid ${col}` : 'none', width: r.halfDay ? '50%' : '100%' }} />}
                  </td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 14, fontSize: 12.5, color: C.ink }}>
        {(Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => <span key={t} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 12, height: 12, borderRadius: 2, background: LEAVE_TYPES[t].color }} />{trLabel(LEAVE_TYPES[t].label, lang)}</span>)}
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 12, height: 12, borderRadius: 2, background: '#f6e9ea', border: '1px solid #e2cdce' }} />{tr('public_holiday')}</span>
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 12, height: 12, borderRadius: 2, border: `1px solid ${C.muted}`, background: 'repeating-linear-gradient(45deg,#ccc,#ccc 2px,#fff 2px,#fff 4px)' }} />{tr('pending_approval_legend')}</span>
      </div>
      {monthHolidays.length > 0 && <div style={{ marginTop: 12, fontSize: 13, color: C.muted }}>{tr('this_month_holidays')}: {monthHolidays.map((x) => `${x.h?.name} (${fmtDate(x.d)})`).join(' · ')}</div>}
    </div>
  );
}
