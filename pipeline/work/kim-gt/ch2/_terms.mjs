import fs from 'node:fs';
const f = new URL('./unit.json', import.meta.url);
let s = fs.readFileSync(f, 'utf8');
// protect words that merely contain 변
const keep = ['주변', '매개변수', '우변', '좌변', '불변량'];
keep.forEach((w, i) => { s = s.split(w).join(`\u0000K${i}\u0000`); });
s = s.split('비변').join('모서리가 아닌 쌍');
s = s.split('무변 그래프').join('모서리 없는 그래프');
s = s.split('평행변').join('평행 변');
s = s.split('변-끝').join('모서리 끝');
s = s.replace(/변(이다|이든|인지|이|은|을|으로|별로|마다|에|도|들|의|\(|-| |\*|')?/g, (m, p) => {
  const map = { '이다': '모서리이다', '이든': '모서리든', '인지': '모서리인지', '이': '모서리가', '은': '모서리는', '을': '모서리를', '으로': '모서리로' };
  if (p && map[p]) return map[p];
  return '모서리' + (p || '');
});
keep.forEach((w, i) => { s = s.split(`\u0000K${i}\u0000`).join(w); });
// digraph / oriented graph: digraph = 방향그래프, oriented graph = 유향 그래프
s = s.split('유향 그래프').join('\u0000DG\u0000');
s = s.split('방향 그래프').join('\u0000OG\u0000');
s = s.split('\u0000DG\u0000').join('방향그래프');
s = s.split('\u0000OG\u0000').join('유향 그래프');
s = s.split('클릭').join('클리크');
s = s.split('독립집합').join('독립 집합');
fs.writeFileSync(f, s);
