# Design Brief: VisiScanner

**Tone**: Premium tech — refined, purposeful, approachable.  
**Differentiation**: Clean card-based grid with professional blue (#0066FF), subtle hover elevation, consistent VisiScanner branding across all pages.

## Color Palette

| Token | Light OKLCH | Dark OKLCH | Usage |
|-------|-------------|-----------|-------|
| Primary | 0.62 0.21 258 | 0.68 0.19 258 | Actions, CTAs, active states |
| Accent | 0.72 0.13 185 | 0.75 0.14 185 | Success confirmations, highlights |
| Destructive | 0.59 0.22 30 | 0.62 0.21 30 | Delete, error, warning actions |
| Background | 0.98 0 0 | 0.12 0 0 | Base surface, page background |
| Card | 1.0 0 0 | 0.16 0 0 | Contact cards, content containers |
| Muted | 0.88 0 0 | 0.2 0 0 | Disabled states, secondary UI |
| Border | 0.92 0 0 | 0.24 0 0 | Dividers, input borders |

## Typography

| Layer | Font | Weight | Usage |
|-------|------|--------|-------|
| Display | General Sans | 600–700 | Headlines, hero text, page titles |
| Body | DM Sans | 400–500 | Body text, descriptions, UI labels |
| Mono | Geist Mono | 400 | Code snippets, contact details, technical content |

## Structural Zones

| Zone | Light BG | Dark BG | Border | Notes |
|------|----------|---------|--------|-------|
| Header | `bg-card border-b` | `bg-card border-b` | 0.92 L | Fixed top nav with logo, nav items, user menu |
| Main Content | `bg-background` | `bg-background` | — | Full-width content area with left/right padding |
| Card Grid | `bg-card shadow-card` | `bg-card shadow-card` | Subtle | Contact/scanned item cards, hover→shadow-card-hover |
| Footer | `bg-muted/10 border-t` | `bg-muted/10 border-t` | 0.92 L | Links, copyright, minimal visual weight |
| Sidebar (if used) | `bg-card` | `bg-card` | — | Navigation, links, section grouping |

## Shape Language

- **Border radius**: 8px (primary), 4px (inputs/buttons), 12px (large containers), 0px (full-bleed)
- **Shadows**: Subtle elevation only — no glows or neon effects
  - Card rest: `0 1px 3px rgba(0,0,0,0.08)`
  - Card hover: `0 4px 12px rgba(0,0,0,0.12)`
- **Spacing**: 16px base unit, 8px/24px/32px modular scale

## Component Patterns

- **Buttons**: Primary (blue bg, white text), Secondary (light bg, dark text), Ghost (no bg, text only)
- **Inputs**: Light border, 8px radius, focus ring in primary blue
- **Cards**: Subtle shadow, hover state lifts card slightly, rounded corners
- **Badges/Tags**: Muted background, semantic colors for status (success=teal, error=red)
- **Loading states**: Smooth fade-in, spinner in primary blue
- **Toast/Notifications**: Slide in from top, close after 4s, semantic colors per status

## Motion

- **Default transition**: 0.3s cubic-bezier(0.4, 0, 0.2, 1) for all interactive elements
- **Entrance**: Fade + subtle slide on page load
- **Card hover**: Shadow + slight lift (2–3px) on hover
- **Button press**: Tap state (darker blue) with 0.15s feedback
- **Toast**: Slide down + fade out

## Responsive Breakpoints

- **Mobile (sm)**: 640px — single column, full-width cards, stacked nav
- **Tablet (md)**: 768px — 2-column grid, modal becomes drawer
- **Desktop (lg)**: 1024px — 3–4 column grid, full sidebar nav, modal center
- **Large (2xl)**: 1400px — 4–5 column grid, max container width

## Constraints & Guardrails

- No gradients on text or backgrounds — flat OKLCH colors only
- No animations >0.3s baseline — keep UI responsive
- Minimum 4.5:1 contrast ratio for AA compliance
- VisiScanner logo/branding on header and hero section
- Card images/avatars: 48px minimum for contact avatars
- Export/import CTAs use primary blue consistently

## Signature Detail

Professional blue accent line (2px) on card top-left corner as micro-branding element.
