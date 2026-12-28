// api/github-upload-url.js — Prepara destino de envio direto ao GitHub usando env vars da Vercel
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const githubToken = process.env.GITHUB_TOKEN;
  const githubRepo = process.env.GITHUB_REPO; // formato: owner/repo
  const githubBranch = process.env.GITHUB_BRANCH || 'main';
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

  if (!githubToken || !githubRepo) {
    return res.status(500).json({
      error: 'Variáveis GITHUB_TOKEN e GITHUB_REPO não configuradas na Vercel.'
    });
  }

  if (supabaseUrl && supabaseAnonKey) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return res.status(401).json({ error: 'Sessão ausente. Faça login como Admin.' });
    }

    const userResp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${token}`
      }
    });
    if (!userResp.ok) {
      return res.status(401).json({ error: 'Token inválido ou expirado.' });
    }
    const authUser = await userResp.json();
    const email = (authUser.email || '').toLowerCase();

    const profileResp = await fetch(
      `${supabaseUrl}/rest/v1/authorized_users?email=eq.${encodeURIComponent(email)}&select=role,active`,
      {
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${token}`
        }
      }
    );
    const profiles = profileResp.ok ? await profileResp.json() : [];
    const isAdmin = Array.isArray(profiles) && profiles.some(p => p.active !== false && p.role === 'admin');
    if (!isAdmin) {
      return res.status(403).json({ error: 'Apenas administradores podem enviar PDFs para o GitHub.' });
    }
  }

  const { filename, lessonTitle } = req.body || {};
  if (!filename) {
    return res.status(400).json({ error: 'Nome do arquivo PDF ausente.' });
  }

  const safeName = String(filename)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-');
  const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
  const filePath = `pdfs/${Date.now()}-${finalName}`;

  return res.status(200).json({
    ok: true,
    path: filePath,
    url: `/${filePath}`,
    rawUrl: `https://raw.githubusercontent.com/${githubRepo}/${githubBranch}/${filePath}`,
    uploadUrl: `https://api.github.com/repos/${githubRepo}/contents/${filePath}`,
    branch: githubBranch,
    message: lessonTitle ? `feat(pdf): envia PDF da aula ${lessonTitle}` : `feat(pdf): envia ${finalName}`,
    authorization: `Bearer ${githubToken}`
  });
}
