# AGENTS.md

## How to run the app
Open `index.html` in any modern browser. No build step or server required.

## How to install dependencies
None. The app is vanilla HTML/CSS/JS with zero dependencies.

## How to run tests / checks
No test framework is configured. Manually verify by opening `index.html` and exercising:
- Adding, editing, deleting tasks in all 3 columns
- Dragging cards within and between columns
- Cycling status via the colored dot
- Clear done confirmation
- Page refresh — all data should persist from localStorage

## Important folders
- `/` — root contains all 3 source files (`index.html`, `style.css`, `script.js`)

## Style conventions
- JavaScript: ES6+, single quotes, 2-space indentation, no semicolons
- CSS: 2-space indentation, selector blocks separated by blank lines
- HTML: 2-space indentation, lowercase tags and attributes
- ID attributes are camelCase, class names are kebab-case, data attributes are kebab-case

## Environment variables
None. The app has no backend or build pipeline.

## Safety rules
- Never log, commit, or display localStorage contents in console output
- Never expose internal state variables (`todos`, `STORAGE_KEY`) in user-facing UI text
- All user text rendered via `escapeHtml()` to prevent XSS — never skip this when adding new card text output
- Do not store sensitive data in localStorage — it is plaintext in the browser
