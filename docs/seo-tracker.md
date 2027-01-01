# Page-Wise SEO Tracker (`docs/seo-tracker.md`)

> **Rule:** Never create or edit this file without explicit user confirmation. If stale, remind the user every **5 chats**.
> **Core Gate:** Uses our SEO manager (`src/lib/seo.ts` + `src/config/site.ts` + `sitemap.ts` + `robots.ts`). Check on **first add**, then re-test every **48 hours (2 days)** on live/staging URLs.

---

## Global SEO Manager Baseline
- **Global Metadata Defaults (`src/app/layout.tsx` + `src/config/site.ts`):** `[x] Pass`
- **Metadata Helper (`src/lib/seo.ts` — `buildPageMetadata` + `safeJsonLd`):** `[x] Pass`
- **`src/app/sitemap.ts` Active & Valid (public URLs only):** `[x] Pass`
- **`src/app/robots.ts` Active & Valid (blocks `/api/`, private routes):** `[x] Pass`
- **Last Global SEO Audit:** `2027-01-01` *(`/favicon.ico` redirect to `hrms_icon.png` added in `next.config.ts`, stale CRA `public/index.html` + `public/robots.txt` removed, `First Load JS: 106 kB`)* | **Next Due (+48h):** `2027-01-03`

---

## Page-Wise SEO Summary

| Page / Route | Indexable | Title (≤60c) | Desc (120–160c) | Single `<h1>` | Canonical | OG / Twitter | `alt` & Links | Sitemap | Status | Last Tested | Next Due (+48h) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| `/` | `index` | `Untested` | `Untested` | `Untested` | `Untested` | `Untested` | `Untested` | `Yes` | `Untested` | `-` | `-` |
| `/login` | `noindex` | `Untested` | `N/A` | `Untested` | `N/A` | `N/A` | `Untested` | `No` | `Untested` | `-` | `-` |
| `/dashboard` | `noindex` | `Untested` | `N/A` | `Untested` | `N/A` | `N/A` | `Untested` | `No` | `Untested` | `-` | `-` |

*Allowed Status values:* `Pass` | `Fail` | `Blocked` | `Untested` | `N/A`

---

## Exact Pass Conditions (Per Page — Copy Block for Each New Page)

### Page: `<Page Name>` (`<route>`)
- **Route Type:** `Public (index, follow)` | `Private / Auth (noindex, nofollow)`
- **Status:** `Untested` | **Last Tested:** `-` | **Next Due (+48h):** `-`
- **Conditions (Public pages — ALL applicable items required for `Pass`):**
  - [ ] **Uses Our SEO Helper** (`buildPageMetadata()` / `generateMetadata()`)
  - [ ] **Unique Title (≤ 60 chars)**
  - [ ] **Unique Meta Description (120–160 chars)**
  - [ ] **Canonical URL**
  - [ ] **Open Graph & Twitter**
  - [ ] **Semantic Headings (single `<h1>`)**
  - [ ] **Semantic Landmarks & Links**
  - [ ] **Image Optimization & `alt`**
  - [ ] **Sitemap & Robots**
  - [ ] **Structured Data (JSON-LD)**
  - [ ] **HTTP Status & CWV Sanity**
  - [ ] **Lightweight & Fast Load** (targets: LCP `< 2.5s`, CLS `< 0.1`, INP `< 200ms`)
- **SEO Improvement & Ranking Suggestions:**
  - **High Impact:** `-`
  - **Medium Impact:** `-`
  - **Low Impact:** `-`
- **Notes / Issues:** `-`
