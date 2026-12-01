# Viktor --- Visual Identity & Interface Design Guidelines

**Version:** 1.0\
**Applies to:** Viktor Chrome Extension\
**Platform:** Google Chrome · Manifest V3\
**Initial UI language:** Brazilian Portuguese (`pt-BR`)\
**Status:** Approved visual direction

## 1. Purpose

This document defines the visual identity of Viktor and the design rules
for every part of the Chrome extension: mascot, toolbar icon, floating
interface, menus, popup, settings pages, controls, and notifications.

The visual system must be **geometric, precise, minimal, dark, and
high-contrast**. Viktor should have a recognizable personality without
looking soft, rounded, or decorative.

## 2. Core Principles

1.  **Strict geometry:** use square corners and clearly defined
    geometric shapes.
2.  **No rounded corners:** never use rounded corners in icons, pages,
    panels, menus, buttons, cards, inputs, or any other extension
    component.
3.  **Roboto Mono only:** use Roboto Mono throughout the extension.
4.  **High contrast:** use dark backgrounds with light text and clear
    visual separation.
5.  **Minimalism:** show only information and controls relevant to the
    current state.
6.  **Consistency:** the mascot, toolbar icon, floating panel, popup,
    and settings must look like parts of one product.
7.  **Functional expression:** Viktor communicates determination and
    state, not hostility toward the user.

## 3. Brand Personality

Viktor is a determined focus companion. It should feel disciplined,
alert, direct, and dependable.

**Personality attributes:** determined, not aggressive; confident, not
intimidating; minimal, not unfinished; expressive, not cartoonishly
playful; protective, while respecting the user's control.

Avoid visual language that makes Viktor look cute, soft, bubbly,
luxurious, or overly futuristic.

## 4. Viktor Mascot

### 4.1 Concept

Viktor is represented by **the head of a small square robot only**. Do
not add a body. The head and every facial feature must be built from
hard-edged geometric shapes.

### 4.2 Shape rules

-   The head must be square or rectangular with sharp 90-degree corners.
-   Eyes, mouth, and other facial details must use geometric forms.
-   Do not use circles, ovals, capsules, rounded rectangles, curved
    corners, or soft organic shapes.
-   Do not use rounded strokes, line caps, or joins.
-   Prefer straight lines, rectangles, squares, and angular cut-outs.
-   Keep the silhouette bold and recognizable at small sizes.
-   Avoid details that become unclear when the icon is reduced.

**No rounded geometry is permitted in the Viktor icon.** This applies to
the head, eyes, mouth, outline, accessories, and state-specific details.

### 4.3 Expression

The default expression is angry or determined. It should communicate
concentration and resolve, not anger directed at the user. Use small
changes to the eyes, eyebrows, or mouth to communicate states while
keeping the underlying head design consistent.

### 4.4 Mascot states

  -----------------------------------------------------------------------
  State                   Appearance              Meaning
  ----------------------- ----------------------- -----------------------
  Ready                   Black head with white   Viktor is available
                          facial details
  Locked                  Black head with red     Focus protection is
                          facial details          active

  Exit attempt            Brief, sharper          A supported exit
                          expression or angular   attempt was detected
                          motion
  Unlock pending          Controlled visual       An unlock request is
                          change or countdown     waiting
                          detail
  Completed               Return to white facial  The focus session has
                          details                 ended
  -----------------------------------------------------------------------

Color must not be the only way to communicate a state. Pair colors with
clear text or another distinct indicator.

## 5. Color System

The interface is dark by default. Text and important details must remain
clearly visible against their backgrounds.

### 5.1 Core palette

  -----------------------------------------------------------------------
  Role                    Suggested value         Usage
  ----------------------- ----------------------- -----------------------
  Primary background      `#0A0A0A`               Main extension surfaces

  Secondary background    `#141414`               Nested surfaces

  Elevated surface        `#1C1C1C`               Menus, popups, grouped
                                                  content

  Primary text            `#F5F5F5`               Main text and labels

  Secondary text          `#B8B8B8`               Supporting information

  Muted text              `#8A8A8A`               Non-essential metadata
                                                  only

  Divider / border        `#3A3A3A`               Separators and
                                                  boundaries

  Ready detail            `#FFFFFF`               Ready-state mascot
                                                  details

  Locked accent           `#E53935`               Locked-state details
                                                  and relevant warnings

  Focus indicator         `#FFFFFF`               Keyboard focus, with a
                                                  clearly visible outline
  -----------------------------------------------------------------------

These are initial values. Any changes must preserve the dark/light
contrast strategy and be checked for accessibility.

### 5.2 Color rules

-   Use dark backgrounds for all primary extension surfaces.
-   Use light text for all important content.
-   Use white for the ready-state mascot details.
-   Use red selectively for the locked state and relevant warnings.
-   Do not use red as general decoration.
-   Do not use low-contrast gray for essential information.
-   Avoid gradients, glossy effects, neon glows, and decorative color
    effects.

## 6. Typography

### 6.1 Required typeface

**Roboto Mono is the only typeface for the entire extension.**

Use it for headings, body text, descriptions, buttons, control labels,
timers, numbers, settings, status messages, tooltips, and notifications.
Do not mix it with another display or body font.

### 6.2 Implementation

-   Bundle Roboto Mono locally where possible, so the interface does not
    depend on third-party network requests.
-   Use a monospace fallback.
-   Use available font weights deliberately; avoid excessive weight
    variation.

Suggested CSS:

``` css
:root {
  font-family: "Roboto Mono", monospace;
}
```

### 6.3 Hierarchy

Create hierarchy through size, weight, spacing, and contrast---not
decorative typefaces.

-   Headings: compact and strong.
-   Body: readable at normal extension UI sizes.
-   Metadata: smaller but legible.
-   Timer: prominent and easy to scan.
-   Buttons: concise action labels.

Avoid excessive uppercase text. Reserve it for short labels or
deliberate brand treatments.

## 7. Shape, Borders, and Components

### 7.1 Absolute corner rule

**All extension UI must use square corners. No rounded corners
anywhere.**

This applies to: - Toolbar and extension icons. - Floating Viktor
head. - Floating panel. - Popup windows and settings pages. - Menus and
dropdowns. - Buttons and toggles. - Text fields and selectors. - Cards,
containers, and notification surfaces. - Tooltips, badges, and status
indicators.

Use `border-radius: 0` for interface components. Do not use pill-shaped
controls or circular icon backgrounds.

### 7.2 Geometry and borders

-   Prefer rectangular layouts and aligned edges.
-   Use thin, precise borders to separate surfaces.
-   Use square separators and angular indicators.
-   Use spacing and alignment to create hierarchy.
-   Avoid ornamental outlines, soft shadows, and decorative shapes.

### 7.3 Buttons and controls

-   Use rectangular shapes with sharp corners.
-   Ensure clear contrast between labels and backgrounds.
-   Distinguish primary, secondary, disabled, and destructive actions.
-   Use square icons where icons are required.
-   Never use pill buttons, circular buttons, or rounded toggles.

Controls must remain understandable and accessible without relying on
color alone.

## 8. Extension Interface

### 8.1 Floating mascot

-   Display only the geometric robot head.
-   Keep it compact and recognizable.
-   Open the panel beside the mascot, not as a full-screen takeover.
-   Keep the mascot visible when the panel is closed.
-   Allow dragging while preserving its square visual form.
-   Keep a safe distance from browser and page edges.
-   Never place the mascot inside a rounded container or circular
    background.

### 8.2 Floating panel

-   Opens adjacent to the mascot.
-   Uses a dark rectangular surface with sharp corners.
-   Uses Roboto Mono for every text element.
-   Uses light text with strong contrast.
-   Uses square-edged sections and dividers.
-   Keeps content compact and task-focused.
-   Must not resemble a generic rounded chat bubble.

### 8.3 Popup and settings pages

-   Follow the same dark, geometric visual language.
-   Use consistent margins, spacing, typography, and borders.
-   Use rectangular sections and controls.
-   Separate headings, descriptions, and actions clearly.
-   Avoid rounded cards, soft panels, and decorative gradients.

### 8.4 Notifications and messages

-   Use concise, direct language.
-   Keep notification surfaces rectangular and high-contrast.
-   Use red only for a locked state, warning, or relevant restriction.
-   Avoid oversized modal dialogs for routine events.
-   Keep messages readable and do not obscure essential page content.

## 9. Iconography

All Viktor product icons must follow the same strict geometric
construction.

-   Use square, angular, hard-edged forms.
-   Avoid rounded line caps and joins.
-   Avoid circles, ovals, and rounded-square containers.
-   Keep silhouettes simple and legible at small sizes.
-   Use consistent stroke thickness and alignment.
-   Use white details for the ready state and red details for the locked
    state.
-   Do not add gradients, glow, bevels, or photorealistic effects.

For non-mascot interface icons, choose a consistent angular icon style.
If an icon set cannot meet the no-rounded-geometry rule, create or adapt
simple geometric icons instead.

## 10. Motion and Interaction

Motion must be subtle, brief, and purposeful.

-   Use short transitions for opening the panel and changing states.
-   Prefer angular or stepped motion that fits the geometric identity.
-   Avoid bouncing, elastic movement, wobble, or soft spring animations.
-   Make exit-attempt reactions noticeable but not disruptive.
-   Do not animate continuously without a meaningful state change.
-   Respect the user's reduced-motion preference.

Motion should reinforce meaning, not act as decoration.

## 11. Layout and Spacing

-   Use a consistent spacing scale and clear grid.
-   Align elements precisely.
-   Prefer straight edges and rectangular groupings.
-   Keep controls large enough to use comfortably.
-   Avoid crowding the mascot or panel.
-   Separate primary actions from secondary information.
-   Make the timer easy to identify at a glance.

The interface should feel precise and orderly, not cramped.

## 12. Accessibility and Readability

The dark visual identity must not compromise usability.

-   Maintain strong foreground/background contrast.
-   Validate text contrast against WCAG guidance.
-   Never use color as the sole state indicator.
-   Provide visible keyboard focus states.
-   Use semantic labels and accessible names for controls.
-   Keep text readable at normal browser zoom levels.
-   Respect reduced-motion preferences.
-   Ensure red status details remain distinguishable from the dark
    background.

## 13. Prohibited Visual Treatments

The following are explicitly prohibited:

-   Rounded corners of any kind.
-   Rounded buttons, pill controls, circular containers, or rounded
    cards.
-   Circular, oval, or soft organic shapes in the Viktor mascot.
-   Rounded icon strokes, caps, or joins.
-   Fonts other than Roboto Mono.
-   Light or white main interface backgrounds.
-   Low-contrast text on dark surfaces.
-   Gradients, glossy effects, neon glows, or excessive shadows.
-   Cute, bubbly, soft, or overly playful visual language.
-   Unnecessary decoration or visual clutter.
-   Animations that distract from the user's task.

## 14. Design Review Checklist

A visual change is compliant only if all applicable statements are true:

-   [ ] Every UI surface and component has sharp, square corners.
-   [ ] No icon or mascot detail uses rounded geometry.
-   [ ] The Viktor mascot is a robot head only, with no body.
-   [ ] The mascot has a black base with white ready-state details.
-   [ ] The locked mascot uses red facial details.
-   [ ] Roboto Mono is used throughout the extension.
-   [ ] Main surfaces are dark and important text is light.
-   [ ] Text and controls have strong, validated contrast.
-   [ ] State is not communicated by color alone.
-   [ ] Layouts are geometric, aligned, and uncluttered.
-   [ ] Motion is subtle and purposeful.
-   [ ] The floating panel opens beside the mascot.
-   [ ] Popup, settings, menus, and notifications follow the same design
    system.

## 15. Final Visual Definition

**Viktor is a strict geometric identity built around a black, square
robot head with a determined expression. Its ready state uses white
facial details; its locked state uses red facial details. The entire
extension uses Roboto Mono, dark backgrounds, light high-contrast text,
rectangular layouts, and sharp 90-degree corners. No rounded corners or
rounded shapes are allowed in the mascot, icons, pages, menus, or
controls.**

Every new screen and visual asset must follow these rules. When in
doubt, choose the simpler, darker, sharper, and more geometric solution.
