# Product Design Contract - e-Consulat Paris

Version: 1.0, 2026-12-03. Scope: total frontend redesign authorized by the user on feat/express54-journey. Toolkit: ../design-engineering, master plus all twelve specialist skills loaded. Government profile. No product backend, authorization, payment or API changes.

## Product identity
Product: consular application portal, Côte d’Ivoire in Paris. Audiences: citizens, consular agents, supervisors and administrators. Primary user objective: identify the correct procedure, prepare supporting documents, submit and follow a request. Business objective: make case progress and necessary actions legible.
Confirmed: route inventory, existing API integration, FR/EN dictionaries, official logo asset and existing national colors. Unknown: approved legal/contact text, real-user research and official brand manual. Do not fabricate these.

## Design direction
Institutional, composed, warm and task-led. Ivory canvas, deep green navigation, white working surfaces, restrained orange identity accents. Low density on public/auth pages, medium density on citizen forms, higher density for staff tables. Public homepage introduces procedure preparation and access; authenticated navigation remains role-specific. No invented statistics or seals.

## Color system
Canvas #f6f7f4; surface #ffffff; secondary surface #edf2ee; primary text #192f27; secondary #52645c; muted #5d6c65; border #b7c5bc; brand #145c40; on-brand #ffffff; strong green #123d2d; focus #a84b12; orange accent #d86c26 (decorative only on light); success #17603e; warning #89500c; error #aa3029; information #28597d. Existing status labels retain their meanings. Light theme is the supported presentation; do not infer dark-mode validation.

## Typography
Existing local Futura Book/Medium/Bold for consistent identity and Latin language coverage, with system sans fallback. Avoid network font dependencies. Body 16px, controls 14-16px, supporting text 13-14px, section headings 20-28px, public display 40-72px with content-driven wrapping. Numeric data uses tabular numerals. No animated gradient text. Font use is contextual and retained from product assets.

## Layout
Spacing 4/8/12/16/24/32/48/64/96px. Public container 1200px; working container 1400px. Sidebar 264px on desktop; modal navigation drawer below 1024px with focus containment, Escape and return focus. Single-column forms remain readable on small screens. Tables scroll within their own region. Radius 6px controls, 10px panels; pills only for statuses. Borders establish grouping; elevation reserved for dialogs/popovers.

## Components
Retain React/Next 16.5, Tailwind 4, shadcn/Radix and Lucide. Reuse shared buttons, inputs, headers, states, panels. Field labels remain visible; errors and success use semantic text plus icon where appropriate. Native elements and existing business state transitions retained. Charts need exact accessible values. Shared shell applies to all roles. Service cards become content-led procedure choices with explicit availability and actions.

## Accessibility
Target WCAG 2.2 AA. Visible focus, keyboard flow, skip links, reduced-motion policy, logical headings and named controls. Native dialog for modal navigation. Text should reflow at 320px and enlarged sizes; no page-level overflow. Automated axe plus manual keyboard checks; real screen-reader testing remains unverified until executed.

## Anti-pattern policy
Remove unmotivated glow, glass login, continuous gradients, decorative card scaling and decorative status claims. Gradients/cards/popular fonts are not forbidden universally. Preserve justified national identity and real status indicators. No fake data, invented legal guarantees or testimonials.

## Trust requirements
Retain existing authentication/session and role enforcement. No fictitious address, support line, compliance claim or legal content. Legal/support content requires validated owner input; record missing content in audit. Homepage service families are orientation, not a promise that all procedures are published.

## Validation
Minimum score 85; blockers 0; unresolved major findings require changes. Required viewport tests: 390/768/1440px plus 320px reflow. Required interactions: public links, password visibility, login errors, mobile drawer focus/Escape, services search, citizen filters, application progression, staff/admin navigation. Use isolated fixture API responses for deterministic browser tests; label them as fixtures. Never perform real payments or production writes for design verification. Performance: production build, bounded font payload, no added runtime dependency; report actual measurements rather than invented budgets.

## Change policy
User authorized full frontend redesign on the named branch. Record consequential choices in docs/design/DECISIONS.md. Preserve existing business logic, API contracts, backend behavior and authorization. Existing untracked consulat-paris.jpeg is user-owned and left untouched. Independent review is required for substantial work; disclose incomplete checks.
