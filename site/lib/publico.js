// Converte uma linha do banco no perfil público (sem e-mail, WhatsApp, sobrenome completo nem número do registro).
export function perfilPublico(r) {
  const partes = r.nome.trim().split(/\s+/);
  const nomeCurto = partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1][0]}.` : partes[0];
  const j = (v) => { try { return JSON.parse(v || "[]"); } catch { return []; } };
  return {
    id: r.id,
    nome: nomeCurto,
    especialidade: r.especialidade,
    formacao: r.formacao,
    instituicao: r.instituicao || "",
    ano_formacao: r.ano_formacao,
    registro: r.registro_tipo && r.registro_numero ? `${r.registro_tipo}-${r.registro_uf}` : "",
    resumo: r.resumo || "",
    softwares: j(r.softwares),
    servicos: j(r.servicos),
    experiencias: j(r.experiencias),
    m2_total: r.m2_total,
    tem_portfolio: !!r.portfolio_url,
    valor_referencia: r.valor_referencia || "",
    remoto: !!r.remoto,
    cidade: r.cidade || "",
    uf: r.uf || "",
    ufs_atendidas: j(r.ufs_atendidas),
    disponibilidade: r.disponibilidade,
    atualizado_em: (r.atualizado_em || "").slice(0, 10),
    destaque: !!(r.destaque_ate && r.destaque_ate > new Date().toISOString()),
  };
}
