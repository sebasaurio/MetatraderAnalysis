# Metatrader Analyzer — App

This folder contains the React + Vite application. Full project documentation (features, usage, stack and license) lives in the repository root:

- [README.md](../README.md) (English)
- [README.es.md](../README.es.md) (Español)

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
npm run preview  # preview production build
npm run lint     # ESLint
```

The app is local-first: reports are parsed in the browser, state lives in Zustand and heavy calculations run in Web Workers.
