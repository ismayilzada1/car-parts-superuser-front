# Elxan Avto — Super User (wholesale) portal

React + Vite front end for **car-parts-api**. Super Users can: **log in**, **edit their profile / change password**, **browse the catalog with wholesale prices and per-branch stock**, **place sale tickets (orders)**, **edit / cancel their tickets**, **view receipts** and **see their debt ledger**. There is no registration — Super Users are created by an Admin.

## Run it (two terminals)

**1. Backend** (`car-parts-api`, see its README for PostgreSQL setup)
```bash
cd car-parts-api
npm install
npm run db:setup      # tables + constraints + first admin + 4,339-part catalog + 8 Noyabr branch stock
npm run dev           # http://localhost:4000/api/v1
```

**2. Create a Super User** (once). Use the `ADMIN_PHONE` / `ADMIN_PASSWORD` from `car-parts-api/.env`:
```bash
cd elxan-avtoSuperUser
ADMIN_PHONE='+2348000000001' ADMIN_PASSWORD='<admin password>' SET_CURRENCY=AZN npm run demo-user
# -> Super User  +994501234567 / Demo-Password-2026   (override with SU_PHONE, SU_PASSWORD, SU_NAME, SU_SHOP)
```
`SET_CURRENCY=AZN` is optional: it updates the backend's `DEFAULT_CURRENCY` setting (a fresh seed uses whatever `DEFAULT_CURRENCY` is in the backend `.env`).

**3. Front end**
```bash
npm install
npm run dev           # http://localhost:5173  (strict port, see below)
```
Log in with the Super User from step 2.

## Configuration (`.env`)
| Variable | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK` | `false` | `true` = offline demo data (`src/services/mock.js`, login `+994501234567` / `demo1234`) |
| `VITE_API_TARGET` | `http://localhost:4000` | where Vite proxies `/api` (the backend `PORT`) |
| `VITE_API_BASE` | *(empty)* | optional absolute API origin; leave empty so the cookie below works |
| `VITE_ANNOUNCEMENT` | `Yeni EEP mallarımız anbara daxil oldu!!!` | banner text on the catalog page; set to an empty value to hide it |

## How it talks to the backend
* All calls go to `/api/v1/*` on the **same origin** as the page (Vite proxy in `dev` and `preview`; use a reverse proxy in production). The API's refresh token is an `HttpOnly; SameSite=Strict` cookie scoped to `/api/v1/auth`, and `/auth/refresh` + `/auth/logout` check the request `Origin` against the backend's `CORS_ORIGIN` (default `http://localhost:3000,http://localhost:5173`). So open the app on **`http://localhost:5173`** (not `127.0.0.1` or a LAN IP) or add your origin to `CORS_ORIGIN`. `strictPort` makes Vite fail instead of silently moving to another port.
* Access token (15 min) is kept in memory. On `TOKEN_EXPIRED` the client refreshes **once** (single-flight, serialised across tabs) and replays the request. Refresh tokens are single-use — a second parallel refresh would make the server revoke the whole session.
* `POST /tickets` sends an `Idempotency-Key` that is reused while the cart/branch/note are unchanged, so a double click or retry can't create two tickets.
* Prices on tickets are locked by the server at the wholesale price; the cart total is only an estimate. Stock is **not** reserved at submission — the branch reserves it when it accepts the ticket.

| Screen | Endpoints |
|---|---|
| Login / session / logout | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me` |
| Profile, change password | `PATCH /me` (name, email, shop, address, city, region, country, tax id), `POST /auth/change-password` (≥ 10 chars) |
| Catalog, part page | `GET /catalog/filters`, `/catalog/parts`, `/catalog/parts/:slugOrId`, `/catalog/parts/:id/availability` |
| Cart / checkout | `GET /branches`, availability per line, `POST /tickets` |
| Tickets, detail | `GET /tickets`, `/tickets/:id`, `PATCH /tickets/:id/items` (SUBMITTED only), `POST /tickets/:id/cancel` (SUBMITTED/ACCEPTED), `GET /tickets/:id/receipt` |
| Dashboard, Debt | `GET /me/debt` (balance + ledger, paged, filter by type), `GET /tickets` |

Ticket lifecycle (staff side): `SUBMITTED → ACCEPTED (stock reserved) → READY → FULFILLED (paid cash / credit / part payment)`; or `REJECTED` / `CANCELLED`. Super Users cannot cancel once `READY`.

## Tests
`npm run test:contract` runs the real service layer against a stub server shaped like the backend DTOs (normalisation, refresh single-flight, idempotency, error mapping). It needs no database and no `npm install`.

## Dil və kataloq görünüşü (Azərbaycan dili)
* Bütün interfeys Azərbaycan dilindədir (`src/lib.js` içində statuslar, xəta mesajları, tarix formatı `az`). Backend xəta kodları `errText()` ilə tərcümə olunur; tanınmayan kod üçün serverin mesajı göstərilir.
* Kataloq cədvəli: Brend · Şəkil · Ad · Kod · hər filial üzrə qalıq · Yolda · Qiymət. Filial sütunları `GET /branches` siyahısından qurulur. "Yolda" sütunu availability cavabındakı `incoming_quantity` sahəsindən toplanır (sahə yoxdursa 0).
* "Stokda axtar" rejimi `GET /catalog/parts?in_stock=true` göndərir; backend bu parametri hələ dəstəkləmirsə, ön tərəf səhifədəki qalığı 0 olan mallari gizlədir (səhifələmə sayı dəqiq olmaya bilər).
* Səbət filiallara görə bölünür (sifariş bir filiala aiddir): kataloqdakı filial düymələri həmin filialın səbətini açır.
