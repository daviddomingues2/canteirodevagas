// Cloudflare Pages Function: /api/profissional
//   POST            cria o perfil (fica "pendente" até confirmar o e-mail) ou, com {id, t}, atualiza o próprio perfil
//   GET  ?id=&t=    devolve o perfil completo para a página de edição
//   DELETE ?id=&t=  apaga o perfil de vez
// O "t" é o token secreto do link de edição enviado por e-mail; no banco fica só o hash.
// Precisa do binding D1 "DB" e das variáveis BREVO_API_KEY, CANCELAR_SEGREDO, TURNSTILE_SECRET (opcional).
import tax from "../../../data/taxonomia.json";
import op from "../../lib/opcoes-profissionais.json";
import { json, txt, esc, emailValido, agora, aleatorio, sha256, iguais, turnstileOk, emailHtml, enviarEmail } from "../../lib/comum.js";
import { UFS } from "../../lib/brevo.js";

const ESPS = new Set(tax.especialidades.map((e) => e.slug));
const SERVICOS = new Set(tax.categorias_projeto.map((c) => c.slug));
const SOFTS = new Set(op.softwares);
const TIPOS = new Set(op.tipos_projeto.map((t) => t.slug));
const DISP = new Set(op.disponibilidade.map((d) => d.slug));
const ANO = new Date().getFullYear();

function limpar(d) {
  const lista = (x, max) => (Array.isArray(x) ? x : []).map((v) => txt(v, 40)).filter(Boolean).slice(0, max);
  const outros = txt(d.softwares_outros, 120).split(/[,;]/).map((s) => txt(s, 30)).filter(Boolean).slice(0, 6);
  const exps = (Array.isArray(d.experiencias) ? d.experiencias : [])
    .map((e) => ({ tipo: txt(e?.tipo, 40), m2: Math.max(0, Math.min(5_000_000, Math.round(Number(e?.m2) || 0))), projetos: Math.max(0, Math.min(5000, Math.round(Number(e?.projetos) || 0))) }))
    .filter((e) => TIPOS.has(e.tipo) && (e.m2 > 0 || e.projetos > 0));
  const porTipo = {};
  for (const e of exps) porTipo[e.tipo] = e; // um registro por tipo
  let portfolio = txt(d.portfolio_url, 300);
  if (portfolio && !/^https?:\/\//i.test(portfolio)) portfolio = "https://" + portfolio;
  return {
    nome: txt(d.nome, 80),
    email: txt(d.email, 200).toLowerCase(),
    whatsapp: txt(d.whatsapp, 20).replace(/\D/g, ""),
    especialidade: txt(d.especialidade, 40),
    formacao: txt(d.formacao, 100),
    instituicao: txt(d.instituicao, 100),
    ano_formacao: Math.round(Number(d.ano_formacao) || 0),
    registro_tipo: ["CREA", "CAU", "CFT"].includes(d.registro_tipo) ? d.registro_tipo : "",
    registro_numero: txt(d.registro_numero, 30),
    registro_uf: txt(d.registro_uf, 2).toUpperCase(),
    resumo: txt(d.resumo, 1200),
    softwares: [...new Set([...lista(d.softwares, 30).filter((s) => SOFTS.has(s)), ...outros])],
    servicos: lista(d.servicos, 19).filter((s) => SERVICOS.has(s)),
    experiencias: Object.values(porTipo),
    portfolio_url: portfolio,
    valor_referencia: txt(d.valor_referencia, 80),
    remoto: d.remoto === true ? 1 : 0,
    cidade: txt(d.cidade, 60),
    uf: txt(d.uf, 2).toUpperCase(),
    ufs_atendidas: lista(d.ufs_atendidas, 27).filter((u) => UFS.has(u)),
    disponibilidade: DISP.has(d.disponibilidade) ? d.disponibilidade : "imediata",
  };
}

function validar(p, novo) {
  if (p.nome.split(/\s+/).length < 2) return "Informe nome e sobrenome.";
  if (novo && !emailValido(p.email)) return "Confira o e-mail.";
  if (p.whatsapp && (p.whatsapp.length < 10 || p.whatsapp.length > 13)) return "Confira o WhatsApp (com DDD).";
  if (!ESPS.has(p.especialidade)) return "Escolha sua área.";
  if (p.formacao.length < 5) return "Informe sua formação (ex.: Engenharia Civil).";
  if (p.ano_formacao < 1960 || p.ano_formacao > ANO + 1) return "Confira o ano de formação.";
  if (p.registro_numero && !p.registro_tipo) return "Diga se o registro é CREA, CAU ou CFT.";
  if (p.registro_numero && !UFS.has(p.registro_uf)) return "Informe a UF do registro.";
  if (!p.softwares.length) return "Marque pelo menos um software.";
  if (!p.servicos.length) return "Marque pelo menos um serviço que você faz.";
  if (!p.remoto && (!p.cidade || !UFS.has(p.uf))) return "Informe sua cidade e estado, ou marque que atende a distância.";
  if (p.portfolio_url && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(p.portfolio_url)) return "O link do portfólio precisa começar com https://";
  return "";
}

const colunas = (p) => ({
  ...p,
  softwares: JSON.stringify(p.softwares), servicos: JSON.stringify(p.servicos),
  experiencias: JSON.stringify(p.experiencias), ufs_atendidas: JSON.stringify(p.ufs_atendidas),
  m2_total: p.experiencias.reduce((s, e) => s + e.m2, 0),
});
const CAMPOS = ["nome", "whatsapp", "especialidade", "formacao", "instituicao", "ano_formacao", "registro_tipo", "registro_numero", "registro_uf",
  "resumo", "softwares", "servicos", "experiencias", "m2_total", "portfolio_url", "valor_referencia", "remoto", "cidade", "uf", "ufs_atendidas", "disponibilidade"];

async function donoValido(env, id, t) {
  if (!id || !t) return null;
  const row = await env.DB.prepare("SELECT * FROM profissionais WHERE id = ?").bind(id).first();
  return row && iguais(row.token_hash, await sha256(t)) ? row : null;
}

async function mandarLinks(env, origem, row, token, jaExistia) {
  const confirmar = `${origem}/api/confirmar-perfil?id=${row.id}&t=${token}`;
  const editar = `${origem}/profissionais/editar/?id=${row.id}&t=${token}`;
  const ativo = row.status === "ativo";
  const primeiro = esc(row.nome.split(/\s+/)[0]);
  const html = ativo
    ? emailHtml(`${primeiro}, aqui está o link do seu perfil`,
        ["Você (ou alguém com o seu e-mail) tentou criar um perfil que já existe. Use o botão para editar ou remover o seu perfil."],
        "Editar meu perfil", editar, "Este link substitui os anteriores. Guarde este e-mail: é com ele que você edita o perfil.")
    : emailHtml(`Confirme seu perfil, ${primeiro}`,
        ["Falta um clique para o seu perfil de profissional aparecer para as empresas que contratam pelo Canteiro de Vagas.",
         `Depois de confirmado, você pode editar ou remover o perfil quando quiser por este link: <a href="${editar}">editar meu perfil</a>.`],
        "Confirmar e publicar perfil", confirmar, "Se não foi você, ignore: sem a confirmação nada é publicado. Guarde este e-mail para editar o perfil depois.");
  const assunto = ativo ? "Link para editar seu perfil no Canteiro de Vagas" : `${primeiro}, confirme seu perfil no Canteiro de Vagas`;
  return enviarEmail(env, row.email, row.nome, assunto, html, jaExistia ? "perfil-link" : "perfil-confirmacao");
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.BREVO_API_KEY || !env.CANCELAR_SEGREDO) return json(503, { erro: "O cadastro está sendo configurado. Volte em breve." });
  let d;
  try { d = await request.json(); } catch { return json(400, { erro: "Envio inválido." }); }
  const p = limpar(d);
  const origem = new URL(request.url).origin;

  // edição do próprio perfil
  if (d.id || d.t) {
    const row = await donoValido(env, txt(d.id, 40), txt(d.t, 60));
    if (!row) return json(403, { erro: "Link de edição inválido. Peça um novo cadastrando o mesmo e-mail." });
    const erro = validar(p, false);
    if (erro) return json(400, { erro });
    const c = colunas(p);
    await env.DB.prepare(`UPDATE profissionais SET ${CAMPOS.map((k) => `${k} = ?`).join(", ")}, atualizado_em = ? WHERE id = ?`)
      .bind(...CAMPOS.map((k) => c[k]), agora(), row.id).run();
    return json(200, { ok: true, id: row.id });
  }

  const erro = validar(p, true);
  if (erro) return json(400, { erro });
  if (d.aceite !== true) return json(400, { erro: "Confirme que leu e aceita as regras." });
  if (!(await turnstileOk(env, request, d.token))) return json(400, { erro: "Verificação de segurança falhou. Tente de novo." });

  const token = aleatorio(24);
  const hash = await sha256(token);
  const existente = await env.DB.prepare("SELECT * FROM profissionais WHERE email = ?").bind(p.email).first();
  let row;
  if (existente) {
    // pendente: regrava os dados; ativo: não mexe nos dados, só gera um novo link de edição
    if (existente.status === "pendente") {
      const c = colunas(p);
      await env.DB.prepare(`UPDATE profissionais SET ${CAMPOS.map((k) => `${k} = ?`).join(", ")}, token_hash = ?, atualizado_em = ? WHERE id = ?`)
        .bind(...CAMPOS.map((k) => c[k]), hash, agora(), existente.id).run();
    } else {
      await env.DB.prepare("UPDATE profissionais SET token_hash = ? WHERE id = ?").bind(hash, existente.id).run();
    }
    row = { ...existente, nome: existente.status === "pendente" ? p.nome : existente.nome };
  } else {
    const id = aleatorio(6).toLowerCase().replace(/[^a-z0-9]/g, "x");
    const c = colunas(p);
    await env.DB.prepare(`INSERT INTO profissionais (id, status, token_hash, criado_em, atualizado_em, email, ${CAMPOS.join(", ")})
      VALUES (?, 'pendente', ?, ?, ?, ?, ${CAMPOS.map(() => "?").join(", ")})`)
      .bind(id, hash, agora(), agora(), p.email, ...CAMPOS.map((k) => c[k])).run();
    row = { id, status: "pendente", nome: p.nome, email: p.email };
  }
  const r = await mandarLinks(env, origem, row, token, !!existente);
  if (!r.ok) return json(502, { erro: "Não conseguimos enviar o e-mail agora. Tente de novo em instantes." });
  return json(200, { ok: true, jaAtivo: existente?.status === "ativo" });
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const row = await donoValido(env, u.searchParams.get("id"), u.searchParams.get("t"));
  if (!row) return json(403, { erro: "Link de edição inválido ou antigo. Cadastre o mesmo e-mail de novo para receber um link novo." });
  const { token_hash, ...dados } = row;
  for (const k of ["softwares", "servicos", "experiencias", "ufs_atendidas"]) dados[k] = JSON.parse(dados[k] || "[]");
  return json(200, dados);
}

export async function onRequestDelete({ request, env }) {
  const u = new URL(request.url);
  const row = await donoValido(env, u.searchParams.get("id"), u.searchParams.get("t"));
  if (!row) return json(403, { erro: "Link inválido." });
  await env.DB.batch([
    env.DB.prepare("DELETE FROM contatos_vistos WHERE profissional_id = ?").bind(row.id),
    env.DB.prepare("DELETE FROM profissionais WHERE id = ?").bind(row.id),
  ]);
  return json(200, { ok: true });
}
