// shared/md.js — the narrative-string dialect of mq@2 content (see docs/v2/content-format.md §8).
//
// Pure module (no DOM, no globals) so the viewer and the Node validator parse exactly the same way.
// Rendering never emits raw HTML from the source string: everything outside math/refs is escaped first,
// so AI-written content and tutor answers cannot inject markup.
//
//   renderMd(src, hooks)      -> HTML for block content (paragraphs, lists)
//   renderInline(src, hooks)  -> HTML for one-line strings (titles, labels)
//   scanMd(src)               -> { math:[{tex,display}], refs:[{source,id,label}], errors:[msg] }
//   toPlain(src, hooks)       -> plain text with LaTeX kept as $...$ (for tutor context / search)
//
// hooks: { math(tex, display) -> html, ref({source,id,label}) -> html }
// Missing hooks fall back to escaped source text, so the output is always safe.

const REF_RE = /\[\[(?:([a-z0-9][a-z0-9-]*):)?([a-z][a-z0-9._-]*)(?:\|([^\]\n]*))?\]\]/g;
const PH = '\u0000';

export function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Split src into text / math / ref tokens. Math wins over refs: `[[...]]` inside $...$ is math.
// `\$` is a literal dollar sign outside math.
export function tokenize(src) {
  const s = String(src == null ? '' : src);
  const out = [];
  const errors = [];
  let buf = '';
  let i = 0;
  const flush = () => { if (buf) { out.push({ t: 'text', v: buf }); buf = ''; } };
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '$') { buf += '$'; i += 2; continue; }
    if (c === '$') {
      const display = s[i + 1] === '$';
      const open = display ? 2 : 1;
      // Same rule as KaTeX auto-render's findEndOfMath: the closing delimiter only counts at brace
      // depth 0, so `$x=\text{$A$쪽}$` is one formula.
      let j = i + open;
      let found = -1;
      let depth = 0;
      while (j < s.length) {
        const cj = s[j];
        if (depth <= 0 && cj === '$' && (!display || s[j + 1] === '$')) { found = j; break; }
        if (cj === '\\') j++;
        else if (cj === '{') depth++;
        else if (cj === '}') depth--;
        j++;
      }
      if (found < 0) {
        errors.push(`닫히지 않은 수식 구분자 ${display ? '$$' : '$'} (위치 ${i})`);
        buf += s.slice(i);
        break;
      }
      const tex = s.slice(i + open, found);
      if (!display && tex.trim() === '') { buf += '$$'; i = found + 1; continue; }
      flush();
      out.push({ t: 'math', tex, display });
      i = found + open;
      continue;
    }
    if (c === '[' && s[i + 1] === '[') {
      REF_RE.lastIndex = i;
      const m = REF_RE.exec(s);
      if (m && m.index === i) {
        flush();
        out.push({ t: 'ref', source: m[1] || null, id: m[2], label: m[3] != null ? m[3] : null });
        i += m[0].length;
        continue;
      }
    }
    buf += c;
    i++;
  }
  flush();
  return { tokens: out, errors };
}

export function scanMd(src) {
  const { tokens, errors } = tokenize(src);
  const math = [], refs = [];
  for (const tk of tokens) {
    if (tk.t === 'math') math.push({ tex: tk.tex, display: tk.display });
    else if (tk.t === 'ref') refs.push({ source: tk.source, id: tk.id, label: tk.label });
  }
  return { math, refs, errors };
}

function defaultMath(tex, display) {
  return `<code class="math-src">${escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)}</code>`;
}
function defaultRef(r) {
  return `<span class="ref">${escapeHtml(r.label || r.id)}</span>`;
}

// Replace math/refs with placeholders, escape the rest, then the caller runs block/inline
// formatting on the escaped text and finally the placeholders are swapped for rendered HTML.
function protect(src, hooks) {
  const { tokens } = tokenize(src);
  const slots = [];
  let text = '';
  for (const tk of tokens) {
    if (tk.t === 'text') { text += escapeHtml(tk.v); continue; }
    const html = tk.t === 'math'
      ? (hooks && hooks.math ? hooks.math(tk.tex, tk.display) : defaultMath(tk.tex, tk.display))
      : (hooks && hooks.ref ? hooks.ref(tk) : defaultRef(tk));
    slots.push({ html, display: tk.t === 'math' && tk.display });
    text += PH + (slots.length - 1) + PH;
  }
  return { text, slots };
}

function restore(text, slots) {
  return text.replace(/\u0000(\d+)\u0000/g, (_, n) => slots[+n].html);
}

function inlineFormat(t) {
  return t
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>');
}

const UL_RE = /^\s*[-•]\s+/;
const OL_RE = /^\s*(\d+)[.)]\s+/;

export function renderMd(src, hooks) {
  const { text, slots } = protect(src, hooks);
  const paras = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/);
  const html = [];
  for (const para of paras) {
    if (!para.trim()) continue;
    const lines = para.split('\n');
    let i = 0;
    let textLines = [];
    const flushText = () => {
      if (!textLines.length) return;
      const body = textLines.map(inlineFormat).join('<br>');
      // a paragraph that is exactly one display-math slot renders as a block, not inside <p>
      const only = /^\u0000(\d+)\u0000$/.exec(textLines.join('').trim());
      if (only && slots[+only[1]].display) html.push(`<div class="md-display">${body}</div>`);
      else html.push(`<p>${body}</p>`);
      textLines = [];
    };
    while (i < lines.length) {
      const line = lines[i];
      const ul = UL_RE.test(line), ol = OL_RE.exec(line);
      if (ul || ol) {
        flushText();
        const tag = ul ? 'ul' : 'ol';
        const start = ol ? +ol[1] : 1;
        const items = [];
        while (i < lines.length) {
          const l = lines[i];
          if (tag === 'ul' && UL_RE.test(l)) items.push(l.replace(UL_RE, ''));
          else if (tag === 'ol' && OL_RE.test(l)) items.push(l.replace(OL_RE, ''));
          else if (items.length && /^\s{2,}\S/.test(l)) items[items.length - 1] += '<br>' + l.trim();
          else break;
          i++;
        }
        const startAttr = tag === 'ol' && start !== 1 ? ` start="${start}"` : '';
        html.push(`<${tag}${startAttr}>` + items.map(x => `<li>${inlineFormat(x)}</li>`).join('') + `</${tag}>`);
        continue;
      }
      textLines.push(line);
      i++;
    }
    flushText();
  }
  return restore(html.join(''), slots);
}

export function renderInline(src, hooks) {
  const { text, slots } = protect(src, hooks);
  return restore(inlineFormat(text.replace(/\r?\n+/g, ' ')), slots);
}

export function toPlain(src, hooks) {
  const { tokens } = tokenize(src);
  return tokens.map(tk => {
    if (tk.t === 'text') return tk.v;
    if (tk.t === 'math') return tk.display ? `$$${tk.tex}$$` : `$${tk.tex}$`;
    if (hooks && hooks.refLabel) return hooks.refLabel(tk);
    return tk.label || tk.id;
  }).join('').replace(/\*\*([^*]+)\*\*/g, '$1');
}
