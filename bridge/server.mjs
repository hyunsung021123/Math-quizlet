#!/usr/bin/env node
// Math-quizlet tutor bridge — runs on YOUR PC and exposes an OpenAI-compatible API that the viewer can call:
//   GET  /v1/models
//   POST /v1/chat/completions   (stream: true → SSE, like OpenAI)
// Backends, chosen by the model name prefix:
//   claude:<sonnet|haiku|opus|…>  → the Claude Code CLI you are logged into (`claude -p`, stream-json), uses YOUR plan
//   ollama:<model>                 → a local Ollama server (default http://127.0.0.1:11434)
//
// Safety (docs/v2/tutor.md):
//   - listens on 127.0.0.1 only; reach it from a phone/tablet via `tailscale serve` (private tailnet), never a public tunnel
//   - every request needs the bearer token printed at startup (stored in ~/.mq-bridge.json)
//   - CORS only for the configured origins (the GitHub Pages site and localhost)
//   - the Claude CLI runs with no tools, no MCP servers, no session persistence, in an empty temp directory:
//     it can only produce text
//
// Usage: node bridge/server.mjs [--port 8787] [--origin https://you.github.io] [--ollama http://127.0.0.1:11434]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PORT = +opt('--port', 8787);
const OLLAMA = opt('--ollama', 'http://127.0.0.1:11434');
const CONF = path.join(os.homedir(), '.mq-bridge.json');

const conf = fs.existsSync(CONF) ? JSON.parse(fs.readFileSync(CONF, 'utf8')) : {};
if (!conf.token) { conf.token = crypto.randomBytes(24).toString('base64url'); }
conf.origins = Array.from(new Set([...(conf.origins || ['https://hyunsung021123.github.io']), ...(opt('--origin') ? [opt('--origin')] : [])]));
fs.writeFileSync(CONF, JSON.stringify(conf, null, 2), { mode: 0o600 });

const allowOrigin = (o) => !!o && (conf.origins.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
const CLAUDE_MODELS = ['sonnet', 'haiku', 'opus'];
const WORKDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mq-bridge-'));   // empty: no CLAUDE.md, no project context

/* ---------------- Claude Code CLI backend with a warm process per model ----------------
   `claude -p` takes seconds to start. We keep one process per model already started and waiting on stdin;
   a request writes one user message, streams the answer, then that process is retired and a fresh one is
   pre-started for the next question (independent questions must not share a growing session). */
const SYSTEM = 'You are a text-only assistant. Follow the instructions in the user message exactly. Answer in the language of the question.';
const warm = new Map();

function spawnClaude(model) {
  const cmd = process.platform === 'win32' ? 'claude.exe' : 'claude';
  const p = spawn(cmd, ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose',
    '--include-partial-messages', '--model', model, '--tools', '', '--strict-mcp-config', '--disable-slash-commands',
    '--no-session-persistence', '--system-prompt', SYSTEM, '--effort', 'low'], { cwd: WORKDIR, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  p.stderr.on('data', () => {});
  p.on('error', () => {});
  return p;
}
function takeClaude(model) {
  let p = warm.get(model);
  warm.delete(model);
  if (!p || p.exitCode !== null || p.killed) p = spawnClaude(model);
  setTimeout(() => { if (!warm.has(model)) warm.set(model, spawnClaude(model)); }, 50);
  return p;
}

// Flatten OpenAI messages into one prompt (system/context first, then the conversation).
function flatten(messages) {
  return messages.map(m => m.role === 'system' ? m.content : `${m.role === 'user' ? '[학습자]' : '[튜터]'}\n${m.content}`).join('\n\n');
}

function claudeStream(model, messages, onDelta) {
  return new Promise((resolve, reject) => {
    const p = takeClaude(model);
    let buf = '', full = '', streamed = false, done = false;
    const finish = (err) => { if (done) return; done = true; try { p.kill(); } catch {} err ? reject(err) : resolve(full); };
    p.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line) continue;
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'stream_event' && ev.event && ev.event.type === 'content_block_delta' && ev.event.delta && ev.event.delta.type === 'text_delta') {
          streamed = true; full += ev.event.delta.text; onDelta(ev.event.delta.text);
        } else if (ev.type === 'assistant' && !streamed && ev.message && Array.isArray(ev.message.content)) {
          const t = ev.message.content.filter(c => c.type === 'text').map(c => c.text).join('');
          if (t) { full += t; onDelta(t); }
        } else if (ev.type === 'result') {
          if (ev.is_error) return finish(new Error(String(ev.result || 'claude error').slice(0, 300)));
          return finish();
        }
      }
    });
    p.on('exit', (code) => finish(code ? new Error(`claude exited with ${code}`) : null));
    p.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: flatten(messages) } }) + '\n');
  });
}

/* ---------------- HTTP ---------------- */

function cors(req, res) {
  const o = req.headers.origin;
  if (allowOrigin(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const authed = (req) => {
  const h = req.headers.authorization || '';
  const a = Buffer.from(h), b = Buffer.from('Bearer ' + conf.token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
function readBody(req, limit = 2e6) {
  return new Promise((resolve, reject) => {
    let n = 0; const parts = [];
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('body too large')); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
  });
}

async function ollamaModels() {
  try { const r = await fetch(OLLAMA + '/api/tags'); const j = await r.json(); return (j.models || []).map(m => 'ollama:' + m.name); }
  catch { return []; }
}

const server = http.createServer(async (req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.headers.origin && !allowOrigin(req.headers.origin)) return json(res, 403, { error: { message: 'origin not allowed' } });
  if (!authed(req)) return json(res, 401, { error: { message: 'missing or wrong bridge token' } });
  const url = new URL(req.url, 'http://x');

  if (req.method === 'GET' && url.pathname === '/v1/models') {
    const ids = [...CLAUDE_MODELS.map(m => 'claude:' + m), ...await ollamaModels()];
    return json(res, 200, { object: 'list', data: ids.map(id => ({ id, object: 'model', owned_by: 'bridge' })) });
  }
  if (req.method !== 'POST' || url.pathname !== '/v1/chat/completions') return json(res, 404, { error: { message: 'not found' } });

  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: { message: 'bad JSON' } }); }
  const model = String(body.model || '');
  const messages = Array.isArray(body.messages) ? body.messages.filter(m => m && typeof m.content === 'string') : [];
  if (!messages.length) return json(res, 400, { error: { message: 'messages required' } });

  // Ollama: pass through (its /v1 is already OpenAI-compatible)
  if (model.startsWith('ollama:')) {
    const up = await fetch(OLLAMA + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({}, body, { model: model.slice(7) })) }).catch(e => null);
    if (!up) return json(res, 502, { error: { message: 'Ollama에 연결하지 못했습니다' } });
    res.writeHead(up.status, { 'Content-Type': up.headers.get('content-type') || 'application/json' });
    for await (const chunk of up.body) res.write(chunk);
    return res.end();
  }

  if (model.startsWith('claude:')) {
    const m = model.slice(7) || 'sonnet';
    const id = 'chatcmpl-' + crypto.randomBytes(6).toString('hex');
    if (body.stream) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      const send = (delta, finish = null) => res.write('data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', model, choices: [{ index: 0, delta, finish_reason: finish }] }) + '\n\n');
      send({ role: 'assistant' });
      try {
        await claudeStream(m, messages, (t) => send({ content: t }));
        send({}, 'stop');
      } catch (e) {
        res.write('data: ' + JSON.stringify({ error: { message: e.message } }) + '\n\n');
      }
      res.write('data: [DONE]\n\n');
      return res.end();
    }
    try {
      const text = await claudeStream(m, messages, () => {});
      return json(res, 200, { id, object: 'chat.completion', model, choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }] });
    } catch (e) { return json(res, 502, { error: { message: e.message } }); }
  }
  return json(res, 400, { error: { message: `unknown model "${model}" — use claude:<sonnet|haiku|opus> or ollama:<name>` } });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Math-quizlet tutor bridge: http://127.0.0.1:${PORT}/v1`);
  console.log(`token (paste into the viewer's tutor settings as the key): ${conf.token}`);
  console.log(`allowed origins: ${conf.origins.join(', ')} + localhost`);
  console.log('phone/tablet: `tailscale serve --bg ' + PORT + '` and use the https://<machine>.<tailnet>.ts.net/v1 address. Never expose this publicly.');
});
process.on('exit', () => { for (const p of warm.values()) try { p.kill(); } catch {} });
process.on('SIGINT', () => process.exit(0));
