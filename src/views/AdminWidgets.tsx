import { useState } from 'react';
import { useT } from '../i18n';
import { LEAVE_TYPES } from '../lib';
import type { LeaveType } from '../lib';
import { C, s, Btn } from '../ui';

/** Yönetici paneli genelinde (AdminPanel, AdminExtras) kullanılan küçük, paylaşılan seçim bileşenleri. */
export function DeptPicker({ all, value, onChange }: { all: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {all.map((d) => {
        const on = value.includes(d);
        return <button key={d} onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d])} style={{ height: 30, padding: '0 10px', borderRadius: 15, fontSize: 12.5, cursor: 'pointer', border: `1px solid ${on ? C.teal : '#c5cad0'}`, background: on ? C.tealSoft : '#fff', color: on ? C.tealDark : C.ink, fontWeight: on ? 700 : 500 }}>{d}</button>;
      })}
    </div>
  );
}

export function TypePicker({ value, onChange, only }: { value: LeaveType[]; onChange: (v: LeaveType[]) => void; only?: LeaveType[] }) {
  const types = (only ?? (Object.keys(LEAVE_TYPES) as LeaveType[]));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
      {types.map((t) => <label key={t} style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={value.includes(t)} onChange={() => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])} />{LEAVE_TYPES[t].label}</label>)}
    </div>
  );
}

export function SelectWithAdd({ value, options, onChange, onAdd, placeholder, addLabel }: { value: string; options: string[]; onChange: (v: string) => void; onAdd: (v: string) => void; placeholder: string; addLabel: string }) {
  const tr = useT();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  if (adding) return (
    <div style={{ display: 'flex', gap: 6 }}>
      <input style={s.input} autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={addLabel} />
      <Btn small onClick={() => { if (draft.trim()) { onAdd(draft.trim()); onChange(draft.trim()); } setAdding(false); setDraft(''); }}>{tr('add')}</Btn>
      <Btn small kind="ghost" onClick={() => { setAdding(false); setDraft(''); }}>{tr('cancel')}</Btn>
    </div>
  );
  return (
    <select style={s.input} value={value} onChange={(e) => { if (e.target.value === '__add__') setAdding(true); else onChange(e.target.value); }}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
      <option value="__add__">{tr('add_new_ellipsis')}</option>
    </select>
  );
}

export const Toggle = ({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) => {
  const tr = useT();
  return <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />{on ? tr('active_status') : tr('inactive_status')}</label>;
};
