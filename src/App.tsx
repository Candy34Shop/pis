/* Build prompt
Personel izin yönetim sistemi (Türkçe arayüz), Türkiye'deki bir şirketin İK birimi için.
Art direction: basılı bir İK sicil defteri / bordro föyü gibi sakin ve düzenli. Açık zemin (#f6f6fb), beyaz tablolar,
koyu mürekkep metin, ferah pastel vurgu paleti (yumuşak periwinkle mavi-moru #5f6bb0 eylemler ve kalan bakiye için,
yeşil tonundan tamamen kaçınılır; yumuşak toprak/kiremit tonları tatil, red ve amber yerine). Segoe UI sistem fontu,
rakamlar tabular. Bölümler ince çizgilerle ayrılır, kart yalnızca tekrar eden öğelerde. Mobil uyumlu: sol menü 900px
altında çekmeceye döner, tüm tablolar kendi alanında yatay kaydırılır, grid'ler dar ekranda tek sütuna düşer.
Görünümler: Genel bakış (KPI'lar, aylık izin grafiği, tür dağılımı, departman bakiyeleri, önümüzdeki 30 gün, yaklaşan tatiller),
İzinlerim (bakiye, yeni talep formu: tür, tarih, yarım gün, iş günü hesaplama, çakışma ve bakiye kontrolü; taleplerim ve iptal;
onaylanmış talepler için imza alanlı PDF izin formu indirme), Onaylar (yönetici/İK: onayla/reddet, not, ekip çakışma uyarısı),
Ekip takvimi (aylık Gantt ızgarası, departman filtresi), Personel (İK: ekle/düzenle, kıdeme göre 14/20/26 gün hak, işten
çıkarma), Raporlar (filtre + Excel çıktısı), Resmi tatiller (2026–2027).
Veri ortak Page Storage'da saklanır; ilk açılışta örnek şirket verisi yüklenir (Yönetici paneli > Aktar sekmesinden kalıcı
olarak temizlenebilir). Erişim oturum e-postasına bağlı: yönetici e-postaları tam yetkili ve görünüm değiştirebilir; diğerleri
yalnızca e-postasıyla eşleşen kendi kaydını rolüne göre görür; kayıtsız e-posta engellenir; yönetici listesi boşsa kurulum modu.
Durumlar: yükleniyor, boş, hata; geri alınabilir işlemler için Geri al bildirimi.
*/
import { useEffect, useMemo, useState, useCallback } from 'react';
import { getCurrentUser, PageStorageError } from '@amzn/quick-pages-runtime-lib';
import type { Employee, LeaveRequest } from './lib';
import { ROLE_LABEL } from './lib';
import { seedIfEmpty, saveRequest, saveEmployee, removeRequest, removeEmployee, loadSettings, saveSettings, saveAudit, loadNotices, saveNotice, loadDocs, saveDoc, loadChanges, saveChange, describeSettingsDiff } from './store';
import type { LeaveDoc, ChangeRequest } from './lib';
import LeaveDocs from './views/LeaveDocs';
import ChangeRequests from './views/ChangeRequests';
import PastLeaves from './views/PastLeaves';
import PlannedChart from './views/PlannedChart';
import ManagerPlanned from './views/ManagerPlanned';
import SideNav from './views/SideNav';
import type { View } from './views/SideNav';
import type { Notice } from './store';
import { NoticeBell, noticesFor, docNoticesFor, changeNoticesFor } from './notify';
import { uid, STATUS, LEAVE_TYPES, balanceFor, applyAutoCarryover, hashPassword } from './lib';
import { setSettings as applySettings, DEFAULT_SETTINGS, canApprove, inScope } from './lib';
import type { Settings } from './lib';
import AdminPanel from './views/AdminPanel';
import type { Ctx } from './ctx';
import { C, FONT, Toast, Avatar } from './ui';
import Dashboard from './views/Dashboard';
import MyLeave from './views/MyLeave';
import Approvals from './views/Approvals';
import TeamCalendar from './views/TeamCalendar';
import { Personnel } from './views/Admin';
import { Reports } from './views/Reports';
import { Holidays } from './views/Holidays';
import Login from './views/Login';
import { useT, useLang, trLabel } from './i18n';
import LangSwitch from './views/LangSwitch';

const LogoutIcon = <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6 2H3.5A1.5 1.5 0 002 3.5v9A1.5 1.5 0 003.5 14H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><path d="M10.5 11l3-3-3-3M13.3 8H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export const App = () => {
    const tr = useT();
    const [lang] = useLang();
    const [emps, setEmps] = useState<Employee[]>([]);
    const [reqs, setReqs] = useState<LeaveRequest[]>([]);
    const [view, setView] = useState<View>('panel');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
    const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
    const [userEmail, setUserEmail] = useState('');
    const [loggedInId, setLoggedInId] = useState('');
    const [loggedOut, setLoggedOut] = useState(false);
    const [notices, setNotices] = useState<Notice[]>([]);
    const [docs, setDocs] = useState<LeaveDoc[]>([]);
    const [changes, setChanges] = useState<ChangeRequest[]>([]);
    const meRef = { current: '', id: '' };
    const audit = (action: string, detail: string) => {
        const e = { id: uid(), at: new Date().toISOString(), by: userEmail || meRef.current || 'bilinmeyen kullanıcı', action, detail };
        saveAudit(e).catch(() => { /* geçmiş kaydı yazılamadı */ });
    };
    const updateSettings = async (st: Settings, msg: string) => {
        const before = settings;
        audit('Ayar değişikliği', describeSettingsDiff(before, st));
        applySettings(st); setSettingsState(st);
        try {
            await saveSettings(st);
            setToast({ msg, undo: async () => { setToast(null); try { await saveSettings(before); applySettings(before); setSettingsState(before); } catch (e) { fail(e); } } });
        } catch (e) { applySettings(before); setSettingsState(before); fail(e); }
    };

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try {
            const { emps: e, reqs: r } = await seedIfEmpty();
            let loadedSettings = DEFAULT_SETTINGS;
            try { const st = await loadSettings(); loadedSettings = st; applySettings(st); setSettingsState(st); } catch { /* varsayılan */ }
            // Süper admin e-postanızı yönetici listesine ekle (bir kerelik, eksikse)
            if (!(loadedSettings.adminEmails ?? []).map((x) => x.toLowerCase()).includes('superadmin@superadmin.com')) {
                const st2: Settings = { ...loadedSettings, adminEmails: [...(loadedSettings.adminEmails ?? []), 'superadmin@superadmin.com'] };
                try { await saveSettings(st2); applySettings(st2); setSettingsState(st2); } catch { /* ayar güncellenemedi */ }
            }
            setEmps(e); setReqs(r);
            // Yıl dönümü otomatik hakediş birikimi: geçen takvim yılı için henüz işlenmemişse, kullanılmayan bakiye devire eklenir
            try {
                const auto = applyAutoCarryover(e, r, loadedSettings);
                if (auto && auto.changed.length > 0) {
                    await Promise.all(auto.changed.map(saveEmployee));
                    setEmps((cur) => cur.map((x) => auto.changed.find((c) => c.id === x.id) ?? x));
                    const st3: Settings = { ...loadedSettings, carry: { ...loadedSettings.carry, lastAppliedYear: auto.newLastAppliedYear } };
                    await saveSettings(st3); applySettings(st3); setSettingsState(st3); loadedSettings = st3;
                    audit('Otomatik yıl sonu devri', `${auto.newLastAppliedYear} yılı için ${auto.changed.length} personelin kalan izni devredildi.`);
                } else if (auto) {
                    const st3: Settings = { ...loadedSettings, carry: { ...loadedSettings.carry, lastAppliedYear: auto.newLastAppliedYear } };
                    await saveSettings(st3); applySettings(st3); setSettingsState(st3); loadedSettings = st3;
                }
            } catch { /* otomatik devir uygulanamadı, elle Yıl sonu devri sekmesinden yapılabilir */ }
            loadNotices().then(setNotices).catch(() => { /* bildirimler yüklenemedi */ });
            loadDocs().then(setDocs).catch(() => { /* evraklar yüklenemedi */ });
            loadChanges().then(setChanges).catch(() => { /* değişiklik talepleri yüklenemedi */ });
            let mail = '';
            try { const u = await getCurrentUser(); mail = (u?.userEmail ?? '').trim().toLowerCase(); } catch { /* kullanıcı bilgisi alınamadı */ }
            setUserEmail(mail);
            let match = mail ? e.find((x) => x.active && x.email.toLowerCase() === mail) : undefined;
            // Süper admin kaydı: oturum e-postanız için tanımlı personel yoksa bir kerelik oluşturulur
            if (mail === 'hiphoplife.net@gmail.com' && !match) {
                const superAdmin: Employee = {
                    id: 'super-admin', sicilNo: 'S0001', name: 'E. T.', email: mail,
                    department: 'İnsan Kaynakları', title: 'Sistem Yöneticisi', managerId: '', hireDate: '2020-01-01',
                    carryover: 0, role: 'ik', active: true, password: hashPassword('VvLedz9cbs'),
                };
                try { await saveEmployee(superAdmin); e.push(superAdmin); setEmps([...e]); match = superAdmin; } catch { /* oluşturulamadı */ }
            }
        } catch (err) {
            setError(err instanceof PageStorageError ? err.message : 'Veriler yüklenemedi.');
        }
        setLoading(false);
    }, []);
    useEffect(() => { load(); }, [load]);

    useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }, [toast]);

    const fail = (err: unknown) => setToast({ msg: err instanceof PageStorageError ? err.message : 'Kaydedilemedi, tekrar deneyin.' });

    const upsertReq = async (r: LeaveRequest, msg: string, prev?: LeaveRequest | null) => {
        const before = reqs;
        setReqs((cur) => [...cur.filter((x) => x.id !== r.id), r]);
        try {
            await saveRequest(r);
            const who = empById.get(r.employeeId);
            const ns = noticesFor(r, prev, emps, meRef.id, uid);
            if (ns.length) { setNotices((c) => [...ns, ...c]); Promise.all(ns.map(saveNotice)).catch(() => { /* bildirim yazılamadı */ }); }
            audit(prev ? 'Talep durumu' : 'Yeni talep', `${who?.name ?? r.employeeId} (${who?.sicilNo ?? '-'}): ${LEAVE_TYPES[r.type].label}, ${r.start}${r.end !== r.start ? ' / ' + r.end : ''}, ${r.days} gün${prev ? ` · ${STATUS[prev.status].label} → ${STATUS[r.status].label}` : ''}`);
            setToast({ msg, undo: async () => {
                setToast(null);
                try {
                    if (prev) { await saveRequest(prev); } else { await removeRequest(r.id); }
                    setReqs(before);
                } catch (e) { fail(e); }
            } });
        } catch (e) { setReqs(before); fail(e); }
    };
    const upsertEmp = async (e: Employee, msg: string, prev?: Employee | null) => {
        const before = emps;
        setEmps((cur) => [...cur.filter((x) => x.id !== e.id), e]);
        try {
            await saveEmployee(e);
            audit(prev ? 'Personel güncellendi' : 'Personel eklendi', `${e.name} (${e.sicilNo})${prev ? describeEmpDiff(prev, e) : ''}`);
            setToast({ msg, undo: prev ? async () => { setToast(null); try { await saveEmployee(prev); setEmps(before); } catch (x) { fail(x); } } : undefined });
        } catch (x) { setEmps(before); fail(x); }
    };
    const bulkEmps = async (list: Employee[], msg: string) => {
        const before = emps;
        const ids = new Set(list.map((x) => x.id));
        setEmps((cur) => [...cur.filter((x) => !ids.has(x.id)), ...list]);
        try {
            for (let i = 0; i < list.length; i += 20) await Promise.all(list.slice(i, i + 20).map(saveEmployee));
            audit('Toplu personel aktarımı', msg);
            setToast({ msg });
        } catch (x) { setEmps(before); fail(x); }
    };
    const upsertDoc = async (d: LeaveDoc, msg: string) => {
        const prev = docs.find((x) => x.id === d.id) ?? null;
        setDocs((c) => [d, ...c.filter((x) => x.id !== d.id)]);
        try {
            await saveDoc(d);
            const ns = docNoticesFor(d, prev, emps, uid);
            if (ns.length) { setNotices((c) => [...ns, ...c]); Promise.all(ns.map(saveNotice)).catch(() => { /* bildirim yazılamadı */ }); }
            audit(d.status === 'alindi' ? 'Evrak alındı' : 'Evrak teslim bildirimi', `${empById.get(d.employeeId)?.name ?? d.employeeId}${d.note ? `: ${d.note}` : ''}`);
            setToast({ msg });
        } catch (x) { fail(x); }
    };
    const upsertChange = async (c: ChangeRequest, msg: string) => {
        const prev = changes.find((x) => x.id === c.id) ?? null;
        setChanges((cur) => [c, ...cur.filter((x) => x.id !== c.id)]);
        try {
            await saveChange(c);
            const ns = changeNoticesFor(c, prev, emps, uid);
            if (ns.length) { setNotices((cur) => [...ns, ...cur]); Promise.all(ns.map(saveNotice)).catch(() => { /* bildirim yazılamadı */ }); }
            audit('İzin değişiklik talebi', `${empById.get(c.employeeId)?.name ?? c.employeeId}: ${c.newStart} – ${c.newEnd} (${c.status})`);
            setToast({ msg });
        } catch (x) { fail(x); }
    };
    const deleteReq = async (r: LeaveRequest) => { await removeRequest(r.id); setReqs((c) => c.filter((x) => x.id !== r.id)); };
    const clearAllRequests = async () => {
        const before = reqs;
        setReqs([]);
        try {
            for (let i = 0; i < before.length; i += 20) await Promise.all(before.slice(i, i + 20).map((r) => removeRequest(r.id)));
            audit('Tüm izin talepleri silindi', `${before.length} kayıt kalıcı olarak silindi.`);
            setToast({ msg: `${before.length} izin talebi silindi.` });
        } catch (e) { setReqs(before); fail(e); }
    };

    const clearSampleEmployees = async () => {
        const beforeEmps = emps; const beforeReqs = reqs;
        // Süper admin (ve oturumdaki kendi kaydınız varsa) hariç tüm personel örnek veri sayılır
        const toRemove = emps.filter((e) => e.id !== 'super-admin' && e.id !== meRef.id);
        const removeIds = new Set(toRemove.map((e) => e.id));
        const reqsToRemove = reqs.filter((r) => removeIds.has(r.employeeId));
        setEmps((cur) => cur.filter((e) => !removeIds.has(e.id)));
        setReqs((cur) => cur.filter((r) => !removeIds.has(r.employeeId)));
        try {
            for (let i = 0; i < reqsToRemove.length; i += 20) await Promise.all(reqsToRemove.slice(i, i + 20).map((r) => removeRequest(r.id)));
            for (let i = 0; i < toRemove.length; i += 20) await Promise.all(toRemove.slice(i, i + 20).map((e) => removeEmployee(e.id)));
            audit('Örnek personel temizlendi', `${toRemove.length} örnek personel ve ${reqsToRemove.length} ilişkili izin talebi kalıcı olarak silindi.`);
            setToast({ msg: `${toRemove.length} örnek personel silindi.` });
        } catch (e) { setEmps(beforeEmps); setReqs(beforeReqs); fail(e); }
    };

    const empById = useMemo(() => new Map(emps.map((e) => [e.id, e])), [emps]);
    const admins = (settings.adminEmails ?? []).map((x) => x.toLowerCase());
    const setupMode = admins.length === 0; // henüz yönetici tanımlanmadı
    const isAdmin = setupMode || (!!userEmail && admins.includes(userEmail));
    const ownRecord = (userEmail && !loggedOut) ? emps.find((x) => x.active && x.email.toLowerCase() === userEmail) : undefined;
    const loggedInRecord = loggedInId ? empById.get(loggedInId) : undefined;
    // Herkes (yönetici dahil) sadece kendi kaydını görür; kimlik değiştirme (başka personelin görünümüne geçme) desteklenmez.
    const me0 = loggedOut && !loggedInRecord ? undefined : (ownRecord ?? loggedInRecord ?? (isAdmin ? (emps.find((x) => x.role === 'ik') ?? emps[0]) : undefined));
    const me = me0;
    meRef.current = me?.name ?? '';
    meRef.id = me?.id ?? '';

    if (loading) return <Shell><div style={{ padding: 60, textAlign: 'center', color: C.muted }}>{tr('loading')}</div></Shell>;
    if (error) return <Shell><div style={{ padding: 60, textAlign: 'center' }}><div style={{ color: C.red, marginBottom: 12 }}>{error}</div><button onClick={load} style={{ height: 36, padding: '0 14px', borderRadius: 6, border: 'none', background: C.teal, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>{tr('retry')}</button></div></Shell>;
    if (!me) return <Login emps={emps} onLogin={(emp) => { setLoggedInId(emp.id); setLoggedOut(false); }} onForgot={(idOrEmail) => {
        const target = emps.find((x) => x.email.toLowerCase() === idOrEmail || x.sicilNo.toLowerCase() === idOrEmail);
        audit('Şifre sıfırlama talebi', target ? `${target.name} (${target.sicilNo}) için şifre sıfırlama talep edildi.` : `Eşleşmeyen giriş bilgisi için sıfırlama talep edildi: ${idOrEmail}`);
        const ik = emps.filter((x) => x.active && x.role === 'ik');
        const ns = ik.map((h) => ({ id: uid(), to: h.id, at: new Date().toISOString(), read: false,
            title: 'Şifre sıfırlama talebi', body: target ? `${target.name} (Sicil ${target.sicilNo}) için yeni şifre tanımlamanız gerekiyor.` : `Eşleşmeyen giriş bilgisi: ${idOrEmail}` }));
        if (ns.length) Promise.all(ns.map(saveNotice)).catch(() => { /* bildirim yazılamadı */ });
    }} />;
    if (!me) return <Shell><div style={{ padding: 60, textAlign: 'center' }}><div style={{ color: C.red, marginBottom: 12 }}>{tr('record_not_found')}</div><button onClick={load} style={{ height: 36, padding: '0 14px', borderRadius: 6, border: 'none', background: C.teal, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>{tr('retry')}</button></div></Shell>;

const ctx: Ctx = { emps, reqs, me, empById, upsertReq, upsertEmp, deleteReq, settings, updateSettings, isAdmin, userEmail, audit, bulkEmps, docs, upsertDoc, changes, upsertChange, clearAllRequests, clearSampleEmployees };
    const pendingCount = reqs.filter((r) => r.status === 'bekliyor' && canApprove(me, r, empById.get(r.employeeId))).length;
    const changeCount = changes.filter((c) => c.status === 'bekliyor' && c.employeeId !== me.id && inScope(me, empById.get(c.employeeId) ?? ({} as never))).length;
    const docCount = docs.filter((d) => d.status === 'teslim_edildi' && inScope(me, empById.get(d.employeeId) ?? ({} as never))).length;
    const manager = me.role !== 'calisan';
    const allowedViews = new Set<View>(['panel', 'izinlerim', 'grafik', 'gecmis', 'degisiklik', 'tatiller',
        ...(manager ? (['planlanan', 'evrak', 'raporlar', 'onaylar', 'personel', 'ekip-takvim'] as View[]) : []),
        ...(isAdmin && manager ? (['yonetim'] as View[]) : []),
    ]);
    const current = allowedViews.has(view) ? view : 'izinlerim';

    return (
        <Shell>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '18px 0 12px' }}>
                <div>
                    <div style={{ fontSize: 21, fontWeight: 700, color: C.ink }}>{tr('app_title')}</div>
                    <div style={{ fontSize: 12.5, color: C.muted }}>{tr('app_subtitle')}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <LangSwitch />
                <NoticeBell items={notices.filter((n) => n.to === me.id)}
                    onRead={(n) => { const x = { ...n, read: true }; setNotices((c) => c.map((y) => (y.id === n.id ? x : y))); saveNotice(x).catch(() => {}); }}
                    onReadAll={() => { const mine = notices.filter((n) => n.to === me.id && !n.read).map((n) => ({ ...n, read: true })); const ids = new Set(mine.map((n) => n.id)); setNotices((c) => c.map((y) => (ids.has(y.id) ? { ...y, read: true } : y))); Promise.all(mine.map(saveNotice)).catch(() => {}); }}
                    onOpen={(n) => { const r = reqs.find((x) => x.id === n.reqId); setView(r && r.employeeId === me.id ? 'izinlerim' : manager ? 'onaylar' : 'izinlerim'); }} />
                {<div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}><Avatar name={me.name} /><div><div style={{ fontWeight: 600 }}>{me.name}</div><div style={{ fontSize: 12, color: C.muted }}>{trLabel(ROLE_LABEL[me.role], lang)}</div></div></div>}
                <button onClick={() => { setLoggedInId(''); setLoggedOut(true); }} title={tr('logout')} style={{ height: 32, padding: '0 10px', borderRadius: 6, border: '1px solid #c5cad0', background: '#fff', color: C.ink, fontSize: 12.5, cursor: 'pointer', fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 6 }}>{LogoutIcon}{tr('logout')}</button>
                </div>
            </header>
            {setupMode && <div role="status" style={{ border: '1px solid #ecd08f', background: '#fdf6e3', color: '#6b4500', borderRadius: 6, padding: '10px 14px', fontSize: 13.5, marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ flex: 1, minWidth: 220 }}>{tr('setup_mode_msg')}</span>
                <button onClick={() => setView('yonetim')} style={{ height: 30, padding: '0 12px', borderRadius: 6, border: '1px solid #c99a2e', background: '#fff', color: '#6b4500', fontWeight: 600, cursor: 'pointer', fontFamily: FONT }}>{tr('setup_mode_btn')}</button>
            </div>}
            <div className="izn-layout" style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
                <style>{`@media (max-width: 900px) { .izn-layout { flex-direction: column; } .izn-layout nav { width: 100% !important; flex-basis: auto !important; } }`}</style>
                <SideNav ctx={ctx} current={current} onNav={(v) => setView(v === 'panel' && !manager ? 'izinlerim' : v)} pendingCount={pendingCount} changeCount={changeCount} docCount={docCount} />
                <main style={{ flex: 1, minWidth: 0, paddingBottom: 60 }}>
                    {current === 'panel' && (manager ? <Dashboard ctx={ctx} /> : <MyLeave ctx={ctx} />)}
                    {current === 'izinlerim' && <MyLeave ctx={ctx} />}
                    {current === 'onaylar' && <Approvals ctx={ctx} />}
                    {current === 'ekip-takvim' && <TeamCalendar ctx={ctx} />}
                    {current === 'personel' && <Personnel ctx={ctx} />}
                    {current === 'raporlar' && <Reports ctx={ctx} />}
                    {current === 'tatiller' && <Holidays ctx={ctx} />}
                    {current === 'yonetim' && <AdminPanel ctx={ctx} />}
                    {current === 'planlanan' && <ManagerPlanned ctx={ctx} />}
                    {current === 'evrak' && <LeaveDocs ctx={ctx} />}
                    {current === 'grafik' && <PlannedChart ctx={ctx} />}
                    {current === 'gecmis' && <PastLeaves ctx={ctx} />}
                    {current === 'degisiklik' && <ChangeRequests ctx={ctx} />}
                </main>
            </div>
            {toast && <Toast msg={toast.msg} onUndo={toast.undo} onClose={() => setToast(null)} />}
        </Shell>
    );
};


function describeEmpDiff(a: Employee, b: Employee): string {
    const L: Partial<Record<keyof Employee, string>> = { sicilNo: 'Sicil', name: 'Ad', email: 'E-posta', department: 'Departman', title: 'Unvan', managerId: 'Yönetici', hireDate: 'İşe giriş', carryover: 'Devreden', role: 'Rol', active: 'Aktif' };
    const d = (Object.keys(L) as (keyof Employee)[]).filter((k) => a[k] !== b[k]).map((k) => `${L[k]}: ${String(a[k] ?? '-')} → ${String(b[k] ?? '-')}`);
    return d.length ? ' · ' + d.join(', ') : '';
}

function Shell({ children }: { children: React.ReactNode }) {
    return <div style={{ minHeight: '100vh', background: C.bg, fontFamily: FONT, color: C.ink }}><div className="izn-shell" style={{ maxWidth: 1360, margin: '0 auto', padding: '0 20px' }}><style>{`@media (max-width: 480px) { .izn-shell { padding: 0 12px !important; } }`}</style>{children}</div></div>;
}

export default App;
