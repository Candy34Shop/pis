import { useState } from 'react';
import type { Ctx } from '../ctx';
import { fmtDate } from '../lib';
import { C, s, Btn, Field, Icon } from '../ui';
import { useT } from '../i18n';

export function Holidays({ ctx }: { ctx: Ctx }) {
  const tr = useT();
  const { settings, updateSettings, me, isAdmin } = ctx;
  const canEdit = me.role === 'ik' || isAdmin;
  const years = [2026, 2027];
  const list = settings.holidays ?? [];
  const [edit, setEdit] = useState<{ date: string; name: string; half: boolean; origDate?: string } | null>(null);
  const [err, setErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const startAdd = () => { setEdit({ date: '', name: '', half: false }); setErr(''); };
  const startEdit = (h: { date: string; name: string; half?: boolean }) => { setEdit({ date: h.date, name: h.name, half: !!h.half, origDate: h.date }); setErr(''); };

  const save = async () => {
    if (!edit) return;
    if (!edit.date || !edit.name.trim()) return setErr(tr('err_holiday_required'));
    const clash = list.some((h) => h.date === edit.date && h.date !== edit.origDate);
    if (clash) return setErr(tr('err_holiday_duplicate_date'));
    const next = list.filter((h) => h.date !== edit.origDate).concat([{ date: edit.date, name: edit.name.trim(), half: edit.half }]).sort((a, b) => a.date.localeCompare(b.date));
    await updateSettings({ ...settings, holidays: next }, edit.origDate ? tr('holiday_updated') : tr('holiday_added'));
    setEdit(null); setErr('');
  };
  const remove = async (date: string) => {
    const next = list.filter((h) => h.date !== date);
    await updateSettings({ ...settings, holidays: next }, tr('holiday_deleted'));
    setConfirmDelete(null);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={s.h2}>{tr('holidays_title')}</h2>
          <p style={s.sub}>{tr('holidays_subtitle')}</p>
        </div>
        {canEdit && <Btn onClick={startAdd}>{Icon.plus}{tr('add_holiday_btn')}</Btn>}
      </div>
      {!canEdit && <p style={{ fontSize: 12.5, color: C.muted, marginTop: -10, marginBottom: 14 }}>{tr('holidays_view_only')}</p>}

      {edit && canEdit && (
        <div style={{ ...s.card, marginBottom: 20 }}>
          <h3 style={s.h3}>{edit.origDate ? tr('edit_holiday_title') : tr('new_holiday_title')}</h3>
          <div style={s.row}>
            <Field label={tr('holiday_date_label')} width={180}><input type="date" style={s.input} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label={tr('holiday_name_label')}><input style={s.input} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <div style={{ flex: '0 0 auto', height: 36, display: 'flex', alignItems: 'center' }}>
              <label style={{ fontSize: 13.5, display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={edit.half} onChange={(e) => setEdit({ ...edit, half: e.target.checked })} />{tr('holiday_half_day_checkbox')}</label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <Btn onClick={save}>{tr('save')}</Btn>
            <Btn kind="ghost" onClick={() => { setEdit(null); setErr(''); }}>{tr('cancel')}</Btn>
          </div>
          {err && <div role="alert" style={{ color: C.red, fontSize: 13.5, marginTop: 10 }}>{err}</div>}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28 }}>
        {years.map((y) => (
          <div key={y}>
            <h3 style={s.h3}>{y}</h3>
            {list.filter((h) => h.date.startsWith(String(y))).length === 0 && <div style={{ fontSize: 13, color: C.muted, padding: '8px 0' }}>{tr('no_holidays_in_year')}</div>}
            {list.filter((h) => h.date.startsWith(String(y))).map((h) => (
              <div key={h.date} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: `1px solid ${C.line}`, fontSize: 13.5 }}>
                <span>{h.name}{h.half && <span style={{ color: C.muted }}> · {tr('half_day').toLowerCase()}</span>}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: C.muted, whiteSpace: 'nowrap' }}>{fmtDate(h.date)}</span>
                  {canEdit && confirmDelete !== h.date && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Btn small kind="ghost" onClick={() => startEdit(h)}>{tr('edit')}</Btn>
                      <Btn small kind="danger" onClick={() => setConfirmDelete(h.date)}>{tr('delete')}</Btn>
                    </div>
                  )}
                  {canEdit && confirmDelete === h.date && (
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: C.red }}>{tr('confirm_delete_question')}</span>
                      <Btn small kind="danger" onClick={() => remove(h.date)}>{tr('yes')}</Btn>
                      <Btn small kind="ghost" onClick={() => setConfirmDelete(null)}>{tr('no')}</Btn>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
