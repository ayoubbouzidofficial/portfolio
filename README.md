# ab. — Ayoub Bouzid, Vibe Coder

My personal portfolio. Designed, vibe coded and deployed from scratch.

**Live:** https://ayoub-bouzid.vercel.app

## Features
- Editorial design: oversized uppercase type (Inter Tight), rounded media cards, a floating navigation dock
- Dark and light mode (follows your system, remembers your choice)
- Works on phone, tablet and desktop
- Live project search (press `/`)
- Read the site in other languages with one click (Google Translate)
- Animated terminal hero, scroll reveals, and full `prefers-reduced-motion` support
- No framework, no build step: plain HTML, CSS and JavaScript

## Edit it
| What | Where |
|---|---|
| Projects | `projects.js` |
| WhatsApp / email for the contact buttons | `CONFIG` at the top of `main.js` |
| Text and sections | `index.html` |
| Colours, fonts, layout | `styles.css` |

## Run locally
```bash
python -m http.server 5173
```
Then open http://localhost:5173

## Deploy
Connected to Vercel: every push to `main` goes live automatically.
