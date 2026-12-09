// Provider-agnostic tutor transport. The viewer speaks exactly one protocol: OpenAI-compatible
// POST {baseURL}/chat/completions with stream:true (SSE). Presets differ only in URL/model/notes.
// Subscription CLIs (Claude Code) can't be called from a browser; bridge/server.mjs exposes the same API
// on the learner's PC. See docs/v2/tutor.md for limits, privacy and setup of each option.
import * as local from '../store/local.js';

export const PRESETS = [
  { id: 'groq', name: 'Groq · gpt-oss-120b (무료 키)', baseURL: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b',
    needsKey: true, keyURL: 'https://console.groq.com/keys', extra: { reasoning_effort: 'low' },
    note: '브라우저에서 바로 호출. 무료 등급 분당·일일 한도 있음. 빠름.' },
  { id: 'gemini', name: 'Google Gemini (무료 등급 키)', baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-flash-latest',
    needsKey: true, keyURL: 'https://aistudio.google.com/apikey', extra: {},
    note: '한국어 품질이 좋음. 무료 등급 입력은 Google 제품 개선에 쓰일 수 있음. 결제 연결 안 된 프로젝트의 키를 쓰세요.' },
  { id: 'openrouter', name: 'OpenRouter 무료 모델', baseURL: 'https://openrouter.ai/api/v1', model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    needsKey: true, keyURL: 'https://openrouter.ai/keys', extra: {},
    note: '모델 이름 끝이 :free 인 것만 무료. 일일 요청 수 제한이 작음.' },
  { id: 'ollama', name: 'Ollama (이 PC의 로컬 모델)', baseURL: 'http://localhost:11434/v1', model: 'qwen3.5:9b',
    needsKey: false, extra: { reasoning_effort: 'none' },
    note: '무제한·완전 로컬. OLLAMA_ORIGINS에 이 사이트 주소를 넣고 실행해야 함. 휴대기기에서는 브리지+Tailscale로.' },
  { id: 'bridge', name: '내 PC 브리지 (Claude 구독 · Ollama)', baseURL: 'http://127.0.0.1:8787/v1', model: 'claude:sonnet',
    needsKey: true, extra: {},
    note: 'bridge/server.mjs 실행 후 출력되는 토큰을 키로. Claude 구독 사용량을 씀(좌석에 따라 과금될 수 있음).' },
  { id: 'custom', name: '직접 입력 (OpenAI 호환)', baseURL: '', model: '', needsKey: false, extra: {}, note: 'OpenAI 호환 /chat/completions 엔드포인트.' },
];

export function getConfig() {
  const c = local.read('tutor', null) || {};
  const providers = {};
  for (const p of PRESETS) providers[p.id] = Object.assign({ baseURL: p.baseURL, model: p.model, key: '', extra: p.extra }, (c.providers || {})[p.id]);
  return { active: c.active || null, providers };
}
export function saveConfig(cfg) { local.write('tutor', cfg); }
export function activeProvider() {
  const cfg = getConfig();
  if (!cfg.active) return null;
  const preset = PRESETS.find(p => p.id === cfg.active);
  const p = cfg.providers[cfg.active];
  if (!preset || !p || !p.baseURL || !p.model) return null;
  if (preset.needsKey && !p.key) return null;
  return Object.assign({ id: cfg.active, name: preset.name }, p);
}

/**
 * Stream a chat completion. onDelta(textChunk) for answer text, onThinking() while the model reasons.
 * Resolves to the full answer text. Rejects with a readable Korean message.
 */
export async function streamChat(p, messages, { signal, onDelta, onThinking } = {}) {
  const url = p.baseURL.replace(/\/+$/, '') + '/chat/completions';
  const headers = { 'Content-Type': 'application/json' };
  if (p.key) headers.Authorization = 'Bearer ' + p.key;
  const body = Object.assign({ model: p.model, messages, stream: true }, p.extra || {});
  let res;
  try { res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal }); }
  catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error(`연결하지 못했습니다 (${p.baseURL}). 주소·네트워크·CORS 설정을 확인하세요. 로컬 주소라면 브라우저의 "로컬 네트워크 접근" 허용이 필요할 수 있습니다.`);
  }
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).slice(0, 300); } catch {}
    const hint = res.status === 401 || res.status === 403 ? '키(토큰)를 확인하세요.' : res.status === 429 ? '사용량 한도에 걸렸습니다. 잠시 후 다시 시도하거나 다른 공급자를 고르세요.' : '';
    throw new Error(`HTTP ${res.status}. ${hint} ${detail}`.trim());
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '', full = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return full;
      let j; try { j = JSON.parse(data); } catch { continue; }
      if (j.error) throw new Error(typeof j.error === 'string' ? j.error : (j.error.message || JSON.stringify(j.error)));
      const d = j.choices && j.choices[0] && j.choices[0].delta;
      if (!d) continue;
      if (d.content) { full += d.content; if (onDelta) onDelta(d.content); }
      else if ((d.reasoning_content || d.reasoning) && onThinking) onThinking();
    }
  }
  return full;
}
