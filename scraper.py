#!/usr/bin/env python3
"""
Canteiro de Vagas - coletor de vagas de engenharia (protótipo)

Fontes:
  1. Portal público da Gupy (portal.gupy.io) - robots.txt libera tudo ("Disallow:" vazio)
  2. Jooble REST API (opcional) - precisa de chave gratuita: https://br.jooble.org/api/about

Saída:
  data/vagas.json  -> base acumulada (deduplicada), usada pelo site
  data/vagas.csv   -> mesma base em planilha
  data/novas.json  -> só as vagas que apareceram nesta rodada (para newsletter/alertas)

Uso:
  pip install requests beautifulsoup4
  python scraper.py                 # roda tudo
  JOOBLE_KEY=xxxx python scraper.py # inclui Jooble
"""

import base64
import hashlib
import csv
import html
import json
import os
import re
import sys
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

import requests
from bs4 import BeautifulSoup

import taxonomia

# ----------------------------------------------------------------------------
# CONFIGURAÇÃO
# ----------------------------------------------------------------------------

# Termos buscados na Gupy. A busca da Gupy é literal: "engenheiro civil" não
# traz "engenheira de obras", então vale ter vários termos.
TERMOS_GUPY = [
    # Engenharia civil e construção
    "engenheiro civil", "engenheira civil", "engenheiro de obras", "engenheiro residente",
    "engenheiro de planejamento", "engenheiro orçamentista", "orçamentista", "engenheiro de custos",
    "engenheiro de produção civil", "coordenador de obras", "gerente de obras", "engenheiro de projetos",
    "engenheiro estrutural", "engenheiro calculista", "engenheiro de infraestrutura", "engenheiro geotécnico",
    "engenheiro hidráulico", "engenheiro de qualidade obras",
    # Outras modalidades
    "engenheiro eletricista", "engenheira eletricista", "engenheiro elétrico",
    "engenheiro mecânico", "engenheira mecânica", "engenheiro de manutenção", "engenheiro hvac",
    "engenheiro de segurança do trabalho", "engenheiro ambiental", "engenheiro sanitarista",
    "engenheiro de produção", "engenheiro avaliador",
    # Arquitetura e urbanismo
    "arquiteto", "arquiteta", "arquiteto urbanista", "arquiteto de interiores", "urbanista", "paisagista",
    # BIM e projetos (muitas vagas remotas)
    "bim", "modelador bim", "coordenador bim", "projetista",
    # genéricos
    "engenharia", "engenheiro", "engenheira",
]
# Buscas extras só de vagas remotas (filtro do próprio portal)
TERMOS_GUPY_REMOTO = ["engenheiro", "engenheira", "engenharia", "arquiteto", "arquiteta", "orçamentista", "bim"]

TERMOS_JOOBLE = [
    "engenheiro civil", "engenheiro eletricista", "engenheiro mecânico",
    "engenheiro de obras", "engenheiro de segurança do trabalho",
    "engenheiro ambiental", "engenheiro de produção", "engenheiro de planejamento",
    "arquiteto", "arquiteto urbanista",
]
PAGINAS_JOOBLE = 3

MAX_PAGINAS_POR_TERMO = 10        # a Gupy mostra ~12 vagas por página
IDADE_MAXIMA_DIAS = 45            # descarta vagas antigas (há anúncios de 2022 ainda no ar)
PAUSA_ENTRE_REQUISICOES = 1.5     # segundos - educado com o servidor
MAX_DETALHES_POR_RODADA = 150     # páginas de vaga abertas por rodada (só vagas novas)
MAX_VAGAS_NA_BASE = 8000          # teto: cada vaga vira 1 página, e o Cloudflare grátis aceita 20.000 arquivos
USER_AGENT = "CanteiroDeVagasBot/0.1 (+https://canteirodevagas.com.br/sobre/; contato@canteirodevagas.com.br)"

DATA_DIR = Path(__file__).parent / "data"
BASE_JSON = DATA_DIR / "vagas.json"
BASE_CSV = DATA_DIR / "vagas.csv"
NOVAS_JSON = DATA_DIR / "novas.json"

UFS = {"AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
       "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"}

ESTADOS_UF = {
    "acre": "AC", "alagoas": "AL", "amapa": "AP", "amazonas": "AM", "bahia": "BA", "ceara": "CE",
    "distrito federal": "DF", "espirito santo": "ES", "goias": "GO", "maranhao": "MA", "mato grosso": "MT",
    "mato grosso do sul": "MS", "minas gerais": "MG", "para": "PA", "paraiba": "PB", "parana": "PR",
    "pernambuco": "PE", "piaui": "PI", "rio de janeiro": "RJ", "rio grande do norte": "RN",
    "rio grande do sul": "RS", "rondonia": "RO", "roraima": "RR", "santa catarina": "SC", "sao paulo": "SP",
    "sergipe": "SE", "tocantins": "TO",
}

TRADUCAO = {  # o portal às vezes responde em inglês ou em códigos internos
    "on-site": "Presencial", "hybrid": "Híbrido", "remote": "Remoto",
    "vacancy_type_effective": "CLT", "vacancy_legal_entity": "PJ", "vacancy_type_autonomous": "Autônomo",
    "vacancy_type_internship": "Estágio", "vacancy_type_temporary": "Temporário",
    "vacancy_type_talent_pool": "Banco de talentos", "vacancy_type_intermittent": "Intermitente",
    "vacancy_type_lecturer": "Docente", "vacancy_type_apprentice": "Jovem aprendiz",
    "vacancy_type_trainee": "Trainee", "vacancy_type_associate": "Associado",
    "vacancy_type_freelancer": "Freelancer", "vacancy_type_summer": "Temporário", "vacancy_type_outsource": "Terceirizado",
    "On site": "Presencial", "Hybrid": "Híbrido", "Remote": "Remoto",
    "Effective": "CLT", "Legal Entity": "PJ", "Autonomous": "Autônomo",
    "Internship": "Estágio", "Temporary": "Temporário", "Talent Pool": "Banco de talentos",
    "Efetivo": "CLT", "Pessoa Jurídica": "PJ",
}

# ----------------------------------------------------------------------------
# UTILITÁRIOS
# ----------------------------------------------------------------------------

def normalizar(txt: str) -> str:
    txt = unicodedata.normalize("NFKD", txt or "").encode("ascii", "ignore").decode()
    return f" {txt.lower()} "


def gupy_job_id(url: str) -> str | None:
    """A URL da Gupy traz um base64 tipo {"jobId":13038195,"source":"gupy_portal"}."""
    m = re.search(r"/job/([A-Za-z0-9_\-=]+)", url)
    if m:
        try:
            raw = m.group(1)
            raw += "=" * (-len(raw) % 4)
            return str(json.loads(base64.urlsafe_b64decode(raw))["jobId"])
        except Exception:
            pass
    m = re.search(r"/jobs?/(\d+)", url)
    return m.group(1) if m else None


def parse_data(txt: str) -> str | None:
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})", txt or "")
    if not m:
        return None
    d, mth, y = m.groups()
    return f"{y}-{mth}-{d}"


# ----------------------------------------------------------------------------
# FONTE 1: GUPY
# ----------------------------------------------------------------------------

def _gupy_cards_html(html: str) -> list[dict]:
    """Lê os cartões de vaga direto do HTML renderizado da busca."""
    soup = BeautifulSoup(html, "html.parser")
    vagas = []
    for a in soup.select('a[href*="jobBoardSource=gupy_portal"]'):
        href = a.get("href", "")
        if "/job" not in href and "vagas/" not in href:
            continue
        h3 = a.find(["h3", "h2"])
        titulo = h3.get_text(" ", strip=True) if h3 else ""
        p = a.find("p")
        empresa = p.get_text(" ", strip=True) if p else ""
        textos = [t for t in a.stripped_strings if t not in (titulo, empresa)]

        local, modelo, contrato, pcd, publicada = "", "", "", False, None
        for t in textos:
            if re.search(r"\d{2}/\d{2}/\d{4}", t):
                publicada = parse_data(t)
            elif re.search(r"\s-\s[A-Z]{2}$", t) or t in ("Not informed", "Não informado"):
                local = t
            elif t in ("On site", "Hybrid", "Remote", "Presencial", "Híbrido", "Remoto"):
                modelo = TRADUCAO.get(t, t)
            elif "PwD" in t or "PcD" in t or "PCD" in t:
                pcd = True
            elif t in TRADUCAO or t in ("CLT", "PJ", "Autônomo", "Efetivo"):
                contrato = TRADUCAO.get(t, t)

        uf = local[-2:] if local[-2:] in UFS else ""
        cidade = local[:-5].strip().rstrip(".").strip() if uf else ""
        img = a.find("img")
        logo = (img.get("src") or "") if img else ""
        vagas.append({
            "logo": logo if "attachments.gupy.io" in logo else "",
            "titulo": titulo, "empresa": empresa, "cidade": cidade, "uf": uf,
            "modelo": modelo, "contrato": contrato, "pcd": pcd,
            "publicada_em": publicada, "url": href.split("?")[0] if "gupy.io" in href else href,
        })
    return vagas


def _gupy_next_data(html: str) -> list[dict]:
    """Plano B: se a página trouxer o JSON do Next.js, usa ele (mais completo)."""
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        return []
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return []

    achados = []

    def varrer(o):
        if isinstance(o, dict):
            if "jobUrl" in o and "name" in o:
                achados.append(o)
            for v in o.values():
                varrer(v)
        elif isinstance(o, list):
            for v in o:
                varrer(v)

    varrer(data)
    vagas = []
    for j in achados:
        vagas.append({
            "titulo": j.get("name", ""),
            "empresa": j.get("careerPageName", ""),
            "cidade": j.get("city", "") or "",
            "uf": uf_de(j.get("state") or ""),
            "estado": j.get("state") or "",
            "modelo": TRADUCAO.get(j.get("workplaceType", ""), j.get("workplaceType", "")),
            "contrato": TRADUCAO.get(j.get("type", ""), j.get("type", "")),
            "pcd": bool(j.get("disabilities")),
            "logo": j.get("careerPageLogo") or "",
            "publicada_em": (j.get("publishedDate") or "")[:10] or None,
            "url": j.get("jobUrl", ""),
        })
    return vagas


class Navegador:
    """Plano B: abre a busca num Chrome sem janela (Playwright) quando o HTML vem sem vagas,
    porque o portal pode carregar os cartões via JavaScript."""
    def __init__(self):
        self.pw = self.browser = self.page = None

    def html(self, url: str) -> str:
        if not self.page:
            from playwright.sync_api import sync_playwright
            self.pw = sync_playwright().start()
            self.browser = self.pw.chromium.launch()
            self.page = self.browser.new_page(user_agent=USER_AGENT, locale="pt-BR")
        self.page.goto(url, wait_until="domcontentloaded", timeout=45000)
        try:
            self.page.wait_for_selector('a[href*="jobBoardSource=gupy_portal"]', timeout=15000)
        except Exception:
            pass  # busca sem resultados
        return self.page.content()

    def fechar(self):
        if self.browser:
            self.browser.close()
            self.pw.stop()


def coletar_gupy(sessao: requests.Session) -> list[dict]:
    todas = []
    nav = Navegador()
    usar_navegador = os.environ.get("USAR_NAVEGADOR") == "1"
    buscas = [(t, "") for t in TERMOS_GUPY] + [(t, "&workplaceTypes[]=remote") for t in TERMOS_GUPY_REMOTO]
    for termo, extra in buscas:
        for pagina in range(1, MAX_PAGINAS_POR_TERMO + 1):
            url = f"https://portal.gupy.io/job-search/term={quote(termo)}{extra}"
            if pagina > 1:
                url += f"?page={pagina}"
            try:
                if usar_navegador:
                    html = nav.html(url)
                else:
                    r = sessao.get(url, timeout=30)
                    r.raise_for_status()
                    html = r.text
            except Exception as e:
                print(f"  ! Gupy '{termo}' p{pagina}: {e}", file=sys.stderr)
                break

            vagas = _gupy_next_data(html) or _gupy_cards_html(html)
            if not vagas and not usar_navegador and not todas:
                # HTML veio sem vagas: o portal monta a lista via JavaScript -> usa o navegador
                print("  HTML sem vagas; passando a usar o navegador (Playwright)")
                usar_navegador = True
                html = nav.html(url)
                vagas = _gupy_next_data(html) or _gupy_cards_html(html)
            if not vagas:
                break
            for v in vagas:
                v["fonte"] = "Gupy"
                v["id"] = "gupy-" + (gupy_job_id(v["url"]) or hashlib.md5(v["url"].encode()).hexdigest()[:12])
            todas.extend(vagas)
            print(f"  Gupy '{termo}'{' (remoto)' if extra else ''} p{pagina}: {len(vagas)} vagas")
            time.sleep(PAUSA_ENTRE_REQUISICOES)
            if len(vagas) < 10:      # última página
                break
    nav.fechar()
    return todas


# ----------------------------------------------------------------------------
# FONTE 2: JOOBLE (opcional, precisa de chave)
# ----------------------------------------------------------------------------

def coletar_jooble(sessao: requests.Session) -> list[dict]:
    chave = os.environ.get("JOOBLE_KEY")
    if not chave:
        print("  (Jooble ignorado: defina JOOBLE_KEY)")
        return []
    # A chave pode ter sido emitida no jooble.org (internacional) ou no br.jooble.org:
    # testamos os dois e ficamos com o que aceitar.
    bases = [os.environ["JOOBLE_ENDPOINT"]] if os.environ.get("JOOBLE_ENDPOINT") else [
        "https://br.jooble.org/api/", "https://jooble.org/api/"]
    todas = []
    endpoint = None
    for termo in TERMOS_JOOBLE:
        jobs = None
        for base in ([endpoint] if endpoint else bases):
            for local in (["Brasil"] if "br." in base else ["Brazil", "Brasil"]):
                try:
                    r = sessao.post(base + chave, json={"keywords": termo, "location": local, "page": 1}, timeout=30)
                    if r.status_code >= 400:
                        print(f"  ! Jooble {base.split('/')[2]} '{termo}': HTTP {r.status_code} {r.text[:120]!r}", file=sys.stderr)
                        continue
                    jobs = r.json().get("jobs", [])
                    endpoint = base
                    break
                except (requests.RequestException, ValueError) as e:
                    print(f"  ! Jooble '{termo}': {e}", file=sys.stderr)
            if jobs is not None:
                break
        if jobs is None:
            if not endpoint:
                print("  Jooble: chave recusada em todos os endereços, pulando.")
                return []
            continue
        for pag in range(2, PAGINAS_JOOBLE + 1):
            if len(jobs) < 20 * (pag - 1):
                break
            try:
                time.sleep(PAUSA_ENTRE_REQUISICOES)
                r = sessao.post(endpoint + chave, json={"keywords": termo, "location": "Brasil" if "br." in endpoint else "Brazil", "page": pag}, timeout=30)
                r.raise_for_status()
                mais = r.json().get("jobs", [])
            except (requests.RequestException, ValueError):
                break
            if not mais:
                break
            jobs += mais
        for j in jobs:
            loc = j.get("location", "") or ""
            if loc.strip().lower() in ("brasil", "brazil"):
                loc = ""
            uf = loc[-2:] if loc[-2:] in UFS else ""
            todas.append({
                "id": f"jooble-{j.get('id')}",
                "titulo": j.get("title", ""),
                "empresa": j.get("company", ""),
                "cidade": loc.split(",")[0].strip() if loc else "",
                "uf": uf,
                "modelo": "", "contrato": j.get("type", ""), "pcd": False,
                "publicada_em": (j.get("updated") or "")[:10] or None,
                "url": j.get("link", ""),
                "salario": j.get("salary", ""),
                "fonte": "Jooble",
                "resumo": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(j.get("snippet") or ""))).strip()[:600],
            })
        print(f"  Jooble '{termo}': {len(jobs)} vagas | ex: " + " ; ".join(
            f"{j.get('title','')[:40]} @ {j.get('location','')[:25]}" for j in jobs[:3]))
        time.sleep(PAUSA_ENTRE_REQUISICOES)
    return todas


# ----------------------------------------------------------------------------
# DETALHE DA VAGA (descrição completa) - só para vagas novas, uma vez por vaga
# ----------------------------------------------------------------------------

# Títulos das seções na página da Gupy (pt e en) -> nome que mostramos no site
SECOES = [
    (("descricao da vaga", "job description"), "Descrição da vaga"),
    (("responsabilidades", "responsibilities"), "Responsabilidades e atribuições"),
    (("requisitos", "requirements"), "Requisitos e qualificações"),
    (("informacoes adicionais", "additional information"), "Informações adicionais"),
]
TAGS_PERMITIDAS = {"p", "ul", "ol", "li", "strong", "b", "em", "i", "br", "h3", "h4"}


def limpar_html(html: str) -> str:
    """Deixa só formatação básica: sem scripts, estilos, links, imagens ou atributos."""
    soup = BeautifulSoup(html or "", "html.parser")
    for t in soup(["script", "style", "iframe", "img", "svg", "form", "button"]):
        t.decompose()
    for t in soup.find_all(True):
        if t.name in ("h1", "h2"):
            t.name = "h3"
        elif t.name in ("h5", "h6"):
            t.name = "h4"
        if t.name not in TAGS_PERMITIDAS:
            t.unwrap()
            continue
        t.attrs = {}
    for t in soup.find_all(["p", "li", "h3", "h4", "strong"]):
        if not t.get_text(strip=True):
            t.decompose()
    return re.sub(r"\n{2,}", "\n", str(soup)).strip()


def _nome_secao(texto: str) -> str | None:
    t = normalizar(texto)
    for chaves, nome in SECOES:
        if any(c in t for c in chaves):
            return nome
    return None


def _detalhe_json_ld(soup) -> dict:
    for s in soup.find_all("script", type="application/ld+json"):
        try:
            d = json.loads(s.string or "")
        except (json.JSONDecodeError, TypeError):
            continue
        for item in d if isinstance(d, list) else [d]:
            if isinstance(item, dict) and item.get("@type") == "JobPosting":
                return item
    return {}


def _detalhe_next_data(html: str) -> dict:
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        return {}
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return {}
    job = {}

    def varrer(o):
        nonlocal job
        if job:
            return
        if isinstance(o, dict):
            if "description" in o and ("responsibilities" in o or "prerequisites" in o):
                job = o
                return
            for v in o.values():
                varrer(v)
        elif isinstance(o, list):
            for v in o:
                varrer(v)

    varrer(data)
    return job


def extrair_detalhe(html: str) -> dict:
    """Recebe o HTML da página da vaga e devolve seções, prazo e local completo."""
    soup = BeautifulSoup(html, "html.parser")
    out = {"secoes": [], "prazo": None, "cidade_completa": None}

    # 1) JSON interno do Next.js (campos separados por seção)
    job = _detalhe_next_data(html)
    if job:
        for campo, nome in [("description", "Descrição da vaga"),
                            ("responsibilities", "Responsabilidades e atribuições"),
                            ("prerequisites", "Requisitos e qualificações"),
                            ("additionalInformation", "Informações adicionais")]:
            h = limpar_html(job.get(campo) or "")
            if h:
                out["secoes"].append({"titulo": nome, "html": h})
        prazo = job.get("applicationDeadline") or job.get("deadline")
        if prazo:
            out["prazo"] = str(prazo)[:10]

    # 2) HTML renderizado: cada seção é um bloco com um <h2> e o conteúdo depois dele
    if not out["secoes"]:
        for h2 in soup.find_all("h2"):
            nome = _nome_secao(h2.get_text(" ", strip=True))
            if not nome:
                continue
            bloco = h2.find_parent(["section", "details", "div"])
            while bloco and bloco.parent and len(bloco.find_all("h2")) == 1 and \
                    not bloco.get_text(" ", strip=True).replace(h2.get_text(" ", strip=True), "").strip():
                bloco = bloco.parent
            if not bloco:
                continue
            copia = BeautifulSoup(str(bloco), "html.parser")
            for h in copia.find_all("h2"):
                h.decompose()
            h = limpar_html(str(copia))
            if h:
                out["secoes"].append({"titulo": nome, "html": h})

    # 3) JSON-LD (o que o Google lê): descrição inteira num bloco só
    ld = _detalhe_json_ld(soup)
    if ld:
        if not out["secoes"] and ld.get("description"):
            out["secoes"].append({"titulo": "Descrição da vaga", "html": limpar_html(ld["description"])})
        if not out["prazo"] and ld.get("validThrough"):
            out["prazo"] = str(ld["validThrough"])[:10]
        loc = ld.get("jobLocation")
        loc = loc[0] if isinstance(loc, list) and loc else loc
        if isinstance(loc, dict):
            cidade = (loc.get("address") or {}).get("addressLocality")
            if cidade:
                out["cidade_completa"] = cidade

    # prazo escrito na página ("Inscrições até 18 de dezembro de 2026" / "open until DECEMBER 18, 2026")
    if not out["prazo"]:
        txt = soup.get_text(" ", strip=True)
        m = re.search(r"(\d{2})/(\d{2})/(\d{4})", txt[txt.lower().find("inscri"):][:200]) if "inscri" in txt.lower() else None
        if m:
            out["prazo"] = f"{m[3]}-{m[2]}-{m[1]}"
    return out


def url_detalhe_gupy(v: dict) -> str | None:
    m = re.match(r"https://([a-z0-9\-]+)\.gupy\.io/", v.get("url", ""))
    jid = v["id"].removeprefix("gupy-")
    return f"https://{m.group(1)}.gupy.io/jobs/{jid}" if m and jid.isdigit() else None


def completar_detalhes(sessao: requests.Session, vagas: list[dict], limite: int = MAX_DETALHES_POR_RODADA):
    feitas = 0
    for v in vagas:
        if feitas >= limite:
            break
        if v.get("secoes") or v.get("detalhe_falhou"):
            continue
        url = url_detalhe_gupy(v)
        if not url:
            continue
        try:
            r = sessao.get(url, timeout=30)
            r.raise_for_status()
            d = extrair_detalhe(r.text)
        except requests.RequestException as e:
            print(f"  ! detalhe {v['id']}: {e}", file=sys.stderr)
            v["detalhe_falhou"] = True
            continue
        feitas += 1
        v["secoes"] = d["secoes"]
        if d["prazo"]:
            v["prazo"] = d["prazo"]
        if d["cidade_completa"]:
            v["cidade"] = d["cidade_completa"]
        if not d["secoes"]:
            v["detalhe_falhou"] = True
        time.sleep(PAUSA_ENTRE_REQUISICOES)
    print(f"  Descrições baixadas nesta rodada: {feitas}")


EMPRESAS_JSON = DATA_DIR / "empresas.json"


def _subdominio(url: str) -> str | None:
    m = re.match(r"https://([a-z0-9\-]+)\.gupy\.io/", url or "")
    return m.group(1) if m else None


def extrair_logo(html: str) -> str:
    """Na página de carreira da Gupy o logo é um <img> em attachments.gupy.io com 'logo' no nome."""
    soup = BeautifulSoup(html, "html.parser")
    for img in soup.find_all("img"):
        src = img.get("src") or img.get("data-src") or ""
        alt = normalizar(img.get("alt", ""))
        nome = src.rsplit("/", 1)[-1].lower()
        if "attachments.gupy.io" in src and ("logo" in nome or "logo" in alt):
            return src
    return ""


def completar_logos(sessao: requests.Session, vagas: list[dict]):
    """Busca o logo de cada empresa uma vez só e guarda em data/empresas.json."""
    cache = json.loads(EMPRESAS_JSON.read_text(encoding="utf-8")) if EMPRESAS_JSON.exists() else {}
    novas = 0
    for v in vagas:
        sub = _subdominio(v.get("url", ""))
        if not sub:
            continue
        if sub not in cache:
            try:
                r = sessao.get(f"https://{sub}.gupy.io/", timeout=30)
                cache[sub] = extrair_logo(r.text) if r.ok else ""
            except requests.RequestException:
                cache[sub] = ""
            novas += 1
            time.sleep(PAUSA_ENTRE_REQUISICOES)
        if cache[sub]:
            v["logo"] = cache[sub]
    EMPRESAS_JSON.write_text(json.dumps(cache, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    print(f"  Logos: {novas} empresas novas consultadas, {sum(1 for x in cache.values() if x)} com logo no cadastro")


def gerar_slug(v: dict) -> str:
    base = normalizar(f"{v['titulo']} {v['empresa']}").strip()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    if len(base) > 80:
        base = base[:80].rsplit("-", 1)[0]
    sufixo = re.sub(r"[^a-z0-9]", "", v["id"].split("-", 1)[-1].lower())[:24]
    return f"{base}-{sufixo}"


# ----------------------------------------------------------------------------
# PIPELINE
# ----------------------------------------------------------------------------

def uf_de(estado: str) -> str:
    e = (estado or "").strip()
    if e.upper() in UFS:
        return e.upper()
    return ESTADOS_UF.get(normalizar(e).strip(), "")


def arrumar_campos(v: dict) -> dict:
    """Traduz códigos do portal (on-site, vacancy_type_effective...) e o estado por extenso para a UF."""
    if (v.get("cidade") or "").strip().lower() in ("brasil", "brazil"):
        v["cidade"] = ""
    for campo in ("modelo", "contrato"):
        bruto = v.get(campo) or ""
        v[campo] = TRADUCAO.get(bruto, TRADUCAO.get(bruto.lower(), bruto))
    if not v.get("uf") and v.get("estado"):
        v["uf"] = uf_de(v["estado"])
    if not v.get("uf"):  # muitas vagas trazem a UF no título: "Jundiaí/SP", "- SC", "(MG)"
        m = re.findall(r"(?:[/\-–(|,]\s*)([A-Z]{2})\b", v.get("titulo") or "")
        achadas = [u for u in m if u in UFS]
        if achadas:
            v["uf"] = achadas[-1]
    if v.get("empresa") and v["empresa"].islower():
        v["empresa"] = v["empresa"][:1].upper() + v["empresa"][1:]
    return v


def processar(brutas: list[dict], agora: datetime) -> list[dict]:
    limite = (agora - timedelta(days=IDADE_MAXIMA_DIAS)).date().isoformat()
    limpas = {}
    for v in brutas:
        if not v.get("titulo") or not taxonomia.eh_do_nicho(v["titulo"]):
            continue
        if v.get("publicada_em") and v["publicada_em"] < limite:
            continue
        arrumar_campos(v)
        v.update(taxonomia.classificar(v["titulo"]))
        v["slug"] = gerar_slug(v)
        limpas.setdefault(v["id"], v)  # dedup: mesma vaga aparece em vários termos
    return list(limpas.values())


def deduplicar(base: dict) -> dict:
    """Remove a mesma vaga repetida (Gupy x Jooble, ou o Jooble com ids diferentes).
    Duas vagas são a mesma quando têm o mesmo título e:
      - empresas compatíveis: iguais, uma começa com a outra ("Motiva" x "Motiva Rodovias") ou uma está vazia;
      - locais compatíveis: mesma cidade, um deles vazio/"home office", ou um é o nome do estado do outro.
    Vagas iguais em cidades diferentes (ex.: green4T em 5 capitais) continuam separadas.
    Fica a mais completa: Gupy primeiro (tem descrição), depois a que tem empresa e cidade."""
    n = taxonomia.normalizar
    sem_local = {"", "home office", "remoto", "brasil", "brazil"}
    nome_estado = {n(k): uf for k, uf in ESTADOS_UF.items()}

    def empresa(v):
        return re.sub(r"[^a-z0-9 ]", "", n(v.get("empresa", ""))).strip()

    def mesma(a, b):
        ea, eb = empresa(a), empresa(b)
        ca, cb = n(a.get("cidade", "")).strip(), n(b.get("cidade", "")).strip()
        if ea and eb:  # as duas têm empresa: precisam bater, e o local não pode contradizer
            if not (ea == eb or ea.startswith(eb) or eb.startswith(ea)):
                return False
            if ca == cb or ca in sem_local or cb in sem_local:
                return True
            return nome_estado.get(ca) == (b.get("uf") or "") or nome_estado.get(cb) == (a.get("uf") or "")
        # uma sem empresa: só junta se a cidade for a mesma E o título for específico (3+ palavras).
        # "Engenheiro Civil" sem empresa em São Paulo pode ser qualquer uma: na dúvida, mantém as duas.
        return ca == cb and ca not in sem_local and len([p for p in n(a.get("titulo", "")).split() if len(p) > 3]) >= 3

    def qualidade(v):
        return (v.get("fonte") != "Gupy", not v.get("empresa"), not v.get("cidade"), v.get("visto_primeiro_em") or "")

    por_titulo = {}
    for v in sorted(base.values(), key=qualidade):
        t = re.sub(r"[^a-z0-9 ]", "", n(v.get("titulo", ""))).strip()
        grupo = por_titulo.setdefault(t, [])
        if not any(mesma(v, w) for w in grupo):
            grupo.append(v)
    return {v["id"]: v for g in por_titulo.values() for v in g}


def carregar_base() -> dict:
    if BASE_JSON.exists():
        base = {}
        for v in json.loads(BASE_JSON.read_text(encoding="utf-8"))["vagas"]:
            if not taxonomia.eh_do_nicho(v.get("titulo", "")):  # regras do nicho podem ter mudado
                continue
            arrumar_campos(v)
            v.update(taxonomia.classificar(v["titulo"]))
            base[v["id"]] = v
        return base
    return {}


def salvar(base: dict, novas: list[dict], agora: datetime):
    DATA_DIR.mkdir(exist_ok=True)
    taxonomia.exportar(DATA_DIR / "taxonomia.json")
    vagas = sorted(base.values(), key=lambda v: v.get("publicada_em") or "", reverse=True)
    meta = {"atualizado_em": agora.isoformat(timespec="minutes"), "total": len(vagas)}
    BASE_JSON.write_text(json.dumps({**meta, "vagas": vagas}, ensure_ascii=False, indent=1), encoding="utf-8")
    NOVAS_JSON.write_text(json.dumps({**meta, "novas": novas}, ensure_ascii=False, indent=1), encoding="utf-8")

    campos = ["area", "especialidade", "funcao", "titulo", "empresa", "cidade", "uf", "modelo", "contrato",
              "pcd", "publicada_em", "fonte", "url", "visto_primeiro_em", "visto_ultimo_em"]
    with BASE_CSV.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=campos, extrasaction="ignore", delimiter=";")
        w.writeheader()
        w.writerows(vagas)


def main():
    agora = datetime.now(timezone(timedelta(hours=-3)))
    sessao = requests.Session()
    sessao.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "pt-BR,pt;q=0.9"})

    print("Coletando Gupy...")
    brutas = coletar_gupy(sessao)
    print("Coletando Jooble...")
    brutas += coletar_jooble(sessao)

    atuais = processar(brutas, agora)
    base = carregar_base()
    carimbo = agora.isoformat(timespec="minutes")
    novas = []
    for v in atuais:
        if v["id"] in base:
            antiga = base[v["id"]]
            if antiga.get("secoes") and antiga.get("cidade"):
                v.pop("cidade", None)   # a cidade da página de detalhe é a completa
            antiga.update(v)
            antiga["visto_ultimo_em"] = carimbo
        else:
            v["visto_primeiro_em"] = v["visto_ultimo_em"] = carimbo
            base[v["id"]] = v
            novas.append(v)

    print("Baixando descrições das vagas novas...")
    completar_detalhes(sessao, sorted(base.values(), key=lambda v: v.get("publicada_em") or "", reverse=True))
    print("Buscando logos das empresas...")
    completar_logos(sessao, list(base.values()))

    # tira da base vagas que sumiram há mais de 3 dias (provavelmente encerradas)
    corte = (agora - timedelta(days=3)).isoformat(timespec="minutes")
    base = {k: v for k, v in base.items() if v.get("visto_ultimo_em", carimbo) >= corte}

    if len(base) > MAX_VAGAS_NA_BASE:  # mantém as mais recentes
        manter = sorted(base.values(), key=lambda v: v.get("publicada_em") or "", reverse=True)[:MAX_VAGAS_NA_BASE]
        base = {v["id"]: v for v in manter}

    base = deduplicar(base)
    salvar(base, novas, agora)

    por_esp = {}
    for v in base.values():
        por_esp[v["especialidade"]] = por_esp.get(v["especialidade"], 0) + 1
    print(f"\nBrutas: {len(brutas)} | engenharia válidas: {len(atuais)} | "
          f"novas: {len(novas)} | base: {len(base)}")
    for k, n in sorted(por_esp.items(), key=lambda x: -x[1]):
        print(f"  {k}: {n}")


if __name__ == "__main__":
    main()
