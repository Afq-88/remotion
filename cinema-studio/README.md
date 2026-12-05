# سينما الدعوات · Cinematic Invitation Studio

A rebuild of the invitation studio around one idea: **an invitation is a short film.**
Vanilla JS + Vite, no framework. Everything renders on a canvas and is deterministic, so the studio preview, the guest player and the MP4 export are frame-identical.

```
npm install
npm run dev      # studio at /, guest player at /film.html#<film>
npm run build    # static site in dist/ (deploy anywhere)
npm run fonts    # re-copy self-hosted fonts from @fontsource
```

## Architecture
| file | role |
|---|---|
| `src/engine/plates.js` | six procedural matte-painted worlds (palace night, Riviera impasto, desert dunes, watercolour garden, art-deco noir, Gulf heritage), built as 4 parallax depth layers with an overscan |
| `src/engine/render.js` | frame(t): camera moves + per-shot angles, title typography (rise / ink mask / gold shine / tracking / glow), transitions (dissolve, dip, light-leak flash, soft wipe, cut), and post (colour grade via blend modes, film grain, gate weave, flicker, light leaks, anamorphic flare, vignette, letterbox) |
| `src/engine/genres.js` | treatments: complete, art-directed film languages (world, palette, grade, stock, type set, shot list, score) |
| `src/engine/script.js` | copywriting engine: occasions × tones × languages (AR / EN / bilingual), Hijri date, Arabic-Indic digits, per-line overrides |
| `src/engine/score.js` | a composer that scores the cut: chords on the bar, energy per scene, a riser landing on the names reveal with a hit + shimmer, a motif spelled from the names, final resolve; the same events play live or render offline |
| `src/engine/export.js` | frame-accurate export: WebCodecs + mediabunny → MP4 (H.264 + AAC/Opus) or WebM, 1080p/720p, 24/30 fps |
| `src/engine/director.js` | review with one-click fixes: reading time, hero beat, rhythm, repeated camera moves, transition grammar, contrast, fit, completeness, format |
| `src/engine/film.js` | film model, treatments, share links (the whole film zlib-compressed into the URL hash — no server) |
| `src/studio/*` | editor: viewer + transport, timeline (drag to reorder, drag edges to trim, cue lane), panels |
| `src/player/*` | guest page: splash → film with music → details sheet (map, .ics calendar, WhatsApp RSVP, countdown, personal greeting) |

Fonts (Aref Ruqaa, Amiri, Reem Kufi, El Messiri, IBM Plex Sans Arabic, Playfair, Cormorant, Great Vibes, Cinzel, Bodoni Moda, Marcellus) are self-hosted from @fontsource (OFL) so canvas export never depends on a CDN.
