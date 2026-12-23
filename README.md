# Canteiro de Vagas — portal de vagas de engenharia

```
Gupy / Jooble ──► scraper.py (GitHub Actions, a cada 3 horas)
                      │ grava data/vagas.json e faz commit
                      ▼
                 GitHub (repositório)
                      │ cada commit dispara um build
                      ▼
          Cloudflare Pages (site Astro) ──► canteirodevagas.com.br
                                             AdSense + vagas em destaque
```

## Estrutura

| Pasta/arquivo | O que é |
|---|---|
| `scraper.py` | coletor: Gupy + Jooble, com filtro, classificação e remoção de duplicadas. Abre a página de cada vaga **nova** uma única vez para guardar a descrição completa (descrição, responsabilidades, requisitos, benefícios e prazo) |
| `data/empresas.json` | cadastro de empresas com o logo de cada uma (buscado uma única vez na página de carreira da Gupy) |
| `data/vagas.json` | base de vagas (já vem com 43 vagas reais de 16/12 como amostra) |
| `.github/workflows/coleta-horaria.yml` | roda o coletor a cada 3 horas |
| `taxonomia.py` | áreas, especialidades (Civil, Elétrica, Mecânica, Segurança do Trabalho, Ambiental, Produção e Arquitetura), funções e tipos de projeto pontual: o coletor, os e-mails e o site leem daqui |
| `projetos.py` | publica em data/projetos.json os projetos pontuais aprovados no GitHub |
| `instagram.py` | gera o carrossel diário do Instagram e a página /instagram-hoje |
| `ganchos.py` | escolhe a chamada do dia (capa, 1ª linha da legenda, assunto do e-mail) a partir de fatos reais das vagas: prazo de inscrição, salário informado, empresa com várias vagas, remotas, estado, especialidade ou volume. Nada de "urgente" ou salário estimado |
| `newsletter.py` | envia o resumo diário de vagas novas pelo Brevo, um e-mail por especialidade |
| `site/functions/api/inscrever.js` | recebe o cadastro do formulário e salva no Brevo (a chave fica escondida no Cloudflare) |
| `site/` | site em Astro: home, lista de vagas com filtros, **página própria de cada vaga** (`/vaga/...`) com descrição completa e dados estruturados para o Google Vagas, páginas por especialidade, Anuncie, Sobre e Privacidade |
| `site/src/config.ts` | **nome, e-mail, AdSense e preço do destaque: troque tudo aqui** |

## Publicar (cerca de 30 minutos, custo zero)

1. **GitHub:** crie uma conta (se ainda não tiver), crie um repositório chamado `canteirodevagas` e suba esta pasta inteira. Pelo navegador funciona: *Add file → Upload files*, arrastando tudo, inclusive a pasta `.github`.
2. **Coletor:** na aba *Actions*, habilite os workflows e clique em **Coleta horária de vagas → Run workflow**. Em cerca de 3 minutos o `data/vagas.json` aparece atualizado com vagas ao vivo.
3. **Cloudflare Pages:** crie uma conta em dash.cloudflare.com e vá em *Workers & Pages → Create → Pages → Connect to Git*. Escolha o repositório e configure:
   - Root directory: `site`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Pronto: o site fica no ar em `canteirodevagas.pages.dev` e é republicado sozinho a cada commit do coletor, ou seja, a cada 3 horas.
5. **Domínio:** registre o domínio no Registro.br e aponte para o Cloudflare em *Custom domains*.
6. **Jooble:** com o site no ar, peça a chave em https://br.jooble.org/api/about e cadastre no GitHub em *Settings → Secrets → Actions* com o nome `JOOBLE_KEY`.
7. **AdSense:** com o domínio próprio e algumas semanas de conteúdo, faça o pedido. Depois cole o `ca-pub-...` em `site/src/config.ts`.

## Instagram (carrossel diário)

Todo dia às 7h o GitHub gera o carrossel com as vagas novas: capa, uma vaga por slide e fechamento, em 1080x1350, mais a legenda com hashtags.

- Pelo celular: abra **canteirodevagas.com.br/instagram-hoje**, toque e segure cada imagem para salvar e use o botão "Copiar legenda". A página não aparece no Google.
- O histórico fica na pasta `instagram/AAAA-MM-DD/` do repositório.
- Para gerar na hora: aba *Actions* → **Carrossel diário do Instagram** → *Run workflow*.

## Cadastro e alertas por e-mail (Brevo)

O cadastro segue o modelo do Nômades Digitais. Todo botão "Quero receber vagas" leva para **/cadastrar**, onde a pessoa escolhe as especialidades e os estados (os dois opcionais), informa o primeiro nome e o e-mail e passa por uma verificação anti-robô.

Cada inscrito recebe **no máximo 1 e-mail por dia**, às 7h37, só com as vagas das especialidades e dos estados que escolheu. As vagas remotas valem para todos os estados. Se não houver vaga nova para a pessoa, ela não recebe nada naquele dia. Todo e-mail traz o link de **cancelar com 1 clique**.

Configuração, uma vez só:

1. **Brevo:** crie uma lista por especialidade de `data/taxonomia.json` (Civil, Elétrica, Mecânica, Segurança do Trabalho, Ambiental e Sanitária, Produção e Arquitetura e Urbanismo) e mais a lista **Projetos pontuais**. Anote o número (ID) de cada uma.
2. **Brevo:** em *Contatos → Configurações → Atributos*, crie os atributos de texto `NOME`, `ESTADOS`, `MODELOS` e `ORIGEM`.
3. **Brevo:** em *Remetentes*, cadastre e confirme o e-mail que vai enviar. Em *SMTP e API → Chaves de API*, gere uma chave.
4. **Turnstile (anti-robô, grátis):** no Cloudflare, vá em *Turnstile → Add site* com o domínio canteirodevagas.com.br. Cole a *site key* em `site/src/config.ts` (`turnstileSiteKey`) e guarde a *secret key*.
5. Invente um texto aleatório longo para assinar os links de cancelamento (ex.: `9f3k...`). Esse é o `CANCELAR_SEGREDO`.
6. **Cloudflare** (*projeto → Settings → Variables and Secrets*): `BREVO_API_KEY`, `BREVO_LISTAS` = `{"civil": 3, "eletrica": 4, "mecanica": 5, "seguranca-do-trabalho": 6, "ambiental": 7, "producao": 8, "arquitetura": 9, "projetos": 10}` (com os seus IDs), `TURNSTILE_SECRET` e `CANCELAR_SEGREDO`.
7. **GitHub** (*Settings → Secrets and variables → Actions*): `BREVO_API_KEY`, `BREVO_LISTAS`, `BREVO_REMETENTE_EMAIL` e `CANCELAR_SEGREDO` (o mesmo do Cloudflare).

O plano grátis do Brevo envia até 300 e-mails por dia. O script para em 290; quando passar disso, é hora do plano pago. Para ver o e-mail sem enviar nada: `python newsletter.py --previa`.

## Projetos e serviços pontuais (engenheiro contrata engenheiro)

Quem precisa terceirizar um levantamento, orçamento, projeto complementar, laudo etc. publica em **/projetos/publicar**. A demanda vira uma *issue* no GitHub com o rótulo `pendente`, e **você decide pelo app do GitHub no celular**:

- **Aprovar:** adicione o rótulo `aprovado`. Em cerca de 1 minuto o projeto entra em /projetos e no e-mail do dia seguinte de quem marcou "receber projetos pontuais".
- **Recusar ou tirar do ar:** feche a issue.
- Projetos saem sozinhos depois de 45 dias ou quando o prazo vence.

Configuração, uma vez só:

1. No repositório, crie os rótulos `projeto`, `pendente` e `aprovado` (*Issues → Labels*).
2. Crie um token em github.com → *Settings → Developer settings → Fine-grained tokens*: só o repositório `canteirodevagas`, permissão **Issues: Read and write**.
3. No **Cloudflare**, crie as variáveis `GITHUB_TOKEN` (o token) e `GITHUB_REPO` (ex.: `seu-usuario/canteirodevagas`).
4. No Brevo, crie também a lista **Projetos pontuais** e inclua `"projetos": <ID>` no `BREVO_LISTAS` (no Cloudflare e no GitHub).

## Rodar no seu computador

```bash
pip install requests beautifulsoup4
python scraper.py              # atualiza data/vagas.json
cd site && npm install && npm run dev   # abre o site em http://localhost:4321
```

## Ajustes no coletor (topo do `scraper.py`)

- `TERMOS_GUPY`: termos de busca. A busca da Gupy é literal, então mais termos trazem mais vagas.
- `IDADE_MAXIMA_DIAS`: idade máxima das vagas (45 dias).
- `ESPECIALIDADES` / `FILTRO_ENGENHARIA` / `EXCLUIR`: regras de classificação.
- `USER_AGENT`: coloque o domínio e o e-mail reais.

## Limitações conhecidas

- **Frequência:** o plano grátis do Cloudflare Pages permite 500 publicações por mês. Coletando a cada 3 horas são cerca de 240, mais as do Instagram e dos projetos aprovados, então sobra folga. Para mudar, altere o `cron` em `.github/workflows/coleta-horaria.yml`.
- **Tamanho:** cada vaga vira uma página, e o plano grátis aceita até 20.000 arquivos por site. O coletor guarda no máximo 8.000 vagas (`MAX_VAGAS_NA_BASE`), as mais recentes.

- **Deixe o repositório público no GitHub.** O coletor roda a cada 3 horas e usa um navegador sem janela (Playwright) como plano B. Em repositório público o GitHub Actions é grátis e sem limite. Em repositório privado, o limite grátis é de 2.000 minutos por mês, e a coleta horária passaria disso.
- Se a busca da Gupy vier sem vagas no HTML, porque o portal monta a lista via JavaScript, o coletor passa sozinho a abrir a página num navegador sem janela. Isso só pôde ser testado no GitHub: aqui o acesso à Gupy pelo terminal é bloqueado.
- Empresas sem logo na página de carreira (a Sabesp, por exemplo) aparecem com as iniciais.

- O coletor baixa até 150 descrições por rodada (`MAX_DETALHES_POR_RODADA`). Na primeira execução, as demais entram nas horas seguintes.
- Vagas do Jooble vêm sem descrição completa (a API devolve só um resumo); a página delas mostra os dados básicos e o botão de candidatura.
- O formulário de alerta por e-mail ainda é só visual. O próximo passo é ligar a um serviço de newsletter (Brevo, por exemplo), usando o `data/novas.json`.
- LinkedIn e Instagram ficam fora do coletor automático, porque os termos de uso proíbem.
