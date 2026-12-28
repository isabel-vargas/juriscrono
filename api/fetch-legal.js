// api/fetch-legal.js — Busca trechos de artigos oficiais no Planalto a partir da referência informada
const LAW_SOURCES = [
  { match: /c[oó]digo civil|cc\b|10\.?406/i, label: 'Código Civil (Lei nº 10.406/2002)', url: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm' },
  { match: /c[oó]digo penal|cp\b|2\.?848/i, label: 'Código Penal (Decreto-Lei nº 2.848/1940)', url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm' },
  { match: /processo civil|cpc\b|13\.?105/i, label: 'CPC/2015 (Lei nº 13.105/2015)', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm' },
  { match: /constitui[cç][aã]o|cf\b/i, label: 'Constituição Federal de 1988', url: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm' },
  { match: /consumidor|cdc\b|8\.?078/i, label: 'CDC (Lei nº 8.078/1990)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm' },
  { match: /lgpd|13\.?709/i, label: 'LGPD (Lei nº 13.709/2018)', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm' },
  { match: /9\.?784/i, label: 'Lei nº 9.784/1999 (Processo Administrativo)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l9784.htm' },
  { match: /4\.?320/i, label: 'Lei nº 4.320/1964 (Direito Financeiro)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l4320.htm' },
  { match: /8\.?245|inquilinato/i, label: 'Lei do Inquilinato (Lei nº 8.245/1991)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8245.htm' },
  { match: /4\.?717|a[cç][aã]o popular/i, label: 'Lei nº 4.717/1965 (Ação Popular)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l4717.htm' },
  { match: /lindb|4\.?657/i, label: 'LINDB (Decreto-Lei nº 4.657/1942)', url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del4657compilado.htm' }
];

function parseArticleNumbers(ref) {
  const nums = new Set();
  const rangeRegex = /(\d+(?:\.\d+)?)\s*(?:a|ao|at[eé]|-)\s*(\d+(?:\.\d+)?)/gi;
  let m;
  while ((m = rangeRegex.exec(ref)) !== null) {
    const start = parseInt(m[1].replace(/\./g, ''), 10);
    const end = parseInt(m[2].replace(/\./g, ''), 10);
    if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 25) {
      for (let i = start; i <= end; i++) nums.add(i);
    }
  }
  const singleMatches = ref.match(/arts?\.?\s*([0-9.,\s e]+)/i);
  if (singleMatches && singleMatches[1]) {
    const singles = singleMatches[1].match(/\d+(?:\.\d+)?/g) || [];
    singles.forEach(s => {
      const n = parseInt(s.replace(/\./g, ''), 10);
      if (!isNaN(n)) nums.add(n);
    });
  }
  return Array.from(nums).sort((a, b) => a - b).slice(0, 20);
}

function stripHtml(raw) {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

export default async function handler(req, res) {
  const ref = String((req.query && req.query.ref) || '').trim();
  if (!ref) {
    return res.status(400).json({ error: 'Informe o parâmetro ref (ex.: Código Civil, arts. 79 a 81).' });
  }

  const law = LAW_SOURCES.find(item => item.match.test(ref));
  if (!law) {
    return res.status(404).json({
      error: 'Lei não mapeada automaticamente. Informe o link oficial do Planalto e cole os artigos.'
    });
  }

  const articlesWanted = parseArticleNumbers(ref);
  if (articlesWanted.length === 0) {
    return res.status(400).json({
      error: 'Não foi possível identificar os números dos artigos (use ex.: arts. 53 a 55).',
      sourceLabel: law.label,
      sourceUrl: law.url
    });
  }

  try {
    const pageResp = await fetch(law.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JurisCronoLMS/1.0)' }
    });
    if (!pageResp.ok) {
      return res.status(502).json({
        error: `O site do Planalto retornou status ${pageResp.status}.`,
        sourceLabel: law.label,
        sourceUrl: law.url
      });
    }

    const buf = await pageResp.arrayBuffer();
    // Planalto costuma servir páginas em ISO-8859-1 / windows-1252
    const decoder = new TextDecoder('windows-1252');
    const plain = stripHtml(decoder.decode(buf));

    const found = [];
    for (const num of articlesWanted) {
      const formatted = num >= 1000 ? num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(num);
      const pattern = new RegExp(`(Art\\.\\s*(?:${num}|${formatted})[º°]?\\.?[\\s\\S]{1,1200}?)(?=Art\\.\\s*\\d+|$)`, 'i');
      const match = plain.match(pattern);
      if (match && match[1]) {
        found.push({
          heading: `Art. ${formatted}`,
          text: match[1].trim()
        });
      }
    }

    if (found.length === 0) {
      return res.status(404).json({
        error: 'Nenhum artigo correspondente foi extraído automaticamente do HTML.',
        sourceLabel: law.label,
        sourceUrl: `${law.url}#art${articlesWanted[0]}`
      });
    }

    return res.status(200).json({
      ok: true,
      count: found.length,
      articles: found,
      sourceLabel: `${law.label} - Art. ${articlesWanted[0]}`,
      sourceUrl: `${law.url}#art${articlesWanted[0]}`
    });
  } catch (err) {
    return res.status(502).json({
      error: `Erro ao consultar o Planalto: ${err.message}`,
      sourceLabel: law.label,
      sourceUrl: law.url
    });
  }
}
```[cite: 16]

Após subir para o repositório, aguarde o build na Vercel ficar **Ready** e teste com uma referência que tenha lei e intervalo de artigos (por exemplo, `Lei nº 9.784/1999, arts. 53 a 55`)[cite: 16, 17].