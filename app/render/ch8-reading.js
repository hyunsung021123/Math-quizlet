// Reading order for chapter 8. An unlabeled line stays in the narrative.
// Named lines are groups of supporting material, open in the full reading mode.
// Blocks are never copied: notes, tutor links and figure state keep their original targets.
const plans = {
  planar: ['s3','두 가지 그림 비교|t1 f2','그림과 다각 호|s4'],
  'k5-k33': ['s8','두 그래프의 현 비교|x5 f6 f7','끝점이 엇갈리는 두 현의 증명|view-p9-s2 p9'],
  faces: ['s15','면과 곡선의 정의|s12 f11','반직선으로 안팎을 판별하는 법|t13 f14 s17 p18 p16'],
  dual: ['s21 s22','쌍대 그래프 그리기|s20 f19 x24','면 둘레의 합이 2m인 이유|p23'],
  'cycle-bond': ['s27','절단과 본드 비교|s25 bond-test bond-minimal bond-pair','사이클과 본드의 대응 증명|bond-reverse f26 p28','쌍대에서의 계산과 축약|s29 f30 s31'],
  euler: ['s33','축약과 오일러 공식의 증명|s35 f36 f32 view-p34-s2 p34','연결 성분이 여럿일 때|s37 p38'],
  'edge-bound': ['s40','면의 둘레로 상한 구하기|f39 p41','모서리 수 비교표|tb1'],
  outerplanar: ['s44 s45','두 그래프를 바깥에 그릴 수 없는 이유|f43 p46','면의 경계가 사이클이 되는 조건|s49 f50 s47 p48'],
  minors: ['세분과 마이너의 정의|s52 f51 s54','마이너만 있고 세분은 없는 예|f53 s55'],
  kuratowski: ['s62 s63','두 판정법의 관계와 증명|s61 t56 s57 view-p58-s1 p58 x59 p64','Petersen 그래프에 적용하기|f60'],
  'kuratowski-proof': [
    'x65 minimal-choice',
    'route-lobes one-pin',
    '로브를 한 점에서 붙이는 증명|view-p71-s2 s68 p69 s70 p71',
    'route-pins same-face smaller-h',
    '두 점을 같은 면에 놓는 방법|s66 f67 test-edge view-p73-s1 s72 p73',
    '임시 모서리를 실제 길로 바꾸는 증명|view-p75-s3 s74 p75',
    'q-fake-edge',
    'route-shrink which-edge convex-why',
    '축약과 금지된 세분의 관계|s76 restore-preview view-p77-s3',
    'route-split finish-k',
    '경계에서 이웃의 순서 확인하기|view-p77-s6 view-p77-s7',
    '3-연결 보조정리와 정리의 증명|p77 s78 p79',
    'q-alternating'
  ],
  triangulate: ['s91 s93','모서리를 더 그을 수 있는 이유|f90 view-p92-s6 p92','삼각분할과 3-연결성의 증명|p94'],
  tutte: ['s96','이웃의 가중평균과 볼록 매장|f95 s99 f98','증명에 관한 주석|s97'],
  fary: ['s101','삼각분할을 이용한 증명|f100 p102'],
  'tree-decomp': ['나무 분해의 조건과 너비|s104 f103','나무와 완전그래프의 예|s105 f106 f107'],
  'tw-dp': ['table-meaning','가방을 바꿀 때 표를 갱신하는 법|f108 s109','최대 독립집합의 계산과 증명|s110 view-p111-s3 p111'],
  'tw-example': ['오각형의 가방과 계산표|f112 tb-dp s113','평면그래프의 나무너비|s114 f115'],
  'six-colors': ['점을 하나씩 지우는 증명|f80 s81','임계 그래프의 정의|s82'],
  'five-colors': ['s85','Kempe 사슬과 색 교환|s84 f83','두 사슬을 이용한 증명|view-p86-s3 p86'],
  'kempe-flaw': ['s89','두 번째 교환이 실패하는 예|f87 think-kempe-flaw s88'],
  'five-choosable': ['s119','삼각분할과 목록 색칠의 조건|s117 s118 f116','현이 있을 때와 없을 때의 증명|view-p120-s2 view-p120-s6 p120'],
  tait: ['s122','모서리 색에서 면 색을 복원하는 증명|f121 view-p123-s4 p123','해밀턴 사이클이 있는 경우|s124 f125'],
  discharging: ['방전법과 환원 가능한 배치|f126 s128','5색 정리와 네 색 정리의 증명 비교|s127 s129'],
  'vizing-lemma': ['s131','부채를 이용해 이웃의 수를 세는 증명|f130 p132'],
  'vizing-planar': ['s134','차수별 전하 이동과 계산표|charge-rules f133 tb-d7 tb-d8','인접 보조정리를 이용한 증명|view-p135-s2 p135 s136'],
  hadwiger: ['s138','강의 노트의 반례와 선형 상한|s139 f137 s140 s141'],
  crossing: ['교차수의 정의와 예|s143 f142','완전그래프와 완전이분그래프의 공식|s144'],
  girth: ['s148','10-면을 지웠다가 다시 칠하는 증명|f145 view-p149-s4 p149','삼각형이 없을 때와 목록 색칠|s146 s147'],
  'girth-discharging': ['전하가 이동하는 두 규칙|f150 view-p151-s6','모든 경우의 계산과 증명|view-p151-s12 p151']
};

export function readingPlan(page) {
  if (!page.id?.startsWith('p-ch8-')) return null;
  const plan = plans[page.id.slice(6)];
  if (!Array.isArray(plan)) return null;
  const remaining = new Map(page.blocks.map(b=>[b.id,b]));
  const groups = plan.map(line=>{
    const [ids,title] = line.split('|').reverse();
    const blocks = ids.split(' ').map(id=>{
      const b = remaining.get(id);
      remaining.delete(id);
      return b;
    });
    return {title,blocks};
  });
  // If the material changes independently, still show the complete original page.
  if (groups.some(g=>g.blocks.includes(undefined))) return null;
  if (remaining.size) groups.push({blocks:[...remaining.values()]});
  return groups;
}
