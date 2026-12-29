// canteiro-agendador — agendador pontual do Canteiro de Vagas (Cloudflare Workers, Cron Triggers).
// Dispara os workflows do GitHub no horário exato e avisa por e-mail se algo falhar.
// Segredo necessário: GITHUB_TOKEN (fine-grained, só o repo canteirodevagas, permissão Actions: leitura e escrita).
import { EmailMessage } from "cloudflare:email";

const REPO = "daviddomingues2/canteirodevagas";
const TAREFAS = {
  "7 */3 * * *": "coleta-horaria.yml",     // coleta a cada 3h (00:07, 03:07... em Brasília)
  "13 9 * * *": "projetos.yml",            // 06:13 em Brasília
  "3 10 * * *": "instagram-diario.yml",    // 07:03 em Brasília
  "37 10 * * *": "newsletter-diaria.yml",  // 07:37 em Brasília
};
const VERIFICACAO = "7 14 * * *";          // 11:07 em Brasília: confere se o dia rodou

const gh = (env, path, init = {}) => fetch(`https://api.github.com/repos/${REPO}${path}`, {
  ...init,
  headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json",
             "user-agent": "canteiro-agendador", "x-github-api-version": "2022-11-28", ...(init.headers || {}) },
});

const b64 = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t)));

async function alertar(env, assunto, texto) {
  const de = "alerta@canteirodevagas.com.br", para = "david.domingues@hotmail.com";
  const raw = [`From: Canteiro de Vagas <${de}>`, `To: ${para}`, `Subject: =?UTF-8?B?${b64("[Canteiro] " + assunto)}?=`,
    `Message-ID: <${crypto.randomUUID()}@canteirodevagas.com.br>`, `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(texto).match(/.{1,76}/g).join("\r\n")].join("\r\n");
  try { await env.ALERTA.send(new EmailMessage(de, para, raw)); } catch (e) { console.log("alerta falhou", e); }
}

async function disparar(env, arquivo) {
  if (!env.GITHUB_TOKEN) { console.log("sem GITHUB_TOKEN; nada disparado"); return; }
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    const r = await gh(env, `/actions/workflows/${arquivo}/dispatches`, { method: "POST", body: JSON.stringify({ ref: "main" }) });
    if (r.status === 204) { console.log("disparado", arquivo); return; }
    const corpo = await r.text();
    console.log("falha", arquivo, r.status, corpo);
    if (r.status === 401 || r.status === 403 || r.status === 404 || tentativa === 3) {
      await alertar(env, `não consegui iniciar ${arquivo}`,
        `O agendador não conseguiu iniciar ${arquivo} (HTTP ${r.status}).\n\n${corpo.slice(0, 500)}\n\n` +
        (r.status === 401 ? "O token do GitHub provavelmente venceu ou foi revogado: gere outro e atualize o segredo GITHUB_TOKEN do worker canteiro-agendador no Cloudflare." : "Vou tentar de novo no próximo horário."));
      return;
    }
    await new Promise((ok) => setTimeout(ok, 20000));
  }
}

async function verificarDia(env) {
  if (!env.GITHUB_TOKEN) return;
  const hojeUTC = new Date().toISOString().slice(0, 10);
  const problemas = [];
  for (const arq of ["newsletter-diaria.yml", "instagram-diario.yml", "coleta-horaria.yml"]) {
    const r = await gh(env, `/actions/workflows/${arq}/runs?per_page=10&created=>=${hojeUTC}`);
    if (!r.ok) { problemas.push(`${arq}: não consegui consultar (HTTP ${r.status})`); continue; }
    const runs = (await r.json()).workflow_runs || [];
    if (!runs.some((x) => x.conclusion === "success")) {
      const falhou = runs.find((x) => x.conclusion === "failure");
      problemas.push(`${arq}: ${falhou ? `falhou — ${falhou.html_url}` : "nenhuma execução concluída com sucesso hoje"}`);
    }
  }
  if (problemas.length) await alertar(env, "algo não rodou hoje", "Verificação das 11h:\n\n" + problemas.join("\n"));
}

export default {
  async scheduled(evento, env, ctx) {
    if (evento.cron === VERIFICACAO) return ctx.waitUntil(verificarDia(env));
    const arq = TAREFAS[evento.cron];
    if (arq) ctx.waitUntil(disparar(env, arq));
  },
  async fetch() {
    return new Response("canteiro-agendador ativo", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
