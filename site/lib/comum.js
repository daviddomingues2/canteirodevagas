// Funções comuns às Pages Functions do cadastro de profissionais e empresas.
import { brevo, assinar, b64url, deB64url } from "./brevo.js";

export const json = (status, corpo, headers = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

export const txt = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200;
export const agora = () => new Date().toISOString();

export function aleatorio(bytes = 18) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(texto) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// compara sem vazar tempo
export function iguais(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function turnstileOk(env, request, token) {
  if (!env.TURNSTILE_SECRET) return true;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", String(token || ""));
  form.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  return !!(await v.json().catch(() => ({}))).success;
}

// e-mail simples no visual do site
export function emailHtml(titulo, paragrafos, botao, link, rodape) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px">
<tr><td style="padding:32px 32px 8px;font:700 20px Arial,sans-serif;color:#1e293b">Canteiro de Vagas</td></tr>
<tr><td style="padding:8px 32px 0;font:700 24px/1.25 Arial,sans-serif;color:#1e293b">${esc(titulo)}</td></tr>
${paragrafos.map((p) => `<tr><td style="padding:14px 32px 0;font:16px/1.6 Arial,sans-serif;color:#475569">${p}</td></tr>`).join("")}
<tr><td align="center" style="padding:26px 32px"><a href="${link}" style="display:inline-block;background:#e2187c;color:#ffffff;text-decoration:none;font:700 17px Arial,sans-serif;padding:16px 28px;border-radius:12px">${esc(botao)}</a></td></tr>
<tr><td style="padding:0 32px 30px;font:13px/1.6 Arial,sans-serif;color:#94a3b8">${rodape}</td></tr>
</table></td></tr></table></body></html>`;
}

export async function enviarEmail(env, para, nome, assunto, html, tag) {
  return brevo(env, "POST", "/smtp/email", {
    sender: { name: "Canteiro de Vagas", email: env.BREVO_REMETENTE_EMAIL || "contato@canteirodevagas.com.br" },
    replyTo: { email: "contato@canteirodevagas.com.br", name: "Canteiro de Vagas" },
    to: [{ email: para, name: nome || para }],
    subject: assunto, htmlContent: html, tags: [tag],
  });
}

// ---------- sessão da empresa (cookie assinado, sem tabela de sessões) ----------
const COOKIE = "cv_emp";
const TRINTA_DIAS = 30 * 24 * 3600;

export async function cookieEmpresa(env, empresaId) {
  const dados = b64url(JSON.stringify({ id: empresaId, exp: Date.now() + TRINTA_DIAS * 1000 }));
  const valor = `${dados}.${await assinar(env.CANCELAR_SEGREDO, "empresa:" + dados)}`;
  return `${COOKIE}=${valor}; Path=/; Max-Age=${TRINTA_DIAS}; HttpOnly; Secure; SameSite=Lax`;
}
export const cookieSair = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

// devolve a empresa logada ou null
export async function empresaLogada(env, request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m || !env.CANCELAR_SEGREDO) return null;
  const [dados, sig] = m[1].split(".");
  if (!dados || !iguais(sig || "", await assinar(env.CANCELAR_SEGREDO, "empresa:" + dados))) return null;
  let p;
  try { p = JSON.parse(deB64url(dados)); } catch { return null; }
  if (!p.id || !p.exp || p.exp < Date.now()) return null;
  const emp = await env.DB.prepare("SELECT id, nome, email, cnpj, responsavel, bloqueada FROM empresas WHERE id = ?").bind(p.id).first();
  return emp && !emp.bloqueada ? emp : null;
}

export { assinar, b64url, deB64url };
