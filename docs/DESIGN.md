# Ducktility — Product Design System

> A fan-made template studio: quiet white surfaces, image-first cards, fast mobile flows, and enough color to make sharing feel light.

Ducktility is not a decorative SaaS landing page. The interface exists to help fans discover, fill, collect, combine, and share preference-chart templates. The chart is always the visual hero; Ducktility chrome stays quiet.

The product borrows Pinterest's image-first discovery, Canva's approachable template creation, and Typeform's focused response flow, but keeps a compact mobile-first density for fandom sharing.

## Design Principles

1. **Charts First**
   User-created charts, template thumbnails, uploaded images, and final results carry the visual weight. Do not let decorative brand assets compete with them.

2. **Fast Before Fancy**
   Most users arrive from a shared link. Every response flow should expose the next action immediately: upload, choose, next, save, share.

3. **Creators Keep Credit**
   Template author, source handle, and service watermark should feel native to the UI and exported image, not like legal fine print.

4. **Mobile Is The Default**
   Desktop can add gallery density and editor panels, but mobile cannot be a reduced version. Bottom sheets, sticky actions, and large upload targets are core patterns.

5. **Platform UI Stays Quiet**
   Use neutral surfaces and restrained controls so fan-made content can be visually diverse without fighting the app frame.

## Reference Mix

| Area                  | Primary Reference   | Use                                                                            |
| --------------------- | ------------------- | ------------------------------------------------------------------------------ |
| Component language    | SOCAR Frame 2.0 (+ Toss / 세탁특공대) | Type role ladder(700/600/400), radius roles, press feedback, one blue action color, 1px hairline depth, bottom sheets |
| Gallery and discovery | Pinterest           | Image-first grid, quick scanning, soft cards, minimal chrome                   |
| Template creation     | Canva               | Template-first creation, approachable controls, clear panels                   |
| Response flow         | Typeform            | One decision at a time, clear progress, low-friction completion                |
| Creator collections   | Are.na              | Quiet archives, source/credit awareness, content-led pages                     |

## Color Direction

The base system is the Korean-app look (Toss, 세탁특공대): white surfaces, a cool near-neutral grey ramp, and one confident blue reserved for actions. Not warm/beige, not pastel-heavy, and never a blue-themed page.

| Role         | Token                 | Value     | Notes                                    |
| ------------ | --------------------- | --------- | ---------------------------------------- |
| Canvas       | `--color-background`  | `#ffffff` | Default app surface                      |
| Paper        | `--color-grey-50`     | `#f2f4f6` | Inputs, quiet cards, empty states        |
| Border       | `--color-grey-100`    | `#e5e8eb` | Dividers and card borders (hairline)     |
| Ink          | `--color-grey-700`    | `#191f28` | Primary text and dark buttons            |
| Muted text   | `--color-grey-500`    | `#6b7684` | Descriptions and helper text             |
| Sub text     | `--color-grey-400`    | `#8b95a1` | Metadata, timestamps                     |
| Brand action | `--color-brand`       | `#3377ff` | Submit, share, selected states           |
| Positive     | `--color-positive`    | `#16a34a` | Success text/icon (`-weak` tint surface, `-strong` pressed) |
| Caution      | `--color-caution`     | `#ea580c` | Warnings (`-weak`/`-strong` ladder)      |
| Negative     | `--color-negative`    | `#e5484d` | Delete/remove, errors (`-weak`/`-strong` ladder; alias `--color-destructive`) |
| Pressed      | `--color-pressed`     | `rgba(27,29,31,.06)` | Press overlay on light surfaces (`-dark` on filled) |

Blue is an action signal, not a page theme. Avoid large blue sections, blue gradients, and blue-tinted backgrounds. The app should read as a white gallery/workbench where images and templates provide the color — the Toss discipline: greys carry the structure, blue appears exactly where you can act.

## Typography

Use Pretendard as the product face because Korean, English, and Japanese fan content must remain readable. Display fonts can appear inside exported templates, not in the core app UI.

Type is a fixed role ladder (SOCAR Frame 2.0 convention), implemented as `text-*` tokens in `styles.css`. **Arbitrary pixel values (`text-[15px]`) are forbidden in routes** — pick the nearest role instead.

| Role ladder | Size / LH / Weight        | Use                                    |
| ----------- | ------------------------- | -------------------------------------- |
| display1-2  | 40/50/700 · 36/44/700     | Rare — marketing surfaces only         |
| heading1-4  | 26→20px / 700             | Page titles (heading2), section titles |
| title1-4    | 18→13px / 600             | Card titles, buttons, emphasized rows  |
| body1-4     | 18→13px / 400             | Descriptions, forms, list text         |
| caption1-4  | 12·10px / 600·500·400     | Metadata, helper labels, badges        |

Weight discipline: **Heading 700 / Title 600 / Body 400.** Never reach for `font-extrabold`/`font-black` — hierarchy comes from the ladder, not from stacking weight. Numbers render semibold with their unit label in regular (e.g. **1,247** 참여).

Do not use oversized marketing headlines in product flows. A shared-link visitor should see the template or upload action before any large brand statement.

## Shape And Density

Radius is a fixed role set (`--radius-*` tokens in `styles.css`). **Do not use raw `rounded-lg`/`rounded-xl`/`rounded-2xl` in routes** — use the role class.

| Element              | Token / Radius        | Notes                                             |
| -------------------- | --------------------- | ------------------------------------------------- |
| Cards / thumbnails   | `rounded-card` 16px   | Lists, panels, template thumbnails                |
| Buttons              | `rounded-btn` 12px (`-sm` 10px) | Full-width filled CTA, compact actions  |
| Inputs / selection cards | `rounded-field` 14px | Form inputs, selectable option cards           |
| Bottom sheets/modals | `rounded-sheet` 24px  | Top corners; familiar Korean-app behavior         |
| Pills/chips          | `rounded-full`        | Categories, visibility labels, status             |

Avoid 32px default cards in dense product UI. Large radii are only for large image previews or marketing blocks. Headings are confident bold (700) — type carries hierarchy so surfaces can stay flat and quiet.

### Depth And Press Feedback

Depth is 1px hairlines (`border-line`) and paper washes (`bg-paper`, `bg-grey-25`) — never drop shadows on cards. The signature interaction is **press feedback**: every interactive surface uses `pressable` (scale 96%, rows/chips/cards) or `pressable-btn` (scale 92%, filled buttons). Hover states are secondary hints; press carries the tactile feel. Motion is short and standard (100–150ms, standard easing) — no spring, no bounce.

## Breakpoints And Screen Layout

Tailwind default breakpoints are the contract: `sm` 640 / `md` 768 / `lg` 1024 / `xl` 1280. The app shell is `max-w-6xl` (1152px) with 16px side padding at every width.

**Implementation order: PC first, then mobile.** The `lg`+ layout of every screen is the current build target and must be fully specified; the mobile collapse below is documented now but refined in a later phase. Utilities stay mobile-first syntax (`lg:grid-cols-…`) even though PC is built first.

| Screen                        | Base (mobile, later phase)         | `md` 768                  | `lg` 1024 (build target)                          |
| ----------------------------- | ---------------------------------- | ------------------------- | ------------------------------------------------- |
| Gallery `/`                   | 2-col template grid                | 3-col grid, header search | 4-col grid, quick-stats beside title              |
| Template detail `/t/$id`      | Single column, sticky bottom CTA   | —                         | 2-col: preview left, meta + CTA aside (340px)     |
| Response flow `/r` `/s` `/collect` | Single column ≤520px, sticky bottom action | —            | Same ≤520px column centered; summary aside (340px) |
| Result `/result` `/share`     | Chart hero ≤480px, actions stacked below | —                  | Chart centered, share actions aside               |
| Create/forms `/new` `/publish` `/login` `/me` | Single column ≤520px | —                     | Form column + context aside (340px) via `Page`    |
| Editor `/editor`              | Later phase (bottom tab + sheets)  | —                         | 3-pane: block palette left, canvas center, properties right |

Rules of thumb: the aside column appears only at `lg`+ (340px fixed, sticky). Grids gain columns at `md`/`lg`, never change card anatomy. Touch targets stay ≥36px at every width because PC users still get press feedback.

## Screen Patterns

### Gallery

Use a Pinterest-like grid. The thumbnail is the content. Title, creator, usage count, and category should be secondary.

Required patterns:

- Responsive 2-column mobile grid, 3-5 columns desktop.
- Template thumbnail first, text below or overlay only when readable.
- Primary action: `이 양식으로 만들기`.
- Filters as compact chips, not heavy tabs.
- Creator credit visible on detail pages.

### Response Flow

Use a Typeform-like focus model. One step should have one obvious action.

Required patterns:

- Sticky progress bar.
- Large upload/choose area.
- Sticky bottom action.
- No login wall before submitting.
- Save/share benefits can appear only after completion.

### Editor

Use Canva's structure, but narrower and more opinionated.

Desktop:

- Left: blocks/templates/options.
- Center: canvas preview.
- Right: selected block properties.
- Top: save, preview, visibility, publish.

Mobile:

- Canvas preview first.
- Bottom tab bar for blocks, style, options, publish.
- Bottom sheets for editing properties.

### Result And Sharing

The final chart is the hero. Controls should be stacked below it.

Primary actions:

- `이미지 저장`
- `X에 올리기`
- `이 양식으로 나도 만들기`

The service watermark and creator credit should be visible but small.

## Do

- Use real chart examples instead of abstract illustrations.
- Keep the app shell white or warm off-white.
- Use blue only for active states and strong actions.
- Make upload, save, and share controls large enough for mobile thumbs.
- Preserve creator attribution in UI and exported images.
- Design empty states around the next useful action.

## Don't

- Do not use 3D decorative illustrations as the primary product visual.
- Do not make the UI more colorful than the user-created chart.
- Do not place UI cards inside larger decorative cards.
- Do not use a large hero section as the first screen of the app experience.
- Do not use broad gradients, glow effects, or one-note blue/purple palettes.
- Do not hide the result behind explanations, onboarding copy, or login prompts.

## Working Summary

Ducktility should feel like:

> Canva-like creation, Typeform-like response, Pinterest-like discovery — delivered in a SOCAR Frame/Toss component language (cool neutral greys, a fixed type role ladder, one action blue, press feedback), with fan-made charts as the main visual identity. Built PC-first, collapsed to mobile in a later phase.
