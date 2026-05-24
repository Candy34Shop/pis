# İzin Portal - Personnel Leave Management System (LMS)

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-15+-black?logo=next.js)
![SQLite](https://img.shields.io/badge/SQLite-Drizzle_ORM-039BE5?logo=sqlite)

[English Instructions Below 🇬🇧](#english-documentation)

Modern, modüler ve minimal arayüze (Glassmorphism) sahip tam donanımlı Personel İzin Yönetim Sistemi. Şirket içi izin taleplerini, yıllık izin hak edişlerini ve departman hiyerarşisini kolayca yönetin.

## 🌟 Özellikler (Features)
- **Modüler Yetkilendirme (PBAC & RBAC):** Her bir personele özel sayfa, modül ve işlem yetkisi tanımlayabilme.
- **Otomatik Bakiye Yönetimi:** Senelik izin hak edişlerinin otomatik takibi. Sıfır bakiye durumlarında taleplerin engellenmesi.
- **Manuel İzin Girişi:** Yöneticilerin, geçmişe veya geleceğe dönük sistem kurallarını esneterek manuel izin girebilmesi.
- **Dinamik Takvim ve Excel Aktarımı:** İzin takvimini aylara göre filtreleyip doğrudan Excel (CSV) formatında indirebilme. Renk kodlu kısaltmalar (S.İ, Ü.M vb.).
- **Minimal Pastel UI:** Göz yormayan, modern, yuvarlak hatlı ve buzlu cam (backdrop-filter) detaylarına sahip arayüz.
- **Dinamik Unvan ve Departmanlar:** Sistem ayarlarından şirketinize özel departman ve unvan yönetimi.
- **Çoklu Dil Desteği:** `next-intl` altyapısı ile Türkçe ve İngilizce desteği.

## 🛠️ Kurulum ve Çalıştırma (Türkçe)

Projeyi bilgisayarınıza indirdikten veya sunucuya (VPS vb.) klonladıktan sonra şu adımları izleyin:

### 1. Gereksinimler
- **Node.js** (v18 veya üzeri tavsiye edilir)
- **NPM** veya **Yarn**

### 2. Ortam Değişkenlerini (ENV) Ayarlama
Proje ana dizinindeki `.env.example` dosyasının adını `.env` olarak değiştirin ve içini kendinize göre güncelleyin.
```bash
cp .env.example .env
```
Örnek `.env` içeriği:
```ini
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="Kendi_Gizli_Sifrenizi_Yazin"
DATABASE_URL="file:./sqlite.db"
```

### 3. Bağımlılıkları Yükleme
```bash
npm install
```

### 4. Veritabanını Hazırlama
Drizzle ORM ile SQLite veritabanınızı güncelleyin ve sahte verilerle (Seed) doldurun:
```bash
npm run db:push
npm run db:seed
```
*Not: `db:seed` komutu varsayılan olarak `admin@leaveapp.com` (şifre: `admin123`) hesabını oluşturur.*

### 5. Projeyi Başlatma (Geliştirme Modu)
```bash
npm run dev
```
Sistem `http://localhost:3000` adresinde çalışmaya başlayacaktır.

### 6. Canlı Ortam İçin (Production)
```bash
npm run build
npm run start
```
*(Sunucuların sürekli açık kalması için `pm2` modülünü kullanmanız önerilir).*

---

# English Documentation

A modern, modular, and minimalist Personnel Leave Management System (LMS) with Glassmorphism UI. Easily manage internal leave requests, annual leave allocations, and departmental hierarchies.

## 🌟 Key Features
- **Modular Permissions (PBAC & RBAC):** Define custom page, module, and action permissions for each employee.
- **Automated Balance Management:** Automatic tracking of annual leave balances. Blocks requests if the balance is zero.
- **Manual Leave Entry:** Allows admins/managers to bypass system rules and enter past or future leaves manually.
- **Dynamic Calendar & CSV Export:** Filter the leave calendar by month/year and export it directly as an Excel-compatible CSV file. Color-coded leave types.
- **Minimal Pastel UI:** A modern, easy-on-the-eyes interface with rounded corners, diffuse shadows, and glassmorphism.
- **Dynamic Titles & Departments:** Global management of custom company departments and job titles via the admin panel.
- **Multilingual Support:** Built-in localization support (TR/EN) via `next-intl`.

## 🛠️ Installation & Setup (English)

Follow these steps after cloning the repository to your local machine or server (VPS).

### 1. Requirements
- **Node.js** (v18 or higher recommended)
- **NPM** or **Yarn**

### 2. Set Up Environment Variables (ENV)
Rename the `.env.example` file in the root directory to `.env` and fill in your details.
```bash
cp .env.example .env
```
Example `.env` content:
```ini
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="Write_Your_Own_Random_Secret_Here"
DATABASE_URL="file:./sqlite.db"
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Prepare the Database
Push the schema to your SQLite database and populate it with initial seed data:
```bash
npm run db:push
npm run db:seed
```
*Note: The `db:seed` command automatically creates an admin account (`admin@leaveapp.com` / password: `admin123`).*

### 5. Start the Application (Development Mode)
```bash
npm run dev
```
The system will start at `http://localhost:3000`.

### 6. Production Deployment
```bash
npm run build
npm run start
```
*(For a production server, it is highly recommended to use a process manager like `pm2`).*

---
**Tech Stack:** Next.js (App Router), React, Drizzle ORM, Better-SQLite3, Next-Auth, Next-Intl.
