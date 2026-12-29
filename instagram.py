#!/usr/bin/env python3
"""
Canteiro de Vagas - gerador do carrossel diário para Instagram.

Lê data/vagas.json + data/novas.json e cria em instagram/AAAA-MM-DD/:
  01-capa.png ... NN-fim.png   (1080x1350, formato retrato do feed)
  legenda.txt                  (texto pronto para colar, com hashtags)

Uso:
  pip install pillow requests
  python instagram.py              # vagas das últimas 24h (mínimo 3, máximo 8)
  python instagram.py --max 6
"""

import argparse
import io
import json
import textwrap
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFont

import ganchos

RAIZ = Path(__file__).parent
FONTES = RAIZ / "assets" / "fontes"
SITE = "canteirodevagas.com.br"

# Paleta (a mesma do site)
ROSA, ROSA_CLARO, ROSA_BORDA = "#e2187c", "#fdf0f6", "#f8c4dc"
VINHO, TINTA, TEXTO, SUAVE = "#811841", "#1e293b", "#475569", "#64748b"
FUNDO, BRANCO, LINHA = "#f3f7fa", "#ffffff", "#e2e8f0"
W, H = 1080, 1350
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]


HOJE = datetime.now(timezone(timedelta(hours=-3))).date()


def fonte(peso: int, tam: int):
    return ImageFont.truetype(str(FONTES / f"plus-jakarta-sans-latin-{peso}-normal.woff"), tam)


def data_longa(iso: str | None) -> str:
    if not iso:
        return ""
    y, m, d = map(int, iso[:10].split("-"))
    return f"{d} de {MESES[m - 1]}"


def quebrar(draw, texto, f, largura, max_linhas=4):
    """Quebra o texto em linhas que cabem na largura (em pixels)."""
    palavras, linhas, atual = texto.split(), [], ""
    for p in palavras:
        teste = f"{atual} {p}".strip()
        if draw.textlength(teste, font=f) <= largura:
            atual = teste
        else:
            linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    if len(linhas) > max_linhas:
        linhas = linhas[:max_linhas]
        while draw.textlength(linhas[-1] + "…", font=f) > largura:
            linhas[-1] = linhas[-1].rsplit(" ", 1)[0]
        linhas[-1] += "…"
    return linhas


def marca(draw, x, y, tam=64, cor_texto=TINTA, cor_circulo=VINHO):
    """Círculo vinho com a grua branca + nome."""
    s = tam / 32
    draw.ellipse([x, y, x + tam, y + tam], fill=cor_circulo)
    L = lambda pts, w: draw.line([(x + a * s, y + b * s) for a, b in pts], fill=BRANCO, width=max(2, int(w * s)), joint="curve")
    L([(11, 25), (11, 8.5)], 1.8)
    L([(8.5, 8.5), (24, 8.5)], 1.8)
    for i in (11, 14, 17, 20):
        L([(i, 11.5), (i + 3, 8.5)], 1.6)
    L([(21.5, 11.5), (21.5, 15.5)], 1.3)
    draw.rounded_rectangle([x + 19 * s, y + 15.5 * s, x + 24 * s, y + 19.5 * s], radius=0.8 * s, fill=BRANCO)
    L([(8, 25), (15, 25)], 1.8)
    draw.text((x + tam + 18, y + tam / 2), "Canteiro de Vagas", font=fonte(800, int(tam * 0.5)), fill=cor_texto, anchor="lm")


def pill(draw, x, y, texto, f, fundo, cor, borda=None, pad=(22, 12)):
    w = draw.textlength(texto, font=f)
    h = f.size + pad[1] * 2
    draw.rounded_rectangle([x, y, x + w + pad[0] * 2, y + h], radius=h / 2, fill=fundo, outline=borda, width=2 if borda else 0)
    draw.text((x + pad[0], y + h / 2), texto, font=f, fill=cor, anchor="lm")
    return x + w + pad[0] * 2


def iniciais(nome: str) -> str:
    p = [w for w in "".join(c if c.isalnum() else " " for c in nome).split() if len(w) > 1]
    return ((p[0][0] if p else "") + (p[1][0] if len(p) > 1 else "")).upper() or "•"


def baixar_logo(url: str, cache: dict):
    if not url:
        return None
    if url in cache:
        return cache[url]
    try:
        r = requests.get(url, timeout=20)
        r.raise_for_status()
        img = Image.open(io.BytesIO(r.content)).convert("RGBA")
    except Exception:
        img = None
    cache[url] = img
    return img


def slide_capa(gancho, vagas, quando):
    """Capa com o gancho do dia (sempre um fato tirado das vagas; ver ganchos.py)."""
    im = Image.new("RGB", (W, H), FUNDO)
    d = ImageDraw.Draw(im)
    marca(d, 90, 96)
    d.text((90, 400), gancho["chamada"], font=fonte(700, 40), fill=ROSA)
    y = 470
    for tam in (104, 92, 80, 70):  # a maior fonte em que a manchete cabe em 5 linhas
        f = fonte(800, tam)
        linhas = quebrar(d, gancho["titulo"], f, W - 180, max_linhas=6)
        if len(linhas) <= 5:
            break
    for linha in linhas[:5]:
        d.text((90, y), linha, font=f, fill=TINTA)
        y += int(tam * 1.18)
    fs = fonte(500, 40)
    for linha in quebrar(d, gancho["sub"], fs, W - 180, max_linhas=3):
        d.text((90, y + 24), linha, font=fs, fill=TEXTO)
        y += 52
    d.text((90, y + 60), data_longa(quando), font=fonte(500, 36), fill=SUAVE)
    d.text((W - 150, H - 110), f"Arraste: {len(vagas)} vagas", font=fonte(700, 38), fill=ROSA, anchor="rm")
    d.line([(W - 132, H - 110), (W - 92, H - 110)], fill=ROSA, width=5)
    d.line([(W - 108, H - 126), (W - 92, H - 110), (W - 108, H - 94)], fill=ROSA, width=5, joint="curve")
    return im


def slide_vaga(v, i, total, logos):
    im = Image.new("RGB", (W, H), BRANCO)
    d = ImageDraw.Draw(im)
    marca(d, 90, 80, tam=52)
    d.text((W - 90, 106), f"{i}/{total}", font=fonte(700, 34), fill=SUAVE, anchor="rm")
    dias = ganchos.dias_para(v.get("prazo"), HOJE)
    d.line([(90, 172), (W - 90, 172)], fill=LINHA, width=2)

    # logo ou iniciais
    y0 = 236
    logo = baixar_logo(v.get("logo", ""), logos)
    caixa = [90, y0, 90 + 150, y0 + 150]
    if logo:
        d.rounded_rectangle(caixa, radius=28, fill=BRANCO, outline=LINHA, width=3)
        lg = logo.copy()
        lg.thumbnail((124, 124))
        im.paste(lg, (90 + (150 - lg.width) // 2, y0 + (150 - lg.height) // 2), lg)
    else:
        d.rounded_rectangle(caixa, radius=28, fill=ROSA_CLARO)
        d.text((165, y0 + 75), iniciais(v["empresa"]), font=fonte(800, 52), fill=VINHO, anchor="mm")
    d.text((270, y0 + 40), v["empresa"][:34], font=fonte(700, 40), fill=ROSA)
    x = pill(d, 270, y0 + 92, ganchos.nome_area(v), fonte(700, 30), ROSA_CLARO, VINHO, ROSA_BORDA, pad=(18, 8)) + 12
    if ganchos.eh_remota(v):
        pill(d, x, y0 + 92, "Remoto", fonte(700, 30), "#e7f6ee", "#166534", "#b7e4c7", pad=(18, 8))
    elif dias is not None and 0 <= dias <= 7:
        pill(d, x, y0 + 92, f"Fecha {ganchos.quando_fecha(dias)}", fonte(700, 30), "#fff4e5", "#9a3412", "#fed7aa", pad=(18, 8))

    # título
    f = fonte(800, 76)
    y = 470
    for linha in quebrar(d, v["titulo"], f, W - 180, max_linhas=4):
        d.text((90, y), linha, font=f, fill=TINTA)
        y += 92

    # fatos
    y += 40
    local = ", ".join(x for x in (v.get("cidade"), v.get("uf")) if x)
    fatos = [("Salário", (v.get("salario") or "").strip()), ("Local", local), ("Modelo", v.get("modelo")),
             ("Contrato", v.get("contrato"))]
    if dias is not None and 0 <= dias <= 7:  # prazo perto do fim vale mais que o tipo de contrato
        fatos.insert(1, ("Inscrições até", data_longa(v.get("prazo"))))
    for rot, val in [(r, x) for r, x in fatos if x][:3]:
        if y + 100 > H - 220:  # não invade o botão do rodapé
            break
        d.text((90, y), rot, font=fonte(500, 32), fill=SUAVE)
        d.text((90, y + 42), val, font=fonte(700, 44), fill=TINTA)
        y += 120

    # rodapé
    d.rounded_rectangle([90, H - 190, W - 90, H - 80], radius=24, fill=ROSA)
    d.text((W / 2, H - 135), f"Vaga completa em {SITE}", font=fonte(700, 38), fill=BRANCO, anchor="mm")
    return im


def slide_fim(total_base):
    im = Image.new("RGB", (W, H), VINHO)
    d = ImageDraw.Draw(im)
    marca(d, 90, 96, cor_texto=BRANCO, cor_circulo=ROSA)
    f = fonte(800, 96)
    y = 360
    for t in ["Receba vagas", "como essas no", "seu e-mail"]:
        d.text((90, y), t, font=f, fill=BRANCO)
        y += 118
    d.text((90, y + 40), f"{total_base} vagas de engenharia e arquitetura,", font=fonte(500, 42), fill="#f6d3e3")
    d.text((90, y + 96), "abertas agora e atualizadas a cada 3 horas.", font=fonte(500, 42), fill="#f6d3e3")
    d.rounded_rectangle([90, H - 300, W - 90, H - 180], radius=28, fill=BRANCO)
    d.text((W / 2, H - 240), SITE, font=fonte(800, 50), fill=VINHO, anchor="mm")
    d.text((W / 2, H - 110), "Link na bio", font=fonte(700, 40), fill=BRANCO, anchor="mm")
    return im


def legenda(gancho, vagas, total_base):
    """Primeira linha = o gancho (é o que aparece antes do "mais"). Sem promessas que a vaga não faz."""
    linhas = [gancho["abertura"], ""]
    for v in vagas:
        local = "Remoto" if ganchos.eh_remota(v) else ", ".join(x for x in (v.get("cidade"), v.get("uf")) if x)
        dias = ganchos.dias_para(v.get("prazo"), HOJE)
        aviso = f" ⏳ fecha {ganchos.quando_fecha(dias)}" if dias is not None and 0 <= dias <= 7 else ""
        linhas.append(f"▪️ {v['titulo']} | {v['empresa']}" + (f" | {local}" if local else "") + aviso)
    linhas += ["", f"Descrição completa e link de inscrição de cada vaga em {SITE} (link na bio).",
               f"São {total_base} vagas de engenharia e arquitetura abertas agora, atualizadas a cada 3 horas.", "",
               "📌 Salve o post para não perder o prazo.",
               "👷 Marque um colega que está procurando vaga.", "",
               "#vagasdeemprego #vagasengenharia #engenhariacivil #engenheirocivil #engenhariaeletrica "
               "#engenhariamecanica #segurancadotrabalho #arquitetura #arquiteto #construcaocivil "
               "#obra #emprego #canteirodevagas"]
    return "\n".join(linhas)


def escolher(base, novas, maximo):
    vistos, out = set(), []
    for v in novas + base:
        if v["id"] in vistos:
            continue
        vistos.add(v["id"])
        out.append(v)
        if len(out) >= maximo:
            break
    minimo = 3
    return out if len(out) >= minimo else out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=8)
    args = ap.parse_args()

    base = json.loads((RAIZ / "data" / "vagas.json").read_text(encoding="utf-8"))
    novas_arq = RAIZ / "data" / "novas.json"
    novas = json.loads(novas_arq.read_text(encoding="utf-8")).get("novas", []) if novas_arq.exists() else []

    agora = datetime.now(timezone(timedelta(hours=-3)))
    corte = (agora - timedelta(hours=24)).isoformat(timespec="minutes")
    recentes = [v for v in base["vagas"] if (v.get("visto_primeiro_em") or "") >= corte]
    pool = recentes or novas or base["vagas"][:args.max]
    gancho = ganchos.escolher_gancho(pool, HOJE)
    vagas = ganchos.ordenar_carrossel(pool, gancho, args.max)

    pasta = RAIZ / "instagram" / agora.date().isoformat()
    pasta.mkdir(parents=True, exist_ok=True)
    logos = {}
    slides = [slide_capa(gancho, vagas, agora.date().isoformat())]
    slides += [slide_vaga(v, i, len(vagas), logos) for i, v in enumerate(vagas, 1)]
    slides.append(slide_fim(base.get("total", len(base["vagas"]))))
    for i, s in enumerate(slides, 1):
        nome = "capa" if i == 1 else ("fim" if i == len(slides) else "vaga")
        s.save(pasta / f"{i:02d}-{nome}.png")
    texto = legenda(gancho, vagas, base.get("total", len(base["vagas"])))
    (pasta / "legenda.txt").write_text(texto, encoding="utf-8")
    publicar_pagina(pasta, texto)
    print(f"{len(slides)} slides em {pasta} | gancho: {gancho['tipo']} | {gancho['titulo']}")


def publicar_pagina(pasta: Path, texto: str):
    """Copia o carrossel do dia para site/public/instagram-hoje/ (página escondida, sem indexação),
    para baixar as imagens e copiar a legenda pelo celular."""
    import html, shutil
    destino = RAIZ / "site" / "public" / "instagram-hoje"
    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)
    imgs = sorted(p.name for p in pasta.glob("*.png"))
    for n in imgs:
        shutil.copy(pasta / n, destino / n)
    # Cópias em JPEG com a data no nome, para a publicação automática pela API do Instagram
    # (a API só aceita JPEG; nome novo a cada dia evita imagem velha em cache).
    from PIL import Image
    jpgs = []
    for i, n in enumerate(imgs, 1):
        nj = f"ig-{pasta.name}-{i:02d}.jpg"
        Image.open(pasta / n).convert("RGB").save(destino / nj, "JPEG", quality=92)
        jpgs.append(nj)
    (destino / "manifesto.json").write_text(json.dumps(
        {"data": pasta.name, "imagens": jpgs, "legenda": texto}, ensure_ascii=False, indent=1), encoding="utf-8")
    cards = "".join(f'<a href="{n}" download><img src="{n}" alt="Slide {i}"></a>' for i, n in enumerate(imgs, 1))
    (destino / "index.html").write_text(f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Instagram de hoje — Canteiro de Vagas</title>
<style>body{{font:16px/1.5 system-ui,sans-serif;margin:0;padding:20px;color:#1e293b;background:#f3f7fa}}
h1{{font-size:22px}}.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}}
.g img{{width:100%;border-radius:8px;display:block}}textarea{{width:100%;height:260px;font:14px/1.5 system-ui;padding:10px;border:1px solid #e2e8f0;border-radius:8px}}
button{{font:700 16px system-ui;background:#e2187c;color:#fff;border:0;border-radius:8px;padding:12px 18px;margin:8px 0}}</style></head>
<body><h1>Carrossel de hoje ({pasta.name})</h1><p>Toque e segure cada imagem para salvar. Depois copie a legenda.</p>
<div class="g">{cards}</div><h2>Legenda</h2><textarea id="t">{html.escape(texto)}</textarea>
<button onclick="navigator.clipboard.writeText(document.getElementById('t').value).then(()=>this.textContent='Copiada ✓')">Copiar legenda</button>
</body></html>""", encoding="utf-8")



if __name__ == "__main__":
    main()
