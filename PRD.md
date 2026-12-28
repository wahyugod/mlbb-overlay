# PRD - MLBB OBS Rank Overlay

**Project:** MLBB OBS Rank Overlay  
**Version:** 1.0.0  
**Status:** MVP Planning  
**Platform:** Web Application + OBS Studio  
**Frontend:** React + Vite  
**Backend:** Node.js + Express  
**Database:** SQLite

---

# 1. Project Overview

## 1.1 Description

MLBB OBS Rank Overlay adalah aplikasi berbasis web yang memungkinkan pengguna menampilkan informasi profil dan rank Mobile Legends: Bang Bang (MLBB) secara langsung pada livestream menggunakan OBS Studio.

Aplikasi menggunakan sistem Browser Source OBS untuk menampilkan overlay dengan desain minimalis, background transparan, dan pembaruan data otomatis setiap 60 detik.

Data profil diperoleh melalui Rone Arena API.

## 1.2 Goals

Tujuan utama proyek:

- Menampilkan informasi profil MLBB pada livestream.
- Menampilkan current rank dan highest rank.
- Memperbarui informasi secara otomatis.
- Menyediakan overlay yang ringan dan responsif.
- Mengintegrasikan overlay dengan OBS Studio.
- Menyediakan dashboard untuk mengelola akun dan konfigurasi overlay.

## 1.3 Target Users

Streamer Mobile Legends yang menggunakan OBS Studio untuk melakukan livestream.

---

# 2. Scope

## 2.1 In Scope (MVP)

Fitur yang wajib tersedia:

1. MLBB Account Authentication.
2. Player Profile.
3. Current Rank Information.
4. Highest Rank Information.
5. OBS Browser Source Overlay.
6. Automatic Data Refresh.
7. Manual Data Refresh.
8. Overlay Configuration.
9. API Connection Status.
10. Backend Cache Management.

## 2.2 Out of Scope

Fitur yang tidak termasuk MVP:

- Match history.
- Win rate dan statistik pertandingan.
- Hero statistics.
- Live match detection.
- Real-time rank changes.
- Multiple player management.
- Multi-user account system.
- Donation dan livestream integration.
- Automatic rank update notifications.

Fitur tersebut dapat dikembangkan pada versi berikutnya.

---

# 3. Technology Stack

## 3.1 Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- Axios
- React Router

Responsibilities:

- Menampilkan dashboard.
- Menampilkan player profile.
- Menampilkan overlay.
- Mengambil data dari backend.
- Mengelola konfigurasi overlay.

## 3.2 Backend

- Node.js
- Express.js
- Axios
- SQLite
- Better-SQLite3

Responsibilities:

- Mengelola autentikasi MLBB.
- Berkomunikasi dengan Rone Arena API.
- Mengelola token.
- Mengambil informasi profil.
- Mengonversi kode rank.
- Mengelola cache.
- Menyediakan REST API untuk frontend.

## 3.3 External API

**Provider:** Rone Arena API

Base URL:

`https://arena.fastapicloud.dev/api`

Alternative Base URL:

`https://arena.rone.dev/api`

Gunakan base URL melalui environment variable agar mudah diganti.

Endpoint yang sudah diuji:

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/user/auth/send-vc` | Mengirim verification code |
| POST | `/user/auth/login` | Login akun |
| POST | `/user/auth/logout` | Logout |
| GET | `/user/info` | Mengambil informasi profil |

Catatan:

- Endpoint `/user/stats` dan `/user/season` sebelumnya mengembalikan kode `10407` dengan pesan interface offline.
- Jangan menjadikan kedua endpoint tersebut sebagai dependency MVP.
- Jangan mengasumsikan endpoint yang belum diuji tersedia.
- Gunakan dokumentasi OpenAPI untuk memverifikasi perubahan API.

---

# 4. System Architecture

## 4.1 Architecture Overview

Sistem terdiri dari tiga bagian utama:

1. React Dashboard.
2. Express Backend.
3. OBS Overlay.

Alur sistem:

1. User membuka dashboard.
2. User memasukkan User ID dan Server ID.
3. Backend meminta verification code ke Rone Arena.
4. User memasukkan verification code.
5. Backend melakukan autentikasi.
6. Backend menyimpan token secara aman.
7. Backend mengambil profil MLBB.
8. Dashboard menampilkan informasi akun.
9. User mendapatkan URL overlay.
10. OBS membuka URL overlay melalui Browser Source.
11. Overlay mengambil data dari backend setiap 60 detik.

## 4.2 Architecture Rules

- Frontend tidak boleh berkomunikasi langsung dengan Rone Arena API.
- JWT dan token eksternal hanya boleh diakses backend.
- OBS hanya mengakses endpoint internal backend.
- Dashboard dan overlay harus menggunakan sumber data yang sama.
- Overlay harus tetap berjalan tanpa dashboard terbuka.
- Backend harus menyediakan cache untuk mengurangi request eksternal.

---

# 5. Functional Requirements

## 5.1 Authentication

User harus dapat menghubungkan akun MLBB menggunakan User ID dan Server ID.

### Send Verification Code

Endpoint internal:

`POST /api/auth/send-code`

Request:

```json
{
  "userId": "603993738",
  "serverId": "8400"
}
```

Backend meneruskan request ke Rone Arena:

`POST /user/auth/send-vc`

Payload eksternal:

```json
{
  "role_id": 603993738,
  "zone_id": 8400
}
```

Expected behavior:

- Validasi User ID dan Server ID.
- Mengirim verification code.
- Menampilkan informasi bahwa kode berhasil dikirim.
- Menangani kegagalan pengiriman kode.

### Login

Endpoint internal:

`POST /api/auth/login`

Request:

```json
{
  "userId": "603993738",
  "serverId": "8400",
  "verificationCode": "1234"
}
```

Backend meneruskan request ke:

`POST /user/auth/login`

Payload eksternal:

```json
{
  "role_id": 603993738,
  "zone_id": 8400,
  "vc": 1234
}
```

Expected behavior:

- Melakukan autentikasi akun.
- Menyimpan JWT dan token pada backend.
- Tidak mengirim token eksternal ke frontend.
- Mengambil informasi profil setelah login berhasil.
- Menampilkan error apabila kode tidak valid atau kedaluwarsa.

Verification code memiliki masa berlaku 5 menit berdasarkan hasil pengujian awal.

### Logout

Endpoint internal:

`POST /api/auth/logout`

Expected behavior:

- Memanggil endpoint logout Rone Arena.
- Menghapus token lokal setelah proses logout.
- Menghapus cache akun yang tidak lagi digunakan.
- Mengubah status koneksi menjadi disconnected.

---

## 5.2 Player Profile

Endpoint internal:

`GET /api/player/profile`

Data yang harus ditampilkan:

| Field | Description |
|---|---|
| name | Nickname pemain |
| avatar | URL avatar |
| level | Level akun |
| userId | User ID |
| serverId | Server ID |
| currentRank | Rank saat ini |
| highestRank | Rank tertinggi |

Contoh response internal:

```json
{
  "success": true,
  "data": {
    "player": {
      "name": "Player Name",
      "avatar": "https://example.com/avatar.jpg",
      "level": 114,
      "userId": "603993738",
      "serverId": "8400"
    },
    "rank": {
      "current": {
        "code": 97,
        "tier": "Epic II",
        "stars": 3
      },
      "highest": {
        "code": 207,
        "tier": "Mythical Glory",
        "stars": 71
      }
    },
    "updatedAt": "2026-12-28T09:00:00Z"
  }
}
```

Nilai contoh hanya untuk referensi struktur response.

---

## 5.3 Rank Parser

Buat service khusus untuk mengonversi kode rank dari API menjadi informasi yang mudah dibaca.

File:

`server/src/services/rank.service.js`

Output yang diperlukan:

- Rank tier.
- Division.
- Star count.
- Rank category.

Contoh:

```javascript
parseRank(97);

// {
//   tier: "Epic II",
//   stars: 3
// }
```

```javascript
parseRank(207);

// {
//   tier: "Mythical Glory",
//   stars: 71
// }
```

Gunakan mapping rank hasil reverse engineering yang telah diuji.

Ketentuan:

- Jangan menyebarkan logic rank parser ke controller atau frontend.
- Mapping harus berada dalam satu service.
- Tangani kode rank yang tidak dikenal.
- Jangan menampilkan hasil mapping yang tidak valid sebagai rank resmi.
- Mapping harus mudah diperbarui apabila format kode rank berubah.

---

## 5.4 OBS Overlay

Overlay merupakan halaman khusus yang dirancang untuk ditampilkan melalui OBS Browser Source.

Route:

`/overlay/:slug`

Contoh:

`http://localhost:5173/overlay/primary`

### Display Information

Overlay harus menampilkan:

1. Player Avatar.
2. Player Nickname.
3. Player Level.
4. User ID.
5. Current Rank.
6. Current Rank Stars.
7. Highest Rank.
8. Highest Rank Stars.
9. Last Updated.
10. Connection Status.

### Design Requirements

Design style: Minimalist Dark Gaming.

Visual characteristics:

- Dark background pada player card.
- Transparent page background.
- Compact layout.
- Rounded corners.
- Subtle border.
- Clean typography.
- Rank information menjadi fokus utama.
- Tidak menggunakan animasi berlebihan.

### Layout

Player card terdiri dari tiga bagian:

**Header**
- Avatar.
- Nickname.
- Level.
- User ID.

**Rank Information**
- Current Rank.
- Highest Rank.
- Star count.

**Footer**
- Last updated.
- Connection status.

### Transparency

Gunakan CSS:

```css
html,
body,
#root {
  width: 100%;
  height: 100%;
  margin: 0;
  background: transparent;
  overflow: hidden;
}
```

Background transparan harus dipertahankan ketika halaman dibuka melalui OBS.

### Overlay Behavior

- Tidak menampilkan navbar.
- Tidak menampilkan dashboard controls.
- Tidak menampilkan scrollbar.
- Tidak menampilkan elemen yang tidak relevan.
- Tidak bergantung pada dashboard.
- Harus dapat digunakan langsung melalui Browser Source URL.

---

## 5.5 Automatic Refresh

Overlay harus memperbarui informasi secara otomatis setiap 60 detik.

Frontend:

- Melakukan polling ke backend setiap 60 detik.
- Menggunakan data terbaru ketika tersedia.
- Mempertahankan data sebelumnya ketika request gagal.
- Tidak melakukan polling jika komponen sudah unmounted.
- Mencegah request bertumpuk.

Backend:

- Menyediakan cache profil.
- Cache TTL: 50 detik.
- Mengambil data eksternal ketika cache kedaluwarsa.
- Menggunakan data cache terakhir ketika API eksternal gagal.

### Refresh Strategy

| Component | Interval |
|---|---|
| OBS Overlay Polling | 60 seconds |
| Backend Cache TTL | 50 seconds |
| Dashboard Manual Refresh | On demand |

Jangan melakukan request Rone Arena secara langsung setiap kali OBS melakukan polling.

---

## 5.6 Manual Refresh

Dashboard harus memiliki tombol Refresh Profile.

Ketika ditekan:

1. Backend mengambil data terbaru dari Rone Arena.
2. Backend memperbarui cache.
3. Frontend menerima data terbaru.
4. Dashboard memperbarui informasi profil.

Endpoint:

`POST /api/player/refresh`

Manual refresh harus memiliki loading state dan error handling.

---

## 5.7 Overlay Configuration

Dashboard menyediakan konfigurasi overlay.

MVP settings:

| Setting | Default |
|---|---|
| Overlay Slug | Generated random slug |
| Theme | Dark |
| Layout | Compact |
| Auto Refresh | 60 seconds |
| Show Avatar | true |
| Show Player Level | true |
| Show User ID | true |
| Show Current Rank | true |
| Show Highest Rank | true |
| Show Last Updated | true |

Konfigurasi harus tersimpan di database.

---

# 6. API Specification

Semua endpoint internal menggunakan prefix:

`/api`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/send-code` | Request verification code |
| POST | `/auth/login` | Authenticate MLBB account |
| POST | `/auth/logout` | Logout account |
| GET | `/auth/status` | Check authentication status |
| GET | `/player/profile` | Get cached player profile |
| POST | `/player/refresh` | Force refresh player data |
| GET | `/overlay/:slug` | Get overlay data |
| GET | `/overlay/settings` | Get overlay configuration |
| PATCH | `/overlay/settings` | Update overlay configuration |
| GET | `/health` | Backend health check |

### Response Format

Success:

```json
{
  "success": true,
  "data": {},
  "message": "Request successful"
}
```

Error:

```json
{
  "success": false,
  "data": null,
  "message": "Something went wrong"
}
```

Gunakan HTTP status code yang sesuai.

---

# 7. Database Design

Gunakan SQLite untuk penyimpanan lokal MVP.

## 7.1 Table: accounts

| Column | Type | Description |
|---|---|---|
| id | INTEGER | Primary key |
| user_id | TEXT | MLBB User ID |
| server_id | TEXT | MLBB Server ID |
| nickname | TEXT | Player nickname |
| encrypted_jwt | TEXT | Encrypted JWT |
| encrypted_token | TEXT | Encrypted token |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Update timestamp |

## 7.2 Table: overlay_settings

| Column | Type | Description |
|---|---|---|
| id | INTEGER | Primary key |
| account_id | INTEGER | Account reference |
| slug | TEXT | Unique overlay slug |
| theme | TEXT | Overlay theme |
| layout | TEXT | Layout type |
| refresh_interval | INTEGER | Refresh interval |
| show_avatar | BOOLEAN | Show avatar |
| show_level | BOOLEAN | Show player level |
| show_user_id | BOOLEAN | Show User ID |
| show_current_rank | BOOLEAN | Show current rank |
| show_highest_rank | BOOLEAN | Show highest rank |
| show_updated_at | BOOLEAN | Show last updated |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Update timestamp |

## 7.3 Table: profile_cache

| Column | Type | Description |
|---|---|---|
| id | INTEGER | Primary key |
| account_id | INTEGER | Account reference |
| payload | TEXT | Cached normalized profile |
| fetched_at | DATETIME | Last successful fetch |
| expires_at | DATETIME | Cache expiration |

Jangan menyimpan token dalam bentuk plaintext.

---

# 8. Project Structure

Gunakan struktur monorepo berikut:

```text
mlbb-obs-overlay/
│
├── client/
│   ├── public/
│   │   └── assets/
│   │
│   ├── src/
│   │   ├── components/
│   │   │   ├── PlayerCard.jsx
│   │   │   ├── PlayerAvatar.jsx
│   │   │   ├── RankBadge.jsx
│   │   │   ├── ConnectionStatus.jsx
│   │   │   └── LoadingState.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Overlay.jsx
│   │   │
│   │   ├── hooks/
│   │   │   └── usePlayerData.js
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── styles/
│   │   │   ├── global.css
│   │   │   └── overlay.css
│   │   │
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── player.controller.js
│   │   │   └── overlay.controller.js
│   │   │
│   │   ├── services/
│   │   │   ├── rone.service.js
│   │   │   ├── rank.service.js
│   │   │   └── cache.service.js
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── player.routes.js
│   │   │   └── overlay.routes.js
│   │   │
│   │   ├── middleware/
│   │   │   └── auth.middleware.js
│   │   │
│   │   ├── app.js
│   │   └── index.js
│   │
│   ├── data/
│   └── package.json
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

# 9. Environment Configuration

Buat `.env.example`:

```env
# Server
PORT=3000
NODE_ENV=development

# Frontend
CLIENT_URL=http://localhost:5173

# Rone Arena
RONE_API_BASE_URL=https://arena.fastapicloud.dev/api

# Database
DATABASE_PATH=./data/database.sqlite

# Security
ENCRYPTION_KEY=replace_with_secure_random_key
SESSION_SECRET=replace_with_secure_random_secret
```

Ketentuan:

- Jangan commit `.env`.
- Gunakan environment variables.
- Gunakan encryption key yang kuat.
- Jangan hardcode API credentials.
- Jangan pernah menampilkan JWT dalam log.

---

# 10. Error Handling

Aplikasi harus menangani kondisi berikut:

| Condition | Expected Behavior |
|---|---|
| Invalid User ID | Show validation error |
| Invalid Server ID | Show validation error |
| Invalid Verification Code | Show login error |
| Verification Expired | Request new code |
| API Timeout | Use cached profile |
| API Unavailable | Show disconnected status |
| Invalid JWT | Require re-authentication |
| Unknown Rank Code | Display Unknown Rank |
| Missing Avatar | Show fallback avatar |
| Empty Profile | Show appropriate error state |

Jika API gagal, data cache terakhir tetap harus tersedia selama belum dihapus.

Jangan menghapus data profil hanya karena satu request gagal.

---

# 11. Security Requirements

1. Token Rone Arena hanya boleh disimpan dan diproses di backend.
2. Jangan pernah mengirim JWT atau token ke frontend.
3. Jangan menaruh token pada URL.
4. Gunakan HTTPS pada deployment production.
5. Enkripsi token sebelum disimpan ke SQLite.
6. Lindungi endpoint autentikasi dan konfigurasi.
7. Gunakan rate limiting untuk endpoint sensitif.
8. Validasi seluruh request dari frontend.
9. Gunakan random slug untuk overlay URL.
10. Jangan menyimpan verification code dalam log.
11. Jangan expose error internal kepada client.

Overlay URL harus dianggap sebagai secret link karena siapa pun yang memiliki URL dapat mengakses data overlay.

---

# 12. OBS Studio Integration

Gunakan OBS Browser Source.

Default configuration:

| Setting | Value |
|---|---|
| URL | `http://localhost:5173/overlay/primary` |
| Width | 500 |
| Height | 180 |
| FPS | 30 |
| Shutdown source when not visible | Disabled |
| Refresh browser when scene becomes active | Disabled |

Ketentuan:

- Overlay harus memiliki background transparan.
- Tidak boleh muncul scrollbar.
- Tidak boleh menampilkan dashboard.
- Tidak boleh memerlukan interaksi mouse.
- Harus tetap menampilkan data ketika dashboard ditutup.

Pada production, URL harus diarahkan ke domain deployment.

---

# 13. Development Phases

## Phase 1 - Project Setup

- Setup monorepo.
- Setup React + Vite.
- Setup Express.
- Setup SQLite.
- Setup environment configuration.
- Setup API client.

## Phase 2 - API Integration

- Implement send verification code.
- Implement login.
- Implement logout.
- Implement profile fetching.
- Implement token storage.
- Implement error handling.

## Phase 3 - Rank Processing

- Implement rank parser.
- Validate rank mapping.
- Normalize profile response.
- Add unknown rank handling.

## Phase 4 - Dashboard

- Build login page.
- Build dashboard.
- Display player profile.
- Add manual refresh.
- Add overlay configuration.
- Add copy overlay URL feature.

## Phase 5 - OBS Overlay

- Build compact player card.
- Implement transparent background.
- Display current rank.
- Display highest rank.
- Add connection status.
- Implement automatic refresh.

## Phase 6 - Testing

- Test authentication.
- Test profile fetching.
- Test rank parser.
- Test cache.
- Test API failure.
- Test OBS Browser Source.
- Test transparent background.
- Test refresh interval.

---

# 14. Acceptance Criteria

MVP dianggap selesai apabila seluruh kriteria berikut terpenuhi:

## Authentication

- [ ] User dapat mengirim verification code.
- [ ] User dapat login menggunakan verification code.
- [ ] JWT tersimpan dengan aman di backend.
- [ ] User dapat logout.

## Player Profile

- [ ] Nickname berhasil ditampilkan.
- [ ] Avatar berhasil ditampilkan.
- [ ] Level berhasil ditampilkan.
- [ ] User ID dan Server ID berhasil ditampilkan.

## Rank Information

- [ ] Current rank berhasil ditampilkan.
- [ ] Highest rank berhasil ditampilkan.
- [ ] Rank parser menghasilkan tier yang benar.
- [ ] Star count sesuai hasil mapping.

## Overlay

- [ ] Overlay dapat dibuka melalui URL khusus.
- [ ] Background transparan.
- [ ] Tidak ada scrollbar.
- [ ] Layout compact dan responsif.
- [ ] Informasi profil tampil dengan benar.

## Automatic Refresh

- [ ] Data diperbarui setiap 60 detik.
- [ ] Backend cache bekerja.
- [ ] Request tidak bertumpuk.
- [ ] Cache terakhir digunakan ketika API gagal.

## OBS Integration

- [ ] Overlay dapat digunakan sebagai Browser Source.
- [ ] Overlay tidak memerlukan dashboard aktif.
- [ ] Overlay tidak menampilkan elemen dashboard.
- [ ] Overlay dapat berjalan selama livestream.

## Security

- [ ] JWT tidak terekspos di frontend.
- [ ] Token tidak muncul dalam log.
- [ ] Token disimpan terenkripsi.
- [ ] Overlay menggunakan slug acak.

---

# 15. Future Development

Fitur potensial setelah MVP:

- Win rate dan match statistics.
- Recent match history.
- Hero statistics.
- Multiple overlay themes.
- Custom color configuration.
- Animated rank transition.
- Rank change notification.
- Multiple player profiles.
- Multi-account management.
- OBS scene integration.

---

# 16. Implementation Guidelines

Ketika mulai mengimplementasikan proyek:

1. Ikuti struktur project yang ditentukan.
2. Pisahkan business logic, controller, dan API routes.
3. Gunakan reusable React components.
4. Gunakan service layer untuk komunikasi dengan external API.
5. Jangan menempatkan business logic di dalam React components.
6. Jangan hardcode data profil.
7. Gunakan data dari backend.
8. Gunakan centralized error handling.
9. Gunakan cache backend untuk mengurangi request eksternal.
10. Pastikan overlay dan dashboard menggunakan sumber data yang sama.
11. Prioritaskan stabilitas OBS Browser Source.
12. Jangan mengimplementasikan fitur di luar scope MVP tanpa kebutuhan yang jelas.

**Development priority:** Build a working end-to-end MVP first. Authentication, profile fetching, rank parsing, and OBS overlay must work before adding optional features.

---

# END OF PRD