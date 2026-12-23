#!/usr/bin/env python3
"""
Canteiro de Vagas - publica os projetos pontuais aprovados.

Lê as issues abertas do repositório com os rótulos "projeto" + "aprovado" e grava data/projetos.json,
que o site usa para montar /projetos/. Issue fechada ou sem "aprovado" sai do site.
Projetos com mais de 45 dias (ou com o prazo vencido) saem sozinhos.

No GitHub Actions usa o GITHUB_TOKEN automático. Localmente: GITHUB_TOKEN=... GITHUB_REPOSITORY=dono/repo python projetos.py
"""

import json
import os
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

RAIZ = Path(__file__).parent
SAIDA = RAIZ / "data" / "projetos.json"
VALIDADE_DIAS = 45


def slugify(txt: str) -> str:
    t = unicodedata.normalize("NFKD", txt).encode("ascii", "ignore").decode().lower()
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t[:70].rsplit("-", 1)[0] if len(t) > 70 else t


def main():
    repo = os.environ["GITHUB_REPOSITORY"]
    cab = {"authorization": f"Bearer {os.environ['GITHUB_TOKEN']}", "accept": "application/vnd.github+json"}
    tax = json.loads((RAIZ / "data" / "taxonomia.json").read_text(encoding="utf-8"))
    categorias = {c["slug"]: c["nome"] for c in tax["categorias_projeto"]}
    especialidades = {e["slug"]: e["nome"] for e in tax["especialidades"]}

    agora = datetime.now(timezone(timedelta(hours=-3)))
    hoje = agora.date().isoformat()
    corte = (agora - timedelta(days=VALIDADE_DIAS)).isoformat()

    projetos, pagina = [], 1
    while True:
        r = requests.get(f"https://api.github.com/repos/{repo}/issues", headers=cab, timeout=30,
                         params={"labels": "projeto,aprovado", "state": "open", "per_page": 100, "page": pagina})
        r.raise_for_status()
        lote = r.json()
        for issue in lote:
            m = re.search(r"```json\s*(\{.*?\})\s*```", issue.get("body") or "", re.S)
            if not m or issue["created_at"] < corte:
                continue
            try:
                p = json.loads(m.group(1))
            except json.JSONDecodeError:
                continue
            if p.get("prazo") and p["prazo"] < hoje:
                continue
            p.update({
                "id": issue["number"],
                "slug": f"{slugify(p['titulo'])}-{issue['number']}",
                "categoria_nome": categorias.get(p.get("categoria"), "Outro serviço técnico"),
                "profissional_nome": especialidades.get(p.get("profissional"), ""),
                "publicado_em": issue["created_at"][:10],
                # aprovação = data em que o rótulo foi aplicado; usamos updated_at como aproximação
                "aprovado_em": issue["updated_at"],
            })
            projetos.append(p)
        if len(lote) < 100:
            break
        pagina += 1

    projetos.sort(key=lambda p: p["publicado_em"], reverse=True)
    SAIDA.write_text(json.dumps({"atualizado_em": agora.isoformat(timespec="minutes"), "projetos": projetos},
                                ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(projetos)} projetos publicados")


if __name__ == "__main__":
    main()
