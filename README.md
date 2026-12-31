# JurisCrono LMS — Angular 22

Projeto migrado para Angular 22 (standalone components, Signals, zoneless change detection) mantendo as rotas serverless em `api/` e os scripts SQL do Supabase.

## Build local
```bash
npm install
npm run build
```

## Deploy na Vercel
- Build Command: `npm run build`
- Output Directory: `dist/juriscrono-lms/browser`
- Configure `SUPABASE_URL` e `SUPABASE_ANON_KEY` nas variáveis de ambiente da Vercel.
