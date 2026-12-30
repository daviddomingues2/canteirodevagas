// Cloudflare Pages Function: /api/empresa
//   POST   {email, nome?, cnpj?, responsavel?, volta?, token}  envia o link de acesso por e-mail (sem senha)
//   GET    devolve a empresa logada (ou 401)
//   DELETE sai (apaga o cookie)
import { json, txt, emailValido, turnstileOk, emailHtml, enviarEmail, empresaLogada, cookieSair, assinar, b64url, esc } from "../../lib/comum.js";

function cnpjValido(c) {
  c = String(c).replace(/\D/g, "");
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = (base) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = [...base].reduce((t, n, i) => t + Number(n) * pesos[i], 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  return dv(c.slice(0, 12)) === Number(c[12]) && dv(c.slice(0, 13)) === Number(c[13]);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.BREVO_API_KEY || !env.CANCELAR_SEGREDO) return json(503, { erro: "Acesso de empresas em configuração." });
  let d;
  try { d = await request.json(); } catch { return json(400, { erro: "Envio inválido." }); }
  const email = txt(d.email, 200).toLowerCase();
  if (!emailValido(email)) return json(400, { erro: "Confira o e-mail." });
  if (!(await turnstileOk(env, request, d.token))) return json(400, { erro: "Verificação de segurança falhou. Tente de novo." });

  const existe = await env.DB.prepare("SELECT id, nome, bloqueada FROM empresas WHERE email = ?").bind(email).first();
  if (existe?.bloqueada) return json(403, { erro: "Este acesso está suspenso. Fale com contato@canteirodevagas.com.br." });
  const nome = txt(d.nome, 100), cnpj = txt(d.cnpj, 20).replace(/\D/g, ""), responsavel = txt(d.responsavel, 80);
  if (!existe) {
    if (nome.length < 2) return json(400, { erro: "Primeiro acesso: informe o nome da empresa.", novo: true });
    if (responsavel.length < 2) return json(400, { erro: "Informe o nome de quem vai usar o acesso.", novo: true });
    if (cnpj && !cnpjValido(cnpj)) return json(400, { erro: "Confira o CNPJ.", novo: true });
  }
  const volta = typeof d.volta === "string" && /^\/[^/\\]/.test(d.volta) ? d.volta.slice(0, 200) : "/profissionais/";
  const dados = b64url(JSON.stringify({ e: email, n: nome, c: cnpj, r: responsavel, v: volta, ts: Date.now() }));
  const link = `${new URL(request.url).origin}/api/empresa-entrar?d=${dados}&s=${await assinar(env.CANCELAR_SEGREDO, "acesso:" + dados)}`;
  const quem = esc(existe?.nome || nome);
  const r = await enviarEmail(env, email, responsavel || quem, "Seu link de acesso ao Canteiro de Vagas",
    emailHtml("Seu link de acesso", [`Use o botão abaixo para entrar como <b>${quem}</b> e ver o contato dos profissionais cadastrados.`],
      "Entrar no Canteiro", link, "O link vale por 1 hora e só funciona neste e-mail. Se não foi você, ignore."), "empresa-acesso");
  if (!r.ok) return json(502, { erro: "Não conseguimos enviar o e-mail agora. Tente de novo." });
  return json(200, { ok: true, novo: !existe });
}

export async function onRequestGet({ request, env }) {
  const emp = await empresaLogada(env, request);
  if (!emp) return json(401, { erro: "Não logado." });
  return json(200, { nome: emp.nome, email: emp.email });
}

export async function onRequestDelete() {
  return json(200, { ok: true }, { "set-cookie": cookieSair() });
}
