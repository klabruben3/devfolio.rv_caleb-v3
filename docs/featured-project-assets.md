# Featured project assets

The homepage, project selector and detail heading share `ProjectIcon`.
These are existing official public product assets, copied without changing their
bytes. No client/family images, new logos or demo artwork are used.

| Product | Local asset | Source revision and path | Git blob SHA-1 |
| --- | --- | --- | --- |
| Academiq | `public/project-icons/academiq.png` | [Academiq f8c8df0, public/logo.png](https://github.com/klabruben3/Academiq/blob/f8c8df05c524a7839cba17d71d23f88f3c4795df/public/logo.png) | `afe89d2e0a9997ca65b8ad8df2760bbd43cd220f` |
| North Star | `public/project-icons/north-star.png` | [northstar e0f8804, public/icon.png](https://github.com/klabruben3/northstar/blob/e0f880458bb512a55ae84c880e8f8aaf70d9a8e3/public/icon.png) | `895a6b93abd369bf4a0d591869db807ea2a182aa` |
| Null Origin Works | `public/project-icons/null-origin-works.svg` | [nullorigin d21a811, public/brand/works/icon.svg](https://github.com/klabruben3/nullorigin/blob/d21a8118fa055359668a09ddb24e9ec99cabd1d1/public/brand/works/icon.svg) | `f38642051a438188d63d9283095b4b49d1c7b572` |
| Devfolio v3 | Existing `public/icon.png` | [Devfolio 89da5c2, existing public icon](https://github.com/klabruben3/devfolio.rv_caleb-v3/blob/89da5c2591af211b0326b8a72f09748fe5a2d61e/public/icon.png) | `3d631148fd3a1da18d7d655b78e717a490fe66e5` |

North Star's `app/brand-icon.tsx` uses `/icon.png`. Null Origin's public
`ProductIcon` maps Works to its Works brand assets. The Works SVG includes its
official light/dark variants; a matching neutral backplate keeps the transparent
artwork legible on the portfolio's existing dark canvas. The SVG is unchanged.
Projects without an approved asset have a plain “No icon” label, not a new logo.
The Medusa repository's favicon repeats the Academiq mark; no distinct Medusa
product mark was confirmed, so its case study keeps the labelled fallback.
Native mobile select options remain text for accessibility; the selected product's
same icon appears beside the select. Desktop selector entries each show the icon.

Selection is stored as `/projects?project=academiq`, `northstar`, `nullorigin`,
`medusa` or `devfolio`. Unknown IDs safely show Academiq. The existing `nullorigin`
detail is named Null Origin Works; its workflow evidence and limitations remain.

Medusa's “How I tested it” cites the [14 November 2026 parser record](https://github.com/klabruben3/medusa/blob/2fc7b6b5c9070ab58040ea793670ccd6c64f2a2c/docs/academic-job-journal.md#L23).
It reports 19 local document cases: 14 normalised, five handled limitations and
parent-process completion. It is historical parser evidence, not a fresh run,
hosted AI accuracy or 19 successful academic imports.
