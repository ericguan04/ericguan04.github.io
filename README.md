# Eric Guan — Personal Website

A minimalist, editorial-science personal website built with **Vite + React + TypeScript + Tailwind CSS**, featuring an interactive **Cryo (100 K) ↔ Room-Temperature (298 K) Protein Conformational Ensemble** visualization.

## Running Locally

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal (typically `http://localhost:5173`).

## Editing Content

Most text, projects, timeline entries, honors, and links live in a single data file:

- `src/data/profile.ts` — Bio, research & project cards, trajectory, honors, and toolkit
- `src/components/ProteinEnsembleCanvas.tsx` — Interactive 3D cryo-to-RT protein ensemble visualization
- `public/Eric_Guan_CV.pdf` — Linked CV file (replace if you'd like to update or redact contact details)

## Privacy Note

`.gitignore` is pre-configured to exclude your original transcript and personal statement PDFs from Git so private academic records are never accidentally committed.

## Deploying

### Vercel (fastest)
1. Push this repository to GitHub.
2. Import the repository on [vercel.com](https://vercel.com) — Vite is detected automatically.

### GitHub Pages (`ericguan04.github.io`)
1. Run `npm run build` (outputs static files to `dist/`).
2. Deploy `dist/` via GitHub Actions or your GitHub Pages repository settings.
