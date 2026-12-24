// Cloudflare Pages Function: POST /api/inscrever
// Cadastra o contato no Brevo, nas listas das especialidades escolhidas.
// Variáveis no Cloudflare (Settings > Variables and Secrets), nunca no navegador:
//   BREVO_API_KEY    = xkeysib-...
//   BREVO_LISTAS     = (opcional) {"civil": 3, ...}. Sem ela, as listas são achadas pelo nome
//                      ("Canteiro · Civil" etc.) e criadas na primeira inscrição, numa pasta "Canteiro de Vagas".
//   TURNSTILE_SECRET = (opcional) chave secreta do Cloudflare Turnstile, a verificação anti-robô

const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));
const API = "https://api.brevo.com/v3";
// uma lista por especialidade (slugs de data/taxonomia.json) + "projetos"; o nome é o que aparece no Brevo
export const NOMES_LISTAS = {
  arquitetura: "Canteiro · Arquitetura e Urbanismo", civil: "Canteiro · Civil", eletrica: "Canteiro · Elétrica",
  mecanica: "Canteiro · Mecânica", "seguranca-do-trabalho": "Canteiro · Segurança do Trabalho",
  ambiental: "Canteiro · Ambiental e Sanitária", producao: "Canteiro · Produção", outras: "Canteiro · Outras engenharias",
  projetos: "Canteiro · Projetos pontuais",
};

async function brevo(env, method, path, body) {
  const r = await fetch(API + path, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
  });
  const texto = await r.text();
  let dados = {}; try { dados = texto ? JSON.parse(texto) : {}; } catch {}
  return { ok: r.ok, status: r.status, dados };
}

// acha as listas pelo nome e cria as que faltam; cria também os campos ESTADOS, MODELOS e ORIGEM
async function prepararBrevo(env) {
  const existentes = {};
  for (let offset = 0; offset < 1000; offset += 50) {
    const r = await brevo(env, "GET", `/contacts/lists?limit=50&offset=${offset}`);
    if (!r.ok) throw new Error("listas " + r.status);
    for (const l of r.dados.lists || []) existentes[l.name] = l.id;
    if ((r.dados.lists || []).length < 50) break;
  }
  const faltam = Object.entries(NOMES_LISTAS).filter(([, nome]) => !(nome in existentes));
  if (faltam.length) {
    const f = await brevo(env, "GET", "/contacts/folders?limit=50&offset=0");
    let pasta = (f.dados.folders || []).find((x) => x.name === "Canteiro de Vagas")?.id;
    if (!pasta) pasta = (await brevo(env, "POST", "/contacts/folders", { name: "Canteiro de Vagas" })).dados.id;
    for (const [, nome] of faltam) {
      const c = await brevo(env, "POST", "/contacts/lists", { name: nome, folderId: pasta });
      if (c.ok) existentes[nome] = c.dados.id;
    }
    for (const campo of ["ESTADOS", "MODELOS", "ORIGEM"]) {  // 400 = já existe, sem problema
      await brevo(env, "POST", `/contacts/attributes/normal/${campo}`, { type: "text" });
    }
  }
  return Object.fromEntries(Object.entries(NOMES_LISTAS).map(([slug, nome]) => [slug, existentes[nome]]).filter(([, id]) => id));
}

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

  if (!env.BREVO_API_KEY) return responder(503, { erro: "Os alertas por e-mail estão sendo configurados. Volte em breve." });
  let listas;
  try {
    listas = env.BREVO_LISTAS ? JSON.parse(env.BREVO_LISTAS) : await prepararBrevo(env);
  } catch {
    return responder(502, { erro: "Não conseguimos cadastrar agora. Tente de novo em instantes." });
  }
  const pedidas = Array.isArray(d.especialidades) ? d.especialidades.map(String).filter((e) => e !== "projetos") : [];
  // sem escolha = recebe todas as especialidades
  const espSlugs = pedidas.length ? pedidas : Object.keys(listas).filter((e) => e !== "projetos");
  if (d.projetos === true) espSlugs.push("projetos");
  const listIds = espSlugs.map((e) => listas[e]).filter(Number.isInteger);
  if (!listIds.length) return responder(500, { erro: "Nenhuma lista configurada." });
  const estados = (Array.isArray(d.estados) ? d.estados : []).filter((u) => UFS.has(u));
  const modelos = (Array.isArray(d.modelos) ? d.modelos : []).filter((m) => ["Presencial", "Híbrido", "Remoto"].includes(m));

  const r = await brevo(env, "POST", "/contacts", {
    email,
    listIds,
    updateEnabled: true,
    emailBlacklisted: false, // quem cancelou e se cadastra de novo volta a receber
    attributes: { NOME: nome, ESTADOS: estados.join(",") || "BR", MODELOS: modelos.join(",") || "TODOS", ORIGEM: "site" },
  });
  if (!r.ok && r.status !== 204) return responder(502, { erro: "Não conseguimos cadastrar agora. Tente de novo em instantes." });
  return responder(200, { ok: true });
}
