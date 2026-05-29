Lista e gjatë — po e ndaj në 4 faza për t'u zbatuar me radhë. Konfirmo dhe nis e para, ose më thuaj rendin që dëshiron.

## Faza 1 — Profili i biznesit (klient view)
- **Cover hero**: rikthej kontrast (gradient overlay më i fortë, drop-shadow te emri/kategoria), padding të sigurt për notch dhe butonin "back/favorite".
- **Favorite button**: lëviz nga overlay-i i njoftimeve te një CTA i fiksuar lart-djathtas mbi cover (nuk mbulohet nga zilja).
- **Tab "Info"**: rregullo spacing e seksionit "Shërbimet do të shtohen së shpejti" që të mos hyjë te Reviews (sticky tabs + min-height container).
- **Njoftimet (bell)**: zhvendos pak më lart/djathtas që të mos përplaset me favorite.

## Faza 2 — Super Admin: akses i plotë mbi biznesin
Te `/admin/business/$id`:
- Header me **email-in e ownerit, telefonin, qytetin, statusin, datën e regjistrimit** (fetch nga `profiles` + `auth.users` me admin client).
- Tab "Detajet" me **edit inline për çdo fushë**: name, slug, category, subcategory, city, address, phone, lat/lng, description, cover/logo, opening_hours, commission %, loyalty, badges, verified, instant_approval, is_vip, trust_score, holiday mode, status.
- Tab "Pronari" me edit te profili i ownerit + reset password / fshi llogari.
- Tab "Mesazhet" — listë e plotë e konversacioneve të biznesit me klientët + view i mesazheve (read-only për admin).
- Tab "Rezervimet" — version professional (shih Faza 3).
- Tab "Audit log" — `business_audit_log` + `admin_actions_log`.
- Tab "Pagesat/Subscription" — `business_subscriptions`.

## Faza 3 — Tabela professionale e rezervimeve
- Komponent i ri `BookingsTable` me:
  - Kolona: Data/Ora · Klient (avatar+telefon) · Shërbim · Staf · Status (chip) · Çmim · Veprime.
  - **Virtuoso/virtualized scroll** për qindra rezervime.
  - **Filtra sticky lart**: range date, status (multi), staf, kërkim teksti, klient — me buton "Pastro".
  - **Sort** për çdo kolonë.
  - **Bulk actions**: konfirmo, anulo, eksporto CSV.
  - Mode toggle: Tabelë / Kalendar (mban BookingCalendar ekzistues).
- Përdoret njësoj në `/admin/business/$id` dhe te dashboard biznesi.

## Faza 4 — Filtra, njoftime, search global
- **Filtra**: konverto nga sheet i gjatë → drawer me header sticky + "Mbyll/Back" buton + "Aplikoj" CTA fiks në fund. Çdo grup në accordion (qyteti, kategoria, çmimi, vlerësimi, instant, VIP).
- **Njoftimet**: redesign card (ikonë sipas tipit, titull bold, snippet 2 rreshta, time-ago, badge i palexuar, swipe-to-dismiss). Variant për biznes (rezervim i ri/anuluar) dhe admin (biznes pending, fraud flag).
- **Search global**:
  - Index: businesses (name+description), services (name), profiles (full_name, username), products (tabelë e re).
  - Fuzzy + autocorrect me `pg_trgm` (similarity ≥ 0.3) — migration shton extension + indexe GIN trgm.
  - RPC `global_search(q text)` që kthen rezultate të grupuara me tip.
  - UI te `/search`: tabs "Të gjitha · Bizneset · Shërbimet · Produktet · Persona", state "Ndoshta deshe…" kur 0 rezultate ekzakte.
- **Produktet** për biznes: tabelë e re `business_products` (name, description, price, image, stock, is_active) + CRUD te dashboard biznesi + shfaqje te profili i biznesit.

## Detaje teknike
- Migration e re: `pg_trgm`, `business_products` + RLS, indekse GIN për search.
- Server fn i ri: `getBusinessFullDetails(id)` me `supabaseAdmin` për të kthyer owner email/phone.
- Server fn i ri: `globalSearch(q)`.
- Komponentë të rinj: `BookingsTable`, `FiltersDrawer`, `NotificationCard`, `ProductsPanel`, `OwnerInfoCard`, `ConversationsAdminPanel`.

Dëshiron të nis me **Fazën 1+2** (UX biznesi + akses i plotë super admin) tani, ose me një rend tjetër?
