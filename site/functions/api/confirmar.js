// Cloudflare Pages Function: GET /api/confirmar?d=<escolhas>&s=<assinatura>
// Link do e-mail "Confirme sua inscrição": confere a assinatura e só então grava o contato nas listas.
import { assinar, deB64url, gravarContato } from "../../lib/brevo.js";

const SETE_DIAS = 7 * 24 * 3600 * 1000;
const voltar = (request, caminho) => Response.redirect(new URL(caminho, request.url).toString(), 302);

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const d = url.searchParams.get("d") || "";
  const s = url.searchParams.get("s") || "";
  if (!d || !env.CANCELAR_SEGREDO || s !== (await assinar(env.CANCELAR_SEGREDO, d))) return voltar(request, "/cadastrar/?erro=link");
  let p;
  try { p = JSON.parse(deB64url(d)); } catch { return voltar(request, "/cadastrar/?erro=link"); }
  if (!p.ts || Date.now() - p.ts > SETE_DIAS) return voltar(request, "/cadastrar/?erro=expirado");
  try {
    await gravarContato(env, p);
  } catch {
    return voltar(request, "/cadastrar/?erro=falha");
  }
  return voltar(request, "/cadastrar/confirmado/?n=" + encodeURIComponent(p.n));
}
