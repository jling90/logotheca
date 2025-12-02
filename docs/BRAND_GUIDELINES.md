# Logotheca Brand Guidelines

## Overview

Logotheca is a reading recommendation platform built on AT Protocol. The brand identity draws from classical library aesthetics—warm, scholarly, inviting—while maintaining a modern, clean execution.

**Brand Essence**: A curated collection of knowledge, personally owned.

---

## Logo

### Concept

The logomark represents stacked pages with a Lambda (Λ) symbol—referencing the Greek roots of "Logotheca" (λόγος + θήκη: word + repository). The fanned pages suggest a collection of readings, while the Lambda evokes classical scholarship.

### Logomark Anatomy

```
┌─────────────────────────────────┐
│                                 │
│   ╭─────────────╮  ← Back page (rotated -6°)
│  ╭──────────────╮  ← Middle page (rotated -2°)
│ ╭───────────────╮  ← Front page (rotated +3°)
│ │      Λ        │  ← Lambda mark
│ ╰───────────────╯
│     ════════      ← Accent bar
│                                 │
└─────────────────────────────────┘
```

### Logo Variants

| File | Use Case |
|------|----------|
| `logomark.svg` | Standalone mark, light backgrounds |
| `logomark-dark.svg` | Standalone mark, dark backgrounds |
| `logo-horizontal.svg` | Primary lockup, light backgrounds |
| `logo-horizontal-dark.svg` | Primary lockup, dark backgrounds |
| `logo-stacked.svg` | Vertical lockup, light backgrounds |
| `logo-stacked-dark.svg` | Vertical lockup, dark backgrounds |
| `app-icon-light.svg` | App icon, light theme |
| `app-icon-brand.svg` | App icon, brand color background |
| `app-icon-dark.svg` | App icon, dark theme |
| `favicon.svg` | Browser favicon (simplified) |

### Clear Space

Maintain clear space around the logo equal to the height of the Lambda mark.

```
      ┌───┐
      │ Λ │ ← This height = minimum clear space
      └───┘
   
┌──────────────────────┐
│                      │
│    ┌──────────┐      │
│    │  LOGO    │      │
│    └──────────┘      │
│                      │
└──────────────────────┘
```

### Minimum Sizes

| Format | Minimum Width |
|--------|---------------|
| Logomark only | 24px |
| Horizontal lockup | 120px |
| Stacked lockup | 64px |
| Favicon | 16px (use simplified version) |

### Don'ts

- ❌ Don't rotate the logo
- ❌ Don't change the page rotation angles
- ❌ Don't separate the Lambda from the pages
- ❌ Don't use colors outside the brand palette
- ❌ Don't add drop shadows or effects
- ❌ Don't stretch or distort proportions

---

## Color Palette

### Primary Colors

| Name | Hex | Tailwind | Usage |
|------|-----|----------|-------|
| **Sepia** | `#78350f` | `amber-900` | Primary brand, Lambda fill, text |
| **Gold** | `#d97706` | `amber-600` | Accent bar, interactive highlights |
| **Cream** | `#fef3c7` | `amber-100` | Front page, light backgrounds |

### Page Stack Colors

| Name | Hex | CSS Variable | Usage |
|------|-----|--------------|-------|
| **Back Page** | `#b8a282` | `--page-back` | Deepest page layer |
| **Middle Page** | `#d4c4a8` | `--page-middle` | Middle page layer |
| **Front Page** | `#fef3c7` | `--page-front` | Top page layer |

### Neutral Colors

| Name | Hex | Tailwind | Usage |
|------|-----|----------|-------|
| **Stone 50** | `#fafaf9` | `stone-50` | Page backgrounds |
| **Stone 100** | `#f5f5f4` | `stone-100` | Card backgrounds |
| **Stone 200** | `#e7e5e4` | `stone-200` | Borders, dividers |
| **Stone 600** | `#57534e` | `stone-600` | Secondary text |
| **Stone 700** | `#44403c` | `stone-700` | Primary text |
| **Stone 900** | `#1c1917` | `stone-900` | Dark mode backgrounds |

### Dark Mode Palette

| Element | Light Mode | Dark Mode |
|---------|------------|-----------|
| Background | `stone-50` | `stone-900` |
| Card | `white` | `stone-800` |
| Primary text | `stone-700` | `stone-200` |
| Secondary text | `stone-600` | `stone-400` |
| Back page | `#b8a282` | `#3d3530` |
| Middle page | `#d4c4a8` | `#57504a` |
| Front page | `#fef3c7` | `#fef3c7` |
| Lambda | `#78350f` | `#1c1917` |

---

## Typography

### Font Stack

```css
font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

For the wordmark and headings, use the system font stack with these treatments:

| Element | Weight | Letter Spacing | Transform |
|---------|--------|----------------|-----------|
| Wordmark | 500 (medium) | 0.15em | uppercase |
| Headings | 600 (semibold) | -0.01em | none |
| Body | 400 (regular) | normal | none |
| Captions | 500 (medium) | 0.1em | uppercase |

### Type Scale

Use Tailwind's default type scale:

| Name | Size | Line Height | Usage |
|------|------|-------------|-------|
| `text-xs` | 12px | 16px | Captions, labels |
| `text-sm` | 14px | 20px | Secondary text, metadata |
| `text-base` | 16px | 24px | Body text |
| `text-lg` | 18px | 28px | Lead paragraphs |
| `text-xl` | 20px | 28px | Card titles |
| `text-2xl` | 24px | 32px | Section headings |
| `text-3xl` | 30px | 36px | Page headings |

---

## Spacing & Layout

### Spacing Scale

Use Tailwind's default spacing scale. Key values:

| Token | Value | Usage |
|-------|-------|-------|
| `space-1` | 4px | Tight gaps |
| `space-2` | 8px | Related elements |
| `space-4` | 16px | Standard padding |
| `space-6` | 24px | Card padding |
| `space-8` | 32px | Section gaps |
| `space-12` | 48px | Major sections |

### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `rounded` | 4px | Buttons, inputs |
| `rounded-lg` | 8px | Cards |
| `rounded-xl` | 12px | Modals, large cards |
| `rounded-2xl` | 16px | Hero sections |
| `rounded-full` | 9999px | Avatars, pills |

### Shadows

```css
/* Card shadow */
box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);

/* Elevated card */
box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);

/* Modal */
box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);
```

---

## Components

### Link Cards

Link preview cards should feel like physical cards or papers:

```
┌─────────────────────────────────┐
│ ┌─────────┐                     │
│ │  Image  │  Title of Article   │
│ │ Preview │  source.com         │
│ └─────────┘                     │
│                                 │
│ Brief description or excerpt    │
│ from the article...             │
│                                 │
│ ┌─────┐ ┌─────┐ ┌─────┐        │
│ │ Tag │ │ Tag │ │ Tag │        │
│ └─────┘ └─────┘ └─────┘        │
└─────────────────────────────────┘
```

- Background: `white` / `stone-800`
- Border: `stone-200` / `stone-700`
- Border radius: `rounded-lg`
- Padding: `p-4` or `p-6`
- Shadow: subtle (`shadow-sm`)

### Buttons

**Primary button**:
- Background: `amber-900`
- Text: `amber-100`
- Hover: `amber-800`
- Border radius: `rounded`

**Secondary button**:
- Background: `transparent`
- Border: `stone-300`
- Text: `stone-700`
- Hover: `stone-100` background

**Accent button**:
- Background: `amber-600`
- Text: `white`
- Hover: `amber-500`

### Form Inputs

- Background: `white` / `stone-800`
- Border: `stone-300` / `stone-600`
- Focus ring: `amber-600`
- Border radius: `rounded`
- Padding: `px-3 py-2`

---

## Iconography

Use a consistent icon set (recommend Lucide or Heroicons). Icons should be:

- Stroke weight: 1.5px or 2px
- Size: 16px, 20px, or 24px
- Color: inherit from text color

---

## Motion

### Transitions

Default transition for interactive elements:

```css
transition: all 150ms ease-in-out;
```

Or in Tailwind: `transition-all duration-150`

### Hover States

- Buttons: subtle background shift
- Cards: slight lift (`translate-y-[-2px]`) and increased shadow
- Links: color change to `amber-700`

### Page Transitions

Keep page transitions minimal and fast. Avoid heavy animations that slow perceived performance.

---

## Usage in Code

### Tailwind Configuration

See `tailwind.config.ts` for the extended color palette and custom CSS variables.

### SVG Assets in Next.js

Place SVG files in `/public/brand/`:

```
public/
└── brand/
    ├── logomark.svg
    ├── logomark-dark.svg
    ├── logo-horizontal.svg
    ├── logo-horizontal-dark.svg
    ├── logo-stacked.svg
    ├── logo-stacked-dark.svg
    ├── app-icon-light.svg
    ├── app-icon-brand.svg
    ├── app-icon-dark.svg
    └── favicon.svg
```

Reference in components:

```tsx
// As an image (recommended for logos)
<img src="/brand/logo-horizontal.svg" alt="Logotheca" className="h-8" />

// For favicon in layout.tsx or app/head.tsx
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml" />
```

### React Component for Responsive Logo

```tsx
// components/logo.tsx
interface LogoProps {
  variant?: 'mark' | 'horizontal' | 'stacked';
  className?: string;
}

export function Logo({ variant = 'horizontal', className }: LogoProps) {
  const src = {
    mark: '/brand/logomark.svg',
    horizontal: '/brand/logo-horizontal.svg',
    stacked: '/brand/logo-stacked.svg',
  }[variant];

  // For dark mode, you can use CSS to swap or use next-themes
  return (
    <img 
      src={src} 
      alt="Logotheca" 
      className={className}
    />
  );
}
```

---

## Accessibility

- Maintain minimum contrast ratio of 4.5:1 for text
- Primary text (`stone-700` on `white`) passes WCAG AA
- Accent color (`amber-600`) should not be used for small text
- Always include alt text for logo images
- Ensure focus states are visible

---

## File Checklist

```
✓ logomark.svg
✓ logomark-dark.svg
✓ logo-horizontal.svg
✓ logo-horizontal-dark.svg
✓ logo-stacked.svg
✓ logo-stacked-dark.svg
✓ app-icon-light.svg
✓ app-icon-brand.svg
✓ app-icon-dark.svg
✓ favicon.svg
✓ BRAND_GUIDELINES.md (this file)
✓ tailwind.config.ts (extended)
```
