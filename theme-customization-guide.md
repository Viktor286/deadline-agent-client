# Visual Theme Customization Guide

This project uses Tailwind CSS v4 with CSS variables and OKLCH color space. Here's how to modify the theme:

# 🎨 Changing Colors

All colors are defined in src/app/globals.css using CSS variables. The project has both light mode (:root) and dark mode (.dark).

Color System Structure

Colors are defined using OKLCH format: oklch(lightness chroma hue)
- Lightness: 0-1 (0 = black, 1 = white)
- Chroma: 0-0.4 (saturation/intensity)
- Hue: 0-360 (color angle)

# How to Change Colors

Edit src/app/globals.css lines 48-115:

## Text Colors
```css
:root {
--foreground: oklch(0.145 0 0);        /* Main text (dark gray) */
--muted-foreground: oklch(0.556 0 0);  /* Secondary text */
--card-foreground: oklch(0.145 0 0);   /* Text on cards */
}

.dark {
--foreground: oklch(0.985 0 0);        /* Main text (light) */
--muted-foreground: oklch(0.708 0 0);  /* Dimmed text */
}
```

## Background Colors

```css
:root {
--background: oklch(1 0 0);            /* Page background (white) */
--card: oklch(1 0 0);                  /* Card background */
--muted: oklch(0.97 0 0);              /* Muted areas */
}

.dark {
--background: oklch(0.145 0 0);        /* Page background (dark) */
--card: oklch(0.205 0 0);              /* Cards (slightly lighter) */
--muted: oklch(0.269 0 0);             /* Muted areas */
}
```

## Border Colors

```css
:root {
--border: oklch(0.922 0 0);            /* Light gray border */
--ring: oklch(0.708 0 0);              /* Focus ring */
}

.dark {
--border: oklch(1 0 0 / 10%);          /* Translucent white */
--ring: oklch(0.556 0 0);              /* Gray focus ring */
}
```

## Accent Colors
```css
:root {
--primary: oklch(0.205 0 0);           /* Primary actions (dark) */
--primary-foreground: oklch(0.985 0 0); /* Text on primary */
--destructive: oklch(0.577 0.245 27.325); /* Red for delete */
--accent: oklch(0.97 0 0);             /* Accent background */
}
```

Example: Make Background Blue-Tinted
```css
:root {
--background: oklch(0.98 0.02 240);    /* Very light blue */
}

.dark {
--background: oklch(0.15 0.03 240);    /* Dark blue-gray */
}
```
Example: Colorful Borders
```css
:root {
--border: oklch(0.8 0.1 180);          /* Cyan border */
}
```

# 📏 Adjusting Sizes

## Border Radius

Edit src/app/globals.css line 49:
```css
:root {
--radius: 0.625rem;  /* Base radius (10px) */
}
```
This automatically scales all radius sizes:
- rounded-sm → 6px
- rounded-md → 8px
- rounded-lg → 10px (base)
- rounded-xl → 14px
- rounded-2xl → 18px

Make everything rounder:
--radius: 1rem;  /* 16px */

Make everything sharper:
--radius: 0.25rem;  /* 4px */

## Spacing & Typography

Spacing is controlled by Tailwind's default scale. To customize, you would need to:

1. Create tailwind.config.ts (currently doesn't exist)
2. Extend the theme:
```js
import type { Config } from "tailwindcss";

export default {
content: [
"./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
"./src/components/**/*.{js,ts,jsx,tsx,mdx}",
"./src/app/**/*.{js,ts,jsx,tsx,mdx}",
],
theme: {
extend: {
spacing: {
'18': '4.5rem',  // Add custom spacing
},
fontSize: {
'2xs': '0.625rem',  // Add tiny text size
},
},
},
} satisfies Config;
```
## Font Sizes in Components

Fonts are set using Tailwind utility classes in components. For example, in SubtaskItem.tsx:86:

  <h3 className="font-medium text-lg flex-1">  {/* text-lg = 18px */}

Available sizes:
- text-xs → 12px
- text-sm → 14px
- text-base → 16px (default)
- text-lg → 18px
- text-xl → 20px
- text-2xl → 24px

# 🔧 Quick Reference

Where Components Get Colors

Components use semantic color classes from globals.css:
```js
className="bg-background text-foreground"     // Page background + text
className="bg-card text-card-foreground"      // Card background + text
className="text-muted-foreground"              // Dimmed text
className="border-border"                      // Borders
className="bg-destructive text-destructive-foreground" // Delete buttons
```

These automatically work in both light and dark mode because CSS variables switch in .dark class.

Common Modifications

Warmer color scheme:
```css
:root {
--background: oklch(0.98 0.01 60);     /* Warm white */
--foreground: oklch(0.2 0.02 40);      /* Warm dark */
}

Higher contrast:
:root {
--foreground: oklch(0.05 0 0);         /* Darker text */
--muted-foreground: oklch(0.45 0 0);   /* Darker muted */
}
```

Bigger UI elements: Search components for size classes like `h-16 w-8 (e.g., SubtaskItem.tsx:57)` and increase them.

All changes in `globals.css` apply instantly across the entire app.

# Example

Goal: change color of a progress bar.

## Option 1: Use Tailwind's Built-in Green (Simplest)

Change line 24 in progress.tsx:
```tsx
className="bg-green-500 h-full w-full flex-1 transition-all"
```
Pros: Immediate, no CSS variable setup needed
Cons: Hardcoded color, won't adapt to light/dark mode automatically

## Option 2: Create a Dedicated Progress Color Variable (Recommended)

Step 1: Add to src/app/globals.css after line 67 (in :root):

```css
:root {
--progress: oklch(0.65 0.25 145);  /* Green */
}

.dark {
--progress: oklch(0.7 0.22 150);   /* Lighter green for dark mode */
}
```

Step 2: Add to the @theme inline section (after line 34):
```css
@theme inline {
--color-progress: var(--progress);
}
```

Step 3: Change line 24 in progress.tsx:
```tsx
className="bg-progress h-full w-full flex-1 transition-all"
```
Pros: Consistent with project's theming system, works in light/dark mode
Cons: Requires changes in two files

## Option 3: Redefine Primary Color (Affects Entire App)

In src/app/globals.css lines 56 & 90:
```css
:root {
--primary: oklch(0.65 0.25 145);  /* Green instead of dark gray */
}

.dark {
--primary: oklch(0.7 0.22 150);   /* Light green */
}
```
Pros: One change
Cons: Changes ALL primary-colored elements (buttons, focus states, etc.)

Green Color Reference (OKLCH)

- oklch(0.5 0.2 145) → Dark green
- oklch(0.65 0.25 145) → Medium green (recommended)
- oklch(0.75 0.22 150) → Light green
- oklch(0.85 0.15 155) → Very light green

My recommendation: Option 2 - it keeps progress bars independent from other UI elements and follows the project's CSS variable pattern.