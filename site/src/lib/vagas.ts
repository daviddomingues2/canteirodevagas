import base from "../../../data/vagas.json";

export type Secao = { titulo: string; html: string };
export type Vaga = {
  id: string;
  slug: string;
  titulo: string;
  empresa: string;
  cidade: string;
  uf: string;
  modelo: string;
  contrato: string;
  pcd: boolean;
  publicada_em: string | null;
  prazo?: string | null;
  url: string;
  fonte: string;
  especialidade: string;
  especialidade_slug: string;
  area: string;
  funcao: string;
  funcao_slug: string;
  salario?: string;
  logo?: string;
  secoes?: Secao[];
  resumo?: string;
};

export const rotuloVaga = (v: Vaga) =>
  v.area === "arquitetura" ? v.especialidade : v.especialidade.startsWith("Outras") ? v.especialidade : `Engenharia ${v.especialidade}`;

export const atualizadoEm: string = base.atualizado_em;
export const vagas: Vaga[] = base.vagas as Vaga[];

const MESES = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function dataCurta(iso?: string | null): string {
  if (!iso) return "";
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} de ${MESES[m - 1]}`;
}

export function dataLonga(iso?: string | null): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} de ${MESES_LONGOS[m - 1]} de ${y}`;
}

export function iniciais(nome: string): string {
  const p = nome.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w));
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase() || "•";
}

export function horaBR(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}
