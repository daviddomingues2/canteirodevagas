import { vagas } from "../lib/vagas";
import { POSTS, CATEGORIAS, slugCategoria } from "../lib/blog";
import { ESPECIALIDADES } from "../config";

const BASE = "https://canteirodevagas.com.br";
export async function GET() {
  const hoje = new Date().toISOString().slice(0, 10);
  const urls: [string, string][] = [
    ["/", hoje], ["/vagas/", hoje], ["/remoto/", hoje], ["/projetos/", hoje], ["/contratar/", hoje], ["/profissionais/", hoje], ["/profissionais/cadastrar/", hoje], ["/blog/", hoje],
    ["/sobre/", hoje], ["/cadastrar/", hoje], ["/anuncie/", hoje], ["/privacidade/", hoje],
    ...ESPECIALIDADES.map((e) => [`/${e.slug}/`, hoje] as [string, string]),
    ...CATEGORIAS.filter((c) => POSTS.some((p) => p.categoria === c)).map((c) => [`/blog/categoria/${slugCategoria(c)}/`, hoje] as [string, string]),
    ...POSTS.map((p) => [`/blog/${p.slug}/`, p.atualizado] as [string, string]),
    ...vagas.map((v) => [`/vaga/${v.slug}/`, (v.publicada_em ?? hoje).slice(0, 10)] as [string, string]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(([u, d]) => `  <url><loc>${BASE}${u}</loc><lastmod>${d}</lastmod></url>`).join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
