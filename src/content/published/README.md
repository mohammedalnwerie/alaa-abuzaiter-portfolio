Snapshots published from the admin panel. `null` means "use the default in src/content/*.ts".
The deploy workflow fills these files with `scripts/pull_content.js` before building; the committed
copies stay `null`, so do not edit or commit changes to them. See docs/ADMIN_PANEL.md.
