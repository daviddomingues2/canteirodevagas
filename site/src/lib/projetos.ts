import base from "../../../data/projetos.json";

export type Projeto = {
  id: number;
  slug: string;
  titulo: string;
  categoria: string;
  categoria_nome: string;
  profissional?: string;
  profissional_nome?: string;
  descricao: string;
  remoto: boolean;
  cidade?: string;
  uf?: string;
  prazo?: string;
  orcamento?: string;
  nome: string;
  empresa?: string;
  email: string;
  whatsapp?: string;
  publicado_em: string;
  exemplo?: boolean;
};

export const projetos: Projeto[] = base.projetos as Projeto[];
export const localProjeto = (p: Projeto) => (p.remoto ? "A distância" : [p.cidade, p.uf].filter(Boolean).join(", "));
