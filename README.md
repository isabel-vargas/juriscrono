# JurisCrono LMS — 5º Período Direito FASSEB

Projeto web hospedado na Vercel com integração ao Supabase (`public.aulas`, `public.quizzes`, `public.quiz_questoes`, `public.authorized_users` e `public.user_scores`) e envio de slides em PDF para `pdfs/` no GitHub.

## Estrutura principal
- `index.html` — Interface do aluno e painel administrativo (cronograma, player YouTube `<iframe>`, visualizador de PDF com conversão automática de URLs do GitHub, preservação ao editar aulas, quiz interno e histórico de notas).
- `api/github-upload-url.js` — Valida sessão/perfil de administrador e prepara o destino de `PUT` direto para a API de conteúdos do GitHub usando `GITHUB_TOKEN`, `GITHUB_REPO` e `GITHUB_BRANCH`.
- `api/upload-pdf.js` — Endpoint legada/fallback de upload de PDF.
- `api/config.js` — Retorna configuração pública do Supabase para o cliente.
- `supabase_schema.sql` — Schema e políticas de referência.
- `recuperar-senha.html` — Fluxo de recuperação de senha.

## Variáveis de ambiente na Vercel
- `GITHUB_TOKEN` (permissão Contents: Read and write)
- `GITHUB_REPO` (`owner/repo`)
- `GITHUB_BRANCH` (`main`)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
