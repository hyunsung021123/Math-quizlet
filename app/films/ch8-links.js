import { lessons } from './ch8.js';
// Older chapter links start at the relevant section of their new lesson.
// Keep the storage key separate: handwritten strokes are in page coordinates.
export const chapterEightLinks = {
  'p-ch8-edge-bound': { id:'p-ch8-euler', start:lessons['euler'].sceneStarts[5], title:'edge 수 상한' },
  'p-ch8-tutte': { id:'p-ch8-triangulate', start:lessons['triangulate'].sceneStarts[4], title:'Tutte 정리' },
  'p-ch8-fary': { id:'p-ch8-triangulate', start:lessons['triangulate'].sceneStarts[8], title:'Fáry 정리' },
  'p-ch8-tw-example': { id:'p-ch8-tw-dp', start:lessons['tw-dp'].sceneStarts[2], title:'오각형 계산' },
  'p-ch8-five-colors': { id:'p-ch8-six-colors', start:lessons['six-colors'].sceneStarts[4], title:'five color theorem' },
  'p-ch8-girth-discharging': { id:'p-ch8-girth', start:lessons['girth'].sceneStarts[2], title:'10-면의 방전' }
};
