# Product

<!-- impeccable:product-schema 1 -->

> Inferred from the codebase on 2026-12-19. The owner declined the interview and asked for the
> petroleum admin redesign directly, so every fact below is read from code, config and content,
> not confirmed in conversation. Correct anything that is wrong.

## Platform

web

## Users

- **Public site (mom.gov.et):** investors, licence applicants, researchers, journalists and
  citizens looking for Ethiopia's mining, petroleum and geothermal policy, processes and news,
  in English and Amharic. *(inferred from routes, `messages/en.json` and `messages/am.json`)*
- **Admin CMS (`/admin`):** Ministry staff who publish and maintain that content. Access is
  role-based (Super Admin plus custom roles built from `resource:action` permissions), so
  different staff may own different sections. *(inferred from the permission seeders and
  `utils/routes.ts`)* Who exactly edits the petroleum section — communications staff, sector
  directorate experts, or both — is **not confirmed**.

## Product Purpose

The official website of the Ministry of Mines of the Federal Democratic Republic of Ethiopia,
with a built-in CMS so the Ministry can publish news, events, tenders, vacancies and sector
information without developers. Success for the admin side: staff can keep each public page
accurate and current on their own, without breaking what is already published.

## Positioning

The authoritative government source for how to work in Ethiopia's extractive sectors: its
objectives, the licensing and application process, the governing legislation and directives,
and downloadable resources.

## Operating Context

- Admin lives under `/[locale]/admin`, inside a shared shell: left sidebar grouped into
  Overview, Website content, Sectors and Engagement, plus a breadcrumb top bar.
- Each petroleum admin section feeds exactly one public page:
  - Objectives → `/petroleum` (one **headline** objective leads the page, others follow)
  - Processes → `/petroleum/applying-for-petroleum` (exactly **one published** process is shown;
    publishing one unpublishes the rest)
  - Regulation processes → `/petroleum/legislation-and-regulation` (exactly **one published**
    profile: regulations, directives and downloads)
  - Resources → `/petroleum/resource` (shared resource-folder system with mining and geothermal)
- Content is long-form and document-heavy: rich text (Quill HTML), PDFs, forms and images
  uploaded to a shared attachment library.
- Production has no petroleum content yet (live snapshots in `backend/tmp/live-import` are
  empty), so the first editors will author these pages from nothing.

## Capabilities and Constraints

- Stack: Next.js 16 (App Router), React 19, Tailwind 3, shadcn/Radix components, RTK Query,
  NextAuth; Express 5 + Sequelize + PostgreSQL backend.
- Permissions: `petroleum_processes:{create,read,update,delete,publish}` (also governs
  objectives), `petroleum_regulation_processes:{create,read,update,delete}`,
  `petroleum_resources:*`, `petroleum_snapshots:*`. The backend enforces them on writes.
- Removing a saved file in a form only unlinks it on save; files uploaded in the same session
  are deleted when removed.
- Shared admin components: `TableLayout`, `DataTable`, `ComponentGuard`, upload fields.
- Open decisions: whether petroleum should have a Snapshots page (permission exists, page does
  not); whether objectives should get their own permissions.

## Brand Commitments

- Name: Ministry of Mines (የማዕድን ሚኒስቴር), Federal Democratic Republic of Ethiopia.
- Brand colours in use: deep petrol navy (`--primary: 201 85% 18%`, `#073954`/`#094C81` in
  components) and a gold family (`--golden-dark: 45 80% 40%`) with a gold drop logo
  (`public/logo-only.svg`, `public/logo-mom.png`).
- Bilingual: English and Amharic (Ethiopic script) on the public site.

## Evidence on Hand

- Logos in `frontend/public/`. No real petroleum content exists yet; any sample content in
  designs is authored and must be labelled as sample.

## Product Principles

1. What is live must always be obvious: staff should never wonder which version the public sees.
2. Editing must never break the published page by accident (no silent data or file loss).
3. Each admin screen speaks in terms of the public page it produces, not database structures.
4. Consistent admin vocabulary across sections: the same action looks the same everywhere.

## Accessibility & Inclusion

Government site; no formal standard recorded in the repo. WCAG 2.2 AA is assumed as the floor
*(inferred, not confirmed)*. Ethiopic script must render correctly wherever text is shown.
