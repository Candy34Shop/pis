import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { downloadFile } from '@amzn/quick-pages-runtime-lib';
import type { Ctx } from '../ctx';
import { fmtDate, uid, ROLE_LABEL, toISO, entitlement } from '../lib';
import type { Employee, Role } from '../lib';
import { C, s, Btn, Field, Icon } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

/* ---------------- Excel'den personel içe aktarma ---------------- */
const COLS = ['Sicil No', 'Ad Soyad', 'E-posta', 'Departman', 'Unvan', 'İşe Giriş Tarihi', 'Yönetici Sicil No', 'Rol', 'Devreden Gün'];
const norm = (x: string) => x.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]/g, '');
const ROLE_IN: Record<string, Role> = { calisan: 'calisan', çalışan: 'calisan', yonetici: 'yonetici', yönetici: 'yonetici', ik: 'ik', ikyöneticisi: 'ik', insankaynaklari: 'ik' };

function parseDate(v: unknown): string {
  if (v instanceof Date && !isNaN(v.getTime())) return toISO(v);
  if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); return d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : ''; }
  const t = String(v ?? '').trim();
  let m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  return '';
}

interface Row { line: number; emp: Employee; mgrSicil: string; isNew: boolean; errors: string[]; }

export function ImportTab({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs, bulkEmps, clearAllRequests, clearSampleEmployees, me } = ctx;
  const [rows, setRows] = useState<Row[]>([]);
  const [file, setFile] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClearEmps, setConfirmClearEmps] = useState(false);
  const [clearingEmps, setClearingEmps] = useState(false);
  const sampleCount = emps.filter((e) => e.id !== 'super-admin' && e.id !== me.id).length;
  const input = useRef<HTMLInputElement>(null);
  const runClear = async () => { setClearing(true); await clearAllRequests(); setClearing(false); setConfirmClear(false); };
  const runClearEmps = async () => { setClearingEmps(true); await clearSampleEmployees(); setClearingEmps(false); setConfirmClearEmps(false); };

  const template = async () => {
    const ws = XLSX.utils.aoa_to_sheet([COLS, ['S1001', 'Ayşe Yılmaz', 'ayse.yilmaz@sirket.com.tr', 'Satış', 'Satış Uzmanı', '15.03.2019', 'S1006', 'Çalışan', 2]]);
    ws['!cols'] = COLS.map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Personel');
    await downloadFile('personel-sablonu.xlsx', new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  };

  const read = async (f: File) => {
    setErr(''); setRows([]); setFile(f.name);
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
      if (!raw.length) return setErr(tr('err_no_rows_in_file'));
      const get = (r: Record<string, unknown>, name: string) => { const k = Object.keys(r).find((x) => norm(x) === norm(name)); return k ? r[k] : ''; };
      const bySicil = new Map(emps.map((e) => [e.sicilNo.toUpperCase(), e]));
      const seen = new Set<string>();
      const out: Row[] = raw.map((r, i) => {
        const errors: string[] = [];
        const sicil = String(get(r, 'Sicil No')).trim().toUpperCase();
        const name = String(get(r, 'Ad Soyad')).trim();
        const hire = parseDate(get(r, 'İşe Giriş Tarihi'));
        const email = String(get(r, 'E-posta')).trim().toLowerCase();
        const roleRaw = norm(String(get(r, 'Rol')) || 'calisan');
        const role = ROLE_IN[roleRaw] ?? (roleRaw ? undefined : 'calisan');
        if (!sicil) errors.push(tr('err_sicil_empty')); else if (seen.has(sicil)) errors.push(tr('err_duplicate_sicil_file')); seen.add(sicil);
        if (!name) errors.push(tr('err_name_empty'));
        if (!String(get(r, 'Departman')).trim()) errors.push(tr('err_department_empty'));
        if (!hire) errors.push(tr('err_hire_date_unreadable'));
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push(tr('err_email_invalid'));
        if (!role) errors.push(tr('err_role_unrecognized'));
        const ex = bySicil.get(sicil);
        const emp: Employee = { ...(ex ?? { id: uid(), active: true, managerId: '' }), sicilNo: sicil, name, email, department: String(get(r, 'Departman')).trim(), title: String(get(r, 'Unvan')).trim(), hireDate: hire, role: role ?? 'calisan', carryover: Math.max(0, Number(get(r, 'Devreden Gün')) || 0), active: true } as Employee;
        return { line: i + 2, emp, mgrSicil: String(get(r, 'Yönetici Sicil No')).trim().toUpperCase(), isNew: !ex, errors };
      });
      // yönetici eşleme (dosyadaki veya mevcut)
      const allBySicil = new Map([...emps.map((e) => [e.sicilNo.toUpperCase(), e] as const), ...out.map((x) => [x.emp.sicilNo, x.emp] as const)]);
      out.forEach((x) => { if (x.mgrSicil) { const m = allBySicil.get(x.mgrSicil); if (m) x.emp.managerId = m.id; else x.errors.push(`${tr('err_manager_sicil_not_found')}: ${x.mgrSicil}`); } });
      setRows(out);
    } catch { setErr(tr('err_file_unreadable')); }
  };

  const ok = rows.filter((r) => r.errors.length === 0);
  const run = async () => {
    setBusy(true);
    await bulkEmps(ok.map((r) => r.emp), tr('import_result_summary', { file, new: String(ok.filter((r) => r.isNew).length), updated: String(ok.filter((r) => !r.isNew).length) }));
    setBusy(false); setRows([]); setFile('');
  };

  return (
    <div>
      <h3 style={s.h3}>{tr('import_title')}</h3>
      <p style={{ ...s.sub, marginTop: -6 }}>{tr('import_desc')}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <Btn kind="ghost" onClick={template}>{Icon.download}{tr('download_template')}</Btn>
        <Btn onClick={() => input.current?.click()}>{Icon.plus}{tr('choose_file')}</Btn>
        <input ref={input} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
        {file && <span style={{ fontSize: 13, color: C.muted }}>{file}</span>}
      </div>
      <p style={{ fontSize: 12.5, color: C.muted, marginTop: 8 }}>{tr('columns_label')}: {COLS.join(', ')}. {tr('import_date_hint')}</p>
      {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginTop: 8 }}>{err}</div>}

      <div style={{ ...s.card, marginTop: 20, borderColor: '#e2cdce' }}>
        <h3 style={s.h3}>{tr('clear_all_title')}</h3>
        <p style={{ ...s.sub, marginTop: -6 }}>{tr('clear_all_desc', { count: String(reqs.length) })}</p>
        {!confirmClear ? (
          <Btn kind="danger" disabled={reqs.length === 0} onClick={() => setConfirmClear(true)}>{tr('clear_all_btn')}</Btn>
        ) : (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, color: C.red }}>{tr('clear_all_confirm', { count: String(reqs.length) })}</span>
            <Btn kind="danger" disabled={clearing} onClick={runClear}>{clearing ? tr('deleting') : tr('yes_delete_all')}</Btn>
            <Btn kind="ghost" onClick={() => setConfirmClear(false)}>{tr('cancel')}</Btn>
          </div>
        )}
      </div>

      <div style={{ ...s.card, marginTop: 20, borderColor: '#e2cdce' }}>
        <h3 style={s.h3}>{tr('clear_sample_emps_title')}</h3>
        <p style={{ ...s.sub, marginTop: -6 }}>{tr('clear_sample_emps_desc', { count: String(sampleCount) })}</p>
        {!confirmClearEmps ? (
          <Btn kind="danger" disabled={sampleCount === 0} onClick={() => setConfirmClearEmps(true)}>{tr('clear_sample_emps_btn')}</Btn>
        ) : (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, color: C.red }}>{tr('clear_sample_emps_confirm', { count: String(sampleCount) })}</span>
            <Btn kind="danger" disabled={clearingEmps} onClick={runClearEmps}>{clearingEmps ? tr('deleting') : tr('yes_delete_all')}</Btn>
            <Btn kind="ghost" onClick={() => setConfirmClearEmps(false)}>{tr('cancel')}</Btn>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10, fontSize: 13.5 }}>
            <span><b>{ok.filter((r) => r.isNew).length}</b> {tr('new_count')}</span><span><b>{ok.filter((r) => !r.isNew).length}</b> {tr('update_count')}</span>
            <span style={{ color: rows.length - ok.length ? C.red : C.muted }}><b>{rows.length - ok.length}</b> {tr('error_rows_not_imported')}</span>
            <Btn disabled={!ok.length || busy} onClick={run}>{Icon.check}{busy ? tr('importing') : tr('import_n_records', { count: String(ok.length) })}</Btn>
            <Btn kind="ghost" onClick={() => { setRows([]); setFile(''); }}>{tr('cancel')}</Btn>
          </div>
          <div style={{ ...s.tableWrap, maxHeight: 420, overflowY: 'auto' }}>
            <table style={s.table}>
              <thead><tr>{[tr('col_row'), tr('sicil_label'), tr('full_name_label'), tr('department_label'), tr('col_hire_date'), tr('role_label'), tr('col_entitlement'), tr('col_action')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.line} style={{ background: r.errors.length ? '#f8eeee' : undefined }}>
                  <td style={s.td}>{r.line}</td><td style={{ ...s.td, fontFamily: 'Consolas, monospace' }}>{r.emp.sicilNo || '-'}</td><td style={s.td}>{r.emp.name || '-'}</td><td style={s.td}>{r.emp.department || '-'}</td>
                  <td style={s.td}>{r.emp.hireDate ? fmtDate(r.emp.hireDate) : '-'}</td><td style={s.td}>{trLabel(ROLE_LABEL[r.emp.role], lang)}</td><td style={s.td}>{r.emp.hireDate ? entitlement(r.emp.hireDate, r.emp) : '-'}</td>
                  <td style={{ ...s.td, color: r.errors.length ? C.red : r.isNew ? C.teal : C.ink }}>{r.errors.length ? r.errors.join('; ') : r.isNew ? tr('new_record') : tr('will_be_updated')}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
