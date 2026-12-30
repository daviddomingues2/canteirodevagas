// Cloudflare Pages Function: GET /api/empresa-entrar?d=&s=
// Link do e-mail de acesso: confere a assinatura, cria a empresa no primeiro acesso e grava o cookie de sessão.
import { assinar, deB64url, iguais, aleatorio, agora, cookieEmpresa } from "../../lib/comum.js";

const UMA_HORA = 3600 * 1000;
const ir = (request, caminho, cookie) => {
  const h = new Headers({ location: new URL(caminho, request.url).toString() });
  if (cookie) h.append("set-cookie", cookie);
  return new Response(null, { status: 302, headers: h });
};

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const d = u.searchParams.get("d") || "", s = u.searchParams.get("s") || "";
  if (!d || !env.CANCELAR_SEGREDO || !iguais(s, await assinar(env.CANCELAR_SEGREDO, "acesso:" + d))) return ir(request, "/empresas/entrar/?erro=link");
  let p;
  try { p = JSON.parse(deB64url(d)); } catch { return ir(request, "/empresas/entrar/?erro=link"); }
  if (!p.ts || Date.now() - p.ts > UMA_HORA) return ir(request, "/empresas/entrar/?erro=expirado");

  let emp = await env.DB.prepare("SELECT id, bloqueada FROM empresas WHERE email = ?").bind(p.e).first();
  if (emp?.bloqueada) return ir(request, "/empresas/entrar/?erro=bloqueada");
  if (!emp) {
    if (!p.n) return ir(request, "/empresas/entrar/?erro=link");
    emp = { id: aleatorio(9) };
    await env.DB.prepare("INSERT INTO empresas (id, email, nome, cnpj, responsavel, criado_em, ultimo_acesso) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(emp.id, p.e, p.n, p.c || "", p.r || "", agora(), agora()).run();
  } else {
    await env.DB.prepare("UPDATE empresas SET ultimo_acesso = ? WHERE id = ?").bind(agora(), emp.id).run();
  }
  const volta = typeof p.v === "string" && /^\/[^/\\]/.test(p.v) ? p.v : "/profissionais/";
  return ir(request, volta, await cookieEmpresa(env, emp.id));
}
