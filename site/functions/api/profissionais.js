// Cloudflare Pages Function: GET /api/profissionais  (busca pública, sem dados de contato)
// Filtros: esp, servico, software, uf, remoto=1, anos (mín. de formado), tipo + m2 (m² mín. naquele tipo, ou no total),
//          disp=1 (só quem está disponível agora ou em 15 dias), registro=1, q (texto), ordem=m2|recentes|experiencia, pagina
import { json, txt } from "../../lib/comum.js";
import { perfilPublico } from "../../lib/publico.js";

const POR_PAGINA = 24;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json(503, { erro: "Busca em configuração." });
  const s = new URL(request.url).searchParams;
  const onde = ["status = 'ativo'"], args = [];
  const add = (sql, ...v) => { onde.push(sql); args.push(...v); };

  const esp = txt(s.get("esp"), 40);
  if (esp) add("especialidade = ?", esp);
  const servico = txt(s.get("servico"), 40);
  if (servico) add("EXISTS (SELECT 1 FROM json_each(servicos) WHERE value = ?)", servico);
  const software = txt(s.get("software"), 40);
  if (software) add("EXISTS (SELECT 1 FROM json_each(softwares) WHERE lower(value) = lower(?))", software);
  const uf = txt(s.get("uf"), 2).toUpperCase();
  if (uf) add("(uf = ? OR remoto = 1 OR EXISTS (SELECT 1 FROM json_each(ufs_atendidas) WHERE value = ?))", uf, uf);
  if (s.get("remoto") === "1") add("remoto = 1");
  const anos = Math.max(0, Math.min(60, parseInt(s.get("anos")) || 0));
  if (anos) add("ano_formacao <= ?", new Date().getFullYear() - anos);
  const m2 = Math.max(0, parseInt(s.get("m2")) || 0);
  const tipo = txt(s.get("tipo"), 40);
  if (tipo) add("EXISTS (SELECT 1 FROM json_each(experiencias) WHERE json_extract(value, '$.tipo') = ? AND json_extract(value, '$.m2') >= ?)", tipo, m2);
  else if (m2) add("m2_total >= ?", m2);
  if (s.get("disp") === "1") add("disponibilidade IN ('imediata', '15dias')");
  if (s.get("registro") === "1") add("registro_numero <> '' AND registro_numero IS NOT NULL");
  const q = txt(s.get("q"), 60).toLowerCase();
  if (q) add("(lower(resumo) LIKE ? OR lower(formacao) LIKE ? OR lower(softwares) LIKE ?)", `%${q}%`, `%${q}%`, `%${q}%`);

  // perfis em destaque (plano Pro, quando existir) vêm primeiro em qualquer ordem
  const destaque = `(COALESCE(destaque_ate, '') > '${new Date().toISOString()}') DESC, `;
  const ordem = destaque + ({ m2: "m2_total DESC", experiencia: "ano_formacao ASC", recentes: "atualizado_em DESC" }[s.get("ordem")] || "atualizado_em DESC");
  const pagina = Math.max(1, parseInt(s.get("pagina")) || 1);
  const where = onde.join(" AND ");
  const [total, linhas] = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) AS n FROM profissionais WHERE ${where}`).bind(...args),
    env.DB.prepare(`SELECT * FROM profissionais WHERE ${where} ORDER BY ${ordem} LIMIT ? OFFSET ?`).bind(...args, POR_PAGINA, (pagina - 1) * POR_PAGINA),
  ]);
  return json(200, { total: total.results[0].n, pagina, por_pagina: POR_PAGINA, profissionais: linhas.results.map(perfilPublico) });
}
