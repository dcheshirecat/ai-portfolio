# AI portfolio

Daniel Wolfson Landau's portfolio of work made with AI: https://dcheshirecat.github.io/ai-portfolio/

A static site with no build step. To run it locally: `python3 -m http.server`, then open http://localhost:8000.

- `index.html`: the page
- `viewer.js`: the 3D stage (three.js), with the wireframe, clay and paint views and the moving skirt and hair
- `tiella.glb`, `tiella.webp`: the character model and its paint
- `apps/`: four apps that run on the page. Each `demo.js` holds sample data, and `demo-storage.js` keeps everything in memory, so nothing a visitor enters is saved. Cross Stitch Studio's home and creator are in `studio.js` and `studio.css`
- `vendor/`: three.js and its loaders (MIT)

The artwork, character and apps belong to Daniel Wolfson Landau.
