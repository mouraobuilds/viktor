# Viktor — Visual Identity

## Purpose

This document defines the visual direction for Viktor's mascot, icons, floating interface, panels, controls, and notifications. Consult it whenever changing the appearance or visual behavior of the product.

Viktor's visual identity is **geometric, precise, minimal, dark, and high-contrast**. The design should feel determined and dependable without appearing hostile, soft, decorative, or excessively futuristic.

## Brand personality

Viktor is a focused companion: disciplined, alert, direct, confident, and protective while respecting the user's agency. Its expression communicates resolve toward the task, never anger directed at the person using it.

Avoid cute, bubbly, luxurious, intimidating, or overly playful visual language. Prefer expressive restraint and a recognizable silhouette over decoration.

## Mascot and expression

- Viktor is represented by **the head of a small square robot only**; the identity has no body.
- Use a bold square or rectangular head with hard-edged geometric facial features.
- The default expression is determined and concentrated, not aggressive.
- Keep the silhouette recognizable at small sizes; omit details that become indistinct when reduced.
- Small changes to the eyes, brows, or mouth may express state while preserving the same underlying character.
- The mascot and its facial details must not use rounded geometry.

### States

| State          | Appearance                                 | Meaning                               |
| -------------- | ------------------------------------------ | ------------------------------------- |
| Ready          | Black head with white facial details       | Viktor is available                   |
| Locked         | Black head with red facial details         | Focus protection is active            |
| Exit attempt   | Brief sharper expression or angular motion | A supported exit attempt was detected |
| Unlock pending | Restrained visual change or countdown cue  | An unlock request is waiting          |
| Completed      | Return to white facial details             | The focus session has ended           |

Never communicate state through color alone; pair color with readable text or another distinct visual cue.

## Color palette

The interface is dark by default. Preserve strong separation between surfaces and clear, readable foreground text.

| Role                 | Color     | Visual use                                    |
| -------------------- | --------- | --------------------------------------------- |
| Primary background   | `#0A0A0A` | Main surfaces                                 |
| Secondary background | `#141414` | Nested surfaces                               |
| Elevated surface     | `#1C1C1C` | Menus and grouped content                     |
| Primary text         | `#F5F5F5` | Main copy and labels                          |
| Secondary text       | `#B8B8B8` | Supporting information                        |
| Muted text           | `#8A8A8A` | Non-essential metadata only                   |
| Divider and border   | `#3A3A3A` | Surface boundaries                            |
| Ready detail         | `#FFFFFF` | Ready-state mascot details and focus emphasis |
| Locked accent        | `#E53935` | Locked-state details and relevant warnings    |

Use red selectively; it is a state accent, not general decoration. Do not use low-contrast gray for essential information. Avoid gradients, glossy effects, neon glows, and decorative color effects.

## Typography

The visual direction uses **Roboto Mono** throughout Viktor's interface. Its monospaced character supports the product's precise, deliberate tone. Maintain a clear typographic hierarchy through size, weight, spacing, and contrast rather than introducing display-font contrasts.

- Headings should be compact and confident.
- Body copy should remain comfortable to read at ordinary interface sizes.
- Metadata may be smaller, but must remain legible.
- Timers should be prominent and easy to scan.
- Action labels should be concise; avoid excessive uppercase text.

## Geometry, surfaces, and controls

Viktor uses strict rectangular geometry and sharp 90-degree corners. No rounded corners are permitted on the mascot, icons, panels, menus, buttons, cards, inputs, selectors, notifications, or other interface surfaces.

- Prefer straight edges, aligned rectangular groupings, angular cut-outs, and precise borders.
- Separate surfaces with thin, clear boundaries and spacing rather than ornamental outlines or soft shadows.
- Controls should be rectangular, high-contrast, and visually distinguishable by purpose and state.
- Avoid pill-shaped controls, circular icon containers, rounded toggles, and soft organic shapes.
- Keep primary actions visually distinct from secondary information.

## Interface composition

The floating mascot is compact, recognizable, and visually independent from the host page. The panel belongs beside the mascot and should feel like a compact extension of the same character—not a full-screen takeover or generic chat bubble. Keep the mascot visible when the panel is closed and avoid obscuring important page content.

Panels, menus, settings, and notifications share the same dark, geometric visual language. Use consistent alignment, spacing, borders, and hierarchy. Show only information and controls relevant to the current state; avoid crowding and visual clutter.

## Iconography

Use simple, hard-edged forms with consistent visual weight and alignment. The mascot's ready state uses white details; its locked state uses red details against the black head. Non-mascot icons should follow a compatible angular style and remain legible at small sizes.

Avoid circles, ovals, rounded strokes or joins, gradients, glow, bevels, and photorealistic treatments.

## Motion and state changes

Motion is brief, subtle, and purposeful. It should clarify a state transition or interaction, not decorate the interface.

- Keep panel and state transitions short.
- Prefer crisp or angular movement over bouncing, elastic, wobbling, or spring-like effects.
- Make an exit-attempt reaction noticeable without being disruptive.
- Avoid continuous animation without a meaningful state change.
- Honor reduced-motion preferences.

## Accessibility and visual readability

The dark visual identity must not compromise usability.

- Maintain strong foreground/background contrast and distinguishable red details against dark surfaces.
- Do not rely on color alone to communicate state.
- Make keyboard focus visually clear and distinct from hover or selected states.
- Keep text readable at ordinary browser zoom and preserve clear spacing and alignment.
- Ensure controls and status changes have clear visible labels or indicators.
- Reduce or remove non-essential motion when reduced motion is preferred.

## Prohibited visual treatments

- Rounded corners, pill controls, circular containers, or rounded cards.
- Circular, oval, or soft organic forms in the Viktor mascot.
- Rounded icon strokes, caps, or joins.
- Fonts that conflict with the Roboto Mono visual direction.
- Light or white primary interface backgrounds.
- Low-contrast essential text or status conveyed only by color.
- Gradients, glossy effects, neon glows, excessive shadows, or photorealistic imagery.
- Cute, bubbly, hostile, or overly playful expressions.
- Unnecessary decoration, visual clutter, or distracting animation.

## Visual summary

Viktor is a black, square robot head with a determined expression. White facial details signify readiness; red details signify an active lock. The surrounding interface is dark, high-contrast, monospaced, rectangular, and precisely aligned, with no rounded geometry. Its visual personality is firm but respectful, and its motion is restrained and meaningful.
