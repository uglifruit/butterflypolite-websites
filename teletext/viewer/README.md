# Teletext receiver

The live preview is /teletext/viewer/ and is deliberately not linked from the existing site. It is public (not password protected) and marked noindex.

Put original .tti files in pages/ on branch pages-preview. File names can be arbitrary; page/subpage numbers are taken from PN and SC records. Keep PN page/subpage combinations unique. Page 100 is the index, and the built-in test page is replaced when a real 100 is present. Upload files without converting encoding or changing line endings. Reload after GitHub Pages deploys.

The browser lists the public GitHub directory once, then fetches the original files from the site in batches. No build step or backend. GitHub's unauthenticated API has rate limits and a 1,000-item directory limit. If discovery fails, pages.json can contain a JSON array of filenames as an optional static fallback. Direct numeric filenames (e.g. 200.tti) also work for manual page tuning. Local preview reads files in the browser without uploading.

Supports Level 1 base rows 0–24, both high-bit and ESC control encodings, comma characters in OL records, subpage carousels (timed CT; 8-second approximation for cycle mode), numeric keys, Fastext FL, hold, reveal and deep links. English G0 is assumed. Enhancement packets (rows 25+) are not decoded; national character options and broadcast-specific header substitutions are not implemented. The screen uses a generic monospace font for now. Test with original artwork before linking publicly.

The viewer and parser software are AGPL-3.0-only, using the upstream AGPL renderer @techandsoftware/teletext 0.14.0 from jsDelivr. Source: https://github.com/techandsoftware/teletext and https://www.npmjs.com/package/@techandsoftware/teletext/v/0.14.0 . License: https://www.gnu.org/licenses/agpl-3.0.html . Viewer source: https://github.com/uglifruit/butterflypolite-websites/tree/pages-preview/teletext/viewer . This software license is not a license for artwork, TTI files, or the rest of the website. No third-party artwork is included.
