"""
Publica o carrossel do dia no Instagram pela API oficial (Instagram API with Instagram Login).

Precisa dos segredos IG_TOKEN e IG_USER_ID. Lê site/public/instagram-hoje/manifesto.json,
espera as imagens aparecerem no site (o Cloudflare Pages republica após o push) e publica.

  python publicar_instagram.py            # publica
  python publicar_instagram.py --teste    # só confere token e imagens, não publica
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

import requests

RAIZ = Path(__file__).resolve().parent
SITE = os.environ.get("SITE_URL", "https://canteirodevagas.com.br").rstrip("/")
# Token do "login unificado" (usuário do sistema, não expira) usa graph.facebook.com;
# token do "login do Instagram" usa graph.instagram.com. Detectamos sozinhos.
HOSTS = ["https://graph.facebook.com/v23.0", "https://graph.instagram.com/v23.0"]
API = HOSTS[0]
REGISTRO = RAIZ / "instagram" / "publicados.json"


def escolher_host(uid):
    global API
    for h in HOSTS:
        try:
            r = requests.get(f"{h}/{uid}", params={"fields": "username", "access_token": os.environ["IG_TOKEN"]}, timeout=30)
            if r.ok and "username" in r.json():
                API = h
                return r.json()["username"]
        except Exception:
            pass
    raise RuntimeError("token não aceito em nenhum host da API (confira IG_TOKEN e IG_USER_ID)")


def chamar(metodo, caminho, **params):
    params["access_token"] = os.environ["IG_TOKEN"]
    r = requests.request(metodo, f"{API}/{caminho}", data=params if metodo == "POST" else None,
                         params=params if metodo == "GET" else None, timeout=60)
    dados = r.json() if r.content else {}
    if r.status_code >= 400 or "error" in dados:
        msg = dados.get("error", {}).get("message", r.text[:300])
        raise RuntimeError(f"{metodo} {caminho}: {msg}")
    return dados


def renovar_token():
    """Estende a validade do token de longa duração (60 dias). Seguro chamar todo dia."""
    try:
        r = requests.get("https://graph.instagram.com/refresh_access_token",
                         params={"grant_type": "ig_refresh_token", "access_token": os.environ["IG_TOKEN"]}, timeout=30)
        d = r.json()
        if "expires_in" in d:
            dias = d["expires_in"] // 86400
            print(f"  token renovado: vale por mais {dias} dias")
            if d.get("access_token") and d["access_token"] != os.environ["IG_TOKEN"]:
                print("  ! a Meta devolveu um token diferente: atualize o segredo IG_TOKEN no GitHub")
        else:
            print(f"  (renovação não aplicada: {d.get('error', {}).get('message', d)})")
    except Exception as e:
        print(f"  (renovação falhou: {e})")


def esperar_imagens(urls, limite=900):
    inicio = time.time()
    pendentes = list(urls)
    while pendentes and time.time() - inicio < limite:
        pendentes = [u for u in pendentes
                     if not (lambda r: r.status_code == 200 and r.headers.get("content-type", "").startswith("image/jpeg"))(
                         requests.head(u, timeout=20, allow_redirects=True))]
        if pendentes:
            print(f"  aguardando o site publicar {len(pendentes)} imagem(ns)...")
            time.sleep(30)
    if pendentes:
        raise RuntimeError("as imagens não apareceram no site a tempo: " + ", ".join(pendentes))


def esperar_container(cid, limite=300):
    inicio = time.time()
    while time.time() - inicio < limite:
        st = chamar("GET", cid, fields="status_code,status").get("status_code")
        if st == "FINISHED":
            return
        if st in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"container {cid} com status {st}")
        time.sleep(5)
    raise RuntimeError(f"container {cid} não ficou pronto")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--teste", action="store_true")
    args = ap.parse_args()

    if not os.environ.get("IG_TOKEN") or not os.environ.get("IG_USER_ID"):
        print("Instagram: IG_TOKEN/IG_USER_ID não definidos, publicação automática desligada.")
        return
    uid = os.environ["IG_USER_ID"]

    man = json.loads((RAIZ / "site" / "public" / "instagram-hoje" / "manifesto.json").read_text(encoding="utf-8"))
    registro = json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else {}
    if man["data"] in registro and not args.teste:
        print(f"Carrossel de {man['data']} já publicado ({registro[man['data']]}).")
        return

    usuario = escolher_host(uid)
    print(f"Conta: @{usuario} via {API.split('/')[2]}")
    if "graph.instagram.com" in API:
        renovar_token()  # token do login do Instagram vence em 60 dias; o de usuário do sistema não vence

    imagens = man["imagens"][:10]  # limite da API: 10 itens por carrossel
    urls = [f"{SITE}/instagram-hoje/{n}" for n in imagens]
    esperar_imagens(urls)
    legenda = man["legenda"][:2200]
    if args.teste:
        print(f"Teste ok: {len(urls)} imagens no ar, legenda com {len(legenda)} caracteres.")
        return

    filhos = []
    for u in urls:
        filhos.append(chamar("POST", f"{uid}/media", image_url=u, is_carousel_item="true")["id"])
    for c in filhos:
        esperar_container(c)
    carrossel = chamar("POST", f"{uid}/media", media_type="CAROUSEL", children=",".join(filhos), caption=legenda)["id"]
    esperar_container(carrossel)
    post = chamar("POST", f"{uid}/media_publish", creation_id=carrossel)["id"]
    link = chamar("GET", post, fields="permalink").get("permalink", post)
    print(f"Publicado: {link}")

    registro[man["data"]] = link
    REGISTRO.parent.mkdir(exist_ok=True)
    REGISTRO.write_text(json.dumps(registro, indent=1), encoding="utf-8")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"ERRO ao publicar no Instagram: {e}", file=sys.stderr)
        sys.exit(1)
