
# Baba Tunde Online Store — Build Plan

This project already contains the Mall Sync codebase (remixed). We'll modify it in place rather than duplicating again. If you want the original untouched, remix Mall Sync separately first and tell me — otherwise I'll proceed here.

## 1. Rebrand
- Rename app to **Baba Tunde Online Store** everywhere (header, auth page, index.html title/meta, footer, toasts).
- Target audience copy: students of the **University of Business and Integrated Development**.
- Keep Ghana Cedis (GH₵) currency.

## 2. Service Categories (10)
A new `service_categories` table seeded with:
1. Laundry
2. Food (Prepared Meals, Snacks, Fruits, Edibles)
3. Pharmacy
4. Provisions
5. Home Accessories — Star Brand Company Ltd
6. Hair Salon Unisex — Purple Palace
7. Sports Wear — WildWest Wears
8. Boutique
9. Transport & Delivery *(cross-cutting service, not a product tab)*
10. Hostel Accommodation

Each category has its own tab on the customer portal with a **distinct visual treatment**:
- Food: large image-forward cards, appetite-driven palette (warm reds/oranges).
- Pharmacy: clean clinical whites/greens, compact list cards.
- Boutique / Sports Wear: fashion editorial, tall image cards.
- Hair Salon: booking-style cards (services + stylists + time slots).
- Hostel: room listings with photos, capacity, price/semester.
- Laundry: service selector (wash/iron/dry-clean) with pickup scheduling.
- Provisions & Home Accessories: standard grid.
- Transport & Delivery: **not a browsable tab** — a floating "Request Delivery/Ride" action available from any service page where an item needs moving.

## 3. Stores & Manager Roles
- New `stores` table: `id, name, category_id, description, logo, contact, is_active`.
- Add `manager` role scoped to a store (via new `store_managers` table linking `user_id ↔ store_id`).
- Seed known stores: Star Brand Company Ltd (Home Accessories), Purple Palace (Hair Salon), WildWest Wears (Sports Wear).
- Manager login lands on a **Store Dashboard** where they can only add/edit products/services for their own store, under their store's category.

## 4. Service-Aware Product Registration
Product form fields adapt to the store's category. Base fields (name, price, stock, image) plus:
- **Food**: prep time, ingredients, spicy level, vegetarian flag, availability window.
- **Pharmacy**: dosage, active ingredient, prescription-required flag, expiry.
- **Laundry**: service type, per-item vs per-kg pricing, turnaround time.
- **Hair Salon**: service duration, stylist, gender scope, booking slots.
- **Hostel**: room type, capacity, gender, semester/monthly rate, amenities.
- **Boutique / Sports Wear**: size, color, gender, material.
- **Provisions / Home Accessories**: brand, unit, expiry (optional).

Stored as typed columns for common ones + a `details jsonb` column for category-specific extras.

## 5. User-Code Login (no email)
- Remove email/phone sign-in from the primary flow.
- Login form takes **User Code + Password** only (e.g., `CEO001`, `MNG013`, `ADM001`, `CUS0007`).
- Codes auto-generated on registration based on role: `CEO`, `ADM`, `MNG`, `SUP`, `CAS`, `DRV`, `CUS`.
- Under the hood we still use Supabase Auth, but map code → synthetic email (`mng013@babatunde.local`) transparently. User never sees email.
- Customer self-signup asks: full name, phone, password → generates `CUSxxxx`.
- Manager accounts are created by Admin, who picks store + role and the system issues the code.

## 6. Admin Contract & Pricing Control
New **Contracts** tab in Admin Dashboard:
- Table of `category_markups`: category → markup % (default suggestions: Home Accessories 5%, Boutique 8%, Sports Wear 8%, others admin-set, default 0%).
- Table of `category_discounts`: category → discount % (default 0%, toggle on/off).
- Optional per-store or per-product override rows.
- Customer-facing price = `base_price × (1 + markup%) × (1 − discount%)`, rendered as the store price everywhere in the customer portal. Managers only see and set the **base price**; the marked-up price is computed by a Postgres view/function so it stays consistent.

## 7. Admin Master Access
Admin (and CEO) can:
- View/manage every category, store, manager, product, order.
- Post products into any category (acting-as any store, or into a shared "Admin" store per category).
- Approve new store registrations before they go live.

## 8. Transport & Delivery Integration
- Keep existing driver dashboard + delivery flow.
- Add a persistent "Request Delivery" / "Request Ride" button on:
  - Cart / checkout
  - Any product detail page
  - Hostel listings (moving-in help)
  - Standalone entry from the home menu
- Ride request adds pickup + drop-off + passenger count; delivery request auto-fills from the item/order.

## 9. Navigation & Home
- Home page = grid of category tiles with distinctive imagery per service.
- Tapping a tile routes to `/service/:slug` with the category-specific layout.
- Header shows signed-in user's name + role badge (existing rule preserved).
- Back buttons on every subpage (existing rule preserved).

## Technical section

**DB migrations (single file, added to `supabase/complete_database_setup.sql`)**
- `service_categories(id, slug, name, description, visual_theme)`
- `stores(id, name, slug, category_id, manager_user_id nullable, logo_url, contact, is_active, created_at)`
- `store_managers(id, user_id, store_id, unique(user_id))`
- Extend `products`: `store_id`, `category_id`, `details jsonb`, `base_price` (rename `price` → `base_price`).
- `category_markups(category_id pk, markup_pct default 0)`
- `category_discounts(category_id pk, discount_pct default 0, is_active bool)`
- `product_pricing` view computing `display_price`.
- Add `app_role` enum values already cover manager; add `store_manager` check via `store_managers` join.
- GRANTs + RLS for every new table (managers write only their store; customers read active products; admin full).

**Auth changes (`useAuth.tsx`, `Auth.tsx`)**
- Replace identifier field with `User Code`.
- Sign-in helper resolves code → email via `employees.user_code` (already partially wired), then Supabase password auth.
- Customer signup issues `CUSxxxx` code and stores synthetic email.

**Frontend**
- New `ServiceCategoryPage` router with per-category layout components (`FoodMenu`, `PharmacyList`, `SalonBooking`, `HostelListings`, `BoutiqueGrid`, etc.).
- New `ManagerDashboard` with dynamic product form driven by category schema.
- New `ContractsTab` in Admin Dashboard.
- `RequestTransportButton` component reused across pages.

**Rollout order**
1. DB migration + rebrand + user-code login.
2. Categories + stores + manager role + manager dashboard.
3. Category-specific customer pages (start with Food + Home Accessories, then rest).
4. Contracts tab + pricing view.
5. Transport button integration + hostel booking polish.

## Open questions before I start
1. **Duplicate vs modify:** proceed to modify this project in place, or do you want a fresh remix first?
2. **Default markups** other than the two you named (Home Accessories 5%, Boutique 8%, Sports Wear 8%) — leave everything else at 0% until you set them in the Contracts tab? (My assumption: yes.)
3. **Hair Salon & Hostel** — do you want full booking/reservation flows now, or list-only for v1 with booking in a later pass?
4. **Customer login** — should customers also use a user code (CUSxxxx), or keep phone-based signup for them and codes only for staff? (My assumption: code for everyone.)
