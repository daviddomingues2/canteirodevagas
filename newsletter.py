#!/usr/bin/env python3
"""
Canteiro de Vagas - resumo diário por e-mail (Brevo).

Cada inscrito recebe NO MÁXIMO 1 e-mail por dia, só com as vagas novas (últimas 24h)
das especialidades e estados que escolheu no /cadastrar. Vagas remotas valem para todos os estados.

Variáveis (GitHub > Settings > Secrets > Actions):
  BREVO_API_KEY         xkeysib-...
  BREVO_LISTAS          {"civil": 3, "eletrica": 4, "mecanica": 5, "seguranca-do-trabalho": 6, "ambiental": 7, "producao": 8, "arquitetura": 9, "projetos": 10}
  BREVO_REMETENTE_EMAIL e-mail verificado no Brevo (ex.: contato@canteirodevagas.com.br)
  CANCELAR_SEGREDO      texto aleatório longo (o MESMO cadastrado no Cloudflare) para o link de cancelar
  MAX_ENVIOS            (opcional) teto diário; o plano grátis do Brevo permite 300/dia

Uso:
  python newsletter.py --previa                  # gera newsletter-previa.html com um inscrito de exemplo
  python newsletter.py                           # envia
"""

import argparse
import base64
import hashlib
import hmac
import html
import json
import os
import sys
import time
import unicodedata
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

import ganchos

RAIZ = Path(__file__).parent
SITE = "https://canteirodevagas.com.br"
API = "https://api.brevo.com/v3"
MAX_VAGAS_POR_EMAIL = 15
ROSA, VINHO, TINTA, SUAVE, LINHA = "#e2187c", "#811841", "#1e293b", "#64748b", "#e2e8f0"
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]


def slug_esp(nome: str) -> str:
    return unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().lower().replace(" ", "-")


def link_cancelar(email: str) -> str:
    segredo = os.environ.get("CANCELAR_SEGREDO", "")
    e = base64.urlsafe_b64encode(email.encode()).decode().rstrip("=")
    t = hmac.new(segredo.encode(), email.encode(), hashlib.sha256).hexdigest()[:32]
    return f"{SITE}/api/cancelar?e={e}&t={t}"


def data_longa(iso):
    y, m, d = map(int, iso[:10].split("-"))
    return f"{d} de {MESES[m - 1]}"


def vagas_do_inscrito(novas, especialidades: set, estados: set, modelos: set = frozenset()):
    esp = especialidades - {"projetos"}
    out = []
    for v in novas:
        if esp and v.get("especialidade_slug", slug_esp(v["especialidade"])) not in esp:
            continue
        if modelos and v.get("modelo") and v["modelo"] not in modelos:
            continue
        if estados and v.get("uf") not in estados and v.get("modelo") != "Remoto":
            continue
        out.append(v)
    return out


def projetos_do_inscrito(projetos, estados: set):
    return [p for p in projetos if p.get("remoto") or not estados or p.get("uf") in estados]


def bloco_projetos(projetos, hoje) -> str:
    if not projetos:
        return ""
    e = html.escape
    itens = []
    for p in projetos[:8]:
        local = "A distância" if p.get("remoto") else f"{p.get('cidade', '')}, {p.get('uf', '')}"
        url = f"{SITE}/projetos/{p['slug']}/?utm_source=newsletter&utm_medium=email&utm_campaign={hoje}"
        itens.append(f"""<tr><td style="padding:14px 0;border-bottom:1px solid {LINHA}">
          <div style="font:700 12px Arial,sans-serif;color:{VINHO}">{e(p['categoria_nome'])}</div>
          <a href="{e(url)}" style="display:block;margin-top:4px;font:700 16px/1.35 Arial,sans-serif;color:{TINTA};text-decoration:none">{e(p['titulo'])}</a>
          <div style="font:14px Arial,sans-serif;color:{SUAVE};margin-top:4px">{e(local)}{(' · ' + e(p['orcamento'])) if p.get('orcamento') else ''}</div></td></tr>""")
    return f"""<tr><td style="padding:8px 28px 0"><h2 style="font:800 20px Arial,sans-serif;color:{TINTA};margin:16px 0 0">Projetos pontuais novos</h2>
      <p style="font:14px Arial,sans-serif;color:{SUAVE};margin:4px 0 0">Serviços que outros profissionais querem terceirizar.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">{''.join(itens)}</table></td></tr>"""


def montar_html(nome: str, vagas: list[dict], hoje: str, cancelar: str, projetos: list | None = None) -> str:
    e = html.escape
    linhas = []
    for v in vagas[:MAX_VAGAS_POR_EMAIL]:
        local = ", ".join(x for x in (v.get("cidade"), v.get("uf")) if x)
        meta = " · ".join(x for x in (v["empresa"], "Remoto" if ganchos.eh_remota(v) else local, v.get("contrato"),
                                     (v.get("salario") or "").strip()) if x)
        dias = ganchos.dias_para(v.get("prazo"), date.fromisoformat(hoje))
        selo = (f'<div style="font:700 13px Arial,sans-serif;color:#9a3412;margin-top:6px">⏳ Inscrições fecham {ganchos.quando_fecha(dias)}</div>'
                if dias is not None and 0 <= dias <= 7 else "")
        url = f"{SITE}/vaga/{v['slug']}/?utm_source=newsletter&utm_medium=email&utm_campaign={hoje}"
        linhas.append(f"""
        <tr><td style="padding:18px 0;border-bottom:1px solid {LINHA}">
          <div style="font:700 12px Arial,sans-serif;color:{ROSA};text-transform:uppercase;letter-spacing:.04em">{e(ganchos.nome_area(v))}</div>
          <a href="{e(url)}" style="display:block;margin-top:4px;font:700 17px/1.35 Arial,sans-serif;color:{TINTA};text-decoration:none">{e(v['titulo'])}</a>
          <div style="font:14px/1.5 Arial,sans-serif;color:{SUAVE};margin-top:4px">{e(meta)}</div>{selo}
          <a href="{e(url)}" style="display:inline-block;margin-top:10px;font:700 14px Arial,sans-serif;color:{ROSA};text-decoration:none">Ver vaga completa →</a>
        </td></tr>""")
    extra = len(vagas) - MAX_VAGAS_POR_EMAIL
    mais = f'<p style="font:15px Arial,sans-serif;color:{SUAVE}">E mais {extra} vagas no site.</p>' if extra > 0 else ""
    n = len(vagas)
    return f"""<!doctype html><html><body style="margin:0;background:#f3f7fa">
<div style="display:none;max-height:0;overflow:hidden">{e(ganchos.preheader(vagas))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7fa"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px">
<tr><td style="padding:28px 28px 8px">
  <div style="font:800 18px Arial,sans-serif;color:{VINHO}">Canteiro de Vagas</div>
  <p style="font:16px Arial,sans-serif;color:{TINTA};margin:20px 0 4px">Olá, {e(nome)}!</p>
  <h1 style="font:800 26px/1.2 Arial,sans-serif;color:{TINTA};margin:0 0 6px">{titulo_email(n, len(projetos or []))}</h1>
  <p style="font:15px Arial,sans-serif;color:{SUAVE};margin:0">{data_longa(hoje)}</p>
</td></tr>
<tr><td style="padding:0 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">{''.join(linhas)}</table>{mais}</td></tr>
{bloco_projetos(projetos or [], hoje)}
<tr><td style="padding:24px 28px 28px" align="center">
  <a href="{SITE}/vagas/?utm_source=newsletter&utm_medium=email" style="display:inline-block;background:{ROSA};color:#fff;font:700 16px Arial,sans-serif;text-decoration:none;padding:14px 24px;border-radius:10px">Ver todas as vagas</a>
</td></tr>
</table>
<p style="font:12px/1.6 Arial,sans-serif;color:{SUAVE};margin:16px 0 0">Você recebe este e-mail porque se cadastrou em canteirodevagas.com.br.<br>
<a href="{e(cancelar)}" style="color:{SUAVE}">Cancelar inscrição com 1 clique</a> · <a href="{SITE}/cadastrar/" style="color:{SUAVE}">Mudar especialidades e estados</a></p>
</td></tr></table></body></html>"""


def titulo_email(n_vagas: int, n_proj: int) -> str:
    partes = []
    if n_vagas:
        partes.append(f"{n_vagas} {'vaga nova' if n_vagas == 1 else 'vagas novas'}")
    if n_proj:
        partes.append(f"{n_proj} {'projeto pontual' if n_proj == 1 else 'projetos pontuais'}")
    return " e ".join(partes) + " para você"


NOMES_LISTAS = {  # o mesmo de site/functions/api/inscrever.js
    "arquitetura": "Canteiro · Arquitetura e Urbanismo", "civil": "Canteiro · Civil", "eletrica": "Canteiro · Elétrica",
    "mecanica": "Canteiro · Mecânica", "seguranca-do-trabalho": "Canteiro · Segurança do Trabalho",
    "ambiental": "Canteiro · Ambiental e Sanitária", "producao": "Canteiro · Produção",
    "outras": "Canteiro · Outras engenharias", "projetos": "Canteiro · Projetos pontuais",
}


def achar_listas(cab: dict) -> dict:
    """slug -> id das listas do Brevo, pelo nome (o site as cria na primeira inscrição)."""
    por_nome, offset = {}, 0
    while True:
        r = requests.get(f"{API}/contacts/lists", headers=cab, params={"limit": 50, "offset": offset}, timeout=30)
        if r.status_code in (401, 403):  # explica o motivo sem mostrar a chave
            k = cab["api-key"]
            try:
                motivo = r.json().get("message", "")
            except ValueError:
                motivo = ""
            sys.exit(f"O Brevo recusou a chave ({r.status_code}): {motivo} | formato de chave de API: "
                     f"{'sim' if k.startswith('xkeysib-') else 'NÃO'} | espaço ou quebra de linha sobrando: {'SIM' if k != k.strip() else 'não'}")
        r.raise_for_status()
        ls = r.json().get("lists", [])
        por_nome.update({l["name"]: l["id"] for l in ls})
        if len(ls) < 50:
            break
        offset += 50
    return {slug: por_nome[nome] for slug, nome in NOMES_LISTAS.items() if nome in por_nome}


def inscritos(cab: dict, listas: dict) -> dict:
    """Junta os contatos de todas as listas: email -> {nome, especialidades, estados}."""
    pessoas = {}
    for esp, lista_id in listas.items():
        offset = 0
        while True:
            r = requests.get(f"{API}/contacts/lists/{lista_id}/contacts", headers=cab,
                             params={"limit": 500, "offset": offset}, timeout=30)
            r.raise_for_status()
            cont = r.json().get("contacts", [])
            for c in cont:
                if c.get("emailBlacklisted"):
                    continue
                a = c.get("attributes") or {}
                p = pessoas.setdefault(c["email"], {"nome": a.get("NOME") or a.get("FIRSTNAME") or "", "esp": set(),
                                                    "uf": {u for u in str(a.get("ESTADOS") or "").split(",") if len(u) == 2 and u != "BR"},
                                                    "modelos": {m for m in str(a.get("MODELOS") or "").split(",") if m in ("Presencial", "Híbrido", "Remoto")}})
                p["esp"].add(esp)
            if len(cont) < 500:
                break
            offset += 500
    return pessoas


REGISTRO = RAIZ / "data" / "envios.json"


def registrar_envio(agora):
    reg = json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else {}
    reg["newsletter_ultimo_envio"] = agora.isoformat(timespec="minutes")
    REGISTRO.write_text(json.dumps(reg, indent=1), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--previa", action="store_true", help="gera o HTML de exemplo sem enviar")
    ap.add_argument("--horas", type=int, default=24)
    ap.add_argument("--forcar", action="store_true", help="envia mesmo que o resumo de hoje já tenha saído")
    args = ap.parse_args()

    base = json.loads((RAIZ / "data" / "vagas.json").read_text(encoding="utf-8"))["vagas"]
    agora = datetime.now(timezone(timedelta(hours=-3)))
    hoje = agora.date().isoformat()
    # Trava contra envio em dobro: o resumo sai no máximo 1 vez por dia, mesmo que o
    # agendamento dispare mais de uma vez (Cloudflare + reserva do GitHub).
    reg = json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else {}
    ultimo = reg.get("newsletter_ultimo_envio", "")
    if ultimo[:10] == hoje and not args.forcar and not args.previa:
        print(f"O resumo de hoje já foi enviado ({ultimo}); nada a fazer.")
        return
    # vagas novas desde o último envio (sem perder nem repetir vaga), limitado a 48h
    corte = (agora - timedelta(hours=args.horas)).isoformat(timespec="minutes")
    if ultimo and not args.previa:
        corte = max(ultimo, (agora - timedelta(hours=48)).isoformat(timespec="minutes"))
    novas = sorted([v for v in base if (v.get("visto_primeiro_em") or "") >= corte],
                   key=lambda v: v.get("publicada_em") or "", reverse=True)
    arq_proj = RAIZ / "data" / "projetos.json"
    todos_proj = json.loads(arq_proj.read_text(encoding="utf-8"))["projetos"] if arq_proj.exists() else []
    corte_utc = (agora - timedelta(hours=args.horas)).astimezone(timezone.utc).isoformat()[:19]
    proj_novos = [p for p in todos_proj if (p.get("aprovado_em") or "")[:19] >= corte_utc]
    if not novas and not proj_novos:
        print("Nenhuma vaga ou projeto novo nas últimas horas; nada a enviar.")
        return

    if args.previa:
        vagas = vagas_do_inscrito(novas, {"civil", "projetos"}, {"SP", "SC"})
        projs = projetos_do_inscrito(proj_novos, {"SP", "SC"})
        (RAIZ / "newsletter-previa.html").write_text(montar_html("David", vagas, hoje, link_cancelar("teste@exemplo.com"), projs), encoding="utf-8")
        print(f"prévia: newsletter-previa.html ({len(vagas)} vagas de Civil em SP/SC)")
        return

    if not os.environ.get("CANCELAR_SEGREDO"):
        sys.exit("Defina CANCELAR_SEGREDO (o mesmo do Cloudflare) para o link de cancelar funcionar.")
    cab = {"api-key": os.environ["BREVO_API_KEY"], "content-type": "application/json", "accept": "application/json"}
    listas = json.loads(os.environ["BREVO_LISTAS"]) if os.environ.get("BREVO_LISTAS") else achar_listas(cab)
    if not listas:
        print("Ainda não há listas no Brevo (ninguém se inscreveu); nada a enviar.")
        return
    # remetente do domínio próprio (autenticado no Brevo); um e-mail de outro domínio no secret é ignorado
    env_rem = os.environ.get("BREVO_REMETENTE_EMAIL", "")
    remetente = {"name": "Canteiro de Vagas",
                 "email": env_rem if env_rem.endswith("@canteirodevagas.com.br") else "contato@canteirodevagas.com.br"}
    teto = int(os.environ.get("MAX_ENVIOS", "290"))

    enviados = sem_vagas = falhas = 0
    for email, p in inscritos(cab, listas).items():
        if enviados >= teto:
            print(f"  Teto diário de {teto} e-mails atingido; o restante fica para amanhã.")
            break
        vagas = vagas_do_inscrito(novas, p["esp"], p["uf"], p["modelos"])
        projs = projetos_do_inscrito(proj_novos, p["uf"]) if "projetos" in p["esp"] else []
        if not vagas and not projs:
            sem_vagas += 1
            continue
        cancelar = link_cancelar(email)
        n = len(vagas)
        corpo = {
            "sender": remetente,
            "to": [{"email": email, "name": p["nome"] or email}],
            "subject": ganchos.assunto_email(p["nome"], vagas, len(projs), agora.date()),
            "htmlContent": montar_html(p["nome"] or "engenheiro(a)", vagas, hoje, cancelar, projs),
            "headers": {"List-Unsubscribe": f"<{cancelar}>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"},
            "tags": ["resumo-diario"],
        }
        try:
            r = requests.post(f"{API}/smtp/email", headers=cab, json=corpo, timeout=30)
            r.raise_for_status()
            enviados += 1
        except requests.RequestException as e:
            falhas += 1
            print(f"  ! falha ao enviar para um inscrito: {e}", file=sys.stderr)
        time.sleep(0.2)
    print(f"Enviados: {enviados} | inscritos sem vaga nova hoje: {sem_vagas} | falhas: {falhas}")
    if enviados or sem_vagas:
        registrar_envio(agora)
    if falhas and not enviados:
        sys.exit("Nenhum e-mail saiu: todas as tentativas falharam (veja os erros acima).")


if __name__ == "__main__":
    main()
