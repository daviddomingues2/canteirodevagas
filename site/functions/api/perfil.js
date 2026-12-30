// Cloudflare Pages Function: GET /api/perfil?id=  (perfil público de um profissional ativo)
import { json } from "../../lib/comum.js";
import { perfilPublico } from "../../lib/publico.js";

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  const r = id ? await env.DB.prepare("SELECT * FROM profissionais WHERE id = ? AND status = 'ativo'").bind(id).first() : null;
  if (!r) return json(404, { erro: "Perfil não encontrado." });
  return json(200, perfilPublico(r));
}
