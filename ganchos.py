"""Ganchos (chamadas) para o Instagram e para o assunto do e-mail.

Regra da casa: todo gancho sai de um DADO REAL das vagas. Nada de "urgente",
"contratação imediata", salário estimado ou adjetivo que a vaga não diz.
Cada modelo abaixo só entra no sorteio se a condição dele for verdadeira
para as vagas do dia. A persuasão vem de escolher o fato mais forte.
"""
from __future__ import annotations

from collections import Counter
from datetime import date

ESTADOS = {
    "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas", "BA": "Bahia", "CE": "Ceará",
    "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás", "MA": "Maranhão", "MT": "Mato Grosso",
    "MS": "Mato Grosso do Sul", "MG": "Minas Gerais", "PA": "Pará", "PB": "Paraíba", "PR": "Paraná",
    "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte",
    "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina", "SP": "São Paulo",
    "SE": "Sergipe", "TO": "Tocantins",
}
PREP_UF = {"BA": "na", "PB": "na", "PA": "no", "PR": "no", "PI": "no", "MA": "no", "AM": "no", "AP": "no",
           "AC": "no", "CE": "no", "ES": "no", "RJ": "no", "RN": "no", "RS": "no", "MT": "no", "MS": "no",
           "TO": "no", "DF": "no"}  # o resto usa "em" (em SP, em SC, em MG, em Goiás...)


def em_estado(uf: str) -> str:
    return f"{PREP_UF.get(uf, 'em')} {ESTADOS.get(uf, uf)}"


def plural(n: int, um: str, varios: str) -> str:
    return f"{n} {um if n == 1 else varios}"


def nome_area(v: dict) -> str:
    """Como chamar a especialidade de uma vaga numa frase."""
    esp = v.get("especialidade") or ""
    if v.get("especialidade_slug") == "arquitetura" or v.get("area") == "arquitetura":
        return "Arquitetura"
    if not esp or esp.lower().startswith("outras"):
        return "Engenharia"
    return esp if esp.lower().startswith("engenharia") else f"Engenharia {esp}"


def dias_para(prazo: str | None, hoje: date) -> int | None:
    if not prazo:
        return None
    try:
        return (date.fromisoformat(prazo[:10]) - hoje).days
    except ValueError:
        return None


def quando_fecha(dias: int) -> str:
    return "hoje" if dias == 0 else "amanhã" if dias == 1 else f"em {dias} dias"


def eh_remota(v: dict) -> bool:
    return (v.get("modelo") or "").lower() == "remoto"


# ---------------------------------------------------------------- Instagram

def candidatos(pool: list[dict], hoje: date) -> list[dict]:
    """Ganchos verdadeiros para o conjunto de vagas novas do dia, do mais forte ao mais fraco.
    Cada um traz: tipo, chamada (topo pequeno), titulo (manchete), sub, abertura (1ª linha da legenda)
    e destaque (vagas que devem abrir o carrossel)."""
    n = len(pool)
    out = []

    # 1. prazo de inscrição perto do fim (informado pela própria empresa)
    fechando = sorted((d, v) for v in pool if (d := dias_para(v.get("prazo"), hoje)) is not None and 0 <= d <= 3)
    if fechando:
        d, v = fechando[0]
        out.append({"tipo": "prazo", "chamada": "Prazo curto",
                    "titulo": f"Inscrições fecham {quando_fecha(d)}",
                    "sub": f"{v['titulo']}, na {v['empresa']}",
                    "abertura": f"⏳ As inscrições para {v['titulo']} ({v['empresa']}) fecham {quando_fecha(d)}.",
                    "destaque": [x for _, x in fechando]})

    # 2. salário informado no anúncio
    com_sal = [v for v in pool if (v.get("salario") or "").strip()]
    if com_sal:
        v = com_sal[0]
        out.append({"tipo": "salario", "chamada": "Salário no anúncio",
                    "titulo": f"{v['titulo']}: {v['salario'].strip()}",
                    "sub": f"{v['empresa']}" + (f" · {v['uf']}" if v.get("uf") else ""),
                    "abertura": f"💰 Vaga com salário informado: {v['titulo']} na {v['empresa']}, {v['salario'].strip()}.",
                    "destaque": com_sal})

    # 3. uma empresa com várias vagas novas
    emp, qtd = (Counter(v["empresa"] for v in pool).most_common(1) or [("", 0)])[0]
    if qtd >= 2:
        out.append({"tipo": "empresa", "chamada": "Empresa contratando",
                    "titulo": f"{emp} está contratando: {qtd} vagas",
                    "sub": "Todas com descrição completa no site",
                    "abertura": f"🏗️ {emp} está com {qtd} vagas abertas de engenharia e arquitetura.",
                    "destaque": [v for v in pool if v["empresa"] == emp]})

    # 4. vagas remotas
    remotas = [v for v in pool if eh_remota(v)]
    if remotas:
        r = len(remotas)
        out.append({"tipo": "remoto", "chamada": "Sem mudar de cidade",
                    "titulo": f"{plural(r, 'vaga remota nova', 'vagas remotas novas')} de engenharia e arquitetura",
                    "sub": "Trabalho 100% remoto, segundo o anúncio",
                    "abertura": f"🏠 {plural(r, 'vaga remota nova', 'vagas remotas novas')} hoje: trabalho de casa, sem mudar de cidade.",
                    "destaque": remotas})

    # 5. um estado concentra vagas
    uf, qtd = (Counter(v.get("uf") for v in pool if v.get("uf") in ESTADOS).most_common(1) or [("", 0)])[0]
    if qtd >= 3:
        out.append({"tipo": "estado", "chamada": ESTADOS[uf],
                    "titulo": f"{qtd} vagas novas {em_estado(uf)}",
                    "sub": "Engenharia e arquitetura",
                    "abertura": f"📍 {qtd} vagas novas de engenharia e arquitetura {em_estado(uf)} hoje.",
                    "destaque": [v for v in pool if v.get("uf") == uf]})

    # 6. uma especialidade concentra vagas
    area, qtd = (Counter(nome_area(v) for v in pool if nome_area(v) != "Engenharia").most_common(1) or [("", 0)])[0]
    if qtd >= 3:
        out.append({"tipo": "especialidade", "chamada": area,
                    "titulo": f"{qtd} vagas novas de {area}",
                    "sub": "Com descrição completa e link de inscrição",
                    "abertura": f"📐 {qtd} vagas novas de {area} hoje.",
                    "destaque": [v for v in pool if nome_area(v) == area]})

    # 7. volume do dia (sempre verdadeiro, fica por último)
    out.append({"tipo": "volume", "chamada": "Hoje no canteiro",
                "titulo": f"{plural(n, 'vaga nova', 'vagas novas')} de engenharia e arquitetura",
                "sub": "Separadas por especialidade",
                "abertura": f"👷 {plural(n, 'vaga nova', 'vagas novas')} de engenharia e arquitetura hoje.",
                "destaque": []})
    return out


def escolher_gancho(pool: list[dict], hoje: date) -> dict:
    """Prazo de até 3 dias ganha sempre (é a informação mais útil). Fora isso, alterna entre
    os três ganchos mais fortes conforme o dia, para o feed não repetir a mesma capa."""
    cands = candidatos(pool, hoje)
    if cands[0]["tipo"] == "prazo":
        return cands[0]
    top = cands[:3]
    return top[hoje.toordinal() % len(top)]


def ordenar_carrossel(pool: list[dict], gancho: dict, maximo: int) -> list[dict]:
    """Vagas do gancho primeiro; depois as demais, no máximo 2 por empresa para variar."""
    vistos, por_emp, out = set(), Counter(), []
    for v in gancho["destaque"] + pool:
        if v["id"] in vistos:
            continue
        if por_emp[v["empresa"]] >= 2 and v not in gancho["destaque"]:
            continue
        vistos.add(v["id"])
        por_emp[v["empresa"]] += 1
        out.append(v)
        if len(out) >= maximo:
            break
    return out


# ---------------------------------------------------------------- E-mail

def _resumo_lugar(vagas: list[dict]) -> str:
    ufs = {v.get("uf") for v in vagas if not eh_remota(v)}
    if vagas and all(eh_remota(v) for v in vagas):
        return " remotas" if len(vagas) > 1 else " remota"
    if len(ufs) == 1 and (uf := next(iter(ufs))) in ESTADOS:
        return f" em {uf}" if not any(eh_remota(v) for v in vagas) else f" em {uf} e remotas"
    return ""


def assunto_email(nome: str, vagas: list[dict], n_proj: int, hoje: date) -> str:
    """Ex.: 'David, 3 vagas novas de Engenharia Civil em SC'  /  '... · 1 fecha amanhã'.
    Só cita especialidade, estado ou prazo quando vale para as vagas do e-mail."""
    partes = []
    if vagas:
        areas = {nome_area(v) for v in vagas}
        de = f" de {areas.pop()}" if len(areas) == 1 and "Engenharia" not in areas else ""
        if all(eh_remota(v) for v in vagas):
            partes.append(plural(len(vagas), "vaga remota nova", "vagas remotas novas") + de)
        else:
            partes.append(plural(len(vagas), "vaga nova", "vagas novas") + de + _resumo_lugar(vagas))
    if n_proj:
        partes.append(plural(n_proj, "projeto pontual", "projetos pontuais"))
    texto = " e ".join(partes)
    prazos = [d for v in vagas if (d := dias_para(v.get("prazo"), hoje)) is not None and 0 <= d <= 3]
    if prazos:
        texto += f" · {'fecha' if len(vagas) == 1 else '1 fecha'} {quando_fecha(min(prazos))}"
    nome = (nome or "").strip().split(" ")[0]
    assunto = f"{nome}, {texto}" if nome else texto[0].upper() + texto[1:]
    if len(assunto) > 78:  # caixa de entrada do celular corta por volta disso
        assunto = (f"{nome}, " if nome else "") + " e ".join(partes)[:70]
    return assunto


def preheader(vagas: list[dict]) -> str:
    """Texto que aparece ao lado do assunto: as primeiras vagas, de verdade."""
    itens = [f"{v['titulo']} ({v['empresa']})" for v in vagas[:2]]
    return "; ".join(itens) + ("…" if len(vagas) > 2 else "")
