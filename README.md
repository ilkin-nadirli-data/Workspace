# FİFSSPACE

**FİFSSPACE** — Qarabağ Universiteti tələbələri üçün bacarıq mübadiləsi, layihə və komanda axtarışı, eləcə də universitet tədbirlərinə qeydiyyat platformasıdır.

## Texnoloji Stek

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons (`frontend/`)
- **Backend:** Python, FastAPI, SQLAlchemy 2.x, Pydantic v2, JWT + `bcrypt` autentifikasiya (`backend/`)
- **Verilənlər bazası:** Lokal inkişaf üçün SQLite (`bridge.db`, `PRAGMA foreign_keys=ON`), mühit dəyişəni (`DATABASE_URL`) vasitəsilə birbaşa PostgreSQL / Supabase keçidinə hazır arxitektura.

---

## Layihəni İşə Salmaq

### 1. Backend (`http://127.0.0.1:8000`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

- **API Base URL:** `http://127.0.0.1:8000`
- **Swagger UI Sənədləri:** `http://127.0.0.1:8000/docs`

> Mühit dəyişənləri üçün `backend/.env.example` faylını `backend/.env` olaraq kopyalayıb `DATABASE_URL`, `SECRET_KEY` və admin dəyişənlərini (`SUPERADMIN_USER`, `SUPERADMIN_PASS`, `ADMIN_1_USER` və s.) tənzimləyə bilərsiniz. Server işə düşərkən demo məlumatlar **avtomatik doldurulmur** (təmiz baza). Demo məlumatları silmək üçün `python clean_demo.py` skriptindən və ya `CLEAN_DEMO_ON_STARTUP=true` mühit dəyişənindən istifadə edə bilərsiniz.

### 2. Frontend (`http://localhost:5173`)

```powershell
cd frontend
npm install
npm run dev
```

---

## Database Setup / Reset

Sxem yenilənmələrindən sonra komanda üzvləri lokal SQLite verilənlər bazasını təmiz şəkildə yenidən qurmaq üçün aşağıdakı addımları icra etməlidir:

```powershell
# 1. Son dəyişiklikləri çəkin
git pull origin main

# 2. Backend qovluğuna keçin və virtual mühiti aktivləşdirin
cd backend
.\.venv\Scripts\Activate.ps1

# 3. Köhnə lokal bridge.db faylını silin (varsa)
if (Test-Path .\bridge.db) { Remove-Item .\bridge.db -Force }

# 4. İdempotent seed skriptini işə salın (cədvəlləri yaradır və Qarabağ Universiteti nümunə məlumatlarını əlavə edir)
python seed.py
```

- `seed.py` **tam idempotentdir** — təkrar işə salındıqda mövcud qeydləri dublikat yaratmadan ötürür.
- İlkin test istifadəçiləri `@qu.edu.az` domenli e-poçt ünvanları və `telebe2026` şifrəsi ilə yaradılır (məsələn: `fatime.memmedova@qu.edu.az` / `telebe2026`).
- `backend/bridge.db` və `.env` faylları `.gitignore` daxilindədir və Git-ə commit edilməməlidir.

---

## Əsas API Endpoint-ləri

| Metod | Endpoint | Təsvir | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Sistem statusu (`{"status": "ok", "service": "FİFSSPACE API"}`) | Xeyr |
| `POST` | `/api/register` | `@qu.edu.az` e-poçt yoxlaması ilə yeni tələbə qeydiyyatı (`409` dublikat e-poçt) | Xeyr |
| `POST` | `/api/login` | Giriş və Bearer JWT `access_token` əldə edilməsi | Xeyr |
| `GET` | `/api/me` | Aktiv istifadəçi profili | Bəli (JWT) |
| `GET` | `/api/skills` | Bacarıq və layihə elanları (`search`, `category`, `status` filtrləri ilə) | Xeyr |
| `POST` | `/api/skills` | Yeni bacarıq/layihə elanı yaratmaq | Bəli (JWT) |
| `PUT` | `/api/skills/{id}` | Elanı redaktə etmək (yalnız elan müəllifi) | Bəli (JWT) |
| `DELETE` | `/api/skills/{id}` | Elanı silmək (yalnız elan müəllifi) | Bəli (JWT) |
| `GET` | `/api/events` | Kampus tədbirləri (`search` və `category` filtrləri ilə) | Xeyr |
| `POST` | `/api/events` | Yeni kampus tədbiri yaratmaq | Bəli (JWT) |
| `POST` | `/api/events/{id}/register` | Tədbirə qeydiyyat (`409 Conflict` təkrar qeydiyyat və ya limit dolduqda) | Bəli (JWT) |
