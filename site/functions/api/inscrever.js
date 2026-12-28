// Cloudflare Pages Function: POST /api/inscrever
// Inscrição com confirmação (double opt-in): valida, manda o e-mail "Confirme sua inscrição" e só grava
// o contato nas listas quando a pessoa clica no link (ver confirmar.js). As escolhas vão assinadas no link.
// Variáveis no Cloudflare (Settings > Variables and Secrets):
//   BREVO_API_KEY, CANCELAR_SEGREDO (assina o link), TURNSTILE_SECRET (opcional, anti-robô)
//   BREVO_REMETENTE_EMAIL (opcional; remetente verificado no Brevo)
import { brevo, assinar, b64url, UFS } from "../../lib/brevo.js";

const responder = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
const ESPS = ["arquitetura", "civil", "eletrica", "mecanica", "seguranca-do-trabalho", "ambiental", "producao", "outras"];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function emailConfirmacao(nome, link) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px">
<tr><td style="padding:32px 32px 8px;font:700 20px Arial,sans-serif;color:#1e293b">Canteiro de Vagas</td></tr>
<tr><td style="padding:8px 32px 0;font:700 26px/1.2 Arial,sans-serif;color:#1e293b">Confirme sua inscrição, ${esc(nome)}</td></tr>
<tr><td style="padding:14px 32px 0;font:16px/1.6 Arial,sans-serif;color:#475569">Falta um clique para começar a receber as vagas de engenharia e arquitetura que você escolheu.</td></tr>
<tr><td align="center" style="padding:26px 32px"><a href="${link}" style="display:inline-block;background:#e2187c;color:#ffffff;text-decoration:none;font:700 17px Arial,sans-serif;padding:16px 28px;border-radius:12px">Confirmar inscrição</a></td></tr>
<tr><td style="padding:0 32px 8px;font:14px/1.6 Arial,sans-serif;color:#64748b">Dica: adicione este endereço aos seus contatos para as vagas não caírem no spam.</td></tr>
<tr><td style="padding:8px 32px 30px;font:13px/1.6 Arial,sans-serif;color:#94a3b8">Se não foi você que se cadastrou, ignore este e-mail: sem a confirmação, nada será enviado.</td></tr>
</table></td></tr></table></body></html>`;
}

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return responder(400, { erro: "Envio inválido." }); }

  const email = String(d.email || "").trim().toLowerCase();
  const nome = String(d.nome || "").trim().split(/\s+/)[0].slice(0, 40);
  if (!nome) return responder(400, { erro: "Digite seu primeiro nome." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return responder(400, { erro: "Confira o e-mail." });
  if (!env.BREVO_API_KEY || !env.CANCELAR_SEGREDO) return responder(503, { erro: "Os alertas por e-mail estão sendo configurados. Volte em breve." });

  if (env.TURNSTILE_SECRET && !d.reenvio) {
    const form = new FormData();
    form.append("secret", env.TURNSTILE_SECRET);
    form.append("response", String(d.token || ""));
    form.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const res = await v.json().catch(() => ({}));
    if (!res.success) return responder(400, { erro: "Verificação de segurança falhou. Tente de novo." });
  }

  const lista = (x) => (Array.isArray(x) ? x.map(String) : []);
  const escolhas = {
    e: email, n: nome,
    esp: lista(d.especialidades).filter((e) => ESPS.includes(e)),
    uf: lista(d.estados).filter((u) => UFS.has(u)),
    mod: lista(d.modelos).filter((m) => ["Presencial", "Híbrido", "Remoto"].includes(m)),
    proj: d.projetos === true,
    ts: Date.now(),
  };
  // reenvio: o mesmo pedido vindo da página "confirme seu e-mail"; só aceito se trouxer a assinatura do primeiro
  if (d.reenvio && d.assinado !== (await assinar(env.CANCELAR_SEGREDO, "reenvio:" + email))) {
    return responder(400, { erro: "Faça o cadastro de novo." });
  }
  const dados = b64url(JSON.stringify(escolhas));
  const link = `${new URL(request.url).origin}/api/confirmar?d=${dados}&s=${await assinar(env.CANCELAR_SEGREDO, dados)}`;

  const r = await brevo(env, "POST", "/smtp/email", {
    sender: { name: "Canteiro de Vagas", email: env.BREVO_REMETENTE_EMAIL || "contato@canteirodevagas.com.br" },
    replyTo: { email: "contato@canteirodevagas.com.br", name: "Canteiro de Vagas" },
    to: [{ email, name: nome }],
    subject: `${nome}, confirme sua inscrição no Canteiro de Vagas`,
    htmlContent: emailConfirmacao(nome, link),
    tags: ["confirmacao"],
  });
  if (!r.ok) return responder(502, { erro: "Não conseguimos enviar o e-mail de confirmação agora. Tente de novo em instantes." });
  return responder(200, { ok: true, assinado: await assinar(env.CANCELAR_SEGREDO, "reenvio:" + email) });
}
