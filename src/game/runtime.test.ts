import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoad } from './road.js';
import { buildRoadMesh } from './roadMesh.js';
import { createRingUpdates } from './ringUpdates.js';

test('road mesh follows the physics surface at every seam and along both forks',()=>{
  const road=createRoad(1995);
  for(let i=0;i<42;i++){
    const info=road.district(i);
    if(info.fork) road.commitFork(i,i<20?-1:1);
    const {position,uv,color,index}=buildRoadMesh(i,road);
    const columns=info.fork?33:39;
    assert.equal(position.length,121*columns*3);
    assert.equal(color.length,position.length);
    assert.equal(uv.length,121*columns*2);
    assert.equal(index.length,120*(columns-1)*6);
    assert.equal(index.at(-2),position.length/3-1);
    for(const row of [0,1,16,34,60,101,119,120]){
      const s=i*120+row;
      for(let j=0;j<columns;j++){
        const vertex=row*columns+j, k=vertex*3;
        assert.equal(uv[vertex*2+1],row);
        assert.equal(position[k+2],-row);
        const x=position[k], surface=road.surfaceInfo(x,s);
        assert.ok(Number.isFinite(position[k+1]));
        assert.ok(Math.abs(color[k]-surface.iceVis)<.0001);
        assert.ok(Math.abs(color[k+1]-surface.sandVis)<.0001);
        assert.ok(Math.abs(color[k+2]-surface.rutVis)<.0001);
        if(!info.fork){
          const offset=uv[vertex*2], half=road.roadHalf(s);
          const d=Math.abs(offset)<=7.551?offset*half/5.06:offset+Math.sign(offset)*(half-5.06);
          assert.ok(Math.abs(x-road.center(s)-d*road.stretch(s))<.0001);
        }
      }
    }
  }
});

test('returning to the same point after changing a fork invalidates the slope',()=>{
  const path=createRoad(1995), fork=5, station=fork*120+57;
  path.commitFork(fork,-1);
  const old=path.slope(station);
  path.commitFork(fork,1);
  assert.ok(old<0);
  assert.equal(path.slope(station),-old);
  assert.equal(path.stretch(station),Math.hypot(1,old));
});

function attribute(length:number) {
  return {
    array:new Float32Array(length), ranges:[] as number[][], needsUpdate:false,
    addUpdateRange(start:number,count:number){ this.ranges.push([start,count]); },
    clearUpdateRanges(){ this.ranges.length=0; }
  };
}

test('tyre uploads cover four slots and split exactly at the end of the ring',()=>{
  const pos=attribute(2550*18), birth=attribute(2550*6);
  const ring=createRingUpdates(2550,pos,birth);
  ring.flush(0);
  assert.equal(pos.needsUpdate,false);
  ring.written(4);ring.flush(4);
  assert.deepEqual(pos.ranges,[[0,72]]);
  assert.deepEqual(birth.ranges,[[0,24]]);
  pos.clearUpdateRanges();birth.clearUpdateRanges();
  ring.written(4);ring.flush(2);
  assert.deepEqual(pos.ranges,[[2548*18,36],[0,36]]);
  assert.deepEqual(birth.ranges,[[2548*6,12],[0,12]]);
});

test('no full particle uploads on idle frames, no partial rebases or lost bursts',()=>{
  const pos=attribute(440*3), type=attribute(440);
  const ring=createRingUpdates(440,pos,type);
  ring.written();ring.written(3);ring.flush(9);
  ring.refresh(pos);
  ring.written();ring.flush(10);
  assert.deepEqual(pos.ranges,[[0,1320],[27,3]]);
  assert.deepEqual(type.ranges,[[5,4],[9,1]]);
  ring.written(441);ring.flush(11);
  assert.deepEqual(pos.ranges,[[0,1320]]);
  assert.deepEqual(type.ranges,[[0,440]]);
  pos.clearUpdateRanges();type.clearUpdateRanges();
  ring.flush(11);
  assert.equal(pos.ranges.length+type.ranges.length,0);
});
