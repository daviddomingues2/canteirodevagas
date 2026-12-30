// Cloudflare Pages Function: GET /api/confirmar-perfil?id=&t=
// Link do e-mail de confirmação: publica o perfil do profissional.
import { sha256, iguais, agora } from "../../lib/comum.js";

const ir = (request, caminho) => Response.redirect(new URL(caminho, request.url).toString(), 302);

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const id = u.searchParams.get("id") || "", t = u.searchParams.get("t") || "";
  const row = id && t ? await env.DB.prepare("SELECT id, status, token_hash FROM profissionais WHERE id = ?").bind(id).first() : null;
  if (!row || !iguais(row.token_hash, await sha256(t))) return ir(request, "/profissionais/cadastrar/?erro=link");
  if (row.status !== "ativo") {
    await env.DB.prepare("UPDATE profissionais SET status = 'ativo', confirmado_em = ? WHERE id = ?").bind(agora(), id).run();
  }
  return ir(request, `/profissionais/perfil/?id=${encodeURIComponent(id)}&novo=1&t=${encodeURIComponent(t)}`);
}
