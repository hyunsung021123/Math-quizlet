// Chapter 8 reading path. The original page, block and entity IDs also identify saved notes.
const R = String.raw;

// One observation to start from, then a question the reader can investigate independently.
const titles = {
  'planar': R`planarity는 그림 하나로 판단할 수 있을까?`,
  'k5-k33': R`$K_5$와 $K_{3,3}$에서 교차를 피할 수 없는 이유`,
  'faces': R`어디까지가 같은 면일까?`,
  'dual': R`면을 vertex로 바꾸면`,
  'cycle-bond': R`어떤 edge cut이 bond일까?`,
  'euler': R`Euler’s formula에서 $2$가 나오는 이유`,
  'edge-bound': R`plane graph의 edge 수`,
  'outerplanar': R`모든 점을 바깥 면에 놓을 수 있을까?`,
  'minors': R`subdivision과 minor`,
  'kuratowski': R`Kuratowski와 Wagner의 planarity 판정법`,
  'triangulate': R`triangulation을 만드는 이유`,
  'tutte': R`Tutte의 용수철 그림`,
  'fary': R`휘어진 edge를 선분으로 그리려면`,
  'tree-decomp': R`Tree decomposition에서 bag이 겹치는 이유`,
  'tw-dp': R`tree decomposition과 maximum independent set`,
  'tw-example': R`오각형에서 independent set을 세는 법`,
  'six-colors': R`여섯 색이면 충분한 이유`,
  'five-colors': R`다섯 색으로 칠하는 방법`,
  'kempe-flaw': R`Kempe의 네 색 증명은 어디서 틀렸을까?`,
  'five-choosable': R`list coloring에서 두 점을 먼저 칠하는 이유`,
  'tait': R`면의 네 색과 edge의 세 색`,
  'discharging': R`discharging으로 무엇을 증명할까?`,
  'vizing-lemma': R`Vizing의 adjacency lemma`,
  'vizing-planar': R`maximum degree가 8 이상일 때의 edge coloring`,
  'hadwiger': R`색의 수와 complete graph minor`,
  'crossing': R`교차 횟수의 최솟값`,
  'girth': R`길이 4부터 9까지의 cycle이 없는 그래프`,
  'girth-discharging': R`10-면에서 전하가 모자라는 경우`,
};

const readings = R`
planar
$K_4$의 대각선을 바깥으로 돌려도 두 끝점은 그대로다. **연결 관계만 같으면 같은 그래프**이므로, 교차 없는 그림 하나면 planarity를 보이기에 충분하다.
네 vertex를 원 위에 고정하고 선분으로만 이으면 $K_4$의 두 대각선이 만난다. 어느 조건을 풀면 이 교차가 사라질까?
vertex의 위치와 edge의 모양을 따로 생각해 보자.
한 점을 나머지 세 점이 만드는 삼각형 안으로 옮기면 선분만으로 그릴 수 있다. 네 점을 그대로 두어도 대각선 하나를 원 바깥으로 휘어 그리면 된다. 두 그림 모두 vertex 사이의 연결 관계가 같다.

k5-k33
끝점이 번갈아 놓인 두 현은 cycle의 같은 쪽에 그릴 수 없다. $K_{3,3}$에서는 세 현이 서로 엇갈리고, $K_5$에서는 다섯 현을 안팎에 두 개씩만 넣을 수 있다.
Hamiltonian cycle의 현들을 vertex로 삼고, 끝점이 엇갈리는 두 현을 이었다. 이렇게 만든 그래프가 bipartite graph이면 원래 그래프를 평면에 그릴 수 있을까?
두 색을 원 안과 원 밖에 대응시켜 보자.
그릴 수 있다. 같은 색의 현들끼리는 끝점이 엇갈리지 않으므로 한 원판 안에 교차 없이 그릴 수 있다. 두 색에 원판을 하나씩 쓰고 경계를 맞붙이면 구면 그림이 된다. 면 안의 한 점에서 평면으로 펼치면 된다.

faces
그림을 건드리지 않고 두 점 사이를 오갈 수 있으면 같은 면이다. 막다른 선은 끝을 돌아갈 수 있지만 닫힌 곡선은 그렇지 않다.
삼각형의 한 vertex에서 안쪽으로 짧은 edge 하나를 뻗어 새 vertex를 달았다. 안쪽 면이 둘로 나뉠까?
새 edge의 끝을 돌아갈 수 있을까?
새 끝점을 돌아 반대편으로 갈 수 있다. 따라서 안쪽은 여전히 한 면이다. 다만 그 면의 경계를 따라가면 새 edge를 타고 들어갔다가 되돌아오므로 둘레는 2만큼 늘어난다.

dual
한 edge를 사이에 둔 두 면은 dual에서 서로 이웃한다. 양쪽이 같은 면이라면 그 edge는 loop가 되어 degree에 2를 보탠다.
삼각형만 그렸는데 dual에 parallel edge가 생긴다. 왜 그럴까?
세 edge 중 어느 것을 건너든 출발하는 면과 도착하는 면을 짚어 보자.
면은 안과 밖 둘뿐이다. 세 edge 모두 두 면 사이에 있으므로 dual에서는 같은 두 vertex를 잇는 edge가 세 개 생긴다.

cycle-bond
connected graph에서 절단의 양쪽이 각각 연결되어 있으면 **bond**다. 어느 한쪽이 갈라져 있다면 edge 하나를 되살려도 적어도 한 조각이 떨어져 남는다.
connected graph에서 절단의 한쪽이 두 덩어리로 갈라지고 반대쪽은 연결돼 있다. dual에서 두 cycle이 vertex를 공유할 수도 있을까?
그림에서 $b$와 $d$를 각각 분리하는 절단을 찾아보자. 두 절단에 공통으로 접하는 면은 어디일까?
그렇다. $b$와 $d$를 각각 떼어 내는 두 bond는 edge를 공유하지 않는다. dual에서는 각각 parallel edge 두 개로 된 cycle이 되고, 둘 다 바깥 면에 해당하는 $F_0^*$를 지난다.

euler
loop가 아닌 edge를 줄이면 점과 선이 하나씩 사라지고 면은 그대로다. 끝까지 줄여 남은 loop가 $m$개라면 면은 바깥까지 $m+1$개다. 따라서 $1-m+(m+1)=2$다.
edge를 축약하는 대신 지워도 $n-m+f$가 항상 그대로일까?
삼각형의 한 변을 지울 때와 트리에서 edge 하나를 지울 때를 비교하자.
삼각형에서는 안팎 두 면이 합쳐져 $m,f$가 함께 1씩 줄어든다. 트리에서는 면의 수가 그대로이고 $m$만 1 줄어 값이 1 커진다. 이때 connected component도 하나 늘어난다.

edge-bound
각 면의 둘레가 적어도 3이면 $3f\le 2m$이다. Euler’s formula에서 $f$를 없애면 그림을 그리기 전에도 edge가 너무 많은지 알 수 있다.
$K_{3,3}$에 $m\le 3n-6$을 적용하면 왜 모순이 나오지 않을까? 어느 단계에서 더 정확하게 셀 수 있을까?
bipartite graph에서 삼각형이 가능한지 생각해 보자.
$n=6,m=9$라서 $9\le12$는 성립한다. 하지만 $K_{3,3}$에는 삼각형도 다리도 없다. 평면에 그릴 수 있다면 모든 face length가 4 이상이므로 $4f\le2m$이다. Euler’s formula에 넣으면 $m\le2n-4=8$이 되어 모순이다.

outerplanar
2-connected graph에서 바깥 면의 경계는 cycle이다. 모든 vertex를 그 위에 놓으려면 $K_{2,3}$에는 없는 Hamiltonian cycle이 필요하다. $K_4$에는 그런 cycle이 있지만 두 대각선이 안에서 만난다.
바깥평면 그림이 있다면 새 vertex 하나를 모든 기존 vertex에 연결해도 평면에 그릴 수 있을까?
바깥 면을 구면 위에서 바라보자.
그렇다. 연결된 그림에서는 바깥 면 안에 새 점을 놓고 경계에 나타나는 각 vertex까지 fan처럼 선을 뻗으면 된다. 경계에서 같은 점을 여러 번 만나면 한 번만 택한다. 성분이 여러 개면 먼저 바깥 면에서 성분들을 다리로 이어 같은 방법을 쓴 뒤 그 다리들을 지운다.

minors
subdivision에서는 한 edge를 길로 늘여도 갈림점은 그대로다. minor를 만들 때는 서로 이웃한 두 갈림점도 하나로 합칠 수 있다.
maximum degree가 3인 그래프에서 edge 하나를 축약하면 degree가 4인 vertex가 생길 수 있을까?
서로 이웃한 degree 3의 두 점이 다른 이웃을 공유하지 않는 경우를 그려 보자.
두 점을 잇던 edge가 사라지고 각각의 다른 이웃 두 개씩이 한 점에 모인다. degree가 4가 된다. subdivision에서 길 중간의 degree 2인 점만 없애는 방법으로는 이처럼 새 갈림길을 만들 수 없다.

kuratowski
$K_{3,3}$의 아홉 edge마다 점 하나를 넣으면 $n=15$, $m=18$이다. edge 수는 상한을 넘지 않는다. 그래도 아홉 길을 따라가면 여전히 $K_{3,3}$이 보인다.
두 길이 중간 vertex 하나를 공유한다면, 각 길을 edge 하나로 보고 subdivision을 찾았다고 해도 될까?
edge에 새 vertex를 끼워 넣을 때 다른 edge의 중간점과 합칠 수 있는가?
그렇게 판정할 수 없다. 원래 서로 다른 edge를 대신하는 길들은 내부 vertex를 공유할 수 없다. branch vertex도 다른 길의 내부에 들어가면 안 된다. 그림에서 길의 끝점뿐 아니라 그 내부를 확인해야 한다.

triangulate
Tutte 정리를 쓰려면 3-connected graph가 필요하다. vertex가 넷 이상이면 원래 점들 사이에 edge를 추가해 그 조건을 만족시킬 수 있다.
사각형 면의 두 대각선이 모두 이미 그 면의 바깥에 있을 수 있을까?
사각형의 바깥쪽도 구면에서 보면 하나의 원판이다.
두 대각선의 끝점은 경계에서 번갈아 나온다. 같은 쪽에 둘 다 그리면 교차해야 한다. 따라서 적어도 하나는 아직 없고, 그 edge를 면 안에 추가할 수 있다.

tutte
모든 점을 한곳에 모아도 각 점의 위치는 이웃들의 평균과 같다. 그래서 바깥 경계를 볼록다각형으로 고정한 뒤 안쪽 점들의 위치만 구한다.
바깥 vertex의 가로 좌표가 모두 0과 1 사이다. 안쪽에서 가로 좌표가 1보다 큰 점이 생길 수 있을까?
가로 좌표가 가장 큰 점에서 이웃들의 가중 평균을 생각해 보자.
최댓값을 가진 안쪽 점이 이웃들의 양의 가중 평균이라면 이웃 모두가 같은 최댓값을 가져야 한다. 이 성질을 바깥까지 이어 가면 바깥에도 1보다 큰 값이 있어야 하므로 모순이다.

fary
edge 하나를 곧게 펴면 옆의 선을 건드릴 수 있다. triangulation에 Tutte 정리를 적용하면 모든 점의 위치가 한꺼번에 정해진다. 추가한 선만 지우면 원래 그래프가 남는다.
triangulation을 만들 때 추가한 edge를 마지막에 모두 지워도 곧은 edge로 된 평면 그림이 남는 이유는 무엇일까?
edge를 지울 때 남은 점의 위치를 바꿀 필요가 있을까?
추가한 edge만 지우면 원래의 모든 edge는 같은 선분으로 남는다. 새 교차도 생기지 않는다. 원래 그래프가 3-connected가 아니어도 이 방법을 쓸 수 있다.

tree-decomp
오각형에서 서로 이웃하지 않는 점을 최대한 많이 고른다. 그래프를 나누어 계산할 때 한쪽에서 1을 고르면 다른 쪽에서는 5를 고를 수 없다는 사실을 어떻게 알릴지가 문제다.
한 vertex $v$가 왼쪽과 오른쪽 bag에는 있지만 그 사이 bag에는 없다. 이 상태로 양쪽에서 independent set을 따로 구하면 무엇이 잘못될까?
중간 bag에 적힌 정보만으로 양쪽이 $v$를 골랐는지 알 수 있을까?
오각형에서 첫 bag은 1과 3을 고르고, 마지막 bag은 1을 고르지 않은 채 5를 고를 수 있다. 중간 bag에 1이 없으면 이웃한 bag끼리 선택을 비교해도 모순을 찾지 못한다. 이때 세 선택을 합치면 서로 이웃한 1과 5가 모두 들어간다.

tw-dp
bag에서 빠진 점은 앞으로 들어올 점과 이웃할 수 없다. 현재 bag에서 고른 점들이 같다면 앞으로 가능한 선택도 같으니, 지금까지 더 많이 고른 경우만 남긴다.
두 자식의 최댓값을 더할 때 왜 bag 전체의 크기가 아니라 $|S|$를 뺄까?
왼쪽과 오른쪽에서 실제로 두 번 센 vertex를 표시해 보자.
두 부분에 공통으로 남는 곳은 결합 bag이다. 그중 independent set에 넣은 점만 두 표의 값에 들어 있다. 양쪽에서 똑같이 선택한 점들의 집합이 $S$이므로 $|S|$만 한 번 뺀다.

tw-example
점 2의 이웃인 1과 3을 확인하면 2를 bag에서 빼도 된다. 2를 골랐는지는 잊어도 **골라 둔 점의 수**는 표에 남는다.
오각형을 $1,2,3,4,5$ 순서로 읽을 때 1을 골랐다는 사실을 너무 일찍 잊으면 어떤 오답이 생길까?
오각형에서 변 $51$을 가리면 길이 된다.
길에서는 $1,3,5$를 모두 고를 수 있지만 오각형에서는 1과 5가 이웃한다. 마지막 변을 확인할 때까지 1의 선택 여부를 bag에 남겨야 한다. 두 점은 실제로 고를 수 있으므로 최댓값은 2다.

six-colors
vertex가 셋 이상인 simple plane graph에서는 $2m/n<6$이다. degree가 5 이하인 점을 마지막에 칠하면, 이웃들이 모두 다른 색을 써도 한 색이 남는다.
첫 점을 지운 뒤에도 이웃이 다섯 이하인 점을 계속 찾을 수 있는 이유는 무엇일까?
vertex를 지우는 동안 어떤 성질이 보존되는지 생각해 보자.
남은 그래프도 단순하고 planar다. 점이 셋 이상이면 edge 수의 상한으로 average degree가 6 미만임을 다시 알 수 있다. 두 점 이하라면 어느 점을 골라도 된다. 지운 순서를 뒤집어 칠하면 각 단계에서 이미 칠한 이웃은 다섯 이하이다.

five-colors
다섯 이웃이 모두 다른 색을 쓸 때가 문제다. 색 1과 3만으로 두 이웃을 잇는 길은 가운데 점과 함께 cycle을 이뤄 2와 4를 갈라놓는다. 그러면 한쪽에서만 2와 4를 바꿀 수 있다.
색 1과 3을 쓰는 모든 점에서 한꺼번에 두 색을 맞바꾸면 왜 빈 색이 생기지 않을까?
$v$의 다섯 이웃 중 1과 3을 쓰는 두 점에만 주목하자.
두 이웃이 색을 서로 바꿀 뿐 1과 3은 모두 남는다. 그래서 두 점이 서로 다른 1–3 사슬에 있을 때 한쪽 사슬에서만 바꾼다. 바깥에 같은 두 색을 쓰는 이웃이 더 있었다면 그 점도 원래 같은 사슬에 속했을 것이다.

kempe-flaw
두 번째로 색을 바꿀 범위는 **첫 교환을 마친 그림**에서 찾아야 한다. 처음 정한 범위대로 바꾸면 사슬 중간에서 같은 색 두 점이 맞닿을 수 있다.
첫 교환을 마친 뒤 $v_5$가 속한 2–3 사슬을 다시 찾으면 왜 $a$에서 멈출 수 없을까?
edge $ab$의 두 끝점이 지금 무슨 색인지 확인하자.
첫 교환으로 $b$가 색 2를 얻었다. 색 3인 $a$에서 $b$로 갈 수 있으므로 둘은 같은 2–3 사슬에 속한다. 이전에 표시한 두 점만 바꾸면 $a$와 $b$가 모두 색 2가 된다.

five-choosable
목록에 없는 색으로는 바꿀 수 없다. 현을 따라 나누어 한쪽부터 칠하면 다른 쪽에서는 두 끝점의 색이 이미 정해진다. 이 경우에도 색칠을 마칠 수 있어야 귀납법이 통한다.
안쪽 이웃의 목록에서 두 색을 빼기로 했다. 왜 바깥쪽에는 세 색만 있어도 된다는 더 강한 명제가 필요할까?
바깥 점을 지우면 그 점과 맞닿아 있던 안쪽 이웃의 위치가 어떻게 바뀔까?
그 이웃들은 새 바깥 경계에 드러난다. 다섯 색에서 두 색을 빼면 세 색만 남을 수 있다. 바깥 경계의 세 색을 허용해 두면 작아진 그래프에도 귀납 가정을 쓸 수 있다.

tait
면의 색을 두 자리 이진수로 쓰면 이웃한 두 면은 첫째 자리, 둘째 자리, 또는 두 자리 모두에서 다르다. 이 세 가지 차이를 edge의 색으로 쓴다.
한 점을 둘러싼 세 면의 색이 $00,01,11$이다. 세 면에 모두 $10$을 자리별로 더하고 2로 나눈 나머지를 취하면 edge 색이 바뀔까?
edge 하나를 골라 양쪽 면의 색을 더할 때 $10$이 몇 번 들어가는지 보자.
달라지지 않는다. 양쪽에서 더한 $10$이 두 번 들어가 $00$이 되기 때문이다. 그래서 edge 색을 알아도 기준이 되는 한 면의 색은 따로 정해야 한다.

discharging
지웠다가 다시 칠할 수 있는 배치는 가장 작은 반례에 나타나지 않는다. 그런 배치를 전부 피할 수 없다는 걸 보이면 반례도 사라진다.
다른 vertex에서 전하를 가져와 음수인 곳을 모두 채웠다. 이것만으로 모순을 얻었다고 말할 수 있을까?
전하를 보낸 뒤에 그 vertex에 남은 전하를 계산해 보자.
보낸 쪽이 새로 음수가 되면 총합이 음수여도 이상하지 않다. 받을 곳이 충분히 받는다는 사실과 줄 곳이 감당할 수 있다는 사실을 모두 보여야 한다.

vizing-lemma
다음 증명에서는 degree가 작은 이웃에게 전하를 줘야 한다. 이웃 하나의 degree가 작을수록 다른 이웃 중 여럿은 maximum degree여야 하므로, 전하를 줄 곳이 줄어든다.
$xy_1$을 지웠을 때 $y_1$의 degree가 작을수록 $x$ 주변에 maximum degree의 이웃이 더 많이 필요하다. 부등식의 $+1$은 어디서 나올까?
$y_1$에서 이미 칠한 edge 수를 원래 degree와 비교하자.
지운 edge 때문에 $y_1$에서 칠해진 edge는 $d(y_1)-1$개다. 따라서 남는 색은 $D-d(y_1)+1$개다. fan 논증은 이 수만큼 $x$의 다른 이웃이 maximum degree에 이르러야 함을 보인다.

vizing-planar
edge 하나만 지워도 색칠할 수 있는 가장 작은 반례를 택한다. 그러면 어느 edge에나 adjacency lemma를 쓸 수 있어, 각 점이 내줄 전하의 양에 상한이 생긴다.
maximum degree가 8인 극소 반례에서 degree 3인 점 $u$와 이웃한 degree 7인 점 $v$를 생각하자. $v$가 degree 3인 다른 점에도 전하를 줘야 할까?
edge $vu$에 adjacency lemma를 적용해 $v$의 나머지 이웃 여섯을 세어 보자.
$u$ 이외에 degree가 8인 이웃이 적어도 $8-3+1=6$개다. 따라서 $v$는 $u$에만 1을 주며, 처음 전하 $7-6=1$로 충분하다.

hadwiger
오각형에는 삼각형이 없지만 두 edge를 줄이면 삼각형이 된다. 이처럼 chromatic number로부터 어떤 complete graph가 minor로 나타날지 알 수 있을까?
$C_5$에서 $K_3$ minor를 하나 찾으면 $h(C_5)=3$이라는 결론까지 바로 따라올까?
더 큰 complete graph가 생길 수 없다는 이유도 필요하다.
찾은 그림은 하한 $h(C_5)\ge3$을 준다. 길이나 cycle에서 edge를 지우거나 축약해도 maximum degree는 2를 넘지 않는다. 따라서 $K_4$ minor는 없고 상한도 3이다.

crossing
한 번만 교차하는 그림은 crossing number가 1 이하라는 증거다. 평면에 그릴 수 없다는 사실까지 알아야 0을 제외할 수 있다.
$K_6$에서 vertex를 하나씩 빼서 얻는 여섯 개의 $K_5$를 이용해 교차가 적어도 세 번 필요함을 보일 수 있을까?
교차가 최소인 일반 위치의 그림에서 한 교차는 서로 다른 네 끝점을 쓴다. 여섯 점 중 어느 점을 빼도 이 교차가 남을까?
여섯 개의 $K_5$에 각각 적어도 한 교차가 있다. 교차 하나는 그 네 끝점 밖의 두 점 중 하나를 뺄 때만 남아 두 번씩 세어진다. 따라서 전체 교차 수는 적어도 $6/2=3$이다.

girth
다음 증명에서 10-면이 삼각형 다섯 개에 전하를 보내면 1이 모자란다. 경계의 열 점이 모두 degree 3이면 돌려받을 수도 없다. 그래서 이 배치를 먼저 제외한다.
10-cycle에 현 하나를 그었다. 새로 생긴 두 cycle의 길이 중 하나가 반드시 4 이상 9 이하인 이유는 무엇일까?
현은 두 cycle에서 한 번씩 쓰인다. 두 길이의 합과 각각의 최솟값을 구하자.
두 길이의 합은 12이고 각각 3 이상이다. 따라서 긴 쪽은 6 이상 9 이하다. 이런 현이 없으므로 뒤에서 경계 vertex들을 다시 칠할 때 경계 안의 추가 edge를 걱정할 필요가 없다.

girth-discharging
전체 전하가 $-12$이므로 아무리 옮겨도 어딘가에는 음수가 남는다. 그런데 계산을 끝까지 따라가면 음수가 남을 수 있는 곳은 앞서 제외한 10-면뿐이다.
길이가 10인 면이 다섯 삼각형에 1씩 주고 vertex에서 아무것도 받지 못했다. 전하가 얼마나 남을까? 왜 이 경우를 따로 살폈을까?
처음 전하는 face length에서 6을 뺀 값이다. 앞 페이지에서 다룬 10-면의 경계 degree를 떠올려 보자.
$10-6-5=-1$이다. 이 경우가 실제로 남으면 총합이 음수라는 사실과 모순을 얻지 못한다. 증명은 전하가 부족해지는 경우를 좁혀, 경계의 모든 vertex가 degree 3인 10-면을 앞에서 배제한 이유를 보여 준다.
`.trim().split(/\r?\n\r?\n/).map(record => record.split(/\r?\n/));

const question = (id, prompt, hint, answer) => ({ type: 'question', kind: 'open', id, prompt, hint, answer });
const idea = (id, title, md) => ({ type: 'box', tone: 'idea', id, title, md });
const figure = (id, viz, explains) => ({ type: 'figure', id, viz, explains });

// Move selected visual arguments out of the collapsed proof, keeping its statement and steps intact.
function lift(block, key, explains) {
  const { viz } = block.figs[key];
  delete block.figs[key];
  if (!Object.keys(block.figs).length) delete block.figs;
  return figure('view-' + block.id + '-' + key, viz, explains);
}


function bond(page, q) {
  const [definition, original, theorem, proof, ...extra] = page.blocks;
  const viz = structuredClone(original.viz);
  viz.view = [-1.1,2.1,-.23,1.23];
  const ends = ['e1','e2','e3','e4'];
  viz.frames = [
    { caption: R`$b$만 따로 떼어 보자. $b$에서 나가는 두 edge $ab,bc$를 끊으면 된다. 점선은 끊을 edge다.`,
      hide: ['dual'], highlight: {accent:['b']}, style: { e1:{dash:true}, e2:{dash:true} } },
    { caption: R`두 덩어리가 남았다. $ab$와 $bc$ 중 어느 쪽을 되살려도 $b$에서 나머지 세 점까지 갈 수 있다. 이런 절단을 **bond**라 한다.`,
      hide: ['dual','e1','e2'], highlight:{accent:['b'], blue:['a','c','d','e3','e4','e5']} },
    { caption: R`이번에는 $b,d$를 한쪽에, $a,c$를 다른 쪽에 놓는다. 양쪽을 잇는 edge는 사각형의 네 변이다.`,
      hide:['dual'], highlight:{accent:['b','d'],blue:['a','c','e5']}, style:Object.fromEntries(ends.map(k=>[k,{dash:true}])) },
    { caption: R`네 변을 지우니 $b$와 $d$는 서로도 떨어져 있다. 세 덩어리를 edge 하나로 모두 이을 수 없으므로 이 절단은 bond가 아니다.`,
      hide:['dual',...ends], highlight:{accent:['b','d'],blue:['a','c','e5']} },
    { caption: R`실제로 $ab$를 돌려놓아도 $d$는 여전히 혼자다. 처음에 같은 쪽으로 묶은 두 점 중 하나만 연결됐다.`,
      hide:['dual','e2','e3','e4'], highlight:{accent:['d'],blue:['a','b','c','e1','e5']} }
  ];
  const dual = structuredClone(original.viz);
  for (const el of dual.elements) {
    if (el.id.startsWith('D')) el.color = 'purple';
    if (el.type === 'segment') delete el.label;
  }
  dual.compare = true;
  dual.frames = [
    {caption:R`**bond** · $b$를 떼는 두 변에 대응하는 보라색 edge가 $F_0^*$와 $F_1^*$ 사이에서 cycle 하나를 이룬다.`, highlight:{accent:['b','e1','e2'],purple:['d1','d2']}},
    {caption:R`**bond가 아닌 절단** · 네 변에 대응하는 보라색 edge는 두 cycle로 나뉜다. $d$를 떼는 쪽은 $F_0^*$와 $F_2^*$ 사이를 왕복한다.`,highlight:{accent:['b','d',...ends],purple:['d1','d2','d3','d4']}}
  ];
  page.takeaway = R`connected graph에서 절단의 양쪽이 각각 연결되어 있으면 bond다. 평면에 그린 그래프에서 bond는 dual의 cycle 하나에 대응한다. 그 밖의 비어 있지 않은 절단은 dual에서 edge를 공유하지 않는 여러 cycle로 나뉜다.`;
  page.blocks = [
    figure('bond-test',viz,R`connected graph의 vertex를 두 쪽으로 나누고 양쪽을 잇는 edge를 전부 모은 것이 edge cut이다. 그림에서 $b$만 떼면 두 성분이 남지만, $b,d$를 함께 떼면 세 성분이 남는다.`),
    definition,
    idea('bond-minimal','bond의 판별법',R`절단을 지운 뒤 connected component가 둘이라면 어느 edge를 되살려도 그 둘이 이어진다. 성분이 셋 이상이면 edge 하나로는 모두 이을 수 없다. 따라서 connected graph의 절단이 bond일 필요충분조건은 **절단의 양쪽이 각각 연결되어 있는 것**이다.`),
    figure('bond-pair',dual,R`주황색은 원래 그래프에서 끊을 edge, 보라색은 그에 대응하는 dual edge다. 평행한 두 edge로도 길이가 2인 cycle을 만들 수 있다.`),
    q, idea('bond-reverse','cycle에 대응하는 dual edge가 bond인 이유',R`cycle의 안쪽에서 바깥쪽으로 나가려면 경계를 한 번은 넘어야 한다. 같은 쪽의 면들끼리는 경계를 건너지 않고 오갈 수 있다. 그러니 경계를 가로지르는 dual edge를 하나만 남겨도 안팎이 이어진다.`),
    original,theorem,proof,...extra
  ];
}

function twoPins() {
  const pts = {a:[0,0,'sw'],b:[0,4,'nw'],c:[3.4,2.45,'n'],x:[1.06,1.36,'w'],y:[7,1.36,'e'],w:[4.65,1.36,'s']};
  const edges = ['ab','bc','ac','ax','bx','cx','ay','by','cy','xw','wy'];
  return {
    kind:'plane', axes:false,view:[-.65,7.7,-.5,4.5],params:{s:0},
    elements:[
      ...edges.map(id=>({id,type:'segment',from:id[0],to:id[1],
        ...(['ab','bc','ac'].includes(id)?{color:'blue',width:3}:{}),
        ...(['xw','wy'].includes(id)?{color:'accent',width:3.5}:{})})),
      {type:'segment',id:'xy',from:'x',to:['1.06+5.94*s',1.36],color:'accent',dash:true,width:3.5,when:'s'},
      ...Object.entries(pts).map(([id,[x,y,pos]])=>({type:'point',id,at:[x,y],size:5,label:'$'+id+'$',labelPos:pos}))
    ],
    frames:[
      {hide:['xw','wy','w'],params:{s:0},caption:R`$x$는 삼각형 $abc$ 안에 있고 $y$는 밖에 있다.`},
      {hide:['xw','wy','w'],params:{s:1},caption:R`두 점을 곧바로 이으면 $ac$와 만난다.`},
      {hide:['xw','wy','w'],params:{s:1},highlight:['a','b','c','x','y'],caption:R`$xy$를 더한 그래프는 $K_5$다. 다시 그려도 교차를 피할 수 없다.`},
      {hide:['xy'],params:{s:1},caption:R`다른 lobe의 길 $xwy$를 붙여도 $K_5$의 subdivision이 남는다.`},
      {hide:['xy','ac'],params:{s:1},caption:R`비교를 위해 $ac$만 지웠다. 이제 같은 길을 교차 없이 그릴 수 있다.`}
    ]
  };
}

function strategyPreview() {
  // Two local examples of reversing a reduction. On the right, a contracted triangular prism.
  const vertices = {
    a:[-4.2,.85],b:[-4.2,-.85],l:['-2.9+0.6*s',0],
    c:[-.4,.85],d:[-.4,-.85],r:['-1.7-0.6*s',0],
    e:[.55,.85],f:[.55,-.85],g:[4.05,-.85],h:[4.05,.85],
    x:['2.3-0.74*spread',0],y:['2.3+0.74*spread',0]
  };
  return {
    kind:'plane',axes:false,view:[-4.65,4.5,-1.7,1.28],params:{s:0,spread:0},
    elements:[
      ...['ab','bl','la','cd','dr','rc','ef','fg','gh','he','ex','fx','gy','hy','xy'].map(id=>({
        type:'segment', id, from:id[0], to:id[1], ...(id==='xy'?{color:'accent',width:4,when:'spread'}:{})
      })),
      ...Object.entries(vertices).map(([id,at])=>({type:'point',id,at,size:5,color:'lrxy'.includes(id)?'accent':'primary'})),
      {id:'left',type:'label',at:[-2.3,-1.3],text:'① 두 조각 붙이기'},
      {id:'right',type:'label',at:[2.3,-1.3],text:'② 한 점 펼치기'}
    ],
    frames:[
      {params:{s:0,spread:0},caption:'왼쪽은 한 점을 지우면 갈라지는 경우다.'},
      {params:{s:1,spread:0},caption:'붙여서 그릴 수 있으므로 이 경우는 이미 배제했다.'},
      {params:{s:1,spread:0},caption:'이제는 오른쪽처럼 edge를 축약해 작은 그림을 얻는다.'},
      {params:{s:1,spread:1},caption:'다시 둘로 나눌 때 교차를 피할 수 있는지가 남은 문제다.'}
    ]
  };
}

function kuratowski(page) {
  const b = Object.fromEntries(page.blocks.map(x=>[x.id,x]));
  const text = (id, md) => ({type:'text',id,md});
  page.layer = 'core';
  page.title = 'Kuratowski 정리의 증명';
  page.goal = R`평면에 그릴 수 없는 그래프에는 반드시 $K_5$나 $K_{3,3}$의 subdivision이 있다. 이 둘을 금지된 subdivision이라 하자.`;
  page.takeaway = R`cut vertex가 없어서 어느 lobe에서나 두 점을 잇는 길을 찾을 수 있었다. 덕분에 두 점에서 갈라지는 경우도 배제했다. 그렇게 얻은 3-connectivity로 축약을 풀 때 이웃의 순서를 cycle 위에서 읽었다.`;
  for (const id of ['s66','s68','s70','s72','s74','s76','s78','p79']) b[id].layer='rigor';
  page.blocks=[
    text('x65',R`축약한 점을 다시 둘로 나눌 때는 이웃들이 놓인 순서가 중요하다. **3-connected라면 이 순서를 cycle 하나에서 읽을 수 있다.** 축약 뒤에도 3-connected가 되도록 edge를 고르면 그 점을 지워도 2-connected라 빈자리의 경계가 cycle이 되기 때문이다.`),
    text('minimal-choice',R`먼저 가장 작은 반례가 3-connected임을 보이자. 반례 중 edge가 가장 적고, 그중 vertex가 가장 적은 것을 $G$라 하자. $G$의 proper subgraph에는 금지된 subdivision이 없으니 모두 평면에 그릴 수 있다. 따라서 $G$는 연결되어 있다. 성분이 여럿이라면 따로 그리면 되기 때문이다.`),
    idea('route-lobes','왜 한 점에서 갈라지는 경우부터 볼까?',R`두 점 $x,y$에서 그래프가 갈라지면 한쪽을 edge $xy$ 하나로 대신하려 한다. 그러려면 떼어 낼 쪽에 실제로 $x$와 $y$를 잇는 길이 있어야 한다. $x$에만 붙은 조각부터 생각해 보자.`),
    text('one-pin',R`$v$를 지워서 생긴 각 성분에 $v$와 그 성분으로 가는 edge를 되붙인 것이 $\{v\}$-lobe다. 각 lobe는 $G$보다 작으니 평면에 그릴 수 있다. $v$가 바깥에 오도록 그려 한 점에서 붙이면 $G$도 그려진다. **따라서 $G$에는 cut vertex가 없다.**`),
    lift(b.p71,'s2',R`각 lobe에서 $v$에 닿는 면을 바깥 면으로 고른다(8.26).`),
    b.s68,b.p69,b.s70,b.p71,
    idea('route-pins','임시 edge로 무엇을 얻을까?',R`$x,y$를 지워서 생긴 성분이 $x$에만 붙어 있었다면 $x$가 cut vertex다. $y$도 마찬가지다. 따라서 각 성분은 양쪽에 모두 닿고, **어느 성분을 거쳐서든 $x$에서 $y$로 갈 수 있다.**`),
    b.f67,b.s66,
    text('same-face',R`다른 lobe를 나중에 붙이려면 $x,y$가 같은 면의 경계에 있어야 한다. 그래서 각 lobe에 $xy$를 넣고 그려 본다. 모두 그려진다면 $xy$가 닿는 면을 바깥으로 삼아 $G$까지 그릴 수 있다. 그러므로 적어도 하나는 그릴 수 없다. 그 그래프를 $H$라 하자.`),
    figure('test-edge',twoPins(),R`이미 $xy$가 있으면 새 edge를 그리지 않아도 된다.`),
    lift(b.p73,'s1',R`모든 lobe에서 이 방법이 통하면 $G$도 그려진다. 따라서 적어도 한 lobe에 $xy$를 넣은 그래프 $H$는 planar하지 않다(8.28).`),
    b.s72,b.p73,
    text('smaller-h',R`떼어 낸 쪽의 길은 edge가 둘 이상이다. 대신 넣은 edge는 많아야 하나이므로 $H$는 $G$보다 작다. $G$가 가장 작은 반례이니 nonplanar graph $H$에는 금지된 subdivision이 있다.

그 subdivision이 임시 edge $xy$를 썼다면 **떼어 둔 길로 바꾸면 된다.** 길의 내부가 $H$와 겹치지 않으므로 $G$ 안에서도 금지된 subdivision을 얻는다. 모순이므로 두 점을 지워도 $G$는 갈라지지 않는다.`),
    question('q-fake-edge',R`임시 edge $xy$를 바꿀 때, 남겨 둔 lobe 안의 $x,y$ 사이 길을 써도 될까?`,
      R`그 길이 subdivision의 다른 길과 중간에서 만난다면 어떻게 될까?`,
      R`항상 되는 건 아니다. 중간 점이 subdivision의 다른 길에도 속하면 두 길이 그 점에서 만나게 된다. 떼어 둔 lobe를 지나면 $x,y$ 외에는 만날 점이 없어서 안전하다.`),
    lift(b.p75,'s3',R`subdivision이 $xy$를 쓰지 않았다면 처음부터 $G$ 안에 있다.`),
    b.s74,b.p75,
    idea('route-shrink','축약한 그래프에도 귀납 가정을 쓸 수 있을까?',R`$G$에는 적어도 네 점이 있고 한두 점을 지워도 연결되어 있다. 이제 금지된 subdivision이 없는 3-connected graph를 평면에 그릴 수 있음을 보이면 된다.`),
    figure('restore-preview',strategyPreview(),R`이제 $xy$는 원래 그래프의 edge다.`),
    b.s76,
    text('which-edge',R`축약을 풀 때 점을 조금 옮겨도 각 면이 볼록하게 남도록, 면의 경계가 모두 볼록다각형이고 어느 세 점도 한 직선 위에 놓이지 않는 그림을 구한다. 이 조건까지 보이려면 최소 반례의 선택만으로는 부족해 vertex 수에 대해 귀납법을 쓴다.

점이 넷이면 $K_4$이므로 삼각형 안에 한 점을 놓으면 된다. 다섯 이상이면 3-connectivity를 보존하는 edge $xy$를 골라 한 점 $z$로 줄인다(6.16).`),
    lift(b.p77,'s3',R`축약한 점 $z$에서 네 길이 두 개씩 갈라지는 경우에는 $K_5$ 대신 $K_{3,3}$의 subdivision을 원래 그래프에서 얻는다. 나머지 경우에는 같은 종류의 subdivision을 되찾는다. 따라서 축약으로 금지된 subdivision이 새로 생기지 않는다.`),
    text('convex-why',R`축약한 그래프에 금지된 subdivision이 있다면 원래 그래프에도 있다. $z$의 네 길이 두 개씩 나뉘는 경우에만 $K_5$ 대신 $K_{3,3}$의 subdivision을 얻는다. 따라서 축약해도 금지된 subdivision은 없고, 귀납 가정으로 볼록하게 그릴 수 있다.`),
    idea('route-split','이웃의 순서로 두 점의 자리를 정한다',R`$z$를 지워도 2-connected이므로 빈자리의 경계는 cycle $C$다. $z$ 자리에 $x$를 놓고 이웃들과 이으면 빈자리가 여러 구역으로 나뉜다. $y$를 어디에 놓을지는 $C$ 위에서 결정된다.`),
    lift(b.p77,'s6',R`한 구역에 다 들어가지 않으면 경계에서 두 종류의 이웃이 번갈아 나오거나 공통 이웃이 셋 이상이다. 전자는 $K_{3,3}$의 subdivision을, 후자는 $K_5$의 subdivision을 준다. 따라서 $y$를 놓을 구역이 반드시 있다.`),
    question('q-alternating',R`$C$ 위에서 $x$의 이웃 $a,c$와 $y$의 이웃 $b,d$가 $a,b,c,d$ 순서로 나온다. $K_{3,3}$의 두 부분은 무엇인가?`,
      R`$x$는 $a,c,y$와 이웃한다.`,
      R`$\{x,b,d\}$와 $\{y,a,c\}$다. 경계의 네 길, $x,y$에서 경계로 가는 네 edge, 그리고 $xy$가 아홉 쌍을 모두 잇는다.`),
    lift(b.p77,'s7',R`그 구역 안에서 $y$를 $x$에 충분히 가깝게 놓고 방향을 알맞게 고르면 볼록성도 유지된다(8.31). 이로써 귀납 단계가 끝난다.`),
    b.p77,b.s78,
    text('finish-k',R`$y$의 이웃이 한 구역에 다 들어가지 않으면 두 점의 이웃이 번갈아 나오거나 공통 이웃이 셋 이상이다. 각각 $K_{3,3}$과 $K_5$의 subdivision을 주므로 둘 다 불가능하다.

따라서 한 구역 안에 $y$를 놓을 수 있다. $x$에 충분히 가깝게 두고 방향을 고르면 볼록성도 유지된다(8.31). 이렇게 하면 그릴 수 없다던 $G$까지 그려지므로 반례는 없다.`),
    b.p79
  ];
}

// The question comes before the part of the demonstration that resolves it.
const before = {
  planar:'s3', 'k5-k33':'s8', faces:'s12', dual:'x24', euler:'s33', 'edge-bound':'s40',
  outerplanar:'s45', minors:'f53', kuratowski:'f60', triangulate:'s91', tutte:'s96',
  fary:'s101', 'tree-decomp':'s104', 'tw-dp':'s110', 'tw-example':'tb-dp',
  'six-colors':'s81','five-colors':'s85','kempe-flaw':'s88','five-choosable':'s119',
  tait:'s122', discharging:'s127', 'vizing-lemma':'s131','vizing-planar':'s134',
  hadwiger:'s138',crossing:'s143',girth:'p149','girth-discharging':'p151'
};

const featured = [
  ['p9','s2',R`원 안에 현을 하나 그으면 안쪽이 두 영역으로 나뉜다. 두 번째 현의 끝점이 서로 다른 영역에 있으면 첫 번째 현을 건너야 한다.`],
  ['p34','s2',R`모든 점을 하나로 모은 뒤에도 loop가 남을 수 있다. loop가 하나 늘 때마다 면도 하나씩 늘어난다.`],
  ['p58','s1',R`축약할 edge 주위의 좁은 영역 안에서만 그림을 고친다. 멀리 떨어진 edge와 새로 교차할 일이 없다.`],
  ['p92','s6',R`경계에 점이 네 개 이상이면 후보 둘을 고를 수 있다. 그중 적어도 하나가 아직 없는 edge다.`],
  ['p111','s3',R`join node의 두 자식은 같은 bag을 갖는다. 두 independent set을 합치려면 이 bag에서 선택한 vertex들이 서로 일치해야 한다.`],
  ['p86','s3',R`색 1과 3으로 이어진 길이 $v$와 함께 cycle을 이룬다. 색 2와 4로만 이루어진 길은 이 cycle과 vertex를 공유할 수 없으므로 안에서 밖으로 나갈 수 없다.`],
  ['p120','s2',R`현이 있다면 두 조각이 만나는 곳은 현의 양 끝점이다. 한쪽을 먼저 칠하면 다른 쪽에서는 두 점의 색이 이미 정해져 있다. 그래서 처음부터 두 점을 미리 칠해도 된다는 명제를 증명한다.`],
  ['p120','s6',R`현이 없을 때는 한 점을 지운다. 새 경계에 드러난 이웃들에게 두 색을 쓰지 못하게 해 두면 지운 점을 되돌릴 때 선택지가 남는다.`],
  ['p123','s4',R`edge 색에서 출발해 거꾸로 면 색을 복원해 보자. 한 면에서 다른 면으로 가는 길에 따라 결과가 달라지지 않아야 한다.`],
  ['p135','s2',R`degree가 작은 이웃이 하나 생기면 다른 이웃 중 여럿은 maximum degree여야 한다. 이 조건이 전하를 요구하는 이웃의 수를 제한한다.`],
  ['p149','s4',R`경계의 열 점을 지웠다가 모두 다시 칠할 수 있다면 이 10-면은 가장 작은 반례에 있을 수 없다. 다음 페이지에서는 바로 이 사실이 필요하다.`],
  ['p151','s6',R`전하가 이동하는 방향을 따라가자. 먼저 큰 면에서 삼각형으로, 이어 degree가 높은 vertex에서 큰 면으로 옮긴다.`],
  ['p151','s12',R`마지막으로 남은 경우를 앞 페이지의 10-면과 비교해 보자. 전하가 모자라는 배치는 이미 더 작은 그래프로 줄일 수 있었다.`]
];

// One observation per scene. The accompanying paragraph supplies the inference.
function addCaptions(pages) {
  const blocks = new Map([...pages.values()].flatMap(p=>p.blocks).map(b=>[b.id,b]));
  function play(id, lines) {
    const v = blocks.get(id).viz;
    const captions = lines.trim().split(/\r?\n/);
    if (captions.length !== v.frames.length) throw new Error('Check captions for '+id);
    // The short film introduces the proof. Its companion figures are for manual study.
    delete v.autoplay;
    v.frames.forEach((frame,i)=>{ frame.caption = captions[i].trim(); });
    return v;
  }
  play('f2',R`
    사각형 안에서 두 대각선이 한 번 만난다.
    $bd$를 바깥으로 돌려 그리면 교차가 사라진다.`);
  play('f19',R`
    안쪽에 두 면, 바깥에 한 면이 있다.
    세 면에 점을 하나씩 찍는다.
    edge를 하나씩 건너면서 양쪽 면에 찍은 점을 잇는다.
    $e_1$과 $e_2$를 건너면 같은 두 면이 이어진다.
    바깥 면의 둘레가 4이므로 $F_0^*$의 degree도 4다.`);
  play('bond-test',R`
    먼저 $b$에서 나가는 두 edge를 점선으로 표시했다.
    두 edge를 끊으면 $b$만 떨어져 나간다.
    이번에는 $b,d$를 한쪽에 놓는다. 끊을 edge는 네 변이다.
    $b$와 $d$가 서로 떨어져 있으므로 세 성분이 남는다.
    $ab$를 되살려도 $d$는 여전히 떨어져 있다.`);
  play('f32',R`
    vertex가 넷, edge가 다섯, 면이 셋이다. $4-5+3=2$이다.
    $e_1$을 축약하면 vertex와 edge만 하나씩 줄어든다.
    $e_3$도 축약한다. 면은 여전히 셋이다.
    $e_5$를 축약하면 한 점과 loop 둘이 남는다. $1-2+3=2$이다.`);
  play('f67',R`
    $x$와 $y$를 지우면 세 조각으로 나뉜다.
    첫 조각에 두 점과 원래의 edge를 되붙이면 lobe 하나가 된다.
    두 번째 조각에도 같은 두 점을 붙인다.
    cut vertex가 없으므로 세 조각 모두 $x$와 $y$ 양쪽에 닿는다.`);
  play('view-p71-s2',R`
    각 lobe는 $G$보다 작으므로 평면에 그릴 수 있다.
    이들을 붙이면 $G$도 그려진다. 따라서 반례에는 cut vertex가 없다.`);
  play('view-p73-s1',R`
    각 lobe에서 점선 $xy$가 바깥 면에 오도록 그린다.
    $x$와 $y$에서 그림을 붙인 뒤 임시로 그은 선만 지운다.`);
  play('view-p75-s3',R`
    subdivision이 점선 $xy$를 쓰므로 그대로는 $G$의 subdivision이 아니다.
    파란 길로 바꾸면 $G$ 안에서도 같은 종류의 subdivision을 얻는다.`);
  play('view-p77-s3',R`
    축약한 그림에서 $z$는 네 길이 만나는 점이다.
    축약을 풀면 $x$와 $y$에서 두 길씩 나온다.
    두 길을 빼고 $xy$를 넣으면 $K_{3,3}$의 subdivision이 보인다.`);
  play('view-p77-s6',R`
    $z$를 지운 자리에 생긴 면의 경계가 cycle $C$다.
    여기서는 두 파란 점 사이에 주황 점이 모두 들어간다.
    두 색이 번갈아 나타나면 $K_{3,3}$의 subdivision이 생긴다.
    공통 이웃이 세 개면 $K_5$의 subdivision이 생긴다.`);
  const split = play('view-p77-s7',R`
    $y$의 이웃이 모두 들어 있는 쪽을 주황색으로 표시했다.
    $x$는 그대로 두고 $y$만 그쪽으로 조금 옮긴다.
    $xy$가 다시 생겼고, 바깥쪽 선분들은 그대로다.`);
  split.params = {s:0};
  split.frames.forEach((f,i)=>{ f.params = {s:i===0?0:1}; });
  const point = split.elements.find(el=>el.id==='y');
  point.at = point.at.map(c=>String(c)+'*s');
  play('f80',R`
    이웃이 다섯 이하인 vertex $v$를 하나 고른다.
    $v$를 빼고 나머지를 여섯 색으로 칠한다.
    이웃들이 쓰지 않은 색으로 $v$를 칠한다.`);
  play('f83',R`
    다섯 이웃이 다섯 색을 모두 쓰고 있다.
    색 1과 3을 바꾸면 두 이웃의 색이 함께 바뀐다.
    두 이웃을 잇는 길이 $v$와 함께 cycle을 이룬다.
    색 2와 4로만 이어진 길은 이 cycle을 건널 수 없다.
    한쪽에서만 2와 4를 바꾸면 색 2가 빈다.
    이제 가운데 점에 색 2를 칠할 수 있다.`);
  play('f87',R`
    $v$의 이웃 중 두 점이 색 2를 쓴다.
    초록색 길과 보라색 길은 $w$에서 만난다.
    먼저 $v_2$와 $b$에서 2와 4를 맞바꾼다.
    이어서 $v_5$와 $a$에서 2와 3을 바꿔 보자.
    $a$와 $b$가 모두 색 2다. 첫 교환으로 사슬이 달라졌다.`);
}

export function guideChapterEight(unit) {
  const pages = new Map(unit.parts.flatMap(part=>part.pages).map(p=>[p.id.slice('p-ch8-'.length),p]));
  for (const row of readings) {
    const [key, goal, prompt, hint, answer] = row;
    const page = pages.get(key);
    if (!page || row.length !== 5) throw new Error('Check reading for ' + key);
    const q = question('think-' + key,prompt,hint,answer);
    page.goal = goal;
    page.title = titles[key];
    if (key === 'cycle-bond') bond(page,q);
    else {
      const at = page.blocks.findIndex(b=>b.id===before[key]);
      if (at<0) throw new Error('Missing question anchor for ' + key);
      page.blocks.splice(at,0,q);
    }
  }
  kuratowski(pages.get('kuratowski-proof'));
  const labels = { 'route-lobes':'cut vertex', 'route-pins':'separating pair', 'route-shrink':'축약', 'route-split':'복원' };
  for (const b of pages.get('kuratowski-proof').blocks) if (labels[b.id]) b.waypoint = labels[b.id];
  unit.summary = 'planarity의 판정, 직선 그림, tree decomposition, plane graph의 색칠을 다룬다.';
  for(const [id,key,caption] of featured) {
    const {blocks} = [...pages.values()].find(p=>p.blocks.some(b=>b.id===id));
    const i = blocks.findIndex(b=>b.id===id);
    blocks.splice(i,0,lift(blocks[i],key,caption));
  }
  addCaptions(pages);
  const charge = pages.get('discharging').blocks[0];
  charge.explains = R`면이 모두 삼각형이면 전하 $d(v)-6$의 합은 $-12$이다. vertex가 셋 이상인 simple plane graph에서는 $m\le3n-6$이므로 이 합이 $-12$ 이하이다.`;
  pages.get('vizing-planar').blocks.unshift(idea('charge-rules','degree가 4인 경우와 5인 경우',R`degree가 4인 점은 처음 전하가 $-2$이므로 네 이웃에서 각각 $1/2$씩 받는다. degree가 5인 점은 처음 전하가 $-1$이다. 이웃의 degree가 모두 6 이상이면 다섯 곳에서 $1/4$씩 받는다. degree가 5인 이웃이 있더라도 adjacency lemma에 따라 나머지 네 이웃은 모두 maximum degree이므로 $1/4$씩 네 번 받을 수 있다.`));
  pages.get('tw-dp').blocks.unshift(idea('table-meaning','표의 한 칸은 무슨 뜻일까?',R`node $t$까지 처리한 부분에서 independent set을 하나 고른다. 현재 bag에 속한 점 중 정확히 $S$에 있는 점만 골랐을 때, independent set 전체의 크기가 최대 얼마인지 기록한 값이 $F_t(S)$다.`));
  pages.get('girth-discharging').blocks[0].explains = R`vertex와 면의 전하를 더하면 Euler’s formula로 $-12$가 된다. 삼각형의 부족분을 메워 주면 큰 면이 대신 음수가 될 수도 있다. 어느 면에서 전하가 모자라는지 따라가 보자.`;
  const entity = id => unit.entities.find(e=>e.id===id);
  entity('def-8.39').notes = R`bag을 트리 모양으로 이으면 두 bag 사이의 path는 하나뿐이다. $v$를 고른 쪽과 고르지 않은 쪽이 있다면 이 path 어딘가에서 이웃한 두 bag이 $v$에 대해 다른 결정을 내린다. 조건 3 덕분에 두 bag이 모두 $v$를 담고 있으므로 그 차이를 바로 알아낼 수 있다.`;
  entity('ex-8.40').name = '트리와 오각형의 tree decomposition';
  entity('rem-ch8-tw-planar').statement = R`한 bag에 점이 $r+1$개면 부분집합은 $2^{r+1}$개다. 따라서 bag이 작으면 vertex가 많은 그래프도 작은 표를 여러 번 갱신해서 풀 수 있다.

plane graph라고 해서 항상 작은 bag만으로 충분한 것은 아니다. $k\times k$ 격자의 treewidth는 $k\ge 2$일 때 정확히 $k$다. 한편 Lipton과 Tarjan의 평면 분리 정리를 쓰면 vertex가 $n$개인 plane graph의 treewidth가 $O(\sqrt n)$임을 보일 수 있다. 이 width의 분해가 주어지면 maximum independent set의 크기를 $2^{O(\sqrt n)}$ 시간에 구할 수 있다.

minor와의 관계도 여기서 드러난다. Robertson과 Seymour의 grid minor 정리에 따르면, 각 $k$에 대해 treewidth가 충분히 큰 그래프에는 반드시 $k\times k$ 격자가 minor로 들어 있다 [Die25, Chapter 12]. 따라서 어떤 크기의 grid minor를 배제하면 treewidth에도 상한이 생긴다.

treewidth를 이용한 알고리즘은 Robertson과 Seymour [RS86]가 처음 제시했다. 브램블 duality, grid minor 이론과 그래프 minor 구조 정리는 이 강의의 범위를 벗어난다.`;
  arrangeLessons(unit);
  if ([...pages.values()].some(p=>!p.blocks.some(b=>b.type==='question' && b.hint))) throw new Error('Missing guided question');
}

// Compose a lesson around a single mathematical question, after the annotated
// source blocks are generated. Never regenerate block IDs when moving them.
function arrangeLessons(unit) {
  const pages = unit.parts.flatMap(part=>part.pages);
  const original = pages.flatMap(page=>page.blocks.map(b=>b.id)).sort();
  const join = (key, sources, title, goal, takeaway) => {
    const id = 'p-ch8-'+key;
    const part = unit.parts.find(part=>part.pages.some(p=>p.id===id));
    const index = part.pages.findIndex(p=>p.id===id);
    const group = part.pages.slice(index,index+sources.length+1);
    if (sources.some((key,i)=>group[i+1]?.id!=='p-ch8-'+key)) throw Error('Unexpected order at '+id);
    part.pages.splice(index,group.length,{
      id,title,goal,takeaway,about:[...new Set(group.flatMap(p=>p.about))],blocks:group.flatMap(p=>p.blocks)
    });
  };
  join('euler',['edge-bound'],'Euler’s formula로 edge 수를 어떻게 제한할까?',
    '축약해도 변하지 않는 양을 구한 뒤, 면의 둘레를 세어 식에서 면의 수를 없앤다.',
    R`connected plane graph에서 $n-m+f=2$이다. 단순하고 $n\ge3$이면 $3f\le2m$이므로 $m\le3n-6$이다. 삼각형이 없으면 $m\le2n-4$까지 줄어든다.`);
  join('triangulate',['tutte','fary'],'휘어진 edge를 모두 선분으로 그리려면',
    'triangulation으로 3-connectivity를 확보하고, Tutte 정리로 점들의 위치를 정한 뒤 보조 edge를 지운다.',
    'vertex가 넷 이상인 simple plane graph를 triangulation으로 보강하면 3-connected다. Tutte 정리로 평면 직선 그림을 얻고 추가한 edge만 지우면 Fáry 정리가 따른다.');
  join('tw-dp',['tw-example'],'오각형에서 maximum independent set 구하기',
    '어떤 점을 골랐는지 잊어도 되는 순간과, 그때까지 고른 개수를 표에 남기는 방법을 살펴본다.',
    R`bag 안의 선택이 같은 경우에는 independent set이 더 큰 쪽만 남긴다. 오각형에서는 $\alpha(C_5)=2$다.`);
  join('six-colors',['five-colors'],'여섯 색에서 다섯 색으로',
    'degree 5인 점을 지웠다가 다시 넣을 때 다섯 이웃이 모두 다른 색을 쓴 경우를 해결한다.',
    '한 쌍의 이웃이 같은 Kempe chain에 속하면 그 사슬을 따라 만든 cycle이 다른 쌍을 분리한다. 한쪽에서만 색을 바꿔 가운데 점에 쓸 색을 비운다.');
  join('girth',['girth-discharging'],'3색 증명에서 왜 10-면을 따질까?',
    '전하가 모자랄 수 있는 10-면이 최소 반례에는 없음을 보인다.',
    '길이 4부터 9까지의 cycle이 없는 simple plane graph는 세 색으로 칠할 수 있다. 방전 계산의 예외가 되는 10-면은 경계를 지우고 다시 칠할 수 있다.');
  const part=unit.parts.find(p=>p.id==='pt-ch8-minors');
  const proof=part.pages.find(p=>p.id==='p-ch8-kuratowski-proof');
  const pivot=proof.blocks.findIndex(b=>b.id==='route-shrink');
  if(pivot<0)throw Error('Missing contraction step');
  proof.title='Kuratowski ① 가장 작은 반례는 왜 3-connected일까?';
  proof.goal='한 점이나 두 점에서 갈라지면 더 작은 그래프에 대한 결과로 반례를 배제할 수 있다.';
  proof.takeaway='cut vertex가 없으므로 두 점에서 갈라지는 각 조각에 두 점을 잇는 길이 있다. 이 길을 임시 edge로 바꾸면 더 작은 그래프를 얻고, 다시 끼워 넣으면 원래 그래프에서 금지된 subdivision을 찾는다.';
  const second=['lem-8.30','rem-8.31'];
  proof.about=proof.about.filter(k=>!second.includes(k));
  part.pages.splice(part.pages.indexOf(proof)+1,0,{
    id:'p-ch8-kuratowski-restore',layer:'core',about:[...second,'thm-8.32'],
    title:'Kuratowski ② 축약한 점을 어떻게 다시 나눌까?',
    goal:'3-connectivity로 이웃의 순서를 읽고, 금지된 subdivision이 없다는 가정으로 두 점의 자리를 정한다.',
    takeaway:'축약한 점을 지워도 2-connected이므로 그 자리의 경계는 cycle이다. 두 종류의 이웃이 엇갈리거나 공통 이웃이 셋이면 금지된 subdivision이 생긴다. 따라서 복원에 필요한 구역이 있다.',
    blocks:proof.blocks.splice(pivot)
  });
  const after=unit.parts.flatMap(part=>part.pages.flatMap(page=>page.blocks.map(b=>b.id))).sort();
  if(JSON.stringify(original)!==JSON.stringify(after))throw Error('Chapter 8 block mismatch');
}
