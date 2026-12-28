# JurisCrono LMS — Pacote Completo para Vercel + Supabase

## Conteúdo do pacote
- `index.html`: Plataforma completa (Dias 1 a 21 + 28 quizzes / 280 questões + cadastro manual de aulas + acessibilidade de fonte + mesclagem segura do `localStorage` + `initSupabase()`).
- `api/config.js`: Função Serverless na Vercel que lê `SUPABASE_URL` e `SUPABASE_ANON_KEY` do ambiente do servidor.
- `supabase_schema.sql`: Script SQL completo com tabelas e políticas de segurança (RLS).
- `vercel.json`: Configuração de URLs limpas e cabeçalho de cache.
- `.gitignore`: Protege arquivos `.env` para não irem ao GitHub.
- `.env.example`: Modelo para testes locais (copie para `.env.local`).

## Passo a passo para publicar
1. **Supabase:** Crie um projeto gratuito no Supabase, abra **SQL Editor → New query** e execute o arquivo `supabase_schema.sql`.
2. **GitHub:** Suba todos os arquivos desta pasta para um repositório no GitHub (o `.gitignore` já evita enviar `.env`).
3. **Vercel:** Importe o repositório em **Add New… → Project**, mantenha **Framework Preset** como `Other` (Build Command e Output Directory vazios).
4. **Environment Variables (na Vercel):** Em **Settings → Environment Variables**, adicione:
   - `SUPABASE_URL` = URL do seu projeto no Supabase
   - `SUPABASE_ANON_KEY` = chave `anon public` do seu projeto no Supabase
   *(Nunca utilize a `service_role` key no front-end ou em `/api/config.js`.)*
5. Clique em **Deploy** (ou **Redeploy** após adicionar as variáveis).
