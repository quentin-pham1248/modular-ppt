---
name: design-modular-slide
description: Automatically design executive corporate presentation slides or full decks as validated JSON ready to import into Modular Deck Studio and export to native PowerPoint (.pptx). Use whenever the user asks a coding agent to create, draft, or generate slides or a report deck for this project.
---

# Design Modular Corporate Slide / Deck

Follow these steps whenever generating slides or a deck for Modular Deck Studio:

1. **Read the authoritative contract** at `docs/AGENT_SLIDE_AUTHORING.md` (12 layouts, 12 component types, asymmetric `moduleWeights`, recursive `subModules`, `showTitle`, and safe Vietnamese icon names).
2. **Apply corporate consulting design standards**:
   - Write an **Action Title** stating the key takeaway/conclusion (not a generic section name).
   - Decompose the slide into **2–4 MECE modules** supporting that Action Title.
   - Keep bullets concise (1 line, ≤ 15 words each).
   - Combine visuals (KPI, chart, progress-bar, mini-steps) with a brief `callout` ("So what?") and `source` footer.
   - Use `subModules` (`subDirection: "vertical" | "horizontal"`) and asymmetric `moduleWeights` (e.g. `[1, 1, 2]`) when one region needs more visual emphasis; set `showTitle: false` on compact sub-modules containing a single KPI/icon/callout to reclaim space.
3. **Output clean JSON**:
   - Save a single slide JSON (`{ kicker, actionTitle, subtitle, layoutId, moduleWeights?, source, modules }`) OR a full deck JSON (`{ title, slides: [...] }`) under `decks/` (e.g. `decks/<slug>.json`).
   - Do not include raw `id` strings unless referencing cross-entity IDs — the app auto-generates unique IDs on import.
4. **Validate before returning**:
   - Run `node scripts/validate-deck.mjs decks/<slug>.json`.
   - Fix any reported schema/layout/chart issues and re-run until validation exits with code `0`.
5. **Hand off clearly**:
   - Give the user the file path and remind them they can click **`Nhập JSON`** in the running app to load, edit visually, and export `.pptx`.
