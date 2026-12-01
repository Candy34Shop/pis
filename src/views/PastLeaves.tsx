import { useState } from 'react';
import type { Ctx } from '../ctx';
import { fmtDate, fmtDays, LEAVE_TYPES, STATUS } from '../lib';
import type { LeaveType } from '../lib';
import { C, s, Field, Stat } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

/** Herkes kendi geçmiş yıllardaki kullanılmış izinlerini görür. */
export default function PastLeaves({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { me, reqs } = ctx;
  const years = Array.from(new Set(reqs.filter((r) => r.employeeId === me.id).map((r) => r.start.slice(0, 4)))).sort((a, b) => b.localeCompare(a));
  const thisYear = String(new Date().getFullYear());
  const [year, setYear] = useState(years.find((y) => y !== thisYear) ?? years[0] ?? thisYear);
  const mine = reqs.filter((r) => r.employeeId === me.id && r.status === 'onaylandi' && r.start.startsWith(year)).sort((a, b) => a.start.localeCompare(b.start));
  const total = mine.reduce((a, r) => a + r.days, 0);
  const byType = (Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => ({ t, days: mine.filter((r) => r.type === t).reduce((a, r) => a + r.days, 0) })).filter((x) => x.days > 0);

  return (
    <div>
      <h2 style={s.h2}>{tr('past_leaves_title')}</h2>
      <p style={s.sub}>{tr('past_leaves_subtitle')}</p>
      <div style={{ maxWidth: 200, marginBottom: 16 }}>
        <Field label={tr('year_label')}>
          <select style={s.input} value={year} onChange={(e) => setYear(e.target.value)}>
            {(years.length ? years : [thisYear]).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </Field>
      </div>

      {mine.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
          <Stat label={`${year} ${tr('total_used_year')}`} value={`${fmtDays(total)} ${tr('days_unit')}`} tone={C.teal} />
          {byType.map((x) => <Stat key={x.t} label={trLabel(LEAVE_TYPES[x.t].label, lang)} value={`${fmtDays(x.days)} ${tr('days_unit')}`} />)}
        </div>
      )}

      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead><tr>{[tr('col_type'), tr('col_date'), tr('col_days'), tr('col_description'), tr('col_status')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {mine.length === 0 && <tr><td colSpan={5} style={s.empty}>{year} {tr('no_approved_leave_in_year')}</td></tr>}
            {mine.map((r) => (
              <tr key={r.id}>
                <td style={s.td}>{trLabel(LEAVE_TYPES[r.type].label, lang)}</td>
                <td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''}</td>
                <td style={s.td}>{fmtDays(r.days)}</td>
                <td style={{ ...s.td, color: C.muted }}>{r.reason || '-'}</td>
                <td style={s.td}>{trLabel(STATUS[r.status].label, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
