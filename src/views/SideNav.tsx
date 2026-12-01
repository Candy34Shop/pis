import { useEffect, useState } from 'react';
import type { Ctx } from '../ctx';
import { ROLE_LABEL } from '../lib';
import { C, FONT, Avatar } from '../ui';
import { useT, useLang, trLabel } from '../i18n';

export type View = 'panel' | 'izinlerim' | 'onaylar' | 'ekip-takvim' | 'personel' | 'raporlar' | 'tatiller' | 'yonetim'
  | 'planlanan' | 'evrak' | 'talep' | 'grafik' | 'gecmis' | 'degisiklik';

interface Item { id: View; label: string; badge?: number; icon: React.ReactNode; }
interface Group { title: string; icon: React.ReactNode; items: Item[]; }

const I = {
  grid: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="9.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="1.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /></svg>,
  calOut: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><path d="M9.5 13l3-3-1-1-2.3 2.3-1-.3.3 1 1 1z" fill="currentColor" /></svg>,
  calTiny: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M2 6.5h12" stroke="currentColor" strokeWidth="1.3" /><circle cx="5.3" cy="9.5" r=".9" fill="currentColor" /></svg>,
  doc: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M4 2h5l3 3v9H4V2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M6 7h4M6 9.5h4M6 12h2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>,
  mood: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.3" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 9.5c.7 1 1.6 1.5 2.5 1.5s1.8-.5 2.5-1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="6" cy="6.3" r=".8" fill="currentColor" /><circle cx="10" cy="6.3" r=".8" fill="currentColor" /></svg>,
  plus: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.3" stroke="currentColor" strokeWidth="1.3" /><path d="M8 5.3v5.4M5.3 8h5.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  chart: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2 13.5h12M4 13V8M7.5 13V4M11 13V6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  clock: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.3" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4.8V8l2.3 1.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  edit: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 13h10M3.5 10.3L3 13l2.7-.5 6.8-6.8-2.2-2.2L3.5 10.3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  reports: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2" width="9" height="12" rx="1" stroke="currentColor" strokeWidth="1.3" /><path d="M9 2v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  award: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="3.3" stroke="currentColor" strokeWidth="1.3" /><path d="M6 8.7L5 14l3-1.5 3 1.5-1-5.3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  people: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="6" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.3" /><path d="M2 13c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="11.3" cy="6" r="1.7" stroke="currentColor" strokeWidth="1.2" /><path d="M10.5 9.6c1.7.2 2.8 1.5 2.8 3.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>,
  settings: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.3" /><path d="M8 2.3v1.8M8 11.9v1.8M2.3 8h1.8M11.9 8h1.8M4 4l1.3 1.3M10.7 10.7L12 12M12 4l-1.3 1.3M5.3 10.7L4 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  sun: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.3" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

export function groupsFor(ctx: Ctx, tr: (k: Parameters<ReturnType<typeof useT>>[0]) => string): Group[] {
  const { me, isAdmin } = ctx;
  const manager = me.role !== 'calisan';
  const adminPanelVisible = isAdmin && manager; // yönetici paneli sadece yönetici/İK rolünde ve yetkili e-postaya açık
  const g: Group[] = [
    { title: tr('nav_leave_mgmt'), icon: I.grid, items: [
      ...(manager ? [{ id: 'planlanan' as View, label: tr('nav_planned'), icon: I.calOut }] : []),
      ...(manager ? [{ id: 'evrak' as View, label: tr('nav_docs'), icon: I.doc }] : []),
    ] },
    { title: tr('nav_leave_request_group'), icon: I.mood, items: [
      { id: 'izinlerim', label: tr('nav_leave_request'), icon: I.plus },
      { id: 'grafik', label: tr('nav_planned_chart'), icon: I.chart },
      { id: 'gecmis', label: tr('nav_past_leaves'), icon: I.clock },
      { id: 'degisiklik', label: tr('nav_change_requests'), icon: I.edit },
    ] },
  ];
  if (manager) g.push({ title: tr('nav_reports_group'), icon: I.doc, items: [
    { id: 'raporlar', label: tr('nav_reports'), icon: I.award },
    { id: 'onaylar', label: tr('nav_approvals'), icon: I.calTiny },
    { id: 'personel', label: tr('nav_personnel'), icon: I.people },
    { id: 'ekip-takvim', label: tr('nav_team_calendar'), icon: I.calTiny },
  ] });
  if (adminPanelVisible) g.push({ title: tr('nav_system_group'), icon: I.settings, items: [
    { id: 'yonetim', label: tr('nav_admin_panel'), icon: I.settings },
    { id: 'tatiller', label: tr('nav_holidays'), icon: I.sun },
  ] });
  else g.push({ title: tr('nav_other_group'), icon: I.sun, items: [{ id: 'tatiller', label: tr('nav_holidays'), icon: I.sun }] });
  return g.map((grp) => ({ ...grp, items: grp.items.filter(Boolean) })).filter((grp) => grp.items.length > 0);
}

const NAVY = '#2c3b4a', NAVY2 = '#334455', ACCENT = '#8fb9c9';
const CompanyLogo = <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2.5l7.5 3v6c0 5-3.2 8.3-7.5 10-4.3-1.7-7.5-5-7.5-10v-6l7.5-3z" fill="currentColor" opacity=".18" /><path d="M12 2.5l7.5 3v6c0 5-3.2 8.3-7.5 10-4.3-1.7-7.5-5-7.5-10v-6l7.5-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.3 12.2l2.6 2.6 5-5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function SideNav({ ctx, current, onNav, pendingCount, changeCount, docCount }: { ctx: Ctx; current: View; onNav: (v: View) => void; pendingCount: number; changeCount: number; docCount: number }) {
  const tr = useT();
  const [lang] = useLang();
  const manager = ctx.me.role !== 'calisan';
  const groups = groupsFor(ctx, tr);
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g) => [g.title, true])));
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    const g = groups.find((grp) => grp.items.some((it) => it.id === current));
    if (g && !open[g.title]) setOpen((o) => ({ ...o, [g.title]: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);
  const badgeFor = (id: View) => (id === 'onaylar' ? pendingCount : id === 'degisiklik' ? changeCount : id === 'evrak' ? docCount : 0);
  const currentLabel = groups.flatMap((g) => g.items).find((it) => it.id === current)?.label ?? tr('app_title');

  return (
    <nav className="izn-sidenav" style={{ width: 260, flex: '0 0 260px', background: NAVY, color: '#cfe3f2', borderRadius: 12, overflow: 'hidden', fontFamily: FONT, alignSelf: 'flex-start' }}>
      <style>{`
        @media (max-width: 900px) {
          .izn-sidenav { width: 100% !important; flex-basis: auto !important; }
          .izn-sidenav .izn-mobile-toggle { display: flex !important; }
          .izn-sidenav .izn-groups { display: none; }
        }
      `}</style>
      <button onClick={() => onNav(manager ? 'panel' : 'izinlerim')} title={tr('nav_dashboard')} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', background: 'transparent', border: 'none', borderBottom: `1px solid rgba(255,255,255,.08)`, cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ width: 32, height: 32, borderRadius: 8, background: ACCENT, color: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{CompanyLogo}</span>
        <span style={{ fontSize: 14.5, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr('app_title')}</span>
      </button>
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid rgba(255,255,255,.08)` }}>
        <Avatar name={ctx.me.name} size={30} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ctx.me.name}</div>
          <div style={{ fontSize: 11.5, color: '#8fa9bf' }}>{trLabel(ROLE_LABEL[ctx.me.role], lang)}</div>
        </div>
      </div>
      <button className="izn-mobile-toggle" onClick={() => setMobileOpen((v) => !v)} style={{ display: 'none', width: '100%', alignItems: 'center', gap: 10, padding: '12px 16px', background: NAVY2, border: 'none', color: '#fff', fontFamily: FONT, fontSize: 13.5, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ display: 'flex' }}>{I.grid}</span>
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentLabel}</span>
        <span style={{ fontSize: 11, transform: mobileOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
      </button>
      <div className="izn-groups" style={mobileOpen ? { display: 'block' } : undefined}>
        {groups.map((g) => (
          <div key={g.title}>
            <button onClick={() => setOpen((o) => ({ ...o, [g.title]: !o[g.title] }))} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: NAVY2, border: 'none', borderTop: `1px solid rgba(255,255,255,.06)`, color: '#d7e8f5', fontFamily: FONT, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>
              <span style={{ display: 'flex', opacity: .85 }}>{g.icon}</span>
              <span style={{ flex: 1 }}>{g.title}</span>
              <span style={{ transform: open[g.title] ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform .15s', fontSize: 11 }}>▲</span>
            </button>
            {open[g.title] && (
              <div style={{ padding: '4px 0 8px' }}>
                {g.items.map((it) => {
                  const sel = it.id === current;
                  const b = badgeFor(it.id);
                  return (
                    <button key={it.id} onClick={() => { onNav(it.id); setMobileOpen(false); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 16px 9px 30px', background: sel ? 'rgba(90,179,232,.14)' : 'transparent', borderLeft: `3px solid ${sel ? ACCENT : 'transparent'}`, border: 'none', borderLeftWidth: 3, borderLeftColor: sel ? ACCENT : 'transparent', color: sel ? '#fff' : '#b9cfe0', fontFamily: FONT, fontSize: 13, fontWeight: sel ? 700 : 500, cursor: 'pointer', textAlign: 'left' }}>
                      <span style={{ display: 'flex', flexShrink: 0, opacity: sel ? 1 : .8 }}>{it.icon}</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}</span>
                      {b > 0 && <span style={{ background: '#e2574c', color: '#fff', borderRadius: 9, fontSize: 11, fontWeight: 700, padding: '1px 6px', flexShrink: 0 }}>{b}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}
