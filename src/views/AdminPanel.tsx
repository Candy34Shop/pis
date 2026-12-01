import { useState } from 'react';
import type { Ctx } from '../ctx';
import { LEAVE_TYPES, uid, balanceFor, fmtDays, serviceYears, PANEL_TABS, canAccessPanelTab } from '../lib';
import type { Settings, ExtraRule, BonusRule, ManagerPerm, LeaveType, SeniorityTier } from '../lib';
import { C, s, Btn, Field, Icon, Avatar } from '../ui';
import { ImportTab, CarryTab, HistoryTab, SeasonTab, ListsTab } from './AdminExtras';
import { DeptPicker, TypePicker, Toggle } from './AdminWidgets';
import { AccessTab, HolidayRestrictionTab } from './AccessTab';
import { useT, useLang, trLabel } from '../i18n';

type Tab = 'erisim' | 'kidem' | 'ekstra' | 'odul' | 'yetki' | 'devir' | 'donem' | 'listeler' | 'aktar' | 'gecmis' | 'onizleme' | 'tatilkisit';

export default function AdminPanel({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const { settings, updateSettings, emps, reqs, me } = ctx;
  const [tab, setTab] = useState<Tab>(() => {
    if (!settings.adminEmails?.length) return 'erisim';
    const first = PANEL_TABS.find((t) => canAccessPanelTab(t.id, ctx.userEmail, settings));
    return (first?.id as Tab) ?? 'erisim';
  });
  const [draft, setDraft] = useState<Settings>(settings);
  const [err, setErr] = useState('');
  const depts = Array.from(new Set(emps.map((e) => e.department))).sort((a, b) => a.localeCompare(b, 'tr'));
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  if (!ctx.isAdmin) return <div style={{ ...s.card, ...s.empty }}>{tr('admin_only_authorized')}</div>;

  const save = async () => {
    setErr('');
    if (draft.tiers.some((t) => t.days < 0 || t.minYears < 0)) return setErr(tr('err_negative_tier'));
    if (draft.extraRules.some((r) => !r.name.trim() || r.departments.length === 0)) return setErr(tr('err_extra_rule_invalid'));
    if (draft.bonusRules.some((r) => !r.name.trim() || r.departments.length === 0 || r.everyDays <= 0)) return setErr(tr('err_bonus_rule_invalid'));
    const adm = (draft.adminEmails ?? []).map((x) => x.toLowerCase());
    if (adm.length > 0 && ctx.userEmail && !adm.includes(ctx.userEmail)) return setErr(tr('err_lose_access', { email: ctx.userEmail }));
    await updateSettings(draft, tr('admin_settings_saved'));
  };

  const tabs: [Tab, string][] = [['erisim', tr('tab_access')], ...PANEL_TABS.filter((t) => canAccessPanelTab(t.id, ctx.userEmail, settings)).map((t) => [t.id, tr(t.labelKey)] as [Tab, string])];
  const setTier = (i: number, k: keyof SeniorityTier, v: number) => setDraft({ ...draft, tiers: draft.tiers.map((t, j) => (j === i ? { ...t, [k]: v } : t)) });
  const setExtra = (id: string, p: Partial<ExtraRule>) => setDraft({ ...draft, extraRules: draft.extraRules.map((r) => (r.id === id ? { ...r, ...p } : r)) });
  const setBonus = (id: string, p: Partial<BonusRule>) => setDraft({ ...draft, bonusRules: draft.bonusRules.map((r) => (r.id === id ? { ...r, ...p } : r)) });
  const managers = emps.filter((e) => e.role === 'yonetici' && e.active).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const permOf = (id: string): ManagerPerm | undefined => draft.perms.find((p) => p.employeeId === id);
  const setPerm = (id: string, p: Partial<ManagerPerm> | null) => {
    const rest = draft.perms.filter((x) => x.employeeId !== id);
    if (p === null) return setDraft({ ...draft, perms: rest });
    const cur = permOf(id) ?? { employeeId: id, departments: [], ownTeam: true, leaveTypes: ['yillik', 'mazeret', 'ucretsiz_mazeret'], maxDays: 0 };
    setDraft({ ...draft, perms: [...rest, { ...cur, ...p }] });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div><h2 style={s.h2}>{tr('admin_panel_title')}</h2><p style={s.sub}>{tr('admin_panel_subtitle')}</p></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {dirty && <span style={{ fontSize: 12.5, color: C.amber }}>{tr('unsaved_changes')}</span>}
          <Btn kind="ghost" disabled={!dirty} onClick={() => { setDraft(settings); setErr(''); }}>{tr('cancel')}</Btn>
          <Btn disabled={!dirty} onClick={save}>{Icon.check}{tr('save')}</Btn>
        </div>
      </div>
      {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginBottom: 10 }}>{err}</div>}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
        {tabs.map(([id, l]) => <Btn key={id} small kind={tab === id ? 'primary' : 'ghost'} onClick={() => setTab(id)}>{l}</Btn>)}
      </div>

      {tab === 'erisim' && <AccessTab ctx={ctx} draft={draft} setDraft={setDraft} />}
      {tab === 'devir' && <CarryTab ctx={ctx} draft={draft} setDraft={setDraft} />}
      {tab === 'donem' && <SeasonTab draft={draft} setDraft={setDraft} />}
      {tab === 'tatilkisit' && <HolidayRestrictionTab ctx={ctx} draft={draft} setDraft={setDraft} depts={depts} />}
      {tab === 'listeler' && <ListsTab draft={draft} setDraft={setDraft} />}
      {tab === 'aktar' && <ImportTab ctx={ctx} />}
      {tab === 'gecmis' && <HistoryTab />}

      {tab === 'kidem' && (
        <div>
          <h3 style={s.h3}>{tr('seniority_title')}</h3>
          <p style={{ ...s.sub, marginTop: -6 }}>{tr('seniority_desc')}</p>
          <div style={{ ...s.tableWrap, maxWidth: 560 }}>
            <table style={{ ...s.table, minWidth: 420 }}>
              <thead><tr><th style={s.th}>{tr('col_min_seniority_years')}</th><th style={s.th}>{tr('col_annual_leave_days')}</th><th style={s.th}></th></tr></thead>
              <tbody>
                {[...draft.tiers].map((t, i) => (
                  <tr key={i}>
                    <td style={s.td}><input aria-label={tr('seniority_year_label')} type="number" min={0} style={{ ...s.input, width: 110 }} value={t.minYears} onChange={(e) => setTier(i, 'minYears', Number(e.target.value) || 0)} /></td>
                    <td style={s.td}><input aria-label={tr('leave_days_label')} type="number" min={0} style={{ ...s.input, width: 110 }} value={t.days} onChange={(e) => setTier(i, 'days', Number(e.target.value) || 0)} /></td>
                    <td style={{ ...s.td, textAlign: 'right' }}><Btn small kind="danger" disabled={draft.tiers.length <= 1} onClick={() => setDraft({ ...draft, tiers: draft.tiers.filter((_, j) => j !== i) })}>{tr('delete')}</Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 10 }}><Btn small kind="ghost" onClick={() => setDraft({ ...draft, tiers: [...draft.tiers, { minYears: (Math.max(...draft.tiers.map((t) => t.minYears)) || 0) + 5, days: (Math.max(...draft.tiers.map((t) => t.days)) || 14) + 2 }] })}>{Icon.plus}{tr('add_tier')}</Btn></div>
          <p style={{ fontSize: 12.5, color: C.muted, marginTop: 10 }}>{tr('seniority_footnote')}</p>
        </div>
      )}

      {tab === 'ekstra' && (
        <div>
          <h3 style={s.h3}>{tr('extra_title')}</h3>
          <p style={{ ...s.sub, marginTop: -6 }}>{tr('extra_desc')}</p>
          <div style={{ display: 'grid', gap: 12 }}>
            {draft.extraRules.length === 0 && <div style={{ ...s.card, ...s.empty }}>{tr('no_extra_rules')}</div>}
            {draft.extraRules.map((r) => (
              <div key={r.id} style={s.card}>
                <div style={s.row}>
                  <Field label={tr('rule_name_label')}><input style={s.input} value={r.name} onChange={(e) => setExtra(r.id, { name: e.target.value })} /></Field>
                  <Field label={tr('extra_days_label')} width={120}><input type="number" min={0} step={0.5} style={s.input} value={r.extraDays} onChange={(e) => setExtra(r.id, { extraDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                  <Field label={tr('min_seniority_years_label')} width={140}><input type="number" min={0} style={s.input} value={r.minYears} onChange={(e) => setExtra(r.id, { minYears: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                  <div style={{ height: 36, display: 'flex', alignItems: 'center', gap: 12 }}><Toggle on={r.active} onChange={(v) => setExtra(r.id, { active: v })} /><Btn small kind="danger" onClick={() => setDraft({ ...draft, extraRules: draft.extraRules.filter((x) => x.id !== r.id) })}>{tr('delete')}</Btn></div>
                </div>
                <div style={{ marginTop: 12 }}><label style={s.label}>{tr('applicable_departments')}</label><DeptPicker all={depts} value={r.departments} onChange={(v) => setExtra(r.id, { departments: v })} /></div>
                <div style={{ fontSize: 12.5, color: C.muted, marginTop: 10 }}>{tr('affected_personnel')}: {emps.filter((e) => e.active && r.departments.includes(e.department) && serviceYears(e.hireDate) >= r.minYears).length}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}><Btn kind="ghost" onClick={() => setDraft({ ...draft, extraRules: [...draft.extraRules, { id: uid(), name: tr('new_extra_rule_name'), departments: [], extraDays: 1, minYears: 0, active: true }] })}>{Icon.plus}{tr('add_rule')}</Btn></div>
        </div>
      )}

      {tab === 'odul' && (
        <div>
          <h3 style={s.h3}>{tr('bonus_title')}</h3>
          <p style={{ ...s.sub, marginTop: -6 }}>{tr('bonus_desc')}</p>
          <div style={{ display: 'grid', gap: 12 }}>
            {draft.bonusRules.length === 0 && <div style={{ ...s.card, ...s.empty }}>{tr('no_bonus_rules')}</div>}
            {draft.bonusRules.map((r) => (
              <div key={r.id} style={s.card}>
                <div style={s.row}>
                  <Field label={tr('rule_name_label')}><input style={s.input} value={r.name} onChange={(e) => setBonus(r.id, { name: e.target.value })} /></Field>
                  <Field label={tr('every_n_days_label')} width={150}><input type="number" min={1} style={s.input} value={r.everyDays} onChange={(e) => setBonus(r.id, { everyDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                  <Field label={tr('days_to_grant_label')} width={130}><input type="number" min={0} step={0.5} style={s.input} value={r.bonusDays} onChange={(e) => setBonus(r.id, { bonusDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                  <div style={{ height: 36, display: 'flex', alignItems: 'center', gap: 12 }}><Toggle on={r.active} onChange={(v) => setBonus(r.id, { active: v })} /><Btn small kind="danger" onClick={() => setDraft({ ...draft, bonusRules: draft.bonusRules.filter((x) => x.id !== r.id) })}>{tr('delete')}</Btn></div>
                </div>
                <div style={{ marginTop: 12 }}><label style={s.label}>{tr('applicable_departments')}</label><DeptPicker all={depts} value={r.departments} onChange={(v) => setBonus(r.id, { departments: v })} /></div>
                <div style={{ marginTop: 12 }}><label style={s.label}>{tr('counted_leave_types')}</label><TypePicker value={r.countTypes} onChange={(v) => setBonus(r.id, { countTypes: v })} only={(Object.keys(LEAVE_TYPES) as LeaveType[]).filter((t) => t !== 'odul')} /></div>
                <div style={{ fontSize: 13, marginTop: 10, color: C.ink }}>{tr('bonus_summary')}: {r.departments.join(', ') || tr('no_department_selected')} {tr('bonus_summary_text', { every: String(r.everyDays), bonus: String(fmtDays(r.bonusDays)) })}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}><Btn kind="ghost" onClick={() => setDraft({ ...draft, bonusRules: [...draft.bonusRules, { id: uid(), name: tr('new_bonus_rule_name'), departments: [], everyDays: 10, bonusDays: 1, countTypes: ['yillik'], active: true }] })}>{Icon.plus}{tr('add_rule')}</Btn></div>
        </div>
      )}

      {tab === 'yetki' && (
        <div>
          <h3 style={s.h3}>{tr('perms_title')}</h3>
          <p style={{ ...s.sub, marginTop: -6 }}>{tr('perms_desc')}</p>
          {managers.length === 0 && <div style={{ ...s.card, ...s.empty }}>{tr('no_managers_assign_role')}</div>}
          <div style={{ display: 'grid', gap: 12 }}>
            {managers.map((m) => {
              const p = permOf(m.id);
              return (
                <div key={m.id} style={s.card}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Avatar name={m.name} size={34} />
                    <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontWeight: 600 }}>{m.name}</div><div style={{ fontSize: 12.5, color: C.muted }}>{m.title} · {m.department} · {tr('sicil_label')} {m.sicilNo}</div></div>
                    {p ? <Btn small kind="ghost" onClick={() => setPerm(m.id, null)}>{tr('revert_to_default')}</Btn> : <Btn small kind="ghost" onClick={() => setPerm(m.id, {})}>{Icon.plus}{tr('define_custom_perm')}</Btn>}
                  </div>
                  {!p ? <div style={{ fontSize: 13, color: C.muted, marginTop: 10 }}>{tr('default_perm_desc')}</div> : (
                    <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
                      <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={p.ownTeam} onChange={(e) => setPerm(m.id, { ownTeam: e.target.checked })} />{tr('own_team_checkbox')}</label>
                      <div><label style={s.label}>{tr('extra_approvable_depts')}</label><DeptPicker all={depts} value={p.departments} onChange={(v) => setPerm(m.id, { departments: v })} /></div>
                      <div><label style={s.label}>{tr('approvable_leave_types')}</label><TypePicker value={p.leaveTypes} onChange={(v) => setPerm(m.id, { leaveTypes: v })} /></div>
                      <Field label={tr('max_days_per_request')} width={260}><input type="number" min={0} style={s.input} value={p.maxDays} onChange={(e) => setPerm(m.id, { maxDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'onizleme' && <Preview ctx={ctx} draft={draft} />}
      {tab === 'onizleme' && dirty && <p style={{ fontSize: 12.5, color: C.amber, marginTop: 8 }}>{tr('preview_stale_note')}</p>}
      <span style={{ display: 'none' }}>{reqs.length}</span>
    </div>
  );
}

function Preview({ ctx }: { ctx: Ctx; draft: Settings }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs } = ctx;
  const list = emps.filter((e) => e.active).sort((a, b) => a.department.localeCompare(b.department, 'tr') || a.name.localeCompare(b.name, 'tr'));
  return (
    <div>
      <h3 style={s.h3}>{tr('preview_title')}</h3>
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead><tr>{[tr('sicil_label'), tr('col_employee'), tr('department_label'), tr('col_seniority'), tr('col_seniority_entitlement'), tr('col_department_bonus'), tr('xlsx_col_carryover'), tr('col_used'), tr('col_remaining_annual'), tr('col_bonus_earned'), tr('col_bonus_remaining')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {list.map((e) => { const b = balanceFor(e, reqs); return (
              <tr key={e.id}>
                <td style={{ ...s.td, fontFamily: 'Consolas, monospace' }}>{e.sicilNo}</td><td style={s.td}>{e.name}</td><td style={s.td}>{e.department}</td><td style={s.td}>{serviceYears(e.hireDate)} {tr('years_suffix')}</td>
                <td style={s.td}>{fmtDays(b.base)}</td><td style={{ ...s.td, color: b.extra ? C.teal : C.muted }}>{b.extra ? '+' + fmtDays(b.extra) : '-'}</td><td style={s.td}>{fmtDays(b.carryover)}</td><td style={s.td}>{fmtDays(b.used)}</td>
                <td style={{ ...s.td, fontWeight: 700, color: C.teal }}>{fmtDays(b.remaining)}</td><td style={s.td}>{b.bonusEarned ? fmtDays(b.bonusEarned) : '-'}</td><td style={{ ...s.td, fontWeight: 700, color: b.bonusRemaining ? '#a9794a' : C.muted }}>{b.bonusEarned ? fmtDays(b.bonusRemaining) : '-'}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
