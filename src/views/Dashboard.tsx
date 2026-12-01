import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import type { Ctx } from '../ctx';
import { LEAVE_TYPES, MONTH_NAMES, balanceFor, fmtDate, fmtDays, todayISO, activeHolidays, overlaps, toISO } from '../lib';
import type { LeaveType } from '../lib';
import { C, s, Stat, Avatar, TypeTag } from '../ui';
import { useT, useLang, monthName, trLabel } from '../i18n';

export default function Dashboard({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs, empById, me } = ctx;
  if (me.role === 'calisan') return <div style={{ ...s.card, ...s.empty }}>{tr('dashboard_only_managers')}</div>;
  const year = new Date().getFullYear();
  const today = todayISO();
  const active = emps.filter((e) => e.active);
  const approved = reqs.filter((r) => r.status === 'onaylandi' && r.start.startsWith(String(year)));
  const pending = reqs.filter((r) => r.status === 'bekliyor');
  const onLeaveToday = reqs.filter((r) => r.status === 'onaylandi' && r.start <= today && r.end >= today);
  const totalUsed = approved.reduce((a, r) => a + r.days, 0);

  const monthly = useMemo(() => MONTH_NAMES.map((m, i) => {
    const row: Record<string, number | string> = { ay: monthName(m.slice(0, 3), lang) };
    (Object.keys(LEAVE_TYPES) as LeaveType[]).forEach((t) => { row[t] = 0; });
    approved.forEach((r) => { if (Number(r.start.slice(5, 7)) === i + 1) row[r.type] = (row[r.type] as number) + r.days; });
    return row;
  }), [approved]);

  const byType = (Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => ({ name: trLabel(LEAVE_TYPES[t].label, lang), value: approved.filter((r) => r.type === t).reduce((a, r) => a + r.days, 0), color: LEAVE_TYPES[t].color })).filter((x) => x.value > 0);

  const depts = Array.from(new Set(active.map((e) => e.department)));
  const byDept = depts.map((d) => {
    const ds = active.filter((e) => e.department === d);
    const b = ds.map((e) => balanceFor(e, reqs, year));
    return { dept: d, kullanilan: b.reduce((a, x) => a + x.used, 0), kalan: b.reduce((a, x) => a + Math.max(0, x.remaining), 0) };
  });

  const next30 = new Date(); next30.setDate(next30.getDate() + 30);
  const n30 = toISO(next30);
  const upcoming = reqs.filter((r) => r.status === 'onaylandi' && overlaps(r.start, r.end, today, n30) && r.end >= today).sort((a, b) => a.start.localeCompare(b.start));
  const nextHolidays = activeHolidays().filter((h) => h.date >= today).slice(0, 4);

  return (
    <div>
      <h2 style={s.h2}>{tr('dashboard_title')}</h2>
      <p style={s.sub}>{tr('dashboard_subtitle', { year: String(year), date: fmtDate(today) })}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <Stat label={tr('stat_active_staff')} value={String(active.length)} hint={`${depts.length} ${tr('stat_departments')}`} />
        <Stat label={tr('stat_on_leave_today')} value={String(onLeaveToday.length)} hint={onLeaveToday.length ? onLeaveToday.map((r) => empById.get(r.employeeId)?.name.split(' ')[0]).join(', ') : tr('stat_everyone_working')} tone={C.teal} />
        <Stat label={tr('stat_pending_approval')} value={String(pending.length)} hint={`${fmtDays(pending.reduce((a, r) => a + r.days, 0))} ${tr('work_days_unit')}`} tone={pending.length ? C.amber : C.ink} />
        <Stat label={tr('stat_used_leave')} value={fmtDays(totalUsed)} hint={tr('stat_used_leave_hint')} />
      </div>

      <div style={{ ...s.section, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 28 }}>
        <div>
          <h3 style={s.h3}>{tr('chart_monthly_used')}</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={monthly} margin={{ left: -18, right: 6 }}>
                <CartesianGrid stroke="#eceee9" vertical={false} />
                <XAxis dataKey="ay" tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v: number, n: string) => [`${fmtDays(v)} ${tr('days_unit')}`, trLabel(LEAVE_TYPES[n as LeaveType]?.label ?? n, lang)]} />
                {(Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => <Bar key={t} dataKey={t} stackId="a" fill={LEAVE_TYPES[t].color} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <h3 style={s.h3}>{tr('chart_type_distribution')}</h3>
          <div style={{ height: 260 }}>
            {byType.length === 0 ? <div style={s.empty}>{tr('no_approved_leave_year')}</div> : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={byType} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                    {byType.map((x) => <Cell key={x.name} fill={x.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${fmtDays(v)} ${tr('days_unit')}`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div style={s.section}>
        <h3 style={s.h3}>{tr('chart_by_department')}</h3>
        <div style={{ height: 240 }}>
          <ResponsiveContainer>
            <BarChart data={byDept} layout="vertical" margin={{ left: 30, right: 16 }}>
              <CartesianGrid stroke="#eceee9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="dept" tick={{ fontSize: 12, fill: C.ink }} axisLine={false} tickLine={false} width={110} />
              <Tooltip formatter={(v: number, n: string) => [`${fmtDays(v)} ${tr('days_unit')}`, n === 'kullanilan' ? tr('legend_used') : tr('legend_remaining')]} />
              <Legend formatter={(v) => (v === 'kullanilan' ? tr('legend_used') : tr('legend_remaining'))} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="kullanilan" stackId="d" fill={C.teal} />
              <Bar dataKey="kalan" stackId="d" fill="#b9d9d4" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ ...s.section, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28 }}>
        <div>
          <h3 style={s.h3}>{tr('next_30_days')}</h3>
          {upcoming.length === 0 ? <div style={s.empty}>{tr('no_planned_leave_upcoming')}</div> : upcoming.map((r) => {
            const e = empById.get(r.employeeId);
            return (
              <div key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.line}` }}>
                <Avatar name={e?.name ?? '?'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{e?.name ?? tr('unknown_employee')}</div>
                  <div style={{ fontSize: 12.5, color: C.muted }}>{fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''} · {fmtDays(r.days)} {tr('days_unit')}</div>
                </div>
                <span style={{ fontSize: 12.5 }}><TypeTag type={r.type} /></span>
              </div>
            );
          })}
        </div>
        <div>
          <h3 style={s.h3}>{tr('upcoming_holidays')}</h3>
          {nextHolidays.map((h) => (
            <div key={h.date} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.line}`, fontSize: 13.5 }}>
              <span>{h.name}{h.half ? ` ${tr('half_day_suffix')}` : ''}</span><span style={{ color: C.muted, whiteSpace: 'nowrap' }}>{fmtDate(h.date)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
