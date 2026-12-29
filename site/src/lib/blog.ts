// Blog do Canteiro de Vagas: artigos em src/content/blog/*.md.
// Um artigo só aparece no site a partir da data em "publicar" (horário de Brasília);
// o site é reconstruído várias vezes ao dia, então os agendados entram sozinhos.
import type { MarkdownInstance } from "astro";

export type FAQ = { p: string; r: string };
export type Frontmatter = {
  titulo: string;
  descricao: string;
  categoria: string;
  publicar: string;      // AAAA-MM-DD
  atualizado: string;    // AAAA-MM-DD
  esp?: string;          // especialidade para mostrar vagas relacionadas
  resumo?: string[];
  faq?: FAQ[];
  tags?: string[];
};
export type Post = Frontmatter & {
  slug: string;
  minutos: number;
  Content: MarkdownInstance<Frontmatter>["Content"];
  headings: { depth: number; slug: string; text: string }[];
};

export const CATEGORIAS = ["Carreira", "Salário e mercado", "Normas e segurança", "Gestão de obras", "Projetos e BIM"] as const;
export const slugCategoria = (c: string) =>
  c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const arquivos = import.meta.glob<MarkdownInstance<Frontmatter>>("../content/blog/*.md", { eager: true });

export const hojeBR = () =>
  new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);

const todos: Post[] = Object.entries(arquivos).map(([caminho, md]) => {
  const slug = caminho.split("/").pop()!.replace(/\.md$/, "");
  const palavras = (md.rawContent?.() ?? "").split(/\s+/).filter(Boolean).length;
  return {
    ...md.frontmatter,
    slug,
    minutos: Math.max(2, Math.round(palavras / 200)),
    Content: md.Content,
    headings: md.getHeadings(),
  };
});

/** Artigos já publicados, do mais novo para o mais antigo. */
export const POSTS: Post[] = todos
  .filter((p) => p.publicar <= hojeBR())
  .sort((a, b) => b.publicar.localeCompare(a.publicar) || a.titulo.localeCompare(b.titulo));

export const postPorSlug = (slug: string) => POSTS.find((p) => p.slug === slug);
