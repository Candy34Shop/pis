import React from 'react';
import { STATUS, LEAVE_TYPES } from './lib';
import type { Status, LeaveType } from './lib';
import { trLabel, useLang, t } from './i18n';

export const C = {
  ink: '#2c2f36', muted: '#6c7078', line: '#e5e4ee', paper: '#ffffff', bg: '#f6f6fb',
  teal: '#7b86c9', tealDark: '#5f6bb0', tealSoft: '#eceefa', red: '#c17a7f', amber: '#a98556',
};
export const FONT = '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif';

export const s: Record<string, React.CSSProperties> = {
  h2: { fontSize: 20, fontWeight: 600, margin: '0 0 4px', color: C.ink },
  sub: { fontSize: 13, color: C.muted, margin: '0 0 18px' },
  section: { borderTop: `1px solid ${C.line}`, paddingTop: 18, marginTop: 22 },
  h3: { fontSize: 15, fontWeight: 600, margin: '0 0 12px', color: C.ink },
  card: { background: C.paper, border: `1px solid ${C.line}`, borderRadius: 8, padding: 16 },
  tableWrap: { overflowX: 'auto', border: `1px solid ${C.line}`, borderRadius: 8, background: C.paper },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 640 },
  th: { textAlign: 'left', padding: '9px 12px', borderBottom: `1px solid ${C.line}`, color: C.muted, fontWeight: 600, background: '#fafaf8', whiteSpace: 'nowrap' },
  td: { padding: '9px 12px', borderBottom: `1px solid ${C.line}`, color: C.ink, verticalAlign: 'middle' },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 5 },
  input: { width: '100%', boxSizing: 'border-box', height: 36, padding: '0 10px', border: `1px solid #c5cad0`, borderRadius: 6, fontSize: 14, fontFamily: FONT, color: C.ink, background: '#fff' },
  row: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' },
  empty: { padding: 24, textAlign: 'center', color: C.muted, fontSize: 13 },
};

export function Btn({ children, onClick, kind = 'primary', disabled, small, title }: { children: React.ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'plain'; disabled?: boolean; small?: boolean; title?: string }) {
  const base: React.CSSProperties = { height: small ? 30 : 36, padding: small ? '0 10px' : '0 14px', borderRadius: 6, fontSize: small ? 12.5 : 14, fontWeight: 600, fontFamily: FONT, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.55 : 1, border: '1px solid transparent', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 };
  const k: Record<string, React.CSSProperties> = {
    primary: { background: C.teal, color: '#fff' },
    ghost: { background: '#fff', color: C.ink, borderColor: '#c5cad0' },
    danger: { background: '#fff', color: C.red, borderColor: '#e2cdce' },
    plain: { background: 'transparent', color: C.teal, padding: '0 6px' },
  };
  return <button title={title} disabled={disabled} onClick={onClick} style={{ ...base, ...k[kind] }}>{children}</button>;
}

export function Field({ label, children, width }: { label: string; children: React.ReactNode; width?: number | string }) {
  return <div style={{ flex: width ? `0 1 ${typeof width === 'number' ? width + 'px' : width}` : '1 1 180px', minWidth: 140 }}><label style={s.label}>{label}</label>{children}</div>;
}

export function StatusBadge({ status }: { status: Status }) {
  const [lang] = useLang();
  const m = STATUS[status];
  const label = trLabel(m.label, lang);
  return <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 12, fontWeight: 600, color: m.color, background: m.bg, whiteSpace: 'nowrap' }}>{label}</span>;
}
export function TypeTag({ type }: { type: LeaveType }) {
  const [lang] = useLang();
  const m = LEAVE_TYPES[type];
  const label = trLabel(m.label, lang);
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: m.color }} />{label}</span>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div style={{ flex: '1 1 160px', padding: '4px 18px 4px 0', borderRight: `1px solid ${C.line}`, minWidth: 140 }}>
      <div style={{ fontSize: 12.5, color: C.muted }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 600, color: tone || C.ink, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {hint && <div style={{ fontSize: 12, color: C.muted }}>{hint}</div>}
    </div>
  );
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const ini = name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  return <span style={{ width: size, height: size, borderRadius: '50%', background: C.tealSoft, color: C.tealDark, fontSize: size * 0.4, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{ini}</span>;
}

export const Icon = {
  check: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  x: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  plus: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  download: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 2v8m0 0l-3-3m3 3l3-3M3 13h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  left: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  right: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  search: <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.8" /><path d="M13 13l-2.5-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>,
  globe: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.3" stroke="currentColor" strokeWidth="1.3" /><path d="M1.7 8h12.6M8 1.7c1.8 1.7 2.8 4 2.8 6.3s-1 4.6-2.8 6.3c-1.8-1.7-2.8-4-2.8-6.3s1-4.6 2.8-6.3z" stroke="currentColor" strokeWidth="1.3" /></svg>,
};

export function Modal({ title, onClose, children, width = 560 }: { title: string; onClose: () => void; children: React.ReactNode; width?: number }) {
  const [lang] = useLang();
  return (
    <div role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: 'fixed', inset: 0, background: 'rgba(20,24,28,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 60 }}>
      <div style={{ width: '100%', maxWidth: width, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 12, boxShadow: '0 12px 36px rgba(0,0,0,.22)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${C.line}` }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{title}</div>
          <button onClick={onClose} aria-label={t('close', lang)} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', display: 'flex', padding: 4 }}>{Icon.x}</button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

export function Toast({ msg, onUndo, onClose }: { msg: string; onUndo?: () => void; onClose: () => void }) {
  const [lang] = useLang();
  return (
    <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: C.ink, color: '#fff', padding: '10px 14px', borderRadius: 8, fontSize: 13.5, display: 'flex', gap: 14, alignItems: 'center', zIndex: 50, maxWidth: '92vw', boxShadow: '0 4px 16px rgba(0,0,0,.18)' }}>
      <span>{msg}</span>
      {onUndo && <button onClick={onUndo} style={{ background: 'none', border: 'none', color: '#8fd6cd', fontWeight: 700, cursor: 'pointer', fontSize: 13.5 }}>{t('undo', lang)}</button>}
      <button onClick={onClose} aria-label={t('close', lang)} style={{ background: 'none', border: 'none', color: '#cfd3d7', cursor: 'pointer', display: 'flex' }}>{Icon.x}</button>
    </div>
  );
}
