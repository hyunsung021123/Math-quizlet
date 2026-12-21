// Companion material for the single lesson, preserving the original block IDs.
const plans = {
  planar: ['두 가지 그림과 planarity의 정의|s3 t1 f2','그림과 polygonal arc|s4'],
  'k5-k33': ['두 그래프의 현 비교|s8 x5 f6 f7','끝점이 엇갈리는 두 현의 증명|view-p9-s2 p9'],
  faces: ['면과 곡선의 정의|s15 s12 f11','반직선으로 안팎을 판별하는 법|t13 f14 s17 p18 p16'],
  dual: ['dual graph 그리기|s20 f19 x24 s21 s22','면 둘레의 합이 2m인 이유|p23'],
  'cycle-bond': ['절단과 bond 비교|s27 s25 bond-test bond-minimal bond-pair','cycle과 bond의 대응 증명|bond-reverse f26 p28','dual에서의 계산과 축약|s29 f30 s31'],
  euler: ['축약과 Euler’s formula의 증명|s33 s35 f36 f32 view-p34-s2 p34','connected component가 여럿일 때|s37 p38', '면의 둘레로 상한 구하기|s40 f39 p41','edge 수 비교표|tb1'],
  outerplanar: ['두 그래프를 바깥에 그릴 수 없는 이유|s44 s45 f43 p46','면의 경계가 cycle이 되는 조건|s49 f50 s47 p48'],
  minors: ['subdivision과 minor의 정의|s52 f51 s54','minor만 있고 subdivision은 없는 예|f53 s55'],
  kuratowski: ['두 판정법의 관계와 증명|s62 s63 s61 t56 s57 view-p58-s1 p58 x59 p64','Petersen 그래프에 적용하기|f60'],
  'kuratowski-proof': [
    '최소 반례와 cut vertex|x65 minimal-choice route-lobes one-pin view-p71-s2 s68 p69 s70 p71',
    'separating pair와 임시 edge|route-pins same-face smaller-h s66 f67 test-edge view-p73-s1 s72 p73 view-p75-s3 s74 p75',
    'q-fake-edge'
  ],
  'kuratowski-restore': [
    '축약과 귀납법|route-shrink which-edge convex-why s76 restore-preview view-p77-s3',
    '이웃의 순서와 복원|route-split finish-k view-p77-s6 view-p77-s7 p77 s78 p79',
    'q-alternating'
  ],
  triangulate: ['edge를 더 그을 수 있는 이유|s91 s93 f90 view-p92-s6 p92','triangulation과 3-connectivity의 증명|p94', '이웃의 가중평균과 convex embedding|s96 f95 s99 f98','증명에 관한 주석|s97', 'triangulation을 이용한 증명|s101 f100 p102'],
  'tree-decomp': ['tree decomposition의 조건과 너비|s104 f103','트리와 complete graph의 예|s105 f106 f107'],
  'tw-dp': ['bag을 바꿀 때 표를 갱신하는 법|table-meaning f108 s109','maximum independent set의 계산과 증명|s110 view-p111-s3 p111', '오각형의 bag과 계산표|f112 tb-dp s113','plane graph의 treewidth|s114 f115'],
  'six-colors': ['점을 하나씩 지우는 증명|f80 s81','임계 그래프의 정의|s82', 'Kempe chain과 색 교환|s85 s84 f83','두 사슬을 이용한 증명|view-p86-s3 p86'],
  'kempe-flaw': ['두 번째 교환이 실패하는 예|s89 f87 think-kempe-flaw s88'],
  'five-choosable': ['triangulation과 list coloring의 조건|s119 s117 s118 f116','현이 있을 때와 없을 때의 증명|view-p120-s2 view-p120-s6 p120'],
  tait: ['edge 색에서 면 색을 복원하는 증명|s122 f121 view-p123-s4 p123','Hamiltonian cycle이 있는 경우|s124 f125'],
  discharging: ['discharging과 환원 가능한 배치|f126 s128','five color theorem과 four color theorem의 증명 비교|s127 s129'],
  'vizing-lemma': ['fan을 이용해 이웃의 수를 세는 증명|s131 f130 p132'],
  'vizing-planar': ['degree별 전하 이동과 계산표|s134 charge-rules f133 tb-d7 tb-d8','adjacency lemma를 이용한 증명|view-p135-s2 p135 s136'],
  hadwiger: ['강의 노트의 반례와 선형 상한|s138 s139 f137 s140 s141'],
  crossing: ['crossing number의 정의와 예|s143 f142','complete graph와 complete bipartite graph의 공식|s144'],
  girth: ['10-면을 지웠다가 다시 칠하는 증명|s148 f145 view-p149-s4 p149','삼각형이 없을 때와 list coloring|s146 s147', '전하가 이동하는 두 규칙|f150 view-p151-s6','모든 경우의 계산과 증명|view-p151-s12 p151']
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
    const caption=title || (blocks[0]?.type==='question' ? null : '강의 노트의 정의와 명제');
    return {title:caption,blocks};
  });
  // If the material changes independently, still show the complete original page.
  if (groups.some(g=>g.blocks.includes(undefined))) return null;
  if (remaining.size) groups.push({blocks:[...remaining.values()]});
  return groups;
}
