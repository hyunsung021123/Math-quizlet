import {lessons,renderFilm} from '../films/ch8.js';
import {courseFor} from './player.js';

// Order follows the source pages. The movies, section boundaries and captions
// come from the same objects as the reading view, including hand-drawn films.
export const chapter=[
  ['평면에 그리기','planar','k5-k33','faces','dual','cycle-bond','euler','outerplanar'],
  ['Subdivision과 minor','minors','kuratowski','kuratowski-proof','kuratowski-restore'],
  ['Convex embedding과 직선 그림','triangulate'],
  ['Tree decomposition과 동적 계획법','tree-decomp','tw-dp'],
  ['평면 그래프의 색칠','six-colors','kempe-flaw'],
  ['List coloring','five-choosable'],
  ['Tait의 동치','tait'],
  ['Discharging과 변 색칠','discharging','vizing-lemma','vizing-planar'],
  ['색칠과 clique minor','hadwiger'],
  ['Crossing number','crossing'],
  ['둘레 조건과 방전 증명','girth']
].map(([name,...ids],i)=>{
  const section='8.'+(i+1);
  return {name,section,films:ids.map(id=>{
    const {title,cueStarts,cues,sections,duration,statements}=lessons[id];
    const parts=sections.map(({heading,start},k)=>{
      const until=sections[k+1]?.start??duration;
      const rows=[];
      cueStarts.forEach((time,j)=>{
        if(time>=start&&time<until)rows.push([j,(cueStarts[j+1]??duration)-time,cues[j]]);
      });
      return {name:heading,heading,cues:rows};
    });
    return {...courseFor(id),section,id,title,parts,statements,film:(ctx,time)=>renderFilm(ctx,id,time)};
  })};
});
export const films=chapter.flatMap(g=>g.films);
export const chapterFilm=id=>films.find(c=>c.id===id);

// The two arguments explicitly deferred to the text in §8.8. Keep these
// available even in the standalone edition, where there is no textbook pane.
chapterFilm('vizing-lemma').proof=[
  '보조정리 8.50 · 남는 색이 겹치지 않는 이유',
  'y₁ = y로 쓰자. 팬에서 xyᵢ의 색은 더 앞선 이웃에서 남는다. 이 관계를 거꾸로 따라 y₁까지 간 뒤 순서대로 색을 옮기면, 색칠하지 않은 변을 xyᵢ로 옮길 수 있다. x와 yᵢ에 동시에 남는 색이 있다면 이 변까지 칠할 수 있어 모순이다.',
  '두 이웃 yᵢ, yⱼ에 색 β가 함께 남는다고 하고 i < j에서 j를 최소로 잡는다. x에 남는 색 α를 하나 택한다. α와 β인 변만 남기면 x, yᵢ, yⱼ는 모두 차수 1이다. 따라서 한 경로가 이 셋을 모두 지날 수는 없다.',
  'yᵢ에서 시작한 경로가 x에 닿지 않으면 그 경로에서 두 색을 바꾼다. yᵢ 앞의 이웃들은 두 색을 모두 쓰므로 그곳의 남는 색은 바뀌지 않는다. 이제 x와 yᵢ에 모두 α가 남아 앞의 회전으로 색칠을 끝낼 수 있다. 따라서 이 경로의 다른 끝은 x다.',
  '그러면 yⱼ에서 시작한 경로는 x와 yᵢ를 모두 피한다. 여기서 두 색을 바꾸면 앞선 이웃의 남는 색이 변하지 않고 x와 yⱼ에 α가 남는다. 다시 모순이다. 따라서 이웃별로 남는 색의 집합은 서로소다.'
];
chapterFilm('vizing-planar').proof=[
  '정리 8.51 · 차수별 전하 계산',
  '변이 최소인 반례에서 고립점을 지운다. 최대 차수가 D 미만이면 Vizing 정리에 따라 D색으로 충분하고, 차수 1인 점은 마지막에 칠할 수 있다. 따라서 최대 차수는 D, 최소 차수는 2 이상이다.',
  '차수가 d인 점의 이웃 중 최소 차수를 j라 하자. j < D이면 보조정리 8.50에 따라 차수 D인 이웃이 D − j + 1개 이상이다. 따라서 d + j ≥ D + 2이고, 차수 D 미만인 이웃은 d − D + j − 1개 이하다. j = D이면 모든 이웃의 차수가 D다.',
  '처음 전하는 d − 6이다. d가 2, 3, 4인 점은 이웃마다 각각 2, 1, 1/2씩 받아 0이 된다. 차수 5와 6인 점은 차수 6 이상인 이웃마다 1/4씩 받는다. 차수 5인 점은 적어도 네 곳에서 받아 부족한 1을 채운다.',
  '차수 6이면 j ≥ 4다. j = 4일 때는 적어도 5/4를 받고 최대 1/2을 준다. j = 5이면 적어도 1을 받고 최대 1/2을 준다. j ≥ 6이면 차수 6끼리의 이동이 상쇄되고 나머지는 받기만 한다.',
  '차수 7이면 j = 3, 4, 5, 6일 때 전하를 줄 이웃은 각각 최대 1, 2, 3, 4곳이다. 지출은 각각 1, 1, 3/4, 1 이하라서 초기 전하 1로 충분하다.',
  '차수 8 이상이면 j = 2, 3, 4, 5, 6일 때 각각 최대 1, 2, 3, 4, 5곳에 준다. 총지출은 각각 2, 2, 3/2, 1, 5/4 이하라서 초기 전하 2 이상으로 충분하다. j ≥ 7이면 지출은 없다. 따라서 모든 점의 최종 전하가 0 이상이다.'
];
