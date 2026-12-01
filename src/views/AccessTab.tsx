import { useState } from 'react';
import type { Ctx } from '../ctx';
import { PANEL_TABS } from '../lib';
import type { Settings } from '../lib';
import { C, s, Btn, Field, Icon } from '../ui';
import { DeptPicker } from './AdminWidgets';
import { useT } from '../i18n';

function HolidayRestrictionTab({ ctx, draft, setDraft, depts }: { ctx: Ctx; draft: Settings; setDraft: (s: Settings) => void; depts: string[] }) {
  const tr = useT();
  const projects = draft.projects ?? [];
  const restrictedDepts = draft.holidayRestrictedDepartments ?? [];
  const restrictedProjects = draft.holidayRestrictedProjects ?? [];
  const affected = ctx.emps.filter((e) => e.active && (restrictedDepts.includes(e.department) || (!!e.project && restrictedProjects.includes(e.project))));
  const active = restrictedDepts.length > 0 || restrictedProjects.length > 0;
  return (
    <div>
      <h3 style={s.h3}>{tr('holiday_restriction_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('holiday_restriction_desc')}</p>
      <div style={{ marginTop: 6 }}>
        <label style={s.label}>{tr('restricted_departments_label')}</label>
        {depts.length === 0 ? <div style={{ fontSize: 13, color: C.muted }}>{tr('no_department_defined')}</div> : <DeptPicker all={depts} value={restrictedDepts} onChange={(v) => setDraft({ ...draft, holidayRestrictedDepartments: v })} />}
      </div>
      <div style={{ marginTop: 18 }}>
        <label style={s.label}>{tr('restricted_projects_label')}</label>
        {projects.length === 0 ? <div style={{ fontSize: 13, color: C.muted }}>{tr('no_project_defined')}</div> : <DeptPicker all={projects} value={restrictedProjects} onChange={(v) => setDraft({ ...draft, holidayRestrictedProjects: v })} />}
      </div>
      <div style={{ marginTop: 18, padding: '10px 14px', borderRadius: 8, background: active ? C.tealSoft : '#f6f6f3', fontSize: 13 }}>
        {active ? (
          <>
            {tr('holiday_restriction_active_note', { count: String(affected.length) })}
            {affected.length > 0 && <div style={{ marginTop: 4, color: C.muted }}>{affected.map((e) => e.name).join(', ')}</div>}
          </>
        ) : tr('holiday_restriction_inactive_note')}
      </div>
      <p style={{ fontSize: 12.5, color: C.muted, marginTop: 14 }}>{tr('holiday_restriction_footnote')}</p>
    </div>
  );
}

export function AccessTab({ ctx, draft, setDraft }: { ctx: Ctx; draft: Settings; setDraft: (s: Settings) => void }) {
  const tr = useT();
  const [mail, setMail] = useState('');
  const [e2, setE2] = useState('');
  const [pMail, setPMail] = useState('');
  const [pErr, setPErr] = useState('');
  const [tabPermsOpenFor, setTabPermsOpenFor] = useState('');
  const list = draft.adminEmails ?? [];
  const pList = draft.personnelEditorEmails ?? [];
  const tabPerms = draft.panelTabPerms ?? {};
  const add = (m: string) => {
    const v = m.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setE2(tr('err_valid_email'));
    if (list.includes(v)) return setE2(tr('err_already_listed'));
    setDraft({ ...draft, adminEmails: [...list, v] }); setMail(''); setE2('');
  };
  const addP = (m: string) => {
    const v = m.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setPErr(tr('err_valid_email'));
    if (pList.includes(v)) return setPErr(tr('err_already_listed'));
    setDraft({ ...draft, personnelEditorEmails: [...pList, v] }); setPMail(''); setPErr('');
  };
  const toggleTabAll = (email: string) => { const rest = { ...tabPerms }; delete rest[email]; setDraft({ ...draft, panelTabPerms: rest }); };
  const toggleTab = (email: string, tabId: string) => {
    const cur = tabPerms[email] ?? PANEL_TABS.map((t) => t.id); // ilk sınırlamada: o anki (tümü açık) durumdan başla
    const next = cur.includes(tabId) ? cur.filter((x) => x !== tabId) : [...cur, tabId];
    setDraft({ ...draft, panelTabPerms: { ...tabPerms, [email]: next } });
  };
  const noEmail = ctx.emps.filter((e) => e.active && !e.email.trim());
  return (
    <div>
      <h3 style={s.h3}>{tr('access_admin_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('access_admin_desc')}</p>
      <div style={{ fontSize: 13, marginBottom: 12 }}>{tr('your_session_email')}: <b>{ctx.userEmail || tr('could_not_retrieve')}</b>{ctx.userEmail && !list.includes(ctx.userEmail) && <> · <Btn small kind="plain" onClick={() => add(ctx.userEmail)}>{tr('add_myself')}</Btn></>}</div>
      <div style={{ ...s.row, maxWidth: 560 }}>
        <Field label={tr('admin_email_label')}><input style={s.input} value={mail} onChange={(e) => setMail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(mail); }} placeholder="ad.soyad@sirket.com.tr" /></Field>
        <Btn onClick={() => add(mail)}>{Icon.plus}{tr('add')}</Btn>
      </div>
      {e2 && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 6 }}>{e2}</div>}
      <div style={{ marginTop: 14, maxWidth: 680, borderTop: `1px solid ${C.line}` }}>
        {list.length === 0 && <div style={{ ...s.empty, textAlign: 'left', padding: '12px 0', color: C.amber }}>{tr('list_empty_setup_mode')}</div>}
        {list.map((m) => { const emp = ctx.emps.find((e) => e.email.toLowerCase() === m); const restricted = m in tabPerms; const open = tabPermsOpenFor === m; return (
          <div key={m} style={{ borderBottom: `1px solid ${C.line}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{m}{m === ctx.userEmail && <span style={{ fontWeight: 400, color: C.muted }}>{tr('you_suffix_paren')}</span>}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{emp ? `${emp.name} · ${tr('sicil_label')} ${emp.sicilNo}` : tr('no_matching_record')} · {restricted ? tr('tab_perm_restricted_label', { count: String(tabPerms[m].length) }) : tr('tab_perm_full_label')}</div>
              </div>
              <Btn small kind="ghost" onClick={() => setTabPermsOpenFor(open ? '' : m)}>{open ? tr('close_form') : tr('tab_perm_manage_btn')}</Btn>
              <Btn small kind="danger" onClick={() => setDraft({ ...draft, adminEmails: list.filter((x) => x !== m) })}>{tr('remove')}</Btn>
            </div>
            {open && (
              <div style={{ padding: '4px 0 14px' }}>
                <p style={{ fontSize: 12.5, color: C.muted, margin: '0 0 8px' }}>{tr('tab_perm_hint')}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {PANEL_TABS.map((t) => {
                    const on = restricted ? tabPerms[m].includes(t.id) : true;
                    return <button key={t.id} onClick={() => toggleTab(m, t.id)} style={{ height: 30, padding: '0 10px', borderRadius: 15, fontSize: 12.5, cursor: 'pointer', border: `1px solid ${on ? C.teal : '#c5cad0'}`, background: on ? C.tealSoft : '#fff', color: on ? C.tealDark : C.ink, fontWeight: on ? 700 : 500 }}>{tr(t.labelKey as Parameters<typeof tr>[0])}</button>;
                  })}
                </div>
                {restricted && <Btn small kind="ghost" onClick={() => toggleTabAll(m)}>{tr('tab_perm_reset_full')}</Btn>}
              </div>
            )}
          </div>); })}
      </div>
      {noEmail.length > 0 && <p style={{ fontSize: 12.5, color: C.amber, marginTop: 12 }}>{tr('no_email_warning', { count: String(noEmail.length) })}: {noEmail.map((e) => e.name).join(', ')}.</p>}

      <h3 style={{ ...s.h3, marginTop: 28 }}>{tr('personnel_edit_perm_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('personnel_edit_perm_desc')}</p>
      <div style={{ ...s.row, maxWidth: 560 }}>
        <Field label={tr('authorized_email_label')}><input style={s.input} value={pMail} onChange={(e) => setPMail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addP(pMail); }} placeholder="ad.soyad@sirket.com.tr" /></Field>
        <Btn onClick={() => addP(pMail)}>{Icon.plus}{tr('add')}</Btn>
      </div>
      {pErr && <div role="alert" style={{ color: C.red, fontSize: 13, marginTop: 6 }}>{pErr}</div>}
      <div style={{ marginTop: 14, maxWidth: 560, borderTop: `1px solid ${C.line}` }}>
        {pList.length === 0 && <div style={{ ...s.empty, textAlign: 'left', padding: '12px 0', color: C.muted }}>{tr('no_extra_authorized')}</div>}
        {pList.map((m) => { const emp = ctx.emps.find((e) => e.email.toLowerCase() === m); return (
          <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.line}` }}>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 600 }}>{m}</div><div style={{ fontSize: 12, color: C.muted }}>{emp ? `${emp.name} · ${tr('sicil_label')} ${emp.sicilNo}` : tr('no_matching_record')}</div></div>
            <Btn small kind="danger" onClick={() => setDraft({ ...draft, personnelEditorEmails: pList.filter((x) => x !== m) })}>{tr('remove')}</Btn>
          </div>); })}
      </div>
      <p style={{ fontSize: 12.5, color: C.muted, marginTop: 12 }}>{tr('changes_apply_on_save')}</p>
    </div>
  );
}

export { HolidayRestrictionTab };
