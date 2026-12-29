// Textos originais do Canteiro de Vagas por especialidade.
// Aparecem nas páginas de especialidade e, resumidos, nas páginas de vaga.

export type ConteudoEsp = {
  intro: string[];          // parágrafos de abertura
  oQueFaz: string[];        // atividades típicas
  ondeContrata: string;     // quem mais contrata
  requisitos: string[];     // o que as vagas costumam pedir
  guias: string[];          // slugs de guias relacionados
};

export const CONTEUDO: Record<string, ConteudoEsp> = {
  civil: {
    intro: [
      "A Engenharia Civil é a área com mais vagas no Canteiro, e não é por acaso: obra residencial, incorporação, infraestrutura, saneamento e manutenção predial empregam engenheiros civis em todas as regiões do país.",
      "As oportunidades vão muito além do canteiro. Planejamento, orçamento, BIM, qualidade e pós-obra são funções que crescem a cada ano, e várias delas já aceitam trabalho híbrido.",
    ],
    oQueFaz: [
      "Gestão e execução de obras: cronograma, equipes, empreiteiros e medições",
      "Planejamento e controle físico-financeiro (linha de base, curva S, replanejamento)",
      "Orçamento, levantamento de quantitativos e composição de custos",
      "Projetos estruturais, de fundações, hidrossanitários e compatibilização em BIM",
      "Qualidade: procedimentos de execução, fichas de verificação e assistência técnica pós-obra",
    ],
    ondeContrata: "Construtoras e incorporadoras, empresas de infraestrutura e concessões (rodovias, saneamento, energia), gerenciadoras de obra, escritórios de projeto, indústrias (engenharia de manutenção e expansão) e o setor público, por concurso.",
    requisitos: [
      "Registro ativo no CREA (em vagas de obra, quase sempre obrigatório)",
      "Experiência comprovada no tipo de obra: residencial vertical, industrial, infraestrutura",
      "Domínio de planilhas e de ao menos um software de planejamento (MS Project, Primavera ou similar)",
      "Leitura de projetos e, cada vez mais, noções de BIM (Revit, Navisworks)",
      "CNH, em vagas de campo ou com várias frentes de obra",
    ],
    guias: ["piso-salarial-engenheiro-arquiteto", "processo-seletivo-construtora", "registro-crea-cau"],
  },
  eletrica: {
    intro: [
      "Engenheiros eletricistas são disputados por setores bem diferentes entre si: construção (instalações prediais), energia (geração, transmissão e renováveis), indústria (manutenção e automação) e data centers, um dos segmentos que mais abriram vagas recentemente.",
      "É uma área em que a especialização pesa: quem domina proteção, subestações ou projetos de média tensão costuma ter mais opções que o generalista.",
    ],
    oQueFaz: [
      "Projetos de instalações elétricas prediais e industriais, SPDA e cabeamento",
      "Obras e comissionamento de subestações, usinas solares e linhas de distribuição",
      "Manutenção elétrica industrial e planos de manutenção preventiva",
      "Estudos de proteção, seletividade e qualidade de energia",
      "Automação e controle de processos",
    ],
    ondeContrata: "Concessionárias de energia, empresas de geração renovável, data centers, indústrias de todos os portes, construtoras e instaladoras, e empresas de engenharia e EPC.",
    requisitos: [
      "Registro ativo no CREA",
      "Treinamentos de NR-10 (e SEP, quando há sistema elétrico de potência) em dia",
      "Experiência com projetos em AutoCAD e softwares de cálculo elétrico",
      "Conhecimento das normas ABNT do setor, como a NBR 5410 e a NBR 14039",
      "Disponibilidade para viagens, em vagas de obra e comissionamento",
    ],
    guias: ["piso-salarial-engenheiro-arquiteto", "registro-crea-cau", "art-e-rrt"],
  },
  mecanica: {
    intro: [
      "A Engenharia Mecânica é a especialidade da manutenção, dos equipamentos e dos processos. No Canteiro aparecem desde vagas em indústria e mineração até climatização (HVAC) e instalações de grandes obras.",
      "Manutenção e confiabilidade concentram boa parte das contratações, e o engenheiro que sabe montar um plano de manutenção e cuidar de indicadores tem vantagem clara.",
    ],
    oQueFaz: [
      "Planejamento e controle da manutenção (PCM), preventiva e preditiva",
      "Projetos de máquinas, estruturas metálicas e tubulações",
      "Climatização, ventilação e sistemas de combate a incêndio em edificações",
      "Comissionamento de equipamentos e plantas industriais",
      "Melhoria de processos e confiabilidade de ativos",
    ],
    ondeContrata: "Indústrias (alimentos, papel e celulose, automotiva, metalmecânica), mineração, energia, empresas de climatização e instalações, além de construtoras de obras industriais.",
    requisitos: [
      "Registro ativo no CREA",
      "Experiência com manutenção industrial ou projetos mecânicos, conforme a vaga",
      "Softwares de desenho e modelagem (AutoCAD, SolidWorks, Inventor)",
      "Conhecimento de NR-12 e NR-13, em vagas de indústria",
      "Indicadores de manutenção (MTBF, MTTR, disponibilidade)",
    ],
    guias: ["piso-salarial-engenheiro-arquiteto", "curriculo-engenheiro", "registro-crea-cau"],
  },
  "seguranca-do-trabalho": {
    intro: [
      "Engenharia de Segurança do Trabalho é uma especialização: só pode atuar como engenheiro de segurança quem é engenheiro ou arquiteto e fez a pós-graduação específica. Em troca, é uma das áreas com demanda mais estável, porque empresas de risco elevado são obrigadas a manter o profissional.",
      "Obras, indústria, mineração e logística concentram as vagas, e há um número crescente de posições híbridas em consultorias que atendem várias empresas.",
    ],
    oQueFaz: [
      "Gestão do SESMT e dos programas de gerenciamento de riscos (PGR)",
      "Análises de risco, permissões de trabalho e investigação de acidentes",
      "Laudos técnicos, como insalubridade e periculosidade",
      "Treinamentos de normas regulamentadoras para equipes próprias e terceiras",
      "Auditorias de segurança em canteiros e plantas industriais",
    ],
    ondeContrata: "Construtoras, indústrias, mineradoras, empresas de energia e logística, hospitais e consultorias de saúde e segurança ocupacional.",
    requisitos: [
      "Graduação em engenharia ou arquitetura e especialização em Engenharia de Segurança do Trabalho",
      "Registro no CREA com a atribuição de engenheiro de segurança",
      "Domínio das normas regulamentadoras, principalmente NR-1, NR-4, NR-18, NR-33 e NR-35",
      "Experiência com eSocial (eventos de SST), em muitas vagas",
      "Disponibilidade para atuar em campo",
    ],
    guias: ["engenheiro-de-seguranca-do-trabalho", "piso-salarial-engenheiro-arquiteto", "registro-crea-cau"],
  },
  ambiental: {
    intro: [
      "A Engenharia Ambiental e Sanitária ganhou força com a expansão do saneamento e com a exigência de licenciamento em praticamente toda obra de porte. As vagas misturam trabalho de escritório (estudos e licenças) e de campo (monitoramento e obras).",
      "Concessionárias de saneamento e consultorias ambientais são os maiores contratantes, mas construtoras e indústrias também mantêm profissionais da área.",
    ],
    oQueFaz: [
      "Licenciamento ambiental e acompanhamento de condicionantes",
      "Projetos e obras de abastecimento de água, esgoto e drenagem",
      "Gestão de resíduos sólidos e da construção civil",
      "Monitoramento ambiental: efluentes, solo, água e ar",
      "Estudos ambientais (EIA/RIMA, RAP, PCA)",
    ],
    ondeContrata: "Concessionárias de saneamento, consultorias ambientais, construtoras de infraestrutura, indústrias e órgãos públicos.",
    requisitos: [
      "Registro ativo no CREA",
      "Conhecimento da legislação ambiental federal e estadual",
      "Experiência com licenciamento ou com obras de saneamento, conforme a vaga",
      "Geoprocessamento (QGIS ou ArcGIS), em muitas vagas de estudos",
      "CNH e disponibilidade para campo",
    ],
    guias: ["registro-crea-cau", "art-e-rrt", "piso-salarial-engenheiro-arquiteto"],
  },
  producao: {
    intro: [
      "No Canteiro, \"Engenharia de Produção\" aparece em dois mundos: na indústria, onde o engenheiro de produção cuida de processos e produtividade, e na construção, onde o título \"engenheiro de produção\" costuma designar o engenheiro que toca a execução da obra no dia a dia.",
      "Vale ler a descrição com atenção para saber de qual dos dois se trata. As duas trilhas valorizam quem domina indicadores e melhoria contínua.",
    ],
    oQueFaz: [
      "Planejamento e controle da produção (PCP) e gestão de capacidade",
      "Melhoria contínua, lean e redução de desperdícios",
      "Indicadores de produtividade e custos",
      "Na construção: acompanhamento da execução, produtividade de equipes e frentes de serviço",
      "Gestão da qualidade e de fornecedores",
    ],
    ondeContrata: "Indústrias de transformação, construtoras (no sentido de engenheiro de execução), logística, varejo e consultorias de gestão.",
    requisitos: [
      "Registro no CREA, especialmente em vagas de obra",
      "Ferramentas de melhoria (lean, 5S, PDCA, Six Sigma)",
      "Planilhas avançadas e, em muitas vagas, Power BI",
      "Experiência no setor da empresa: indústria ou obra",
    ],
    guias: ["processo-seletivo-construtora", "curriculo-engenheiro", "piso-salarial-engenheiro-arquiteto"],
  },
  arquitetura: {
    intro: [
      "As vagas de Arquitetura e Urbanismo vão do escritório de projeto à obra. Além do arquiteto projetista, construtoras e incorporadoras contratam arquitetos para desenvolvimento de produto, aprovação em prefeitura, compatibilização e acompanhamento de execução.",
      "É também uma das áreas com mais trabalho remoto e por projeto, o que combina com a seção de Projetos Pontuais do Canteiro.",
    ],
    oQueFaz: [
      "Projetos arquitetônicos, de interiores e paisagismo",
      "Aprovação de projetos em prefeituras e órgãos públicos",
      "Desenvolvimento de produto imobiliário e estudos de viabilidade",
      "Compatibilização de projetos e coordenação em BIM",
      "Acompanhamento de obra e assistência técnica",
    ],
    ondeContrata: "Escritórios de arquitetura, construtoras e incorporadoras, empresas de varejo e franquias (projetos de lojas), indústrias de mobiliário e o setor público.",
    requisitos: [
      "Registro ativo no CAU",
      "Domínio de Revit e/ou AutoCAD; SketchUp e renderização em vagas de interiores",
      "Portfólio atualizado (muitas vagas pedem no envio)",
      "Conhecimento da legislação urbanística e do código de obras local, em vagas de aprovação",
    ],
    guias: ["registro-crea-cau", "art-e-rrt", "vagas-remotas-engenharia-arquitetura"],
  },
  outras: {
    intro: [
      "Aqui ficam as vagas de engenharia que não se encaixam em uma única disciplina: planejamento de grandes empreendimentos, comissionamento, engenharia de aplicação, projetos multidisciplinares e cargos de gestão que aceitam engenheiros de várias formações.",
      "São vagas que valem uma olhada mesmo para quem tem especialidade definida, porque muitas aceitam civil, mecânica ou elétrica.",
    ],
    oQueFaz: [
      "Planejamento e controle de grandes empreendimentos",
      "Comissionamento e partida de plantas",
      "Engenharia de aplicação e suporte técnico-comercial",
      "Coordenação de projetos multidisciplinares",
    ],
    ondeContrata: "Empresas de engenharia e EPC, energia, óleo e gás, mineração, fabricantes de equipamentos e gerenciadoras.",
    requisitos: [
      "Registro ativo no CREA",
      "Experiência na função descrita (planejamento, comissionamento, aplicação)",
      "Inglês, em empresas multinacionais",
      "Disponibilidade para viagens, em vagas de campo",
    ],
    guias: ["curriculo-engenheiro", "piso-salarial-engenheiro-arquiteto", "vagas-remotas-engenharia-arquitetura"],
  },
};

/** Texto do anúncio em uma linha, sem HTML, cortado em `max` caracteres no fim de uma palavra. */
export function trecho(html: string, max = 320): string {
  const txt = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  if (txt.length <= max) return txt;
  return txt.slice(0, max).replace(/\s+\S*$/, "") + "…";
}
