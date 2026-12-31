module.exports = function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

  res.setHeader('Cache-Control', 'no-store');

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({
      error: 'Variáveis SUPABASE_URL e SUPABASE_ANON_KEY não configuradas.'
    });
  }

  return res.status(200).json({ supabaseUrl, supabaseAnonKey });
};
