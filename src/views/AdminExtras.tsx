import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { downloadFile, PageStorageError } from '@amzn/quick-pages-runtime-lib';
import type { Ctx } from '../ctx';
import { balanceFor, fmtDays, uid, ROLE_LABEL, fmtDate, toISO, entitlement } from '../lib';
import type { Employee, Role, Settings, CarryRule, AuditEntry } from '../lib';
import { loadAudit } from '../store';
import { C, s, Btn, Field, Icon } from '../ui';
import { useT, useLang, trLabel, monthName } from '../i18n';
export { ImportTab } from './ImportTab';


/* ---------------- Yıl sonu devir kuralı ---------------- */
export function CarryTab({ ctx, draft, setDraft }: { ctx: Ctx; draft: Settings; setDraft: (s: Settings) => void }) {
  const tr = useT();
  const { emps, reqs, bulkEmps, settings, updateSettings } = ctx;
  const now = new Date();
  const c: CarryRule = draft.carry ?? { mode: 'sinirli', maxDays: 10, lastAppliedYear: 0 };
  const [year, setYear] = useState(now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear());
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<CarryRule>) => setDraft({ ...draft, carry: { ...c, ...p } });
  const saved = settings.carry ?? c;
  const carryOf = (rem: number) => { const r = Math.max(0, rem); return saved.mode === 'yok' ? 0 : saved.mode === 'tumu' ? r : Math.min(r, saved.maxDays); };
  const rows = emps.filter((e) => e.active).map((e) => { const b = balanceFor(e, reqs, year); return { e, rem: b.remaining, next: carryOf(b.remaining) }; }).sort((a, b) => a.e.name.localeCompare(b.e.name, 'tr'));
  const lost = rows.reduce((a, r) => a + Math.max(0, r.rem - r.next), 0);
  const early = year >= now.getFullYear();
  const dirty = JSON.stringify(draft.carry) !== JSON.stringify(settings.carry);

  const apply = async () => {
    setBusy(true);
    await bulkEmps(rows.map((r) => ({ ...r.e, carryover: r.next })), tr('carry_applied_detail', { year: String(year), count: String(rows.length), total: String(fmtDays(rows.reduce((a, r) => a + r.next, 0))), lost: String(fmtDays(lost)) }));
    await updateSettings({ ...settings, carry: { ...saved, lastAppliedYear: year } }, tr('carry_rule_applied_detail', { year: String(year) }));
    setBusy(false);
  };

  return (
    <div>
      <h3 style={s.h3}>{tr('carry_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('carry_desc')}</p>
      <p style={{ fontSize: 12.5, color: C.teal, marginTop: -10, marginBottom: 10 }}>{tr('carry_auto_note')}</p>
      <div style={{ display: 'grid', gap: 8, maxWidth: 560 }}>
        {([['tumu', tr('carry_mode_all_title'), tr('carry_mode_all_desc')], ['sinirli', tr('carry_mode_limited_title'), tr('carry_mode_limited_desc')], ['yok', tr('carry_mode_none_title'), tr('carry_mode_none_desc')]] as const).map(([m, l, d]) => (
          <label key={m} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', padding: '8px 0', borderBottom: `1px solid ${C.line}` }}>
            <input type="radio" name="carry" checked={c.mode === m} onChange={() => set({ mode: m })} style={{ marginTop: 3 }} />
            <span><span style={{ fontSize: 14, fontWeight: 600 }}>{l}</span><br /><span style={{ fontSize: 12.5, color: C.muted }}>{d}</span></span>
          </label>
        ))}
        {c.mode === 'sinirli' && <Field label={tr('max_carry_days_label')} width={200}><input type="number" min={0} step={0.5} style={s.input} value={c.maxDays} onChange={(e) => set({ maxDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>}
      </div>
      {dirty && <p style={{ fontSize: 12.5, color: C.amber }}>{tr('rule_save_hint')}</p>}

      <div style={s.section}>
        <h3 style={s.h3}>{tr('apply_carry_title')}</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label={tr('closing_year_label')} width={140}><select style={s.input} value={year} onChange={(e) => setYear(Number(e.target.value))}>{[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Btn disabled={busy || dirty || saved.lastAppliedYear === year} onClick={apply}>{busy ? tr('applying') : tr('apply_carry_for_year', { year: String(year) })}</Btn>
          <span style={{ fontSize: 13, color: C.muted }}>{tr('last_applied')}: {saved.lastAppliedYear || tr('not_yet')}</span>
        </div>
        {early && <p style={{ fontSize: 12.5, color: C.amber }}>{tr('year_not_over_warning', { year: String(year) })}</p>}
        <p style={{ fontSize: 13, margin: '10px 0' }}>{tr('carry_preview_text', { total: String(fmtDays(rows.reduce((a, r) => a + r.next, 0))) })}{lost > 0 && <>, <b style={{ color: C.red }}>{fmtDays(lost)}</b> {tr('days_will_be_forfeited')}</>}.</p>
        <div style={{ ...s.tableWrap, maxHeight: 380, overflowY: 'auto' }}>
          <table style={{ ...s.table, minWidth: 520 }}>
            <thead><tr>{[tr('sicil_label'), tr('col_employee'), tr('col_year_remaining', { year: String(year) }), tr('col_carrying_over'), tr('col_forfeited')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.e.id}><td style={{ ...s.td, fontFamily: 'Consolas, monospace' }}>{r.e.sicilNo}</td><td style={s.td}>{r.e.name}</td><td style={s.td}>{fmtDays(r.rem)}</td><td style={{ ...s.td, fontWeight: 700, color: C.teal }}>{fmtDays(r.next)}</td><td style={{ ...s.td, color: r.rem - r.next > 0 ? C.red : C.muted }}>{r.rem - r.next > 0 ? fmtDays(r.rem - r.next) : '-'}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Yıllık izin dönemleri (sezonlar) ---------------- */
export function SeasonTab({ draft, setDraft }: { draft: Settings; setDraft: (s: Settings) => void }) {
  const tr = useT();
  const [lang] = useLang();
  const seasons = draft.seasons ?? [];
  const setSeason = (id: string, p: Partial<Settings['seasons'][number]>) => setDraft({ ...draft, seasons: seasons.map((sw) => (sw.id === id ? { ...sw, ...p } : sw)) });
  const monthNameTr = (m: number) => ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][m];
  return (
    <div>
      <h3 style={s.h3}>{tr('season_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('season_desc')}</p>
      <div style={{ display: 'grid', gap: 12 }}>
        {seasons.map((sw) => (
          <div key={sw.id} style={s.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>{sw.name}</div>
                <div style={{ fontSize: 12.5, color: C.muted }}>{sw.months.map((m) => monthName(monthNameTr(m), lang)).join(', ')}</div>
              </div>
              <label style={{ fontSize: 13.5, display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={sw.active} onChange={(e) => setSeason(sw.id, { active: e.target.checked })} />{tr('active_status')}</label>
            </div>
            {sw.active && (
              <div style={{ ...s.row, marginTop: 12 }}>
                <Field label={tr('request_open_date')} width={220}><input type="date" style={s.input} value={sw.startDate} onChange={(e) => setSeason(sw.id, { startDate: e.target.value })} /></Field>
                <Field label={tr('request_close_date')} width={220}><input type="date" style={s.input} value={sw.endDate} onChange={(e) => setSeason(sw.id, { endDate: e.target.value })} /></Field>
              </div>
            )}
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12.5, color: C.muted, marginTop: 10 }}>{tr('season_footnote')}</p>
    </div>
  );
}

/* ---------------- Departman / Ünvan / Proje / Yetkinlik listeleri ---------------- */
function ListEditor({ title, hint, items, onAdd, onRemove }: { title: string; hint: string; items: string[]; onAdd: (v: string) => void; onRemove: (v: string) => void }) {
  const tr = useT();
  const [draft, setDraft] = useState('');
  const add = () => { const v = draft.trim(); if (v && !items.includes(v)) { onAdd(v); setDraft(''); } };
  return (
    <div style={s.card}>
      <h3 style={s.h3}>{title}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{hint}</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input style={{ ...s.input, flex: 1 }} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder={tr('new_item_name_placeholder', { title: title.toLocaleLowerCase('tr') })} />
        <Btn onClick={add}>{Icon.plus}{tr('add')}</Btn>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {items.length === 0 && <span style={{ fontSize: 13, color: C.muted }}>{tr('not_defined_yet')}</span>}
        {items.map((it) => (
          <span key={it} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f0f0ec', borderRadius: 14, padding: '4px 6px 4px 12px', fontSize: 12.5 }}>
            {it}
            <button onClick={() => onRemove(it)} aria-label={tr('delete_item_label', { item: it })} style={{ width: 18, height: 18, borderRadius: '50%', border: 'none', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted }}>{Icon.x}</button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ListsTab({ draft, setDraft }: { draft: Settings; setDraft: (s: Settings) => void }) {
  const tr = useT();
  const upd = (key: 'departments' | 'titles' | 'projects' | 'skills', items: string[]) => setDraft({ ...draft, [key]: items });
  // Departman/Proje eklendiğinde Resmi tatil kısıtı listesine de otomatik eklenir; silindiğinde oradan da kaldırılır.
  const addDept = (v: string) => setDraft({ ...draft, departments: [...(draft.departments ?? []), v], holidayRestrictedDepartments: [...(draft.holidayRestrictedDepartments ?? []), v] });
  const removeDept = (v: string) => setDraft({ ...draft, departments: (draft.departments ?? []).filter((x) => x !== v), holidayRestrictedDepartments: (draft.holidayRestrictedDepartments ?? []).filter((x) => x !== v) });
  const addProject = (v: string) => setDraft({ ...draft, projects: [...(draft.projects ?? []), v], holidayRestrictedProjects: [...(draft.holidayRestrictedProjects ?? []), v] });
  const removeProject = (v: string) => setDraft({ ...draft, projects: (draft.projects ?? []).filter((x) => x !== v), holidayRestrictedProjects: (draft.holidayRestrictedProjects ?? []).filter((x) => x !== v) });
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <p style={{ fontSize: 12.5, color: C.muted, margin: 0 }}>{tr('lists_intro')}</p>
      <ListEditor title={tr('department_label')} hint={tr('dept_list_hint')} items={draft.departments ?? []} onAdd={addDept} onRemove={removeDept} />
      <ListEditor title={tr('title_label')} hint={tr('title_list_hint')} items={draft.titles ?? []} onAdd={(v) => upd('titles', [...(draft.titles ?? []), v])} onRemove={(v) => upd('titles', (draft.titles ?? []).filter((x) => x !== v))} />
      <ListEditor title={tr('project_label')} hint={tr('project_list_hint')} items={draft.projects ?? []} onAdd={addProject} onRemove={removeProject} />
      <ListEditor title={tr('skill_label')} hint={tr('skill_list_hint')} items={draft.skills ?? []} onAdd={(v) => upd('skills', [...(draft.skills ?? []), v])} onRemove={(v) => upd('skills', (draft.skills ?? []).filter((x) => x !== v))} />
      <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{tr('lists_holiday_restriction_note')}</p>
    </div>
  );
}

export function HistoryTab() {
  const tr = useT();
  const [list, setList] = useState<AuditEntry[] | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const load = () => { setErr(''); setList(null); loadAudit().then(setList).catch((e) => { setErr(e instanceof PageStorageError ? e.message : tr('history_load_failed')); setList([]); }); };
  useEffect(load, []);
  const kinds = Array.from(new Set((list ?? []).map((x) => x.action)));
  const shown = (list ?? []).filter((x) => (!kind || x.action === kind) && (x.by + x.detail + x.action).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
  const fmt = (iso: string) => { const d = new Date(iso); return `${fmtDate(toISO(d))} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const exp = async () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(shown.map((x) => ({ [tr('col_when')]: fmt(x.at), [tr('col_who')]: x.by, [tr('col_action')]: x.action, [tr('col_detail')]: x.detail }))), tr('xlsx_sheet_history'));
    await downloadFile('degisiklik-gecmisi.xlsx', new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  };
  return (
    <div>
      <h3 style={s.h3}>{tr('history_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('history_desc')}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <input aria-label={tr('history_search_placeholder')} style={{ ...s.input, flex: '1 1 220px', width: 'auto' }} placeholder={tr('history_search_placeholder')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label={tr('action_type_label')} style={{ ...s.input, width: 200 }} value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{tr('all_actions')}</option>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
        <Btn kind="ghost" onClick={load}>{tr('refresh')}</Btn>
        <Btn kind="ghost" disabled={!shown.length} onClick={exp}>{Icon.download}Excel</Btn>
      </div>
      {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginBottom: 8 }}>{err}</div>}
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead><tr>{[tr('col_when'), tr('col_who'), tr('col_action'), tr('col_detail')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {list === null && <tr><td colSpan={4} style={s.empty}>{tr('history_loading')}</td></tr>}
            {list !== null && shown.length === 0 && <tr><td colSpan={4} style={s.empty}>{list.length ? tr('no_records_matching_filter') : tr('no_changes_logged_yet')}</td></tr>}
            {shown.map((x) => <tr key={x.id}><td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmt(x.at)}</td><td style={s.td}>{x.by}</td><td style={{ ...s.td, whiteSpace: 'nowrap', fontWeight: 600 }}>{x.action}</td><td style={{ ...s.td, color: C.muted }}>{x.detail}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
