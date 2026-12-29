// Guias originais do Canteiro de Vagas. Conteúdo em HTML simples.
export type Guia = {
  slug: string;
  titulo: string;
  descricao: string;
  atualizado: string;   // AAAA-MM-DD
  esp?: string;         // especialidade para mostrar vagas relacionadas
  html: string;
};

export const GUIAS: Guia[] = [
  {
    slug: "piso-salarial-engenheiro-arquiteto",
    titulo: "Piso salarial de engenheiro e arquiteto em 2026: como funciona e quanto é",
    descricao: "O que diz a Lei 4.950-A, por que a base de cálculo está congelada e quanto é o piso para jornadas de 6 e 8 horas.",
    atualizado: "2026-12-29",
    html: `
<p>Engenheiros e arquitetos têm um salário mínimo profissional definido em lei federal, a Lei nº 4.950-A, de 1966. Ela vale para quem é contratado com carteira assinada (CLT) e se aplica a diplomados em Engenharia, Arquitetura, Agronomia, Química e Medicina Veterinária.</p>

<h2>Como o piso é calculado</h2>
<p>A lei fixa o piso em múltiplos do salário mínimo, de acordo com a jornada diária:</p>
<ul>
  <li><strong>6 horas por dia:</strong> 6 salários mínimos;</li>
  <li><strong>7 horas por dia:</strong> 7,25 salários mínimos;</li>
  <li><strong>8 horas por dia:</strong> 8,5 salários mínimos (as horas acima de 6 entram com acréscimo de 25%).</li>
</ul>

<h2>Por que o valor não acompanha o salário mínimo de 2026</h2>
<p>O Supremo Tribunal Federal entendeu, ao julgar a ADPF 171, que a vinculação automática do piso ao salário mínimo é inconstitucional. Na prática, a base de cálculo ficou congelada em <strong>R$ 1.212,00</strong>, o salário mínimo de 2022, até que uma nova lei defina outro critério. Por isso, mesmo com o salário mínimo nacional em R$ 1.621,00 em 2026, o piso dos engenheiros segue calculado sobre R$ 1.212,00.</p>

<p>Com essa base, os valores de referência ficam assim:</p>
<ul>
  <li><strong>Jornada de 6 horas:</strong> R$ 7.272,00;</li>
  <li><strong>Jornada de 7 horas:</strong> R$ 8.787,00;</li>
  <li><strong>Jornada de 8 horas (40 horas semanais):</strong> R$ 10.302,00.</li>
</ul>
<p>É o mesmo valor que o Confea usa no guia do salário mínimo profissional revisado em dezembro de 2026 para um engenheiro com jornada de 40 horas semanais.</p>

<h2>Há mudanças a caminho?</h2>
<p>Sim. Tramitam no Congresso propostas para atualizar o piso, como emendas à Medida Provisória 1.334/2026 e projetos de lei no Senado que fixam um valor em reais com reajuste anual pela inflação. Enquanto nenhuma delas for aprovada, continua valendo o cálculo acima. Vale acompanhar as notícias do Confea, do CAU e dos sindicatos da categoria.</p>

<h2>O piso vale para PJ, estágio e concurso?</h2>
<ul>
  <li><strong>PJ ou autônomo:</strong> a lei trata de relação de emprego; em contratos PJ o valor é negociado livremente. Compare sempre o custo total: no PJ não há 13º, férias nem FGTS.</li>
  <li><strong>Estágio:</strong> não se aplica, porque o estagiário ainda não é diplomado.</li>
  <li><strong>Concursos públicos:</strong> há discussão judicial. O Confea tem questionado editais que pagam abaixo do piso.</li>
</ul>

<h2>Como usar isso na negociação</h2>
<p>O piso é o mínimo legal, não o valor de mercado. Na hora de negociar, compare a vaga com outras do mesmo cargo, região e porte de empresa. Aqui no Canteiro, muitas vagas não informam salário. Quando informam, o valor aparece na própria vaga e no resumo diário por e-mail.</p>
<p class="fonte">Fontes: Lei nº 4.950-A/1966; Decreto nº 12.797/2025 (salário mínimo de 2026); Confea, notícias de fevereiro, agosto e dezembro de 2026. Este texto é informativo e não substitui orientação jurídica.</p>
`,
  },
  {
    slug: "registro-crea-cau",
    titulo: "Registro no CREA e no CAU: o passo a passo para quem acabou de se formar",
    descricao: "Quem precisa de registro, quais documentos separar, o registro provisório e quanto tempo leva.",
    atualizado: "2026-12-29",
    html: `
<p>Para assinar projetos, emitir ART ou RRT e ocupar a maioria das vagas de engenharia e arquitetura, é preciso estar registrado no conselho profissional. Engenheiros se registram no <strong>CREA</strong> do seu estado; arquitetos e urbanistas, no <strong>CAU</strong>, que é separado do sistema CREA desde 2010 (Lei nº 12.378).</p>

<h2>Por que o registro importa na busca por emprego</h2>
<p>Nas vagas que o Canteiro coleta, "registro ativo no conselho" é um dos requisitos mais frequentes, sobretudo em obras, projetos e segurança do trabalho. Sem registro, você pode trabalhar em funções de apoio, mas não pode ser o responsável técnico por nada.</p>

<h2>Engenharia: registro no CREA</h2>
<ol>
  <li><strong>Acesse o site do CREA do seu estado</strong> e procure o serviço de registro de profissional diplomado no país. Hoje praticamente todos os CREAs aceitam o pedido online.</li>
  <li><strong>Separe os documentos:</strong> diploma (ou certificado de conclusão com data de colação de grau), histórico escolar, documento de identidade, CPF, comprovante de residência, título de eleitor com quitação eleitoral, certificado de reservista (quando se aplica) e foto.</li>
  <li><strong>Pague as taxas:</strong> taxa de registro, emissão da carteira e anuidade proporcional ao restante do ano.</li>
  <li><strong>Aguarde a análise das atribuições.</strong> O CREA confere o currículo do curso para definir o que você pode fazer. Isso explica por que dois engenheiros com o mesmo título podem ter atribuições diferentes.</li>
</ol>
<p><strong>Ainda sem diploma?</strong> A maioria dos CREAs concede um registro provisório com o certificado de conclusão, válido por tempo limitado até a entrega do diploma.</p>

<h2>Arquitetura: registro no CAU</h2>
<ol>
  <li>O pedido é feito pelo <strong>SICCAU</strong>, o sistema online do CAU, a partir do site do CAU do seu estado.</li>
  <li>Os documentos são parecidos: diploma ou certidão de conclusão, histórico, identidade, CPF, título de eleitor, comprovante de residência e foto.</li>
  <li>Depois da aprovação, você paga a anuidade e já pode emitir RRT.</li>
</ol>

<h2>Quanto tempo leva</h2>
<p>Varia por estado e pela época do ano. Logo depois das colações de grau os pedidos se acumulam. Se você tem uma vaga em vista, faça o pedido assim que receber o certificado de conclusão.</p>

<h2>Mudou de estado?</h2>
<p>O registro tem validade nacional, mas o CREA pede um visto para quem vai atuar de forma permanente em outro estado. Confira a regra do conselho do estado de destino antes de assumir a vaga.</p>
<p class="fonte">Os documentos e valores exatos mudam de um conselho para outro: confirme sempre no site do CREA ou do CAU do seu estado.</p>
`,
  },
  {
    slug: "processo-seletivo-construtora",
    titulo: "Como se preparar para o processo seletivo de uma construtora",
    descricao: "As etapas mais comuns, o que costuma cair no teste técnico e como falar das suas obras na entrevista.",
    atualizado: "2026-12-29",
    esp: "civil",
    html: `
<p>Construtoras e incorporadoras estão entre as empresas que mais publicam vagas de engenharia civil, arquitetura e segurança do trabalho. O processo costuma ser mais direto que o de grandes indústrias, mas tem particularidades que vale conhecer.</p>

<h2>As etapas mais comuns</h2>
<ol>
  <li><strong>Triagem do currículo</strong>, muitas vezes por plataforma de recrutamento, como a Gupy. Palavras-chave importam: tipo de obra, sistemas construtivos e softwares.</li>
  <li><strong>Conversa com o RH</strong>: disponibilidade, pretensão salarial, se você mora perto da obra ou aceita mudar.</li>
  <li><strong>Teste técnico</strong> (nem sempre): leitura de projeto, cálculo de quantitativos, interpretação de cronograma.</li>
  <li><strong>Entrevista com o gestor</strong>: o gerente de obras ou o coordenador quer entender o que você já fez com as próprias mãos.</li>
</ol>

<h2>O que costuma cair no teste técnico</h2>
<ul>
  <li>Levantamento de quantitativos a partir de uma planta: área de alvenaria, volume de concreto, área de forma;</li>
  <li>Composição de custo unitário simples (insumos, mão de obra e produtividade);</li>
  <li>Leitura de um cronograma: caminho crítico, folgas, o que fazer com um atraso;</li>
  <li>Excel: tabela dinâmica, PROCV/PROCX, soma condicional;</li>
  <li>Normas e segurança: NR-18 e NR-35 aparecem com frequência.</li>
</ul>

<h2>Como falar das suas obras na entrevista</h2>
<p>O gestor quer números e responsabilidades concretas. Em vez de "participei da obra de um edifício", diga:</p>
<ul>
  <li>o tipo e o porte: "residencial vertical, 22 pavimentos, 15 mil m²";</li>
  <li>a sua função de fato: "responsável pela estrutura e alvenaria de 8 pavimentos";</li>
  <li>um problema que você resolveu: "reprogramamos a concretagem e recuperamos 12 dias de atraso";</li>
  <li>as ferramentas que usou: planilha de medição, Project, Revit, aplicativo de diário de obra.</li>
</ul>

<h2>Perguntas que valem a pena fazer</h2>
<ul>
  <li>Em que fase está a obra e qual é o prazo de entrega?</li>
  <li>Quantas pessoas vou coordenar, e quanto é equipe própria e quanto é empreiteiro?</li>
  <li>Como a empresa faz o planejamento e o controle de qualidade?</li>
  <li>A vaga é para uma obra só ou para várias frentes?</li>
</ul>

<h2>Antes de se candidatar</h2>
<p>Leia a vaga inteira na página de inscrição. O título nem sempre diz tudo: "engenheiro de produção", em construtora, normalmente é o engenheiro de execução da obra. E confira se o registro no CREA ou no CAU está em dia, porque é exigência em quase todas as vagas de obra.</p>
`,
  },
  {
    slug: "curriculo-engenheiro",
    titulo: "Currículo de engenheiro: o que recrutadores procuram (e o que ignoram)",
    descricao: "Estrutura, palavras-chave e erros comuns no currículo de engenheiros e arquitetos.",
    atualizado: "2026-12-29",
    html: `
<p>A maior parte das vagas publicadas no Canteiro passa por plataformas de recrutamento que filtram currículos antes de um humano ler. Um currículo de engenharia precisa funcionar nas duas etapas: passar pelo filtro e convencer o gestor em 30 segundos.</p>

<h2>Estrutura que funciona</h2>
<ol>
  <li><strong>Cabeçalho:</strong> nome, cidade/UF, telefone, e-mail, LinkedIn e número do CREA ou do CAU.</li>
  <li><strong>Resumo de 3 linhas:</strong> especialidade, anos de experiência, tipo de obra ou setor e o seu diferencial.</li>
  <li><strong>Experiência</strong>, da mais recente para a mais antiga, com resultados mensuráveis.</li>
  <li><strong>Formação e especializações.</strong></li>
  <li><strong>Ferramentas e normas</strong> que você domina de verdade.</li>
</ol>

<h2>Palavras-chave que os filtros procuram</h2>
<p>Use os mesmos termos da vaga. Se ela pede "planejamento físico-financeiro" e "MS Project", escreva exatamente isso, e não só "planejamento". Alguns termos frequentes nas vagas da plataforma:</p>
<ul>
  <li><strong>Civil:</strong> execução de obras, medição, orçamento, levantamento de quantitativos, BIM, Revit, curva S, fundações, alvenaria estrutural;</li>
  <li><strong>Elétrica:</strong> NR-10, SEP, subestação, SPDA, comissionamento, média tensão;</li>
  <li><strong>Mecânica:</strong> PCM, manutenção preventiva e preditiva, NR-12, NR-13, HVAC;</li>
  <li><strong>Segurança:</strong> PGR, SESMT, eSocial, NR-18, NR-35, investigação de acidentes;</li>
  <li><strong>Arquitetura:</strong> aprovação em prefeitura, compatibilização, Revit, SketchUp, interiores.</li>
</ul>

<h2>Experiência com números</h2>
<p>Compare as duas versões:</p>
<ul>
  <li>Fraca: "Acompanhamento de obras residenciais."</li>
  <li>Forte: "Engenheiro residente em 2 torres residenciais (28 mil m²). Implantei a ficha de verificação de serviços e reduzi o retrabalho de revestimento em 30%."</li>
</ul>

<h2>Erros comuns</h2>
<ul>
  <li>Listar todas as disciplinas da faculdade;</li>
  <li>Currículo de quatro páginas para dois anos de experiência;</li>
  <li>Colocar softwares que você só abriu uma vez;</li>
  <li>Esquecer a cidade: muitas vagas de obra filtram por região;</li>
  <li>Arquivo com nome genérico ("curriculo.pdf"). Prefira "Nome-Sobrenome-Engenheiro-Civil.pdf".</li>
</ul>

<h2>Portfólio</h2>
<p>Para arquitetos é obrigatório; para engenheiros, um diferencial. Um PDF curto com 3 ou 4 obras ou projetos (fotos, sua função, números) ajuda o gestor a visualizar o seu trabalho.</p>
`,
  },
  {
    slug: "engenheiro-de-seguranca-do-trabalho",
    titulo: "Engenheiro de Segurança do Trabalho: formação, normas e o que as vagas pedem",
    descricao: "Quem pode ser engenheiro de segurança, as NRs mais cobradas e como é o mercado.",
    atualizado: "2026-12-29",
    esp: "seguranca-do-trabalho",
    html: `
<p>A Engenharia de Segurança do Trabalho é uma especialização aberta a engenheiros de qualquer modalidade e a arquitetos. A profissão é regulamentada pela Lei nº 7.410/1985, e o exercício depende da pós-graduação específica e da anotação da atribuição no CREA.</p>

<h2>Como se tornar engenheiro de segurança</h2>
<ol>
  <li>Ter graduação em engenharia ou em arquitetura;</li>
  <li>Concluir a especialização em Engenharia de Segurança do Trabalho, em curso reconhecido que siga o currículo mínimo exigido;</li>
  <li>Pedir ao CREA a inclusão da atribuição de engenheiro de segurança no registro.</li>
</ol>

<h2>Por que a demanda é estável</h2>
<p>A NR-4 obriga empresas a manter um Serviço Especializado em Segurança e Medicina do Trabalho (SESMT), dimensionado pelo grau de risco e pelo número de empregados. A partir de certo porte, o engenheiro de segurança é obrigatório. Construção civil, indústria e mineração têm grau de risco elevado, e por isso concentram as vagas.</p>

<h2>As normas mais cobradas nas vagas</h2>
<ul>
  <li><strong>NR-1:</strong> disposições gerais e gerenciamento de riscos ocupacionais (PGR);</li>
  <li><strong>NR-4:</strong> SESMT;</li>
  <li><strong>NR-5:</strong> CIPA;</li>
  <li><strong>NR-6:</strong> equipamentos de proteção individual;</li>
  <li><strong>NR-10:</strong> segurança em eletricidade;</li>
  <li><strong>NR-12:</strong> máquinas e equipamentos;</li>
  <li><strong>NR-18:</strong> construção civil;</li>
  <li><strong>NR-33:</strong> espaços confinados;</li>
  <li><strong>NR-35:</strong> trabalho em altura.</li>
</ul>

<h2>Como é o dia a dia</h2>
<p>Varia muito com o setor. Em obra, a rotina é de campo: inspeções, liberação de frentes de trabalho, integração de terceiros e acompanhamento de atividades críticas, como içamentos, altura e escavações. Em indústria, há mais gestão de programas, auditorias e indicadores. Em consultoria, o engenheiro atende várias empresas, elabora laudos e programas, e muitas vezes trabalha em modelo híbrido.</p>

<h2>O que diferencia um candidato</h2>
<ul>
  <li>Experiência com o eSocial (eventos de SST);</li>
  <li>Elaboração de laudos de insalubridade e periculosidade;</li>
  <li>Investigação de acidentes com metodologia (árvore de causas, 5 porquês);</li>
  <li>Boa comunicação para treinar equipes de campo.</li>
</ul>
<p class="fonte">As normas regulamentadoras são atualizadas com frequência: consulte sempre a versão vigente no portal do Ministério do Trabalho e Emprego.</p>
`,
  },
  {
    slug: "art-e-rrt",
    titulo: "ART e RRT: o que são, quando emitir e por que as empresas pedem",
    descricao: "A diferença entre ART (CREA) e RRT (CAU), quando são obrigatórias e como elas contam no seu currículo.",
    atualizado: "2026-12-29",
    html: `
<p>Toda vez que um engenheiro ou arquiteto assume a responsabilidade técnica por uma obra ou um serviço, isso precisa ser registrado no conselho. Para engenheiros, o registro é a <strong>ART</strong> (Anotação de Responsabilidade Técnica), criada pela Lei nº 6.496/1977. Para arquitetos, é o <strong>RRT</strong> (Registro de Responsabilidade Técnica), previsto na Lei nº 12.378/2010.</p>

<h2>Quando emitir</h2>
<ul>
  <li>Projetos de qualquer disciplina;</li>
  <li>Execução e direção de obras;</li>
  <li>Laudos, perícias, vistorias e avaliações;</li>
  <li>Cargos e funções técnicas em empresas (a chamada ART de cargo e função);</li>
  <li>Manutenção, quando envolve responsabilidade técnica, como em sistemas de combate a incêndio, climatização ou instalações elétricas.</li>
</ul>

<h2>Quem paga</h2>
<p>A taxa é definida pelo conselho e costuma variar com o valor do contrato. Em empregos CLT, a empresa normalmente arca com a ART de cargo e função e com as ARTs das obras. Em trabalhos autônomos, é comum o profissional incluir o valor no orçamento.</p>

<h2>Por que isso importa para a sua carreira</h2>
<p>As ARTs e os RRTs formam o seu <strong>acervo técnico</strong>. Com eles você pede ao conselho a Certidão de Acervo Técnico (CAT), que comprova experiência em licitações e é cada vez mais pedida em processos seletivos de empresas de engenharia.</p>
<p>Por isso vale garantir que cada obra ou serviço de que você participou como responsável tenha a ART ou o RRT emitido corretamente, com a descrição e os quantitativos certos.</p>

<h2>Cuidados</h2>
<ul>
  <li>Emita antes do início do serviço, ou logo no começo;</li>
  <li>Dê baixa quando o serviço terminar ou quando você sair da empresa, para não continuar respondendo por algo que já não acompanha;</li>
  <li>Guarde contratos e comprovantes: eles ajudam a montar a CAT depois.</li>
</ul>
<p class="fonte">Regras e valores variam entre conselhos regionais: confira no site do CREA ou do CAU do seu estado.</p>
`,
  },
  {
    slug: "vagas-remotas-engenharia-arquitetura",
    titulo: "Vagas remotas em engenharia e arquitetura: quais funções permitem e como encontrar",
    descricao: "Planejamento, orçamento, projetos e BIM lideram o trabalho remoto. Veja como filtrar e o que as empresas esperam.",
    atualizado: "2026-12-29",
    html: `
<p>Engenharia e arquitetura parecem profissões de presença física, e boa parte delas é. Mas um volume crescente de funções acontece na frente do computador e aceita trabalho remoto ou híbrido. No Canteiro, você filtra essas vagas na página <a href="/remoto/">Vagas remotas</a>.</p>

<h2>As funções que mais aceitam remoto</h2>
<ul>
  <li><strong>Projetos:</strong> arquitetura, estrutural, hidrossanitário, elétrico e climatização;</li>
  <li><strong>BIM e compatibilização:</strong> modelagem, coordenação e detecção de interferências;</li>
  <li><strong>Orçamento e levantamento de quantitativos:</strong> a partir de projetos e modelos;</li>
  <li><strong>Planejamento e controle:</strong> cronogramas, relatórios e indicadores, normalmente com visitas periódicas à obra;</li>
  <li><strong>Segurança do trabalho em consultoria:</strong> programas e laudos, combinando escritório e campo.</li>
</ul>

<h2>Remoto, híbrido ou "remoto com visitas"?</h2>
<p>Leia a descrição com atenção. Muitas vagas marcadas como remotas pedem visitas periódicas à obra ou ao cliente, e algumas exigem morar no mesmo estado. As vagas híbridas costumam ter dias fixos de escritório.</p>

<h2>O que as empresas esperam de quem trabalha remoto</h2>
<ul>
  <li>Domínio das ferramentas da área sem depender de suporte: Revit, AutoCAD, softwares de orçamento e planejamento;</li>
  <li>Organização e prazos claros: entregas por etapa, controle de revisões;</li>
  <li>Comunicação escrita objetiva, porque boa parte da coordenação acontece por mensagem e e-mail;</li>
  <li>Computador e internet compatíveis com modelos pesados.</li>
</ul>

<h2>Projetos pontuais: outra forma de trabalhar de casa</h2>
<p>Além das vagas, o Canteiro tem a seção <a href="/projetos/">Projetos</a>, com trabalhos de escopo fechado, como levantamento de quantitativos, orçamento, compatibilização e laudos, para quem prefere atuar como autônomo ou complementar a renda.</p>

<h2>Como não perder as vagas remotas</h2>
<p>Elas são disputadas, porque atraem candidatos do país inteiro. No <a href="/cadastrar/">cadastro do Canteiro</a> você pode escolher receber só vagas remotas, todos os dias por e-mail.</p>
`,
  },
];

export const guiaPorSlug = (slug: string) => GUIAS.find((g) => g.slug === slug);
