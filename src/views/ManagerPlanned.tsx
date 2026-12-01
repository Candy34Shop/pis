import { useState } from 'react';
import { fmtDate, fmtDays, inScope, LEAVE_TYPES, ROLE_LABEL } from '../lib';
import type { LeaveType, Role } from '../lib';
import type { Ctx } from '../ctx';
import { C, s, Avatar, TypeTag, Stat, Field, Btn, Icon } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

interface Filters { q: string; project: string; department: string; role: Role | ''; task: string; skill: string; type: LeaveType | ''; }
const EMPTY: Filters = { q: '', project: '', department: '', role: '', task: '', skill: '', type: '' };

/** Yönetici/İK: bağlı personelin planlanan (gelecek) izinleri. Önce filtre ekranı, Ara ile sonuçlar gelir. */
export default function ManagerPlanned({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { me, emps, reqs, empById, settings } = ctx;
  const today = new Date().toISOString().slice(0, 10);
  const scopeIds = emps.filter((e) => e.id !== me.id && inScope(me, e)).map((e) => e.id);
  const scopeEmps = emps.filter((e) => scopeIds.includes(e.id));
  const depts = Array.from(new Set(scopeEmps.map((e) => e.department))).sort((a, b) => a.localeCompare(b, 'tr'));
  const projects = Array.from(new Set([...(settings.projects ?? []), ...scopeEmps.map((e) => e.project).filter((x): x is string => !!x)])).sort((a, b) => a.localeCompare(b, 'tr'));
  const tasks = Array.from(new Set(scopeEmps.map((e) => e.task).filter((x): x is string => !!x))).sort((a, b) => a.localeCompare(b, 'tr'));
  const skills = Array.from(new Set([...(settings.skills ?? []), ...scopeEmps.map((e) => e.skill).filter((x): x is string => !!x)])).sort((a, b) => a.localeCompare(b, 'tr'));

  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [searched, setSearched] = useState(false);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  const all = reqs.filter((r) => scopeIds.includes(r.employeeId) && (r.status === 'onaylandi' || r.status === 'bekliyor') && r.end >= today);
  const list = all.filter((r) => {
    const e = empById.get(r.employeeId);
    if (!e) return false;
    if (filters.q && !e.name.toLocaleLowerCase('tr').includes(filters.q.toLocaleLowerCase('tr'))) return false;
    if (filters.project && e.project !== filters.project) return false;
    if (filters.department && e.department !== filters.department) return false;
    if (filters.role && e.role !== filters.role) return false;
    if (filters.task && e.task !== filters.task) return false;
    if (filters.skill && e.skill !== filters.skill) return false;
    if (filters.type && r.type !== filters.type) return false;
    return true;
  }).sort((a, b) => a.start.localeCompare(b.start));

  const pendingCount = list.filter((r) => r.status === 'bekliyor').length;
  const startingSoon = list.filter((r) => r.status === 'onaylandi' && r.start <= plus7(today)).length;

  return (
    <div>
      <h2 style={s.h2}>{tr('planned_only_title')}</h2>
      <p style={s.sub}>{me.role === 'ik' ? tr('planned_sub_hr') : tr('planned_sub_manager')}</p>

      <div style={{ ...s.card, marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <Field label={tr('project_label')}>
            <select style={s.input} value={filters.project} onChange={(e) => set('project', e.target.value)}>
              <option value="">{tr('select_project_placeholder')}</option>{projects.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label={tr('department_label')}>
            <select style={s.input} value={filters.department} onChange={(e) => set('department', e.target.value)}>
              <option value="">{tr('select_department_placeholder')}</option>{depts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label={tr('role_label')}>
            <select style={s.input} value={filters.role} onChange={(e) => set('role', e.target.value as Role | '')}>
              <option value="">{tr('select_role_placeholder')}</option>{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{trLabel(ROLE_LABEL[r], lang)}</option>)}
            </select>
          </Field>
          <Field label={tr('task_label')}>
            <select style={s.input} value={filters.task} onChange={(e) => set('task', e.target.value)}>
              <option value="">{tr('select_task_placeholder')}</option>{tasks.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label={tr('skill_label')}>
            <select style={s.input} value={filters.skill} onChange={(e) => set('skill', e.target.value)}>
              <option value="">{tr('select_skill_placeholder')}</option>{skills.map((sk) => <option key={sk} value={sk}>{sk}</option>)}
            </select>
          </Field>
          <Field label={tr('col_leave_type')}>
            <select style={s.input} value={filters.type} onChange={(e) => set('type', e.target.value as LeaveType | '')}>
              <option value="">{tr('select_leave_type_placeholder')}</option>{(Object.keys(LEAVE_TYPES) as LeaveType[]).map((t) => <option key={t} value={t}>{trLabel(LEAVE_TYPES[t].label, lang)}</option>)}
            </select>
          </Field>
        </div>
        <div style={{ ...s.row, marginTop: 12 }}>
          <Field label={tr('search_personnel')} width={260}><input style={s.input} value={filters.q} onChange={(e) => set('q', e.target.value)} placeholder={tr('search_by_name')} /></Field>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <Btn kind="ghost" onClick={() => { setFilters(EMPTY); setSearched(false); }}>{tr('clear')}</Btn>
          <Btn onClick={() => setSearched(true)}>{Icon.search}{tr('search')}</Btn>
        </div>
      </div>

      {!searched ? (
        <div style={{ ...s.card, ...s.empty, padding: 40 }} dangerouslySetInnerHTML={{ __html: tr('search_results_hint') }} />
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
            <Stat label={tr('stat_planned_leave')} value={String(list.length)} hint={`${scopeIds.length} ${tr('within_scope_of')}`} />
            <Stat label={tr('stat_pending_approval')} value={String(pendingCount)} tone={pendingCount ? C.amber : C.ink} />
            <Stat label={tr('starting_within_7_days')} value={String(startingSoon)} tone={C.teal} />
          </div>
          <div style={s.tableWrap}>
            <table style={s.table}>
              <thead><tr>{[tr('col_employee'), tr('department_label'), tr('col_project'), tr('col_leave_type'), tr('col_start'), tr('col_end'), tr('col_days'), tr('col_status'), tr('col_description')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan={9} style={s.empty}>{all.length === 0 ? tr('no_planned_leave_at_all') : tr('no_leave_matches_filter')}</td></tr>}
                {list.map((r) => { const e = empById.get(r.employeeId); return (
                  <tr key={r.id}>
                    <td style={s.td}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Avatar name={e?.name ?? '?'} />{e?.name ?? '-'}</div></td>
                    <td style={s.td}>{e?.department ?? '-'}</td>
                    <td style={{ ...s.td, color: e?.project ? C.ink : C.muted }}>{e?.project || '-'}</td>
                    <td style={s.td}><TypeTag type={r.type} /></td>
                    <td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmtDate(r.start)}</td>
                    <td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmtDate(r.end)}</td>
                    <td style={s.td}>{fmtDays(r.days)}</td>
                    <td style={{ ...s.td, color: r.status === 'bekliyor' ? C.amber : C.teal, fontWeight: 600 }}>{r.status === 'bekliyor' ? tr('pending_approval_legend') : tr('approved_status')}</td>
                    <td style={{ ...s.td, color: C.muted }}>{r.reason || '-'}</td>
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function plus7(today: string): string {
  const d = new Date(today + 'T00:00:00'); d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}
