// Cloudflare Pages Function: GET/POST /api/cancelar?e=<email em base64>&t=<assinatura>
// Cancela a inscrição com 1 clique (bloqueia o contato no Brevo).
// Variáveis no Cloudflare: BREVO_API_KEY e CANCELAR_SEGREDO (o mesmo texto cadastrado no GitHub).

async function assinatura(segredo, email) {
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(email));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

const pagina = (titulo, texto, status = 200) =>
  new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo}</title></head>
<body style="font:17px/1.6 system-ui,sans-serif;color:#1e293b;background:#f3f7fa;margin:0;display:grid;place-items:center;min-height:100vh;padding:20px">
<div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;max-width:460px;text-align:center">
<h1 style="font-size:24px;margin:0 0 10px">${titulo}</h1><p style="color:#475569;margin:0 0 20px">${texto}</p>
<a href="/" style="display:inline-block;background:#e2187c;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px">Ir para o Canteiro de Vagas</a></div></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } }
  );

async function cancelar({ request, env }) {
  const url = new URL(request.url);
  let email = "";
  try {
    const b = (url.searchParams.get("e") || "").replace(/-/g, "+").replace(/_/g, "/");
    email = atob(b + "===".slice((b.length + 3) % 4)).trim().toLowerCase();
  } catch {}
  const t = url.searchParams.get("t") || "";
  if (!email || !env.CANCELAR_SEGREDO || t !== (await assinatura(env.CANCELAR_SEGREDO, email))) {
    return pagina("Link inválido", "Não conseguimos confirmar este link. Responda qualquer e-mail nosso pedindo o cancelamento.", 400);
  }
  const r = await fetch(`https://api.brevo.com/v3/contacts/${encodeURIComponent(email)}`, {
    method: "PUT",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ emailBlacklisted: true }),
  });
  if (!r.ok && r.status !== 204) return pagina("Tente de novo", "Não conseguimos cancelar agora. Tente de novo em alguns minutos.", 502);
  return pagina("Inscrição cancelada", "Você não vai mais receber nossos e-mails. Se mudar de ideia, é só se cadastrar de novo.");
}

export const onRequestGet = cancelar;
export const onRequestPost = cancelar;
