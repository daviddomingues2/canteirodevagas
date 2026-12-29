"""
Canteiro de Vagas - taxonomia única (coletor, e-mails e site leem daqui).

Base:
- Engenharia: Civil, Elétrica e Mecânica (modalidades do Confea) + Segurança do Trabalho,
  Ambiental e Sanitária e Produção. Metalúrgica, Química, Geologia e Minas e Agrimensura ficam FORA do site.
- Arquitetura e Urbanismo (CAU, Lei 12.378/2010): arquitetura, interiores, urbanismo, paisagismo.

Rode `python taxonomia.py` para regravar data/taxonomia.json (o site importa esse arquivo).
"""

import json
import re
import unicodedata
from pathlib import Path


def normalizar(txt: str) -> str:
    txt = unicodedata.normalize("NFKD", txt or "").encode("ascii", "ignore").decode()
    return f" {re.sub(r'[^a-z0-9]+', ' ', txt.lower())} "


AREAS = [
    {"slug": "engenharia", "nome": "Engenharia"},
    {"slug": "arquitetura", "nome": "Arquitetura"},
]

# (slug, nome, área, palavras "fortes" = nome da disciplina, palavras "fracas" = indícios)
ESPECIALIDADES = [
    ("arquitetura", "Arquitetura e Urbanismo", "arquitetura",
     ["arquitet", "urbanis", "paisagis", "design de interiores"], ["interiores", "luminotec"]),
    ("civil", "Civil", "engenharia",
     ["civil", "producao civil"], ["obra", "orcament", "edificac", "estrutur", "residente", "pavimenta", "construc",
                                   "custos", "fundac", "geotecn", "hidraul", "hidrossanit", "drenagem", "rodovi",
                                   "ferrovi", "barragem", "concreto", "infraestrutura", "incorpora", "terraplen",
                                   "incendio", "avcb", "ppci"]),
    ("eletrica", "Elétrica", "engenharia",
     ["eletric", "eletrotec", "eletronic"], ["energia", "subestac", "spda", "automacao", "instrumentac",
                                              "fotovolt", "solar", "transmissao", "distribuicao de energia", "telecom"]),
    ("mecanica", "Mecânica", "engenharia",
     ["mecanic", "mecatronic", "automotiv", "naval"], ["hvac", "climatiz", "refrigerac", "nr 12", "nr12",
                                                                  "caldeir", "soldagem", "usinagem", "confiabilidade",
                                                                  "motor", "rotativ", "manutencao", "pcm", "equipamentos"]),
    ("seguranca-do-trabalho", "Segurança do Trabalho", "engenharia",
     ["seguranca do trabalho", "seguranca ocupacional"], ["sesmt", "higiene ocupacional", "sst"]),
    ("ambiental", "Ambiental e Sanitária", "engenharia",
     ["ambiental", "sanitar"], ["saneamento", "licenciamento", "residuos", "efluente", "agua", "aguas"]),
    ("producao", "Produção", "engenharia",
     ["engenheiro de producao", "engenheira de producao", "engenharia de producao", "engenheiro a de producao"],
     ["melhoria continua", "lean", "pcp", "manufatura", "qualidade fornecedor"]),
]
OUTRAS = ("outras", "Outras engenharias", "engenharia")

# Especialidades que o site NÃO cobre: a vaga é descartada se o título só aponta para elas
FORA_DO_SITE = ["metalurg", "quimic", "petroquim", "engenharia de alimentos", "engenheiro de alimentos",
                "de minas", "mineracao", " mina ", "geolog", "agrimens", "cartograf",
                "engenharia clinica", "engenheiro clinico", "engenheira clinica"]

# Funções (o que a pessoa faz), cruzam com qualquer especialidade
FUNCOES = [
    ("bim", "BIM e compatibilização", ["bim", "revit", "modelag", "compatibiliz", "archicad"]),
    ("orcamento", "Orçamento e custos", ["orcament", "custos", "quantitativ", "levantamento de quantidade"]),
    ("planejamento", "Planejamento e controle", ["planejamento", "controle de obra", "cronograma", "pcp"]),
    ("projetos", "Projetos", ["projet", "detalhamento", "dimensionamento", "calculista"]),
    ("obras", "Obras e execução", ["obra", "execucao", "residente", "campo", "canteiro", "implantac", "montagem",
                                   "comissionamento"]),
    ("qualidade", "Qualidade", ["qualidade", "pbqp", "iso 9001", "inspecao de qualidade"]),
    ("manutencao", "Manutenção", ["manutencao", "facilities", "confiabilidade", "utilidades"]),
    ("pericia", "Perícia, laudos e avaliação", ["pericia", "perito", "laudo", "vistoria", "avaliacao de imove",
                                                "avaliador", "patologia"]),
    ("gestao", "Gestão e coordenação", ["gerente", "coordenador", "coordenadora", "gestor", "gestora", "supervisor",
                                        "supervisora", "diretor", "lider"]),
    ("comercial", "Comercial e técnico-comercial", ["comercial", "vendas", "pre venda", "negocios", "key account"]),
    ("ensino", "Ensino e pesquisa", ["instrutor", "professor", "docente", "pesquisador"]),
]
OUTRA_FUNCAO = ("outras", "Outras funções")

MODELOS = ["Presencial", "Híbrido", "Remoto"]

# Projetos e serviços pontuais (engenheiro/arquiteto contrata engenheiro/arquiteto)
CATEGORIAS_PROJETO = [
    ("levantamento-quantitativo", "Levantamento de quantitativos"),
    ("orcamento", "Orçamento de obra"),
    ("planejamento", "Cronograma e planejamento"),
    ("projeto-arquitetonico", "Projeto arquitetônico"),
    ("interiores", "Projeto de interiores"),
    ("projeto-estrutural", "Projeto estrutural e fundações"),
    ("projeto-hidrossanitario", "Projeto hidrossanitário e drenagem"),
    ("projeto-eletrico", "Projeto elétrico, SPDA e dados"),
    ("ppci", "PPCI e prevenção de incêndio"),
    ("climatizacao", "Climatização e exaustão (HVAC)"),
    ("bim", "Modelagem BIM e compatibilização"),
    ("laudo", "Laudo, vistoria e perícia"),
    ("avaliacao", "Avaliação de imóveis"),
    ("topografia", "Topografia e georreferenciamento"),
    ("regularizacao", "Aprovação, regularização e habite-se"),
    ("acompanhamento", "Acompanhamento e fiscalização de obra"),
    ("seguranca", "Segurança do trabalho (PGR, laudos)"),
    ("ambiental", "Licenciamento e estudos ambientais"),
    ("outro", "Outro serviço técnico"),
]

# Precisa ter pelo menos uma destas raízes para ser do nicho
RAIZES = ["engenh", "arquitet", "urbanis", "paisagis", "orcamentist", "coordenador de obra", "gerente de obra"]
EXCLUIR = ["estagio", "estagiari", "mediador pedagogico", "engenheiro de sistema ", "engenheira de sistema ", "tecnico de engenharia", "tecnico a de engenharia", "tecnico a engenharia", "tecnico engenharia", "jovem aprendiz", "trainee de vendas", "tecnico em", "auxiliar", "vendedor",
           "assistente administrativo", "pedagogic", "professor", "docente", "agronom", ".net", "arquiteto de api",
           "arquiteta de api", "arquiteto a de api", "arquiteto de negocio", "arquiteta de negocio", "arquiteto a de negocio"]
# Vagas de TI que usam "engenheiro"/"arquiteto" no título (palavras inteiras)
TI = ["software", "dados", "data", "cloud", "devops", "devsecops", "sre", "sistemas", "visao computacional", "solucoes", "solucao", "ti",
      "tecnologia da informacao", "integracao", "integracoes", "ciberseguranca", "seguranca da informacao",
      "machine learning", "ml", "ia", "inteligencia artificial", "llm", "front", "frontend", "front end", "backend",
      "back end", "fullstack", "full stack", "mobile", "android", "ios", "qa", "testes", "kafka", "java", "python",
      "golang", "salesforce", "sap", "observabilidade", "aplicacoes", "plataformas digitais", "infraestrutura de ti",
      "redes de computadores", "analytics", "bi", "banco de dados", "prompt", "arquitetura corporativa", "pre vendas",
      "cientista", "computacao", "telecomunicacoes de ti", "ux", "ui", "produto digital", "api", "apis", "net", "azure", "aws", "microservicos", "rpa"]
_TI_RE = re.compile(r"\b(" + "|".join(re.escape(p) for p in TI) + r")\b")


def eh_do_nicho(titulo: str) -> bool:
    t = normalizar(titulo).replace(" minas gerais ", " mg ")
    if any(x in t for x in EXCLUIR) or _TI_RE.search(t):
        return False
    if not any(r in t for r in RAIZES):
        return False
    if any(x in t for x in FORA_DO_SITE):
        # só fica se o título também nomeia uma especialidade coberta (ex.: "Engenheiro Civil - Mineração")
        return any(p in t for _, _, _, fortes, _ in ESPECIALIDADES for p in fortes)
    return True


def classificar(titulo: str) -> dict:
    t = normalizar(titulo).replace(" minas gerais ", " mg ")
    esp = None
    for slug, nome, area, fortes, _ in ESPECIALIDADES:  # 1ª passada: nome da disciplina no título
        if slug == "civil" and "producao civil" in t:
            esp = ("civil", nome, area)
            break
        if slug == "producao" and "producao civil" in t:
            continue
        if any(p in t for p in fortes):
            esp = (slug, nome, area)
            break
    if not esp:  # 2ª passada: indícios
        for slug, nome, area, _, fracas in ESPECIALIDADES:
            if any(p in t for p in fracas):
                esp = (slug, nome, area)
                break
    esp = esp or OUTRAS
    funcao = next(((s, n) for s, n, ps in FUNCOES if any(p in t for p in ps)), OUTRA_FUNCAO)
    return {"area": esp[2], "especialidade_slug": esp[0], "especialidade": esp[1],
            "funcao_slug": funcao[0], "funcao": funcao[1]}


def exportar(caminho: Path):
    caminho.write_text(json.dumps({
        "areas": AREAS,
        "especialidades": [{"slug": s, "nome": n, "area": a} for s, n, a, _, _ in ESPECIALIDADES]
                          + [{"slug": OUTRAS[0], "nome": OUTRAS[1], "area": OUTRAS[2]}],
        "funcoes": [{"slug": s, "nome": n} for s, n, _ in FUNCOES] + [{"slug": OUTRA_FUNCAO[0], "nome": OUTRA_FUNCAO[1]}],
        "modelos": MODELOS,
        "categorias_projeto": [{"slug": s, "nome": n} for s, n in CATEGORIAS_PROJETO],
    }, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    exportar(Path(__file__).parent / "data" / "taxonomia.json")
    print("data/taxonomia.json atualizado")
