import { listSharedItems, putSharedItem, deleteSharedItem, getSharedItem } from '@amzn/quick-pages-runtime-lib';
import type { Employee, LeaveRequest, LeaveType, Status, Settings, AuditEntry, LeaveDoc, ChangeRequest } from './lib';
import { workDays, DEFAULT_SETTINGS, hashPassword, isHashed } from './lib';

const T_SET = 'izin-ayarlar';
export async function loadSettings(): Promise<Settings> {
  const r = await getSharedItem({ tableName: T_SET, key: 'main' });
  if (!r?.item?.value) return DEFAULT_SETTINGS;
  try { return { ...DEFAULT_SETTINGS, ...(JSON.parse(r.item.value) as Settings) }; } catch { return DEFAULT_SETTINGS; }
}
export interface Notice { id: string; to: string; at: string; title: string; body: string; read: boolean; reqId?: string; }
const T_NOT = 'izin-bildirim';
export async function loadNotices(): Promise<Notice[]> {
  const out: Notice[] = []; let nextToken: string | undefined;
  do {
    const res = await listSharedItems({ tableName: T_NOT, nextToken });
    for (const it of res?.items ?? []) { try { if (it?.value) out.push(JSON.parse(it.value) as Notice); } catch { /* atla */ } }
    nextToken = res?.nextToken;
  } while (nextToken && out.length < 2000);
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const saveNotice = (n: Notice) => putSharedItem({ tableName: T_NOT, key: n.id, value: JSON.stringify(n), tag: n.to });

const T_LOG = 'izin-gecmis';
export async function loadAudit(): Promise<AuditEntry[]> {
  const out: AuditEntry[] = []; let nextToken: string | undefined;
  do {
    const res = await listSharedItems({ tableName: T_LOG, nextToken, sortOrder: 'DESC' });
    for (const it of res?.items ?? []) { try { if (it?.value) out.push(JSON.parse(it.value) as AuditEntry); } catch { /* atla */ } }
    nextToken = res?.nextToken;
  } while (nextToken && out.length < 1000);
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const saveAudit = (e: AuditEntry) => putSharedItem({ tableName: T_LOG, key: `${e.at}_${e.id}`, value: JSON.stringify(e) });

const T_DOC = 'izin-evrak';
export async function loadDocs(): Promise<LeaveDoc[]> {
  const out: LeaveDoc[] = []; let nextToken: string | undefined;
  do {
    const res = await listSharedItems({ tableName: T_DOC, nextToken });
    for (const it of res?.items ?? []) { try { if (it?.value) out.push(JSON.parse(it.value) as LeaveDoc); } catch { /* atla */ } }
    nextToken = res?.nextToken;
  } while (nextToken);
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const saveDoc = (d: LeaveDoc) => putSharedItem({ tableName: T_DOC, key: d.id, value: JSON.stringify(d), tag: d.employeeId });

const T_CHG = 'izin-degisiklik';
export async function loadChanges(): Promise<ChangeRequest[]> {
  const out: ChangeRequest[] = []; let nextToken: string | undefined;
  do {
    const res = await listSharedItems({ tableName: T_CHG, nextToken });
    for (const it of res?.items ?? []) { try { if (it?.value) out.push(JSON.parse(it.value) as ChangeRequest); } catch { /* atla */ } }
    nextToken = res?.nextToken;
  } while (nextToken);
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const saveChange = (c: ChangeRequest) => putSharedItem({ tableName: T_CHG, key: c.id, value: JSON.stringify(c), tag: c.employeeId });
export const saveSettings = (s: Settings) => putSharedItem({ tableName: T_SET, key: 'main', value: JSON.stringify(s) });

/** İki ayar kümesi arasındaki farkı, değişiklik geçmişi için okunur bir özet olarak üretir. */
export function describeSettingsDiff(a: Settings, b: Settings): string {
  const parts: string[] = [];
  if (JSON.stringify(a.tiers) !== JSON.stringify(b.tiers)) parts.push('Kıdem kademeleri: ' + [...b.tiers].sort((x, y) => x.minYears - y.minYears).map((t) => `${t.minYears}+ yıl ${t.days} gün`).join(', '));
  const rules = <T extends { id: string; name: string }>(x: T[], y: T[], label: string) => {
    y.filter((r) => !x.some((o) => o.id === r.id)).forEach((r) => parts.push(`${label} eklendi: ${r.name}`));
    x.filter((r) => !y.some((o) => o.id === r.id)).forEach((r) => parts.push(`${label} silindi: ${r.name}`));
    y.forEach((r) => { const o = x.find((q) => q.id === r.id); if (o && JSON.stringify(o) !== JSON.stringify(r)) parts.push(`${label} değişti: ${r.name}`); });
  };
  rules(a.extraRules, b.extraRules, 'Ekstra izin kuralı');
  rules(a.bonusRules, b.bonusRules, 'Ödül kuralı');
  if (JSON.stringify(a.perms) !== JSON.stringify(b.perms)) parts.push('Yönetici yetkileri güncellendi');
  const ae = a.adminEmails ?? [], be = b.adminEmails ?? [];
  be.filter((m) => !ae.includes(m)).forEach((m) => parts.push(`Yönetici eklendi: ${m}`));
  ae.filter((m) => !be.includes(m)).forEach((m) => parts.push(`Yönetici kaldırıldı: ${m}`));
  if (a.carry?.mode !== b.carry?.mode || a.carry?.maxDays !== b.carry?.maxDays) parts.push(`Devir kuralı: ${b.carry.mode === 'tumu' ? 'tamamı devreder' : b.carry.mode === 'yok' ? 'devir yok' : `en fazla ${b.carry.maxDays} gün`}`);
  if (a.carry?.lastAppliedYear !== b.carry?.lastAppliedYear) parts.push(`${b.carry.lastAppliedYear} yıl sonu devri uygulandı`);
  return parts.join(' · ') || 'Değişiklik yok';
}

const T_EMP = 'izin-personel';
const T_REQ = 'izin-talepler';

async function listAll<T>(tableName: string): Promise<T[]> {
  const out: T[] = []; let nextToken: string | undefined;
  do {
    const res = await listSharedItems({ tableName, nextToken });
    for (const it of res?.items ?? []) {
      try { if (it?.value) out.push(JSON.parse(it.value) as T); } catch { /* bozuk kayıt atlanır */ }
    }
    nextToken = res?.nextToken;
  } while (nextToken);
  return out;
}

export const loadEmployees = () => listAll<Employee>(T_EMP);
export const loadRequests = () => listAll<LeaveRequest>(T_REQ);
export const saveEmployee = (e: Employee) => putSharedItem({ tableName: T_EMP, key: e.id, value: JSON.stringify(e) });
export const saveRequest = (r: LeaveRequest) => putSharedItem({ tableName: T_REQ, key: r.id, value: JSON.stringify(r), tag: r.employeeId });
export const removeEmployee = (id: string) => deleteSharedItem({ tableName: T_EMP, key: id });
export const removeRequest = (id: string) => deleteSharedItem({ tableName: T_REQ, key: id });

const E = (id: string, name: string, department: string, title: string, managerId: string, hireDate: string, carryover: number, role: Employee['role']): Employee => ({
  id, sicilNo: 'S' + String(1000 + Number(id.slice(1))), name, email: `${name.split(' ')[0].toLowerCase().replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/İ/g, 'i')}@sirket.com.tr`,
  department, title, managerId, hireDate, carryover, role, active: true, password: hashPassword('1234'),
});

export const SEED_EMPLOYEES: Employee[] = [
  E('e01', 'Zeynep Arslan', 'İnsan Kaynakları', 'İK Müdürü', '', '2012-03-05', 4, 'ik'),
  E('e02', 'Murat Kaya', 'Yazılım', 'Yazılım Müdürü', '', '2015-09-14', 6, 'yonetici'),
  E('e03', 'Elif Demir', 'Yazılım', 'Kıdemli Geliştirici', 'e02', '2019-02-11', 3, 'calisan'),
  E('e04', 'Can Yıldız', 'Yazılım', 'Geliştirici', 'e02', '2023-06-01', 0, 'calisan'),
  E('e05', 'Ayşe Çelik', 'Yazılım', 'Test Uzmanı', 'e02', '2021-10-18', 2, 'calisan'),
  E('e06', 'Burak Şahin', 'Satış', 'Satış Müdürü', '', '2009-01-12', 8, 'yonetici'),
  E('e07', 'Selin Aydın', 'Satış', 'Satış Temsilcisi', 'e06', '2022-04-04', 1, 'calisan'),
  E('e08', 'Emre Öztürk', 'Satış', 'Kurumsal Satış Uzmanı', 'e06', '2017-08-21', 5, 'calisan'),
  E('e09', 'Deniz Koç', 'Finans', 'Finans Müdürü', '', '2008-05-19', 10, 'yonetici'),
  E('e10', 'Hakan Polat', 'Finans', 'Muhasebe Uzmanı', 'e09', '2020-11-02', 2, 'calisan'),
  E('e11', 'Gizem Yurt', 'Pazarlama', 'Pazarlama Uzmanı', 'e06', '2025-02-17', 0, 'calisan'),
  E('e12', 'Oğuz Erdem', 'İnsan Kaynakları', 'İK Uzmanı', 'e01', '2018-07-09', 3, 'calisan'),
];

function R(id: string, employeeId: string, type: LeaveType, start: string, end: string, status: Status, reason: string, createdAt: string, halfDay = false, decidedBy?: string): LeaveRequest {
  return { id, employeeId, type, start, end, halfDay, days: workDays(start, end, halfDay), reason, status, createdAt, decidedBy, decidedAt: decidedBy ? createdAt : undefined };
}

export const SEED_REQUESTS: LeaveRequest[] = [
  R('r01', 'e03', 'yillik', '2026-02-09', '2026-02-13', 'onaylandi', 'Kayak tatili', '2026-01-20', false, 'e02'),
  R('r02', 'e04', 'rapor', '2026-03-02', '2026-03-04', 'onaylandi', 'Grip, rapor sisteme yüklendi', '2026-03-02', false, 'e02'),
  R('r03', 'e07', 'yillik', '2026-05-25', '2026-05-29', 'onaylandi', 'Bayram tatiline ek', '2026-04-28', false, 'e06'),
  R('r04', 'e08', 'yillik', '2026-07-06', '2026-07-17', 'onaylandi', 'Yaz tatili', '2026-05-30', false, 'e06'),
  R('r05', 'e05', 'yillik', '2026-08-03', '2026-08-14', 'onaylandi', 'Aile ziyareti', '2026-06-15', false, 'e02'),
  R('r06', 'e10', 'mazeret', '2026-09-11', '2026-09-11', 'onaylandi', 'Taşınma', '2026-09-08', false, 'e09'),
  R('r07', 'e12', 'evlilik', '2026-09-21', '2026-09-23', 'onaylandi', 'Evlilik', '2026-08-20', false, 'e01'),
  R('r08', 'e03', 'yillik', '2026-10-26', '2026-10-30', 'onaylandi', 'Cumhuriyet Bayramı köprüsü', '2026-09-29', false, 'e02'),
  R('r09', 'e02', 'yillik', '2026-11-16', '2026-11-20', 'onaylandi', 'Kişisel', '2026-10-20', false, 'e01'),
  R('r10', 'e07', 'yillik', '2026-11-23', '2026-11-27', 'onaylandi', 'Yurt dışı seyahat', '2026-10-30', false, 'e06'),
  R('r11', 'e04', 'yillik', '2026-11-26', '2026-11-26', 'onaylandi', 'Doktor randevusu', '2026-11-10', true, 'e02'),
  R('r12', 'e05', 'yillik', '2026-12-07', '2026-12-11', 'bekliyor', 'Yılsonu tatili', '2026-11-18'),
  R('r13', 'e10', 'yillik', '2026-12-28', '2026-12-31', 'bekliyor', 'Yılbaşı', '2026-11-19'),
  R('r14', 'e11', 'mazeret', '2026-12-02', '2026-12-02', 'bekliyor', 'Resmi işlem', '2026-11-20', true),
  R('r15', 'e08', 'yillik', '2026-12-21', '2026-12-25', 'bekliyor', 'Aile ziyareti', '2026-11-21'),
  R('r16', 'e03', 'ucretsiz', '2026-06-15', '2026-06-19', 'reddedildi', 'Kişisel proje', '2026-05-20', false, 'e02'),
  R('r17', 'e06', 'yillik', '2026-04-20', '2026-04-24', 'onaylandi', 'Bahar tatili', '2026-03-25', false, 'e01'),
  R('r18', 'e09', 'yillik', '2026-08-17', '2026-08-28', 'onaylandi', 'Yaz tatili', '2026-07-01', false, 'e01'),
  R('r19', 'e12', 'yillik', '2026-12-14', '2026-12-15', 'bekliyor', 'Kişisel', '2026-11-22'),
];

export async function seedIfEmpty(): Promise<{ emps: Employee[]; reqs: LeaveRequest[] }> {
  let emps = await loadEmployees();
  let reqs = await loadRequests();
  if (emps.length === 0) {
    await Promise.all(SEED_EMPLOYEES.map(saveEmployee));
    await Promise.all(SEED_REQUESTS.map(saveRequest));
    emps = SEED_EMPLOYEES; reqs = SEED_REQUESTS;
  }
  // eski kayıtlara sicil numarası ata
  emps = emps.map((e, i) => (e.sicilNo ? e : { ...e, sicilNo: 'S' + String(2000 + i) }));
  // eski kayıtlara varsayılan giriş şifresi ata (demo amaçlı; gerçek güvenlik değil)
  emps = emps.map((e) => (e.password ? e : { ...e, password: hashPassword('1234') }));
  // düz metin olarak kalmış eski şifreleri sessizce hash'le (geriye dönük göç)
  const toMigrate = emps.filter((e) => e.password && !isHashed(e.password));
  if (toMigrate.length) {
    emps = emps.map((e) => (e.password && !isHashed(e.password) ? { ...e, password: hashPassword(e.password) } : e));
    await Promise.all(toMigrate.map((e) => saveEmployee({ ...e, password: hashPassword(e.password as string) })));
  }
  return { emps, reqs };
}
