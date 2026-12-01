export type LeaveType = 'yillik' | 'mazeret' | 'ucretsiz_mazeret' | 'odul' | 'rapor' | 'ucretsiz' | 'dogum' | 'babalik' | 'evlilik';
export type Status = 'bekliyor' | 'onaylandi' | 'reddedildi' | 'iptal';
export type Role = 'calisan' | 'yonetici' | 'ik';

export interface Employee {
  id: string; sicilNo: string; name: string; email: string; department: string; title: string;
  managerId: string; hireDate: string; carryover: number; role: Role; active: boolean;
  project?: string; task?: string; skill?: string; phone?: string; address?: string; password?: string;
  terminationDate?: string; lastCarryYear?: number;
}
export interface LeaveRequest {
  id: string; employeeId: string; type: LeaveType; start: string; end: string;
  halfDay: boolean; days: number; reason: string; status: Status;
  createdAt: string; decidedBy?: string; decidedAt?: string; decisionNote?: string;
  approverId?: string;
}

export const LEAVE_TYPES: Record<LeaveType, { label: string; color: string; deducts: boolean; note: string }> = {
  yillik: { label: 'Yıllık izin', color: '#5f6bb0', deducts: true, note: 'Bakiyeden düşülür' },
  mazeret: { label: 'Ücretli mazeret izni', color: '#8a6fae', deducts: false, note: 'Bakiyeden düşülmez, ücret ödenir' },
  ucretsiz_mazeret: { label: 'Ücretsiz mazeret izni', color: '#9f84b8', deducts: false, note: 'Bakiyeden düşülmez, ücret ödenmez' },
  odul: { label: 'Ödül izni', color: '#c08a56', deducts: false, note: 'Ödül bakiyesinden düşülür, yıllık izne yansımaz' },
  rapor: { label: 'Hastalık / rapor', color: '#c98a8e', deducts: false, note: 'Rapor belgesi gerekir' },
  ucretsiz: { label: 'Ücretsiz izin', color: '#8a8fa0', deducts: false, note: 'Ücret ödenmez' },
  dogum: { label: 'Doğum izni', color: '#c680a0', deducts: false, note: 'Yasal süre 16 hafta' },
  babalik: { label: 'Babalık izni', color: '#5f93c9', deducts: false, note: 'Yasal süre 5 gün' },
  evlilik: { label: 'Evlilik izni', color: '#c9a35f', deducts: false, note: 'Yasal süre 3 gün' },
};
export const STATUS: Record<Status, { label: string; color: string; bg: string }> = {
  bekliyor: { label: 'Onay bekliyor', color: '#8a6b3f', bg: '#f7efe0' },
  onaylandi: { label: 'Onaylandı', color: '#5f6bb0', bg: '#eceefa' },
  reddedildi: { label: 'Reddedildi', color: '#a4575c', bg: '#f6e9ea' },
  iptal: { label: 'İptal edildi', color: '#6b7076', bg: '#eeedea' },
};
export const ROLE_LABEL: Record<Role, string> = { calisan: 'Çalışan', yonetici: 'Yönetici', ik: 'İK yöneticisi' };

// Türkiye resmi tatilleri — varsayılan taban liste (half = arife, öğleden sonra tatil).
// Yönetici paneli > Resmi tatiller ekranından İK/admin tarafından düzenlenebilir; o andan sonra Settings.holidays esas alınır.
export const DEFAULT_HOLIDAYS: Holiday[] = [
  { date: '2026-01-01', name: 'Yılbaşı' },
  { date: '2026-03-19', name: 'Ramazan Bayramı arifesi', half: true },
  { date: '2026-03-20', name: 'Ramazan Bayramı 1. gün' },
  { date: '2026-03-21', name: 'Ramazan Bayramı 2. gün' },
  { date: '2026-03-22', name: 'Ramazan Bayramı 3. gün' },
  { date: '2026-04-23', name: 'Ulusal Egemenlik ve Çocuk Bayramı' },
  { date: '2026-05-01', name: 'Emek ve Dayanışma Günü' },
  { date: '2026-05-19', name: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı' },
  { date: '2026-05-26', name: 'Kurban Bayramı arifesi', half: true },
  { date: '2026-05-27', name: 'Kurban Bayramı 1. gün' },
  { date: '2026-05-28', name: 'Kurban Bayramı 2. gün' },
  { date: '2026-05-29', name: 'Kurban Bayramı 3. gün' },
  { date: '2026-05-30', name: 'Kurban Bayramı 4. gün' },
  { date: '2026-07-15', name: 'Demokrasi ve Millî Birlik Günü' },
  { date: '2026-08-30', name: 'Zafer Bayramı' },
  { date: '2026-10-28', name: 'Cumhuriyet Bayramı arifesi', half: true },
  { date: '2026-10-29', name: 'Cumhuriyet Bayramı' },
  { date: '2027-01-01', name: 'Yılbaşı' },
  { date: '2027-03-08', name: 'Ramazan Bayramı arifesi', half: true },
  { date: '2027-03-09', name: 'Ramazan Bayramı 1. gün' },
  { date: '2027-03-10', name: 'Ramazan Bayramı 2. gün' },
  { date: '2027-03-11', name: 'Ramazan Bayramı 3. gün' },
  { date: '2027-04-23', name: 'Ulusal Egemenlik ve Çocuk Bayramı' },
  { date: '2027-05-01', name: 'Emek ve Dayanışma Günü' },
  { date: '2027-05-15', name: 'Kurban Bayramı arifesi', half: true },
  { date: '2027-05-16', name: 'Kurban Bayramı 1. gün' },
  { date: '2027-05-17', name: 'Kurban Bayramı 2. gün' },
  { date: '2027-05-18', name: 'Kurban Bayramı 3. gün' },
  { date: '2027-05-19', name: 'Kurban Bayramı 4. gün / Gençlik ve Spor Bayramı' },
  { date: '2027-07-15', name: 'Demokrasi ve Millî Birlik Günü' },
  { date: '2027-08-30', name: 'Zafer Bayramı' },
  { date: '2027-10-28', name: 'Cumhuriyet Bayramı arifesi', half: true },
  { date: '2027-10-29', name: 'Cumhuriyet Bayramı' },
];
const HMAP = new Map(DEFAULT_HOLIDAYS.map((h) => [h.date, h]));
/** Aktif tatil listesi (ayarlar yüklenmişse Settings.holidays, değilse varsayılan taban liste). */
export const activeHolidays = (): Holiday[] => (SETTINGS.holidays?.length ? SETTINGS.holidays : DEFAULT_HOLIDAYS);
export const holidayOn = (iso: string) => (SETTINGS.holidays?.length ? SETTINGS.holidays.find((h) => h.date === iso) : HMAP.get(iso));

export const toISO = (d: Date) => {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};
export const parseISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const todayISO = () => toISO(new Date());
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const MONTH_NAMES = MONTHS;
export const fmtDate = (s: string) => { if (!s) return '-'; const d = parseISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const fmtDays = (n: number) => (Number.isFinite(n) ? (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',')) : '0');

/** İş günü sayısı: hafta sonu ve resmi tatiller düşülür, arifeler yarım gün sayılır */
export function workDays(start: string, end: string, halfDay: boolean): number {
  if (!start || !end || end < start) return 0;
  if (halfDay) {
    const d = parseISO(start); const wd = d.getDay();
    if (wd === 0 || wd === 6 || (holidayOn(start) && !holidayOn(start)?.half)) return 0;
    return 0.5;
  }
  let n = 0; const d = parseISO(start); const e = parseISO(end);
  while (d <= e) {
    const wd = d.getDay(); const iso = toISO(d); const h = holidayOn(iso);
    if (wd !== 0 && wd !== 6) { if (!h) n += 1; else if (h.half) n += 0.5; }
    d.setDate(d.getDate() + 1);
  }
  return n;
}

export function serviceYears(hireDate: string, at = new Date()): number {
  const h = parseISO(hireDate); let y = at.getFullYear() - h.getFullYear();
  if (at.getMonth() < h.getMonth() || (at.getMonth() === h.getMonth() && at.getDate() < h.getDate())) y -= 1;
  return Math.max(0, y);
}
// ---------- Yönetim ayarları ----------
export interface SeniorityTier { minYears: number; days: number; }
export interface ExtraRule { id: string; name: string; departments: string[]; extraDays: number; minYears: number; active: boolean; }
export interface BonusRule { id: string; name: string; departments: string[]; everyDays: number; bonusDays: number; countTypes: LeaveType[]; active: boolean; }
export interface ManagerPerm { employeeId: string; departments: string[]; ownTeam: boolean; leaveTypes: LeaveType[]; maxDays: number; }
export interface Settings { tiers: SeniorityTier[]; extraRules: ExtraRule[]; bonusRules: BonusRule[]; perms: ManagerPerm[]; adminEmails: string[]; carry: CarryRule; projects: string[]; skills: string[]; personnelEditorEmails: string[]; departments: string[]; titles: string[]; seasons: SeasonWindow[]; holidays: Holiday[]; holidayRestrictedDepartments: string[]; holidayRestrictedProjects: string[]; panelTabPerms: Record<string, string[]>; }
export interface Holiday { date: string; name: string; half?: boolean; }
export interface SeasonWindow { id: string; name: string; months: number[]; startDate: string; endDate: string; active: boolean; }
export interface CarryRule { mode: 'tumu' | 'sinirli' | 'yok'; maxDays: number; lastAppliedYear: number; }
export interface AuditEntry { id: string; at: string; by: string; action: string; detail: string; }

export type DocStatus = 'teslim_edildi' | 'alindi';
export interface LeaveDoc { id: string; employeeId: string; reqId?: string; note: string; status: DocStatus; createdAt: string; receivedBy?: string; receivedAt?: string; }

export type ChangeStatus = 'bekliyor' | 'onaylandi' | 'reddedildi';
export interface ChangeRequest { id: string; reqId: string; employeeId: string; newStart: string; newEnd: string; reason: string; status: ChangeStatus; createdAt: string; decidedBy?: string; decidedAt?: string; decisionNote?: string; }

export const DEFAULT_SETTINGS: Settings = {
  tiers: [{ minYears: 1, days: 14 }, { minYears: 5, days: 20 }, { minYears: 15, days: 26 }],
  extraRules: [{ id: 'x1', name: 'Saha ekibi ek izni', departments: ['Satış'], extraDays: 2, minYears: 0, active: true }],
  bonusRules: [{ id: 'b1', name: 'Yazılım ödül izni', departments: ['Yazılım'], everyDays: 10, bonusDays: 1, countTypes: ['yillik'], active: true }],
  perms: [],
  adminEmails: [],
  carry: { mode: 'sinirli', maxDays: 10, lastAppliedYear: 0 },
  projects: ['Ana Ürün', 'Dönüşüm Projesi'],
  skills: ['Liderlik', 'Proje Yönetimi', 'Müşteri İletişimi'],
  personnelEditorEmails: [],
  departments: ['Yazılım', 'Satış', 'Finans', 'Pazarlama', 'İnsan Kaynakları'],
  titles: ['Uzman', 'Kıdemli Uzman', 'Müdür', 'Direktör'],
  seasons: [
    { id: 's1', name: '1. Dönem (Kış İzni)', months: [1, 2, 3, 4], startDate: '', endDate: '', active: false },
    { id: 's2', name: '2. Dönem (Yaz İzni)', months: [5, 6, 7, 8, 9], startDate: '', endDate: '', active: false },
    { id: 's3', name: '3. Dönem (Kış İzni)', months: [10, 11, 12], startDate: '', endDate: '', active: false },
  ],
  holidays: DEFAULT_HOLIDAYS,
  holidayRestrictedDepartments: [],
  holidayRestrictedProjects: [],
  panelTabPerms: {},
};
let SETTINGS: Settings = DEFAULT_SETTINGS;
export const setSettings = (s: Settings) => { SETTINGS = s; };
export const getSettings = () => SETTINGS;

/** Kıdem kademelerine göre (varsayılan 4857 sayılı İş Kanunu md. 53) */
export function baseEntitlement(hireDate: string, tiers = SETTINGS.tiers): number {
  const y = serviceYears(hireDate);
  const t = [...tiers].sort((a, b) => b.minYears - a.minYears).find((x) => y >= x.minYears);
  return t ? t.days : 0;
}
export function extraFor(emp: Employee): { rule: ExtraRule; days: number }[] {
  const y = serviceYears(emp.hireDate);
  return SETTINGS.extraRules.filter((r) => r.active && r.departments.includes(emp.department) && y >= r.minYears).map((rule) => ({ rule, days: rule.extraDays }));
}
export function entitlement(hireDate: string, emp?: Employee): number {
  const base = baseEntitlement(hireDate);
  if (!emp || base === 0) return base;
  return base + extraFor(emp).reduce((a, x) => a + x.days, 0);
}

export interface Balance { base: number; extra: number; entitled: number; carryover: number; used: number; pending: number; remaining: number; bonusEarned: number; bonusUsed: number; bonusPending: number; bonusRemaining: number; }
export function balanceFor(emp: Employee, reqs: LeaveRequest[], year = new Date().getFullYear()): Balance {
  const inYear = reqs.filter((r) => r.employeeId === emp.id && r.start.startsWith(String(year)));
  const mine = inYear.filter((r) => r.type === 'yillik');
  const used = mine.filter((r) => r.status === 'onaylandi').reduce((a, r) => a + r.days, 0);
  const pending = mine.filter((r) => r.status === 'bekliyor').reduce((a, r) => a + r.days, 0);
  const base = baseEntitlement(emp.hireDate);
  const extra = base > 0 ? extraFor(emp).reduce((a, x) => a + x.days, 0) : 0;
  const entitled = base + extra;
  let bonusEarned = 0;
  SETTINGS.bonusRules.filter((b) => b.active && b.everyDays > 0 && b.departments.includes(emp.department)).forEach((b) => {
    const counted = inYear.filter((r) => r.status === 'onaylandi' && b.countTypes.includes(r.type)).reduce((a, r) => a + r.days, 0);
    bonusEarned += Math.floor(counted / b.everyDays) * b.bonusDays;
  });
  const bon = inYear.filter((r) => r.type === 'odul');
  const bonusUsed = bon.filter((r) => r.status === 'onaylandi').reduce((a, r) => a + r.days, 0);
  const bonusPending = bon.filter((r) => r.status === 'bekliyor').reduce((a, r) => a + r.days, 0);
  return { base, extra, entitled, carryover: emp.carryover, used, pending, remaining: entitled + emp.carryover - used, bonusEarned, bonusUsed, bonusPending, bonusRemaining: bonusEarned - bonusUsed };
}

/**
 * Yıl dönümünde otomatik hakediş birikimi: her takvim yılı kapandığında (yeni yıla girildiğinde),
 * o yılın kullanılmayan bakiyesi (devir kuralına göre tam/sınırlı/yok) personelin mevcut devrine EKLENİR,
 * böylece toplam kalan izin kümülatif olarak büyür. Elle "Yıl sonu devri" uygulanmışsa o yıl tekrar işlenmez.
 * Uygulanan personel listesini (değişenleri) ve işlenmiş ayarı döndürür; hiçbir değişiklik yoksa emps aynen döner.
 */
export function applyAutoCarryover(emps: Employee[], reqs: LeaveRequest[], settings: Settings): { changed: Employee[]; newLastAppliedYear: number } | null {
  const rule = settings.carry;
  if (!rule || rule.mode === 'yok') return null;
  const nowYear = new Date().getFullYear();
  const lastYear = nowYear - 1; // en son kapanmış takvim yılı
  if (lastYear <= (rule.lastAppliedYear ?? 0)) return null; // o yıl için zaten işlenmiş
  const carryOf = (rem: number) => { const r = Math.max(0, rem); return rule.mode === 'tumu' ? r : Math.min(r, rule.maxDays); };
  const changed: Employee[] = [];
  emps.filter((e) => e.active).forEach((e) => {
    const b = balanceFor(e, reqs, lastYear);
    const next = carryOf(b.remaining);
    if (next !== e.carryover) changed.push({ ...e, carryover: next, lastCarryYear: lastYear });
  });
  return { changed, newLastAppliedYear: lastYear };
}

/**
 * Yönetici panelindeki tüm sekmelerin TEK kaynağı: ID + çeviri anahtarı. Panelde yeni bir sekme eklenince
 * buraya bir satır eklemek, hem sekme listesini hem Erişim ekranındaki "sekme bazlı yetki" seçicisini
 * otomatik günceller — başka bir yerde elle liste tutmaya gerek yoktur. 'erisim' (Erişim) hariç tutulur:
 * bu sekme her zaman tüm yöneticilere açıktır (aksi halde kimse kendi yetkisini değiştiremez).
 */
export const PANEL_TABS: { id: string; labelKey: string }[] = [
  { id: 'kidem', labelKey: 'tab_seniority' },
  { id: 'ekstra', labelKey: 'tab_extra' },
  { id: 'odul', labelKey: 'tab_bonus' },
  { id: 'yetki', labelKey: 'tab_perms' },
  { id: 'devir', labelKey: 'tab_carry' },
  { id: 'donem', labelKey: 'tab_seasons' },
  { id: 'tatilkisit', labelKey: 'tab_holiday_restriction' },
  { id: 'listeler', labelKey: 'tab_lists' },
  { id: 'aktar', labelKey: 'tab_import' },
  { id: 'gecmis', labelKey: 'tab_history' },
  { id: 'onizleme', labelKey: 'tab_preview' },
];

/** Bu yönetici, verilen panel sekmesine erişebilir mi? Erişim sekmesi her zaman açıktır (isAdmin zaten gerekli).
 * Bu yönetici için panelTabPerms'te bir kayıt yoksa (tanımsız), geriye dönük uyumluluk için TÜM sekmeler açıktır. */
export function canAccessPanelTab(tabId: string, userEmail: string, settings = SETTINGS): boolean {
  if (tabId === 'erisim') return true;
  const perms = settings.panelTabPerms ?? {};
  const email = userEmail.toLowerCase();
  if (!(email in perms)) return true; // tanımsız yönetici: tüm sekmeler açık (varsayılan davranış)
  return perms[email].includes(tabId);
}

/** Personel kaydı ekleme/düzenleme yetkisi: İK, genel yöneticiler (isAdmin) veya ayrıca yetkilendirilmiş e-postalar */
export function canEditPersonnel(me: Employee, isAdmin: boolean, userEmail: string): boolean {
  if (me.role === 'ik' || isAdmin) return true;
  const list = (SETTINGS.personnelEditorEmails ?? []).map((x) => x.toLowerCase());
  return !!userEmail && list.includes(userEmail.toLowerCase());
}

/** Bu personel, resmi tatillerde izin talebi kısıtına tabi mi? (departmanı veya projesi seçiliyse) */
export function isHolidayRestricted(emp: Employee, settings = SETTINGS): boolean {
  const depts = settings.holidayRestrictedDepartments ?? [];
  const projects = settings.holidayRestrictedProjects ?? [];
  if (depts.length === 0 && projects.length === 0) return false;
  return depts.includes(emp.department) || (!!emp.project && projects.includes(emp.project));
}

/** Verilen tarih aralığında (start..end) rastlanan ilk resmi tatili döndürür (varsa). Yarım günlük arifeler de dahildir. */
export function firstHolidayInRange(start: string, end: string): Holiday | undefined {
  if (!start || !end || end < start) return undefined;
  const d = parseISO(start); const e = parseISO(end);
  while (d <= e) {
    const h = holidayOn(toISO(d));
    if (h) return h;
    d.setDate(d.getDate() + 1);
  }
  return undefined;
}

/** Bu kişi (yönetici/İK) hedef personeli kapsamında görür mü? (tür/gün sınırı olmadan) */
export function inScope(me: Employee, target: Employee): boolean {
  if (target.id === me.id) return false;
  if (me.role === 'ik') return true;
  if (me.role !== 'yonetici') return false;
  const p = SETTINGS.perms.find((x) => x.employeeId === me.id);
  if (!p) return target.managerId === me.id;
  return (p.ownTeam && target.managerId === me.id) || p.departments.includes(target.department);
}

/** Bu kişi bu talebi onaylayabilir mi? Talepte özel bir onaylayıcı seçilmişse SADECE o kişi (veya İK) onaylayabilir. */
export function canApprove(me: Employee, r: LeaveRequest, target?: Employee): boolean {
  if (!target || r.employeeId === me.id) return false;
  if (r.approverId) return me.id === r.approverId || me.role === 'ik';
  if (me.role === 'ik') return true;
  if (me.role !== 'yonetici') return false;
  const p = SETTINGS.perms.find((x) => x.employeeId === me.id);
  if (!p) return target.managerId === me.id; // tanımsızsa: kendi ekibi, tüm türler
  const inScope = (p.ownTeam && target.managerId === me.id) || p.departments.includes(target.department);
  return inScope && p.leaveTypes.includes(r.type) && (p.maxDays <= 0 || r.days <= p.maxDays);
}

/** Verilen tarih, aktif bir yıllık izin dönemi penceresine düşüyor mu? */
export function seasonFor(iso: string, seasons = SETTINGS.seasons): SeasonWindow | undefined {
  const month = Number(iso.slice(5, 7));
  return seasons.find((sw) => sw.active && sw.months.includes(month) && (!sw.startDate || iso >= sw.startDate) && (!sw.endDate || iso <= sw.endDate));
}
export function activeSeasons(seasons = SETTINGS.seasons): SeasonWindow[] { return seasons.filter((s) => s.active); }

/** Basit, senkron bir string hash'i (FNV-1a benzeri). Şifreleri düz metin olarak SAKLAMAMAK için kullanılır;
 * kriptografik anlamda güçlü değildir ama ortak depoyu açıp bakan birinin şifreyi doğrudan okumasını engeller.
 * ÖNEMLİ: Bu uygulama istemci tarafında çalışır ve verisi ortak bir depoda (Page Storage) durur; bu nedenle
 * hiçbir hash yöntemi "sunucu tarafı yetkilendirme" sağlamaz — gerçek kurumsal kimlik doğrulaması için bu alan
 * bir SSO/kimlik sağlayıcısına bağlanmalıdır. */
export function hashPassword(raw: string): string {
  let h1 = 0xdeadbeef ^ raw.length; let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = (Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)) >>> 0;
  h2 = (Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)) >>> 0;
  return 'h1$' + h1.toString(36) + h2.toString(36);
}
/** Bir değerin zaten hash'lenmiş olup olmadığını (eski düz-metin kayıtlarla göç uyumluluğu için) kontrol eder. */
export const isHashed = (v: string) => v.startsWith('h1$');

/** Parola kontrolü: hash'lenmiş kayıtları hash karşılaştırır; eski düz-metin kayıtları (göç öncesi) ile de uyumludur. */
export function checkPassword(emp: Employee, password: string): boolean {
  if (!emp.password) return false;
  if (isHashed(emp.password)) return emp.password === hashPassword(password);
  return emp.password === password; // eski düz-metin kayıt; ilk girişte otomatik hash'lenir (bkz. Login.tsx)
}

export const overlaps = (a1: string, a2: string, b1: string, b2: string) => a1 <= b2 && b1 <= a2;
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
