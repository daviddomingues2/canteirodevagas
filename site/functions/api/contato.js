// Cloudflare Pages Function: GET /api/contato?id=
// Mostra nome completo, e-mail, WhatsApp, registro e portfólio do profissional, só para empresa logada.
// Cada empresa vê até LIMITE_DIA contatos novos por dia (evita que alguém copie a base inteira).
import { json, agora, empresaLogada } from "../../lib/comum.js";

const LIMITE_DIA = 30;

export async function onRequestGet({ request, env }) {
  const emp = await empresaLogada(env, request);
  if (!emp) return json(401, { erro: "Entre como empresa para ver o contato." });
  const id = new URL(request.url).searchParams.get("id") || "";
  const r = await env.DB.prepare(
    "SELECT id, nome, email, whatsapp, registro_tipo, registro_numero, registro_uf, portfolio_url FROM profissionais WHERE id = ? AND status = 'ativo'"
  ).bind(id).first();
  if (!r) return json(404, { erro: "Perfil não encontrado." });

  const ja = await env.DB.prepare("SELECT 1 FROM contatos_vistos WHERE empresa_id = ? AND profissional_id = ?").bind(emp.id, id).first();
  if (!ja) {
    const hoje = new Date().toISOString().slice(0, 10);
    const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM contatos_vistos WHERE empresa_id = ? AND visto_em >= ?").bind(emp.id, hoje).first();
    if (n >= LIMITE_DIA) return json(429, { erro: `Você já abriu ${LIMITE_DIA} contatos hoje. Volte amanhã ou fale com a gente.` });
    await env.DB.prepare("INSERT INTO contatos_vistos (empresa_id, profissional_id, visto_em) VALUES (?, ?, ?)").bind(emp.id, id, agora()).run();
  }
  return json(200, {
    nome: r.nome, email: r.email, whatsapp: r.whatsapp || "",
    registro: r.registro_numero ? `${r.registro_tipo}-${r.registro_uf} ${r.registro_numero}` : "",
    portfolio_url: r.portfolio_url || "",
  });
}
