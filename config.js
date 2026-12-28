// api/config.js — Função Serverless na Vercel
// Lê as variáveis de ambiente configuradas no painel da Vercel (sem expor no código-fonte)
export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({
      error: 'Variáveis de ambiente SUPABASE_URL e SUPABASE_ANON_KEY não configuradas na Vercel.'
    });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    supabaseUrl,
    supabaseAnonKey,
  });
}
