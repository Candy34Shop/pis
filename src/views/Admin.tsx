import { useState } from 'react';
import type { Ctx } from '../ctx';
import { balanceFor, entitlement, fmtDate, fmtDays, serviceYears, uid, todayISO, ROLE_LABEL, canEditPersonnel, hashPassword } from '../lib';
import type { Employee, Role, Settings } from '../lib';
import { C, s, Btn, Field, Avatar, Icon } from '../ui';
import { SelectWithAdd } from './AdminWidgets';
import { useT, useLang, trLabel } from '../i18n';

const blank = (): Employee => ({ id: uid(), sicilNo: '', name: '', email: '', department: '', title: '', managerId: '', hireDate: '', carryover: 0, role: 'calisan', active: true, project: '', task: '', skill: '', phone: '', address: '', password: hashPassword(Math.random().toString(36).slice(-8)) });

export function Personnel({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs, empById, upsertEmp, me, settings, updateSettings, isAdmin, userEmail } = ctx;
  const [edit, setEdit] = useState<Employee | null>(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const canEdit = canEditPersonnel(me, isAdmin, userEmail);
  if (me.role === 'calisan') return <div style={{ ...s.card, ...s.empty }}>{tr('personnel_only_managers')}</div>;
  const list = emps.filter((e) => (e.sicilNo + e.name + e.department + e.title).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const managers = emps.filter((e) => e.role !== 'calisan' && e.active);
  const projects = settings.projects ?? [];
  const skills = settings.skills ?? [];
  const departments = settings.departments ?? [];
  const titles = settings.titles ?? [];

  const addOption = async (key: 'projects' | 'skills' | 'departments' | 'titles', value: string) => {
    const v = value.trim();
    if (!v || (settings[key] ?? []).includes(v)) return;
    const labels = { projects: 'Proje', skills: 'Yetkinlik', departments: 'Departman', titles: 'Ünvan' };
    const extra: Partial<Settings> = key === 'departments' ? { holidayRestrictedDepartments: [...(settings.holidayRestrictedDepartments ?? []), v] }
      : key === 'projects' ? { holidayRestrictedProjects: [...(settings.holidayRestrictedProjects ?? []), v] } : {};
    await updateSettings({ ...settings, [key]: [...(settings[key] ?? []), v], ...extra }, `${labels[key]} ${tr('list_added_to')}`);
  };

  const save = async () => {
    if (!edit) return;
    if (!edit.sicilNo.trim() || !edit.name.trim() || !edit.department.trim() || !edit.hireDate) return setErr(tr('err_required_fields'));
    if (emps.some((e) => e.id !== edit.id && e.sicilNo.toLowerCase() === edit.sicilNo.trim().toLowerCase())) return setErr(`${edit.sicilNo} ${tr('err_duplicate_sicil')}`);
    const prev = emps.find((e) => e.id === edit.id) ?? null;
    const typedPwd = edit.password?.trim();
    const pwd = typedPwd ? hashPassword(typedPwd) : (prev ? prev.password : hashPassword(Math.random().toString(36).slice(-8)));
    await upsertEmp({ ...edit, sicilNo: edit.sicilNo.trim().toUpperCase(), name: edit.name.trim(), department: edit.department.trim(), password: pwd }, prev ? tr('employee_updated') : tr('employee_added'), prev);
    setEdit(null); setErr('');
  };
  const set = <K extends keyof Employee>(k: K, v: Employee[K]) => edit && setEdit({ ...edit, [k]: v });
  const [confirmTerminate, setConfirmTerminate] = useState<Employee | null>(null);
  const terminate = async (emp: Employee) => {
    await upsertEmp({ ...emp, active: false, terminationDate: todayISO() }, `${emp.name} ${tr('employee_terminated_toast')}`, emp);
    setConfirmTerminate(null);
  };

  return (
    <div>
      <h2 style={s.h2}>{tr('personnel_title')}</h2>
      <p style={s.sub}>{tr('personnel_subtitle')}</p>
      {!canEdit && <p style={{ fontSize: 12.5, color: C.muted, marginTop: -6 }}>{tr('personnel_view_only')}</p>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <input aria-label={tr('personnel_search_placeholder')} style={{ ...s.input, flex: '1 1 220px', width: 'auto' }} placeholder={tr('personnel_search_placeholder')} value={q} onChange={(e) => setQ(e.target.value)} />
        {canEdit && <Btn onClick={() => { setEdit(blank()); setErr(''); }}>{Icon.plus}{tr('add_personnel')}</Btn>}
      </div>

      {edit && canEdit && (
        <div style={{ ...s.card, marginBottom: 16 }}>
          <h3 style={s.h3}>{emps.some((e) => e.id === edit.id) ? tr('edit_personnel_title') : tr('new_personnel_title')}</h3>
          <div style={s.row}>
            <Field label={tr('sicil_no_label')} width={130}><input style={s.input} value={edit.sicilNo} onChange={(e) => set('sicilNo', e.target.value)} /></Field>
            <Field label={tr('full_name_label')}><input style={s.input} value={edit.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label={tr('email_label')}><input style={s.input} value={edit.email} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label={tr('phone_label')} width={160}><input style={s.input} value={edit.phone ?? ''} onChange={(e) => set('phone', e.target.value)} placeholder="05xx xxx xx xx" /></Field>
          </div>
          <div style={{ ...s.row, marginTop: 12 }}>
            <Field label={tr('department_label')}>
              <SelectWithAdd value={edit.department} options={departments} onChange={(v) => set('department', v)} onAdd={(v) => addOption('departments', v)} placeholder={tr('select_department')} addLabel={tr('add_new_department')} />
            </Field>
            <Field label={tr('title_label')}>
              <SelectWithAdd value={edit.title} options={titles} onChange={(v) => set('title', v)} onAdd={(v) => addOption('titles', v)} placeholder={tr('select_title')} addLabel={tr('add_new_title')} />
            </Field>
            <Field label={tr('address_label')} width="100%"><input style={s.input} value={edit.address ?? ''} onChange={(e) => set('address', e.target.value)} placeholder={tr('address_placeholder')} /></Field>
          </div>
          <div style={{ ...s.row, marginTop: 12 }}>
            <Field label={tr('hire_date_label')}><input type="date" style={s.input} value={edit.hireDate} onChange={(e) => set('hireDate', e.target.value)} /></Field>
            <Field label={tr('manager_label')}>
              <select style={s.input} value={edit.managerId} onChange={(e) => set('managerId', e.target.value)}>
                <option value="">{tr('manager_none_hr_approves')}</option>{managers.filter((m) => m.id !== edit.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
            <Field label={tr('role_label')}>
              <select style={s.input} value={edit.role} onChange={(e) => set('role', e.target.value as Role)}>
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{trLabel(ROLE_LABEL[r], lang)}</option>)}
              </select>
            </Field>
            <Field label={tr('carryover_days_label')} width={130}><input type="number" min={0} step={0.5} style={s.input} value={edit.carryover} onChange={(e) => set('carryover', Math.max(0, Number(e.target.value) || 0))} /></Field>
          </div>
          <div style={{ ...s.row, marginTop: 12 }}>
            <Field label={tr('login_password_field')} width={180}><input style={s.input} value={edit.password ?? ''} onChange={(e) => set('password', e.target.value)} placeholder={emps.some((e) => e.id === edit.id) ? tr('type_to_change') : tr('auto_generated_if_empty')} /></Field>
          </div>
          <div style={{ ...s.row, marginTop: 12 }}>
            <Field label={tr('project_label')}>
              <SelectWithAdd value={edit.project ?? ''} options={projects} onChange={(v) => set('project', v)} onAdd={(v) => addOption('projects', v)} placeholder={tr('select_project')} addLabel={tr('add_new_project')} />
            </Field>
            <Field label={tr('task_label')}><input style={s.input} value={edit.task ?? ''} onChange={(e) => set('task', e.target.value)} placeholder={tr('task_placeholder')} /></Field>
            <Field label={tr('skill_label')}>
              <SelectWithAdd value={edit.skill ?? ''} options={skills} onChange={(v) => set('skill', v)} onAdd={(v) => addOption('skills', v)} placeholder={tr('select_skill')} addLabel={tr('add_new_skill')} />
            </Field>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <Btn onClick={save}>{tr('save')}</Btn><Btn kind="ghost" onClick={() => setEdit(null)}>{tr('cancel')}</Btn>
            {edit.hireDate && <span style={{ fontSize: 13, color: C.muted }}>{tr('annual_entitlement_colon')}: {entitlement(edit.hireDate, edit)} {tr('days_unit')}</span>}
            {emps.some((e) => e.id === edit.id) && <label style={{ fontSize: 13.5, display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto' }}><input type="checkbox" checked={edit.active} onChange={(e) => set('active', e.target.checked)} />{tr('active_employee_checkbox')}</label>}
          </div>
          {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginTop: 10 }}>{err}</div>}
        </div>
      )}

      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead><tr>{[tr('col_employee'), tr('department_label'), tr('col_project'), tr('col_manager'), tr('col_hire_date'), tr('col_seniority'), tr('col_entitlement'), tr('col_used'), tr('col_remaining'), ''].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={10} style={s.empty}>{tr('no_matching_personnel')}</td></tr>}
            {list.map((e) => {
              const b = balanceFor(e, reqs);
              return (
                <tr key={e.id} style={{ opacity: e.active ? 1 : 0.6 }}>
                  <td style={s.td}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Avatar name={e.name} /><div><div style={{ fontWeight: 600 }}>{e.name}{!e.active && tr('left_company_suffix')}</div><div style={{ color: C.muted, fontSize: 12 }}>{tr('sicil_label')} {e.sicilNo} · {e.title} · {trLabel(ROLE_LABEL[e.role], lang)}{!e.active && e.terminationDate && <> · {tr('termination_date_label')}: {fmtDate(e.terminationDate)}</>}</div></div></div></td>
                  <td style={s.td}>{e.department}</td>
                  <td style={{ ...s.td, color: e.project ? C.ink : C.muted }}>{e.project || '-'}</td>
                  <td style={s.td}>{empById.get(e.managerId)?.name ?? '-'}</td>
                  <td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmtDate(e.hireDate)}</td>
                  <td style={s.td}>{serviceYears(e.hireDate)} {tr('years_suffix')}</td>
                  <td style={s.td}>{fmtDays(b.entitled + b.carryover)}</td>
                  <td style={s.td}>{fmtDays(b.used)}</td>
                  <td style={{ ...s.td, fontWeight: 700, color: b.remaining < 0 ? C.red : C.teal }}>{fmtDays(b.remaining)}</td>
                  <td style={{ ...s.td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {canEdit && <Btn small kind="ghost" onClick={() => { setEdit({ ...e }); setErr(''); }}>{tr('edit')}</Btn>}
                    {canEdit && e.active && e.id !== me.id && <Btn small kind="danger" onClick={() => setConfirmTerminate(e)}>{tr('terminate_employee_btn')}</Btn>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {confirmTerminate && (
        <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, background: 'rgba(20,24,28,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }} onClick={() => setConfirmTerminate(null)}>
          <div style={{ ...s.card, width: 'min(420px, 92vw)' }} onClick={(ev) => ev.stopPropagation()}>
            <h3 style={s.h3}>{tr('terminate_confirm_title')}</h3>
            <p style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.6 }}>{tr('terminate_confirm_body').replace('{name}', confirmTerminate.name)}</p>
            <p style={{ fontSize: 12.5, color: C.muted }}>{tr('terminate_confirm_hint')}</p>
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <Btn kind="danger" onClick={() => terminate(confirmTerminate)}>{tr('terminate_confirm_btn')}</Btn>
              <Btn kind="ghost" onClick={() => setConfirmTerminate(null)}>{tr('cancel')}</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}






