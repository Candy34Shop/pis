# 🏢 Personel İzin Yönetim Sistemi
### Employee Leave Management System

> **Türkçe** | [English](#english)

---

![Platform](https://img.shields.io/badge/Platform-AWS%20Quick-FF9900?style=flat-square&logo=amazon-aws&logoColor=white)
![Language](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react&logoColor=black)
![i18n](https://img.shields.io/badge/i18n-TR%20%7C%20EN-5f6bb0?style=flat-square)
![License](https://img.shields.io/badge/Lisans-Dahili%20Kullanım-lightgrey?style=flat-square)
![Status](https://img.shields.io/badge/Durum-Aktif-brightgreen?style=flat-square)

---

## Türkçe

### 📋 Genel Bakış

Personel İzin Yönetim Sistemi, şirketlerin çalışan izin süreçlerini uçtan uca yönetmesini sağlayan, **Türk İş Kanunu'na (4857 sayılı Kanun)** uyumlu, tam özellikli bir web uygulamasıdır. AWS Quick üzerinde çalışan TypeScript/React tabanlı bu uygulama; izin talebi, onay akışı, raporlama, personel yönetimi ve çok dilli destek gibi kurumsal düzeyde özelliklere sahiptir.

---

### ✨ Özellikler

#### 🗂️ İzin Yönetimi
- **9 izin türü:** Yıllık, Mazeret (Ücretli/Ücretsiz), Rapor, Ücretsiz, Doğum, Babalık, Evlilik İzni
- **Kıdem bazlı otomatik hakediş** (4857 sayılı İş Kanunu md.53):
  - 1–5 yıl → 14 gün
  - 5–15 yıl → 20 gün
  - 15+ yıl → 26 gün
- **Yarım gün izin** desteği
- **İzin dönemleri (Season Windows):** Kış/Yaz/Sonbahar dönemleri için yıllık izin kısıtı
- **Resmi tatil yönetimi:** 2026–2027 TR tatilleri dahil, yönetici panelinden düzenlenebilir
- **Resmi tatil kısıtı:** Departman/proje bazlı tatil günlerinde izin engelleme
- **Yıl sonu otomatik devir:** Bakiye devir kurallarını (tam/sınırlı/yok) uygular
- **PDF izin formu:** Onaylanmış talepler için imza alanları içeren PDF üretimi

#### 👤 Personel Yönetimi
- Sicil numarasıyla personel kaydı
- Departman, Ünvan, Proje, Görev, Yetkinlik alanları
- Excel'den toplu personel aktarımı (şablon indirme + önizleme + eşleştirme)
- **İşten çıkar** özelliği (tarih kayıtlı)
- Personel düzenleme yetkisi ayrımı (İK / belirli editörler)

#### ✅ Onay Akışı
- Departman/izin türü/gün sınırı bazlı **yönetici onay yetkileri**
- **Özel onaylayıcı seçimi** (ücretli/ücretsiz mazeret izinlerinde)
- E-posta hazırlama (mailto: ile hazır mesaj)
- **İzin değişiklik talepleri:** Tarih değişikliği onaylanınca talep otomatik güncellenir

#### 📊 Raporlama & Görselleştirme
- **Dashboard:** KPI kartları, aylık/tür bazlı grafikler (Recharts), departman bakiye grafiği
- **Ekip takvimi:** Aylık ızgara görünümü, departman filtresi
- **Planlanan yıllık izin grafiği:** Herkese açık, departman bazlı
- **Planlanan izinler (yönetici):** Proje/Departman/Rol/Görev/Yetkinlik/İzin Tipi filtresi
- **Raporlar:** Excel çıktısı (tür/departman/tarih bazlı kırılım), tüm sütunlar çift dilli
- **Geçmiş izinler:** Yıl seçici, tür bazlı kırılım

#### 📄 Evrak & Bildirimler
- **İzin evrak takibi:** Teslim bildirimi / teslim alındı onay akışı
- **Uygulama içi bildirimler:** Yeni talep → onaylayıcıya, karar → personele, iptal → yöneticiye
- **NoticeBell:** Zil ikonu, okunmamış sayaç, açılır bildirim paneli

#### 🔒 Güvenlik & Erişim
- Sicil/e-posta + şifre ile giriş (görünüm amaçlı; gerçek SSO değil)
- **Şifre hash'leme** (FNV-1a benzeri çift-hash, `'h1$...'` formatı)
- **15 dakikalık oturum kilidi** (5 başarısız denemede, localStorage tabanlı)
- **Süper admin bootstrap:** Kayıtlı personel yoksa oturum e-postasıyla otomatik yönetici oluşturma
- Rol bazlı erişim: `ik` / `yonetici` / `calisan`
- Yönetici paneli sekme bazlı yetki (her admin için ayrı sekme izni)

#### 🌐 Çok Dilli Destek
- **Türkçe / İngilizce** arayüz (sağ üstte buton, localStorage'da saklanır)
- Tüm ekranlar, bildirimler, hata mesajları, Excel çıktısı tam çevrilmiş

---

### 🏗️ Teknik Mimari

```
webapp/src/
├── App.tsx               — Ana kabuk: login akışı, state yönetimi, header, layout
├── lib.ts                — Veri modelleri, iş mantığı (workDays, entitlement, balanceFor…)
├── store.ts              — Page Storage CRUD, seed data, audit log
├── ctx.ts                — React context (Ctx interface)
├── ui.tsx                — Ortak UI bileşenleri (Btn, Field, Modal, Toast, StatusBadge…)
├── i18n.ts               — Çeviri altyapısı (DICT sözlüğü, useLang, useT, trLabel…)
├── notify.tsx            — Bildirim sistemi (NoticeBell, mailDraft)
├── pdf.ts                — PDF izin formu üretimi (jsPDF)
└── views/
    ├── Login.tsx          — Giriş ekranı (şifre kilit, şifremi unuttum)
    ├── SideNav.tsx        — Koyu lacivert sol menü (gruplu, mobilde çekmece)
    ├── LangSwitch.tsx     — TR/EN dil değiştirici
    ├── Dashboard.tsx      — Genel bakış (KPI, grafikler)
    ├── MyLeave.tsx        — İzinlerim (modal talep formu, hakedişler)
    ├── Approvals.tsx      — Onaylar
    ├── TeamCalendar.tsx   — Ekip takvimi
    ├── Admin.tsx          — Personel + Raporlar + Resmi tatiller
    ├── AdminPanel.tsx     — Yönetici paneli (11 sekme)
    ├── AdminExtras.tsx    — Devir, Dönemler, Listeler, Geçmiş
    ├── AccessTab.tsx      — Erişim & resmi tatil kısıtı
    ├── ImportTab.tsx      — Excel içe aktarma
    ├── AdminWidgets.tsx   — Paylaşılan küçük seçim bileşenleri
    ├── Reports.tsx        — Excel rapor
    ├── Holidays.tsx       — Resmi tatil yönetimi
    ├── LeaveDocs.tsx      — İzin evrak takibi
    ├── ChangeRequests.tsx — İzin değişiklik talepleri
    ├── PastLeaves.tsx     — Geçmiş izinler
    ├── PlannedChart.tsx   — Planlanan yıllık izin grafiği
    └── ManagerPlanned.tsx — Planlanan izinler (yönetici)
```

**Teknoloji yığını:**

| Katman | Teknoloji |
|---|---|
| Dil | TypeScript 5.x |
| UI Çerçevesi | React 18.x |
| Grafikler | Recharts |
| PDF Üretimi | jsPDF |
| Excel Okuma/Yazma | XLSX (SheetJS) |
| Veri Depolama | AWS Quick Page Storage |
| Platform | AWS Quick App |

---

### 👥 Roller ve Yetki Matrisi

| Özellik | Çalışan | Yönetici | İK |
|---|:---:|:---:|:---:|
| İzin talebi oluşturma | ✅ | ✅ | ✅ |
| Kendi talebi iptal etme | ✅ | ✅ | ✅ |
| Talep onaylama/reddetme | — | ✅* | ✅ |
| Ekip takvimi görme | — | ✅ | ✅ |
| Personel listeleme | — | ✅ | ✅ |
| Personel ekleme/düzenleme | — | — | ✅ |
| Raporlar & Excel | — | ✅ | ✅ |
| Yönetici paneli | — | ✅** | ✅** |
| Resmi tatil yönetimi | — | — | ✅ |

> \*Yönetici onay yetkisi `ManagerPerm` kaydı ile departman/tür/gün bazlı kısıtlanabilir.  
> \*\*`isAdmin` ve `panelTabPerms` ile sekme bazlı erişim kontrol edilir.

---

### 🚀 Kurulum & Yapılandırma

#### Gereksinimler
- AWS Quick hesabı (App Builder erişimi)
- Node.js 18+
- TypeScript 5+

#### Adım 1 — Süper Admin Tanımlama

`App.tsx` içindeki bootstrap mantığında kendi Quick oturum e-postanızı girin.  
Uygulama ilk açılışta bu e-posta için otomatik olarak `S0001` sicil numaralı bir İK yönetici kaydı oluşturur.

```typescript
// App.tsx — bootstrap bölümü
const SUPER_ADMIN_EMAIL = 'sizin@email.com';
```

#### Adım 2 — Örnek Verileri Temizleme

Yayına almadan önce örnek verileri silin:

```
Yönetici Paneli → Aktar sekmesi
  → "Örnek personeli temizle"      ← 12 örnek personeli kalıcı siler
  → "Tüm izin taleplerini temizle" ← 19 örnek talebi kalıcı siler
```

> ⚠️ Bu işlemler **geri alınamaz**. Yayına almadan önce yapın.

#### Adım 3 — Personel Verilerini Yükleme

```
Yönetici Paneli → Aktar sekmesi → "Excel şablonunu indir"
```

Excel şablonu sütunları:

| Sütun | Zorunlu | Açıklama |
|---|:---:|---|
| Sicil No | ✅ | Benzersiz kimlik (örn. `S1001`) |
| Ad Soyad | ✅ | Tam isim |
| E-posta | ✅ | Giriş için kullanılır |
| Departman | ✅ | Listeler sekmesinde tanımlı olmalı |
| Ünvan | ✅ | |
| İşe Giriş Tarihi | ✅ | `GG.AA.YYYY` formatı |
| Yönetici Sicil No | — | Boş bırakılabilir |
| Rol | — | `ik` / `yonetici` / `calisan` (varsayılan: calisan) |
| Devreden Gün | — | Önceki sistemden devredilen bakiye |

#### Adım 4 — Sistem Ayarları

```
Yönetici Paneli sekmeleri:
  Erişim   → Admin e-postaları, resmi tatil kısıtları
  Kıdem    → Hakediş kademeleri (1-5 / 5-15 / 15+ yıl)
  Ekstra   → Departman bazlı ekstra yıllık izin kuralları
  Ödül     → Ödül izni kuralları
  Yetki    → Yönetici onay yetkileri (departman/tür/gün sınırı)
  Devir    → Yıl sonu devir kuralı (tam/sınırlı/yok)
  Dönem    → İzin dönemi pencereleri (Kış/Yaz/Sonbahar)
  Listeler → Departman, Ünvan, Proje, Yetkinlik listeleri
  Aktar    → Excel içe aktarma, örnek veri temizleme
  Geçmiş   → Tüm değişikliklerin audit log'u
  Önizleme → Personel kart önizlemesi
```

---

### ⚠️ Güvenlik Uyarısı

> **Önemli:** Bu uygulamadaki şifre sistemi **görünüm/demo amaçlıdır** ve gerçek kurumsal güvenlik sağlamaz. Şifreler hash'lenmiş olsa da uygulama istemci tarafında (tarayıcıda) çalışır; uygulamaya erişebilen herkes teknik olarak ham veriyi görebilir. Kurumsal kullanım için uygulamanın bir **SSO / kimlik sağlayıcısına** (Okta, Azure AD, AWS IAM Identity Center vb.) bağlanması önerilir.

---

### 🤝 Katkıda Bulunma

Bu proje dahili bir AWS Quick uygulamasıdır. Katkıda bulunmak için:

#### Kod Standartları
- **TypeScript strict mode** — `any` tipinden kaçının
- **Bileşen boyutu:** Tek dosya bileşenler için ~300 satır sınırı; aşarsa `views/` altında yeni dosyaya taşıyın
- **İzin kuralları:** İş mantığı değişikliklerini `lib.ts`'e ekleyin; UI'ya doğrudan hesap mantığı yazmayın
- **Çeviri:** Yeni metin eklerken `i18n.ts`'teki `DICT`'e hem `TR` hem `EN` çiftini ekleyin, direkt string kullanmayın
- **Yeni sekme ekleme:** `lib.ts`'deki `PANEL_TABS` dizisine tek satır eklemek yeterli — hem menü hem yetki seçicisi otomatik güncellenir

#### Geliştirme Ortamı Kurulumu
```bash
# Repoyu klonlayın
git clone https://github.com/kullanici/personel-izin-sistemi.git
cd personel-izin-sistemi

# Bağımlılıkları yükleyin
npm install

# Yerel geliştirme sunucusunu başlatın
npm run dev
```

> **Not:** Page Storage (veri katmanı) AWS Quick platformuna özgüdür. Yerel geliştirmede Page Storage çağrıları boş döner; test için uygulamayı Quick ortamında çalıştırın.

#### Yeni Özellik Geliştirme Akışı
1. `lib.ts`'e veri modelini ve iş mantığını ekleyin
2. `store.ts`'e CRUD fonksiyonlarını ekleyin
3. `ctx.ts`'e context arayüzünü genişletin
4. `i18n.ts`'e çeviri anahtarlarını ekleyin
5. `views/` altında bileşeni oluşturun
6. `SideNav.tsx`'deki `groupsFor()`'a menü öğesini ekleyin (gerekiyorsa)

#### Pull Request Kuralları
- Her PR tek bir özellik veya düzeltme içermelidir
- Build hatasız geçmelidir (`build_app` çalıştırılmalı)
- Yeni metin eklendiyse `i18n.ts`'te her iki dil de tamamlanmış olmalı
- Güvenlikle ilgili değişiklikler (şifre, erişim kontrolü) ayrı PR ile gelmeli

---

### 📋 Bilinen Sınırlamalar

| Konu | Durum | Not |
|---|---|---|
| Şifre güvenliği | ⚠️ Demo | Gerçek SSO entegrasyonu önerilir |
| `i18n.ts` dosya boyutu | ℹ️ Büyük | 686 satır, kasıtlı tek dosya (bölme riski) |
| Resmi tatil adları | ℹ️ Türkçe | İngilizce arayüzde de Türkçe görünür |
| Dış entegrasyon | — | Slack/e-posta/takvim entegrasyonu eklenmedi |
| Sunucu tarafı yetkilendirme | — | Platform mimarisi gereği yok (istemci taraflı) |

---

### 📜 Değişiklik Günlüğü

| Versiyon | Tarih | Özet |
|---|---|---|
| 1.0 | 2026-11 | İlk yayın: Temel izin sistemi, onay akışı |
| 1.1 | 2026-11 | Yönetici paneli, kıdem/ekstra/ödül kuralları |
| 1.2 | 2026-11 | Bildirimler, Dashboard modernizasyonu |
| 1.3 | 2026-11 | 6 yeni ekran (evrak, değişiklik, geçmiş, grafik) |
| 1.4 | 2026-11 | Modal talep, özel onaylayıcı, izin dönemleri, login |
| 1.5 | 2026-11 | Tam TR/EN çeviri desteği |
| 1.6 | 2026-11 | Güvenlik iyileştirmeleri (hash, kilit, kimlik değiştirme kaldırıldı) |
| 1.7 | 2026-11 | Kod modülerleştirme (13 kaynak dosya, 300 satır sınırı) |

---

### 📜 Lisans

Bu proje dahili kullanım için geliştirilmiştir. Ticari lisanslama için lütfen iletişime geçin.

---
---

<a id="english"></a>

## English

![Platform](https://img.shields.io/badge/Platform-AWS%20Quick-FF9900?style=flat-square&logo=amazon-aws&logoColor=white)
![Language](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react&logoColor=black)
![i18n](https://img.shields.io/badge/i18n-TR%20%7C%20EN-5f6bb0?style=flat-square)
![License](https://img.shields.io/badge/License-Internal%20Use-lightgrey?style=flat-square)
![Status](https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square)

### 📋 Overview

The Employee Leave Management System is a full-featured web application for managing employee leave processes end-to-end, in compliance with **Turkish Labour Law (Law No. 4857)**. Built on AWS Quick using TypeScript/React, it provides enterprise-grade features including leave requests, approval workflows, reporting, personnel management, and bilingual (TR/EN) support.

---

### ✨ Features

#### 🗂️ Leave Management
- **9 leave types:** Annual, Paid Excuse, Unpaid Excuse, Sick, Unpaid, Maternity, Paternity, Marriage
- **Seniority-based automatic entitlement** (Law No. 4857, Article 53):
  - 1–5 years → 14 days
  - 5–15 years → 20 days
  - 15+ years → 26 days
- **Half-day leave** support
- **Season windows:** Annual leave period restrictions (Winter/Summer/Autumn)
- **Public holiday management:** 2026–2027 TR holidays included, editable from admin panel
- **Holiday restriction:** Block leave requests on public holidays per department/project
- **Year-end automatic carry-over:** Applies carry-over rules (full / limited / none)
- **PDF leave form:** Generates a signed-fields PDF for approved requests

#### 👤 Personnel Management
- Employee registration with employee ID
- Department, Title, Project, Task, Competency fields
- **Bulk import from Excel** (template download + preview + match by employee ID)
- **Terminate employee** feature (date-stamped)
- Separate personnel edit permission (HR / designated editors)

#### ✅ Approval Workflow
- **Manager approval permissions** by department / leave type / day limit
- **Custom approver selection** (for paid/unpaid excuse leaves)
- E-mail drafting (ready-to-send via mailto:)
- **Leave change requests:** Date changes are applied to the original request upon approval

#### 📊 Reporting & Visualisation
- **Dashboard:** KPI cards, monthly/type charts (Recharts), department balance chart, next 30 days
- **Team calendar:** Monthly grid view, department filter
- **Planned annual leave chart:** Public view, department-based
- **Planned leaves (manager):** Filter by Project/Department/Role/Task/Competency/Leave Type
- **Reports:** Excel export with bilingual column headers
- **Past leaves:** Year picker, type-by-type breakdown

#### 📄 Documents & Notifications
- **Leave document tracking:** Delivery notification / receipt acknowledgement workflow
- **In-app notifications:** New request → approver, decision → employee, cancellation → manager
- **NoticeBell:** Bell icon, unread counter, dropdown panel

#### 🔒 Security & Access
- Employee ID / e-mail + password login (display-only; not real SSO)
- **Password hashing** (FNV-1a-style double hash, `'h1$...'` format)
- **15-minute account lock** (after 5 failed attempts, localStorage-based)
- **Super admin bootstrap:** Auto-creates an admin record from the session e-mail on first launch
- Role-based access: `ik` (HR) / `yonetici` (manager) / `calisan` (employee)
- Admin panel per-tab permissions (configurable per admin)

#### 🌐 Bilingual Support
- **Turkish / English** UI (button in top-right, stored in localStorage)
- All screens, notifications, error messages, and Excel output fully translated

---

### 🏗️ Technical Architecture

```
webapp/src/
├── App.tsx               — Main shell: login flow, state, header, layout
├── lib.ts                — Data models, business logic (workDays, entitlement, balanceFor…)
├── store.ts              — Page Storage CRUD, seed data, audit log
├── ctx.ts                — React context (Ctx interface)
├── ui.tsx                — Shared UI (Btn, Field, Modal, Toast, StatusBadge…)
├── i18n.ts               — Translation layer (DICT, useLang, useT, trLabel…)
├── notify.tsx            — Notification system (NoticeBell, mailDraft)
├── pdf.ts                — PDF leave form generation (jsPDF)
└── views/
    ├── Login.tsx          — Login screen (lock, forgot-password flow)
    ├── SideNav.tsx        — Dark-navy sidebar (grouped, mobile drawer)
    ├── LangSwitch.tsx     — TR/EN language switcher
    ├── Dashboard.tsx      — Overview (KPIs, charts)
    ├── MyLeave.tsx        — My Leave (modal request form, entitlement panel)
    ├── Approvals.tsx      — Approvals
    ├── TeamCalendar.tsx   — Team calendar
    ├── Admin.tsx          — Personnel + Reports + Public holidays
    ├── AdminPanel.tsx     — Admin panel (11 tabs)
    ├── AdminExtras.tsx    — Carry-over, Seasons, Lists, History
    ├── AccessTab.tsx      — Access control & holiday restrictions
    ├── ImportTab.tsx      — Excel import
    ├── AdminWidgets.tsx   — Shared selector components
    ├── Reports.tsx        — Excel report
    ├── Holidays.tsx       — Public holiday management
    ├── LeaveDocs.tsx      — Leave document tracking
    ├── ChangeRequests.tsx — Leave change requests
    ├── PastLeaves.tsx     — Past leaves
    ├── PlannedChart.tsx   — Planned annual leave chart
    └── ManagerPlanned.tsx — Planned leaves (manager view)
```

**Tech stack:**

| Layer | Technology |
|---|---|
| Language | TypeScript 5.x |
| UI Framework | React 18.x |
| Charts | Recharts |
| PDF Generation | jsPDF |
| Excel Read/Write | XLSX (SheetJS) |
| Data Storage | AWS Quick Page Storage |
| Platform | AWS Quick App |

---

### 👥 Roles & Permission Matrix

| Feature | Employee | Manager | HR |
|---|:---:|:---:|:---:|
| Submit leave request | ✅ | ✅ | ✅ |
| Cancel own request | ✅ | ✅ | ✅ |
| Approve / Reject requests | — | ✅* | ✅ |
| View team calendar | — | ✅ | ✅ |
| View personnel list | — | ✅ | ✅ |
| Add / Edit personnel | — | — | ✅ |
| Reports & Excel export | — | ✅ | ✅ |
| Admin panel | — | ✅** | ✅** |
| Manage public holidays | — | — | ✅ |

> \*Manager approval authority is configurable per department/type/day limit via `ManagerPerm`.  
> \*\*Access is controlled by `isAdmin` flag and per-tab `panelTabPerms`.

---

### 🚀 Setup & Configuration

#### Prerequisites
- AWS Quick account (App Builder access)
- Node.js 18+
- TypeScript 5+

#### Step 1 — Define the Super Admin

Set your Quick session e-mail in the bootstrap logic inside `App.tsx`.  
On first launch, the app automatically creates an HR admin record (employee ID `S0001`) for this e-mail.

```typescript
// App.tsx — bootstrap section
const SUPER_ADMIN_EMAIL = 'your@email.com';
```

#### Step 2 — Clear Sample Data

Before going live, remove the sample data:

```
Admin Panel → Import tab
  → "Clear sample employees"       ← permanently deletes 12 sample employees
  → "Clear all leave requests"     ← permanently deletes 19 sample requests
```

> ⚠️ These actions are **irreversible**. Run them before going live.

#### Step 3 — Import Employees

```
Admin Panel → Import tab → "Download Excel template"
```

Excel template columns:

| Column | Required | Description |
|---|:---:|---|
| Employee ID | ✅ | Unique identifier (e.g. `S1001`) |
| Full Name | ✅ | |
| E-mail | ✅ | Used for login |
| Department | ✅ | Must exist in Lists tab |
| Title | ✅ | |
| Start Date | ✅ | `DD.MM.YYYY` format |
| Manager ID | — | Optional |
| Role | — | `ik` / `yonetici` / `calisan` (default: calisan) |
| Carry-over Days | — | Balance carried from a previous system |

#### Step 4 — System Settings

```
Admin Panel tabs:
  Access     → Admin e-mails, holiday restrictions
  Seniority  → Entitlement tiers (1-5 / 5-15 / 15+ years)
  Extra      → Department-based extra annual leave rules
  Bonus      → Bonus leave rules
  Authority  → Manager approval permissions (dept/type/day limit)
  Carry-over → Year-end carry-over rule (full / limited / none)
  Seasons    → Leave period windows (Winter/Summer/Autumn)
  Lists      → Department, Title, Project, Competency lists
  Import     → Excel import, sample data cleanup
  History    → Full audit log of all changes
  Preview    → Employee card preview
```

---

### ⚠️ Security Notice

> **Important:** The password system in this application is for **display/demo purposes only** and does not provide real enterprise-grade security. Although passwords are hashed, the app runs client-side in the browser; anyone with access to the app can technically read the raw data. For production use, it is strongly recommended to integrate with an **SSO / identity provider** (Okta, Azure AD, AWS IAM Identity Center, etc.).

---

### 🤝 Contributing

This is an internal AWS Quick application. To contribute:

#### Code Standards
- **TypeScript strict mode** — avoid `any`
- **Component size:** ~300-line limit per file; extract to `views/` when exceeded
- **Business logic:** Add rules to `lib.ts`; never write calculation logic directly in UI components
- **Translations:** When adding new text, add both `TR` and `EN` entries to `DICT` in `i18n.ts` — never use hardcoded strings
- **New admin panel tab:** Add a single entry to `PANEL_TABS` in `lib.ts` — it auto-appears in both the menu and permission selector

#### Local Development Setup
```bash
# Clone the repository
git clone https://github.com/user/employee-leave-system.git
cd employee-leave-system

# Install dependencies
npm install

# Start development server
npm run dev
```

> **Note:** Page Storage (the data layer) is specific to the AWS Quick platform. In local development, Page Storage calls return empty; run the app inside the Quick environment for real data.

#### Feature Development Flow
1. Add data model and business logic to `lib.ts`
2. Add CRUD functions to `store.ts`
3. Extend the context interface in `ctx.ts`
4. Add translation keys to `i18n.ts`
5. Create the component under `views/`
6. Add the menu entry to `groupsFor()` in `SideNav.tsx` (if needed)

#### Pull Request Guidelines
- One feature or fix per PR
- Build must pass without errors (`build_app` must succeed)
- If new text is added, both TR and EN translations must be complete in `i18n.ts`
- Security-related changes (passwords, access control) should come in a separate PR

---

### 📋 Known Limitations

| Topic | Status | Note |
|---|---|---|
| Password security | ⚠️ Demo only | Real SSO integration recommended |
| `i18n.ts` file size | ℹ️ Large | 686 lines, intentionally single file |
| Public holiday names | ℹ️ Turkish only | Appear in Turkish even in EN UI |
| External integrations | — | Slack/email/calendar not implemented |
| Server-side authorisation | — | Not available by platform design (client-side) |

---

### 📋 Changelog

| Version | Date | Summary |
|---|---|---|
| 1.0 | 2026-11 | Initial release: Core leave system, approval workflow |
| 1.1 | 2026-11 | Admin panel, seniority/extra/bonus rules |
| 1.2 | 2026-11 | Notifications, Dashboard modernisation |
| 1.3 | 2026-11 | 6 new screens (docs, changes, history, chart) |
| 1.4 | 2026-11 | Modal requests, custom approver, seasons, login |
| 1.5 | 2026-11 | Full TR/EN bilingual support |
| 1.6 | 2026-11 | Security hardening (hashing, lock, identity-switch removed) |
| 1.7 | 2026-11 | Code modularisation (13 source files, 300-line limit) |

---

### 📜 License

This project was developed for internal use. For commercial licensing, please get in touch.

---

*Built with ❤️ on [AWS Quick](https://aws.amazon.com/quicksight/)*
