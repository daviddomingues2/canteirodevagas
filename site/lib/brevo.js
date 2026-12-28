// Funções do Brevo usadas pelas Pages Functions (inscrever e confirmar).
const API = "https://api.brevo.com/v3";
// uma lista por especialidade (slugs de data/taxonomia.json) + "projetos"; o nome é o que aparece no Brevo
export const NOMES_LISTAS = {
  arquitetura: "Canteiro · Arquitetura e Urbanismo", civil: "Canteiro · Civil", eletrica: "Canteiro · Elétrica",
  mecanica: "Canteiro · Mecânica", "seguranca-do-trabalho": "Canteiro · Segurança do Trabalho",
  ambiental: "Canteiro · Ambiental e Sanitária", producao: "Canteiro · Produção", outras: "Canteiro · Outras engenharias",
  projetos: "Canteiro · Projetos pontuais",
};

export async function brevo(env, method, path, body) {
  const r = await fetch(API + path, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
  });
  const texto = await r.text();
  let dados = {}; try { dados = texto ? JSON.parse(texto) : {}; } catch {}
  return { ok: r.ok, status: r.status, dados };
}

// acha as listas pelo nome e cria as que faltam; cria também os campos ESTADOS, MODELOS e ORIGEM
export async function prepararBrevo(env) {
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


export const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));

// assinatura HMAC-SHA256 em hex (32 caracteres), a mesma do link de cancelar
export async function assinar(segredo, texto) {
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(texto));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export const b64url = (texto) => btoa(String.fromCharCode(...new TextEncoder().encode(texto))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64url = (b) => {
  const s = b.replace(/-/g, "+").replace(/_/g, "/");
  return new TextDecoder().decode(Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)));
};

// grava o contato nas listas escolhidas (chamado só depois da confirmação do e-mail)
export async function gravarContato(env, p) {
  const listas = env.BREVO_LISTAS ? JSON.parse(env.BREVO_LISTAS) : await prepararBrevo(env);
  const esp = p.esp.length ? p.esp : Object.keys(listas).filter((e) => e !== "projetos");
  if (p.proj) esp.push("projetos");
  const listIds = esp.map((e) => listas[e]).filter(Number.isInteger);
  if (!listIds.length) throw new Error("sem listas");
  const r = await brevo(env, "POST", "/contacts", {
    email: p.e, listIds, updateEnabled: true, emailBlacklisted: false,
    attributes: { NOME: p.n, ESTADOS: p.uf.join(",") || "BR", MODELOS: p.mod.join(",") || "TODOS", ORIGEM: "site" },
  });
  if (!r.ok && r.status !== 204) throw new Error("contato " + r.status);
}
