// Cloudflare Pages Function: POST /api/inscrever
// Cadastra o contato no Brevo, nas listas das especialidades escolhidas.
// Variáveis no Cloudflare (Settings > Variables and Secrets), nunca no navegador:
//   BREVO_API_KEY    = xkeysib-...
//   BREVO_LISTAS     = {"civil": 3, "eletrica": 4, ..., "arquitetura": 12, "projetos": 13}
//                      uma lista por especialidade (slugs de data/taxonomia.json) + "projetos" para os freelas
//   TURNSTILE_SECRET = (opcional) chave secreta do Cloudflare Turnstile, a verificação anti-robô

const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));
const responder = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

export async function onRequestPost({ request, env }) {
  let d;
  try {
    d = await request.json();
  } catch {
    return responder(400, { erro: "Envio inválido." });
  }

  const email = String(d.email || "").trim().toLowerCase();
  const nome = String(d.nome || "").trim().slice(0, 60);
  if (!nome) return responder(400, { erro: "Digite seu primeiro nome." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return responder(400, { erro: "Confira o e-mail." });

  // verificação anti-robô (Turnstile), se configurada
  if (env.TURNSTILE_SECRET) {
    const form = new FormData();
    form.append("secret", env.TURNSTILE_SECRET);
    form.append("response", String(d.token || ""));
    form.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const res = await v.json().catch(() => ({}));
    if (!res.success) return responder(400, { erro: "Verificação de segurança falhou. Tente de novo." });
  }

  let listas;
  try {
    listas = JSON.parse(env.BREVO_LISTAS || "{}");
  } catch {
    return responder(500, { erro: "Configuração das listas inválida." });
  }
  const pedidas = Array.isArray(d.especialidades) ? d.especialidades.map(String).filter((e) => e !== "projetos") : [];
  // sem escolha = recebe todas as especialidades
  const espSlugs = pedidas.length ? pedidas : Object.keys(listas).filter((e) => e !== "projetos");
  if (d.projetos === true) espSlugs.push("projetos");
  const listIds = espSlugs.map((e) => listas[e]).filter(Number.isInteger);
  if (!listIds.length) return responder(500, { erro: "Nenhuma lista configurada." });
  const estados = (Array.isArray(d.estados) ? d.estados : []).filter((u) => UFS.has(u));
  const modelos = (Array.isArray(d.modelos) ? d.modelos : []).filter((m) => ["Presencial", "Híbrido", "Remoto"].includes(m));

  const r = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      email,
      listIds,
      updateEnabled: true,
      emailBlacklisted: false, // quem cancelou e se cadastra de novo volta a receber
      attributes: { NOME: nome, FIRSTNAME: nome, ESTADOS: estados.join(",") || "BR", MODELOS: modelos.join(",") || "TODOS", ORIGEM: "site" },
    }),
  });
  if (!r.ok && r.status !== 204) return responder(502, { erro: "Não conseguimos cadastrar agora. Tente de novo em instantes." });
  return responder(200, { ok: true });
}
