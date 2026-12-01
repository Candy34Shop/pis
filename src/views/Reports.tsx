import { useState } from 'react';
import * as XLSX from 'xlsx';
import { downloadFile } from '@amzn/quick-pages-runtime-lib';
import type { Ctx } from '../ctx';
import { balanceFor, fmtDate, fmtDays, serviceYears, ROLE_LABEL, LEAVE_TYPES, STATUS, activeHolidays } from '../lib';
import { C, s, Btn, Field, Icon, StatusBadge, TypeTag } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

export function Reports({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const [lang] = useLang();
  const { emps, reqs, empById, me } = ctx;
  const year = new Date().getFullYear();
  const [from, setFrom] = useState(`${year}-01-01`);
  const [to, setTo] = useState(`${year}-12-31`);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (me.role === 'calisan') return <div style={{ ...s.card, ...s.empty }}>{tr('reports_only_managers')}</div>;
  const rows = reqs.filter((r) => r.start <= to && r.end >= from && (!status || r.status === status)).sort((a, b) => a.start.localeCompare(b.start));

  const exportXlsx = async () => {
    setBusy(true); setMsg('');
    try {
      const wb = XLSX.utils.book_new();
      const t1 = rows.map((r) => { const e = empById.get(r.employeeId); return { [tr('xlsx_col_employee')]: e?.name ?? '', [tr('xlsx_col_department')]: e?.department ?? '', [tr('xlsx_col_type')]: trLabel(LEAVE_TYPES[r.type].label, lang), [tr('xlsx_col_start')]: r.start, [tr('xlsx_col_end')]: r.end, [tr('xlsx_col_half_day')]: r.halfDay ? tr('xlsx_yes') : tr('xlsx_no'), [tr('xlsx_col_workdays')]: r.days, [tr('xlsx_col_status')]: trLabel(STATUS[r.status].label, lang), [tr('xlsx_col_description')]: r.reason, [tr('xlsx_col_decided_by')]: empById.get(r.decidedBy ?? '')?.name ?? '', [tr('xlsx_col_decision_note')]: r.decisionNote ?? '' }; });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(t1), tr('xlsx_sheet_requests'));
      const t2 = emps.filter((e) => e.active).map((e) => { const b = balanceFor(e, reqs, year); return { [tr('xlsx_col_sicil')]: e.sicilNo, [tr('xlsx_col_employee')]: e.name, [tr('xlsx_col_department')]: e.department, [tr('xlsx_col_hire')]: e.hireDate, [tr('xlsx_col_seniority_years')]: serviceYears(e.hireDate), [tr('xlsx_col_seniority_entitlement')]: b.base, [tr('xlsx_col_dept_bonus')]: b.extra, [tr('xlsx_col_annual')]: b.entitled, [tr('xlsx_col_carryover')]: b.carryover, [tr('xlsx_col_used')]: b.used, [tr('xlsx_col_pending')]: b.pending, [tr('xlsx_col_remaining')]: b.remaining, [tr('xlsx_col_bonus_earned')]: b.bonusEarned, [tr('xlsx_col_bonus_remaining')]: b.bonusRemaining }; });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(t2), `${tr('xlsx_sheet_balances')} ${year}`);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(activeHolidays().map((h) => ({ [tr('xlsx_col_date')]: h.date, [tr('xlsx_col_holiday')]: h.name, [tr('xlsx_col_duration')]: h.half ? tr('xlsx_col_half_day') : tr('xlsx_full_day') }))), tr('xlsx_sheet_holidays'));
      const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
      await downloadFile(`izin-raporu-${from}-${to}.xlsx`, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      setMsg(tr('excel_downloaded'));
    } catch (e) { setMsg(e instanceof Error ? e.message : tr('file_download_failed')); }
    setBusy(false);
  };

  return (
    <div>
      <h2 style={s.h2}>{tr('reports_title')}</h2>
      <p style={s.sub}>{tr('reports_subtitle')}</p>
      <div style={s.row}>
        <Field label={tr('start_date')} width={170}><input type="date" style={s.input} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={tr('end_date')} width={170}><input type="date" style={s.input} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <Field label={tr('status_label')} width={180}>
          <select style={s.input} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{tr('all')}</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{trLabel(v.label, lang)}</option>)}</select>
        </Field>
        <Btn onClick={exportXlsx} disabled={busy}>{Icon.download}{busy ? tr('preparing') : tr('export_excel')}</Btn>
      </div>
      {msg && <div style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>{msg}</div>}
      <div style={{ ...s.tableWrap, marginTop: 16 }}>
        <table style={s.table}>
          <thead><tr>{[tr('col_employee'), tr('department_label'), tr('col_type'), tr('col_date'), tr('col_days'), tr('col_status')].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} style={s.empty}>{tr('no_matching_requests')}</td></tr>}
            {rows.map((r) => { const e = empById.get(r.employeeId); return (
              <tr key={r.id}>
                <td style={s.td}>{e?.name ?? '-'}</td><td style={s.td}>{e?.department ?? '-'}</td><td style={s.td}><TypeTag type={r.type} /></td>
                <td style={{ ...s.td, whiteSpace: 'nowrap' }}>{fmtDate(r.start)}{r.end !== r.start ? ` – ${fmtDate(r.end)}` : ''}</td><td style={s.td}>{fmtDays(r.days)}</td><td style={s.td}><StatusBadge status={r.status} /></td>
              </tr>); })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 8 }}>{rows.length} {tr('requests_total_summary')} {fmtDays(rows.reduce((a, r) => a + r.days, 0))} {tr('work_days_unit')}</div>
    </div>
  );
}
