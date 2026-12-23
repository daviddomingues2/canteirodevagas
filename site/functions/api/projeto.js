// Cloudflare Pages Function: POST /api/projeto
// Recebe uma demanda de projeto/serviço pontual e abre uma "issue" no GitHub com o rótulo "pendente".
// O dono do site aprova adicionando o rótulo "aprovado" (dá para fazer pelo app do GitHub no celular).
// Variáveis no Cloudflare:
//   GITHUB_TOKEN     token "fine-grained" só deste repositório, com permissão Issues: Read and write
//   GITHUB_REPO      ex.: davidmomingues/canteirodevagas
//   TURNSTILE_SECRET (opcional) verificação anti-robô

import tax from "../../../data/taxonomia.json";

const UFS = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));
const CATEGORIAS = new Set(tax.categorias_projeto.map((c) => c.slug));
const PROFISSIONAIS = new Set(tax.especialidades.map((e) => e.slug));
const responder = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
const txt = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  let d;
  try {
    d = await request.json();
  } catch {
    return responder(400, { erro: "Envio inválido." });
  }

  const p = {
    titulo: txt(d.titulo, 120),
    categoria: txt(d.categoria, 40),
    profissional: txt(d.profissional, 40),
    descricao: txt(d.descricao, 4000),
    remoto: d.remoto === true,
    cidade: txt(d.cidade, 60),
    uf: txt(d.uf, 2).toUpperCase(),
    prazo: /^\d{4}-\d{2}-\d{2}$/.test(d.prazo || "") ? d.prazo : "",
    orcamento: txt(d.orcamento, 60),
    nome: txt(d.nome, 80),
    empresa: txt(d.empresa, 80),
    email: txt(d.email, 200).toLowerCase(),
    whatsapp: txt(d.whatsapp, 20).replace(/\D/g, ""),
  };
  const erros = [];
  if (p.titulo.length < 8) erros.push("Dê um título com pelo menos 8 caracteres.");
  if (!CATEGORIAS.has(p.categoria)) erros.push("Escolha o tipo de serviço.");
  if (p.profissional && !PROFISSIONAIS.has(p.profissional)) erros.push("Profissional inválido.");
  if (p.descricao.length < 40) erros.push("Descreva o serviço com pelo menos 40 caracteres.");
  if (!p.remoto && (!p.cidade || !UFS.has(p.uf))) erros.push("Informe cidade e estado, ou marque que pode ser feito a distância.");
  if (!p.nome) erros.push("Informe seu nome.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email)) erros.push("Confira o e-mail.");
  if (p.whatsapp && (p.whatsapp.length < 10 || p.whatsapp.length > 13)) erros.push("Confira o WhatsApp (com DDD).");
  if (d.aceite !== true) erros.push("Confirme que leu as regras.");
  if (erros.length) return responder(400, { erro: erros[0] });

  if (env.TURNSTILE_SECRET) {
    const form = new FormData();
    form.append("secret", env.TURNSTILE_SECRET);
    form.append("response", String(d.token || ""));
    form.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    if (!(await v.json().catch(() => ({}))).success) return responder(400, { erro: "Verificação de segurança falhou. Tente de novo." });
  }

  const cat = tax.categorias_projeto.find((c) => c.slug === p.categoria).nome;
  const local = p.remoto ? "A distância" : `${p.cidade}/${p.uf}`;
  // Corpo da issue: resumo legível para o moderador + bloco JSON que o projetos.py lê
  const corpo = [
    `**${cat}** · ${local}${p.prazo ? ` · prazo ${p.prazo}` : ""}${p.orcamento ? ` · ${p.orcamento}` : ""}`,
    "",
    p.descricao,
    "",
    `Contato: ${p.nome}${p.empresa ? ` (${p.empresa})` : ""} · ${p.email}${p.whatsapp ? ` · WhatsApp ${p.whatsapp}` : ""}`,
    "",
    "Para publicar: adicione o rótulo **aprovado**. Para recusar ou tirar do ar: feche a issue.",
    "",
    "```json",
    JSON.stringify(p, null, 1),
    "```",
  ].join("\n");

  const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "canteirodevagas",
      "content-type": "application/json",
    },
    body: JSON.stringify({ title: `[Projeto] ${p.titulo}`, body: corpo, labels: ["projeto", "pendente"] }),
  });
  if (!r.ok) return responder(502, { erro: "Não conseguimos receber agora. Tente de novo em instantes." });
  return responder(200, { ok: true });
}
