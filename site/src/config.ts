// Tudo que muda de marca fica aqui.
export const SITE = {
  nome: "Canteiro de Vagas",
  slogan: "Vagas de engenharia e arquitetura, atualizadas a cada 3 horas",
  email: "contato@canteirodevagas.com.br",
  // ID do AdSense (ca-pub-XXXXXXXXXXXXXXXX). Vazio = mostra só o espaço reservado.
  adsenseClient: "ca-pub-9979403473119590",
  // Preço da vaga em destaque (página Anuncie)
  precoDestaque: "R$ 149",
  // Chave pública do Cloudflare Turnstile (verificação anti-robô do cadastro). Vazio = sem verificação.
  turnstileSiteKey: "0x4AAAAAAG_7GdapZDl3RCiP",
};

import tax from "../../data/taxonomia.json";

// A taxonomia vem de taxonomia.py (a mesma do coletor e dos e-mails)
export type Especialidade = { slug: string; nome: string; area: string };
export const AREAS: { slug: string; nome: string }[] = tax.areas;
export const ESPECIALIDADES: Especialidade[] = tax.especialidades;
export const FUNCOES: { slug: string; nome: string }[] = tax.funcoes;
export const MODELOS: string[] = tax.modelos;

/** "Engenharia Civil", "Arquitetura e Urbanismo"... */
export const rotulo = (e: { nome: string; area: string }) =>
  e.area === "arquitetura" ? e.nome : e.nome.startsWith("Outras") ? e.nome : `Engenharia ${e.nome}`;
