// Section geometry in metres. Only two possible grid topologies.
// Each section owns its attributes, but the read-only index data is identical.
const right = [0,2.5,5.06,6.1,7.35,7.55,7.87,8.6,9.6,10.6,11.65,12,13,14,15.3,16.5,19,28,46,135];
const offsets = right.slice(1).reverse().map(x=>-x).concat(right);
const outer = [135,46,28,19,14,10.5,7.55,6.1,5.06,2.5];
const inner = [2.5,5.06,6.1,7.55,10.5];
const length = 120;

function grid(columns) {
  const index = new Uint16Array(length*(columns-1)*6);
  let cursor=0;
  for(let row=0; row<length; row++){
    for(let i=row*columns; i<(row+1)*columns-1; i++){
      index[cursor++]=i;
      index[cursor++]=i+1;
      index[cursor++]=i+columns;
      index[cursor++]=i+1;
      index[cursor++]=i+1+columns;
      index[cursor++]=i+columns;
    }
  }
  return {index, vertices:(length+1)*columns};
}
const roadGrid=grid(offsets.length);
const forkGrid=grid(2*(outer.length+inner.length)+3);

export function buildRoadMesh(section, path) {
  const info=path.district(section);
  const fork=info.kind==='fork';
  const {index,vertices}=fork ? forkGrid : roadGrid;
  const position=new Float32Array(vertices*3);
  const color=new Float32Array(vertices*3);
  const uv=new Float32Array(vertices*2);
  let vertex=0;

  function write(x,y,row,u,surface) {
    const p=vertex*3;
    position[p]=x;
    position[p+1]=y;
    position[p+2]=-row;
    uv[vertex*2]=u;
    uv[vertex*2+1]=row;
    color[p]=surface.iceVis;
    color[p+1]=surface.sandVis;
    color[p+2]=surface.rutVis;
    vertex++;
  }
  for(let row=0; row<=length; row++){
    const s=section*length+row;
    const half=path.roadHalf(s), scale=half/5.06;
    if(!fork){
      const axis=path.center(s), stretch=path.stretch(s);
      for(const u of offsets){
        const d=Math.abs(u)<=7.55 ? u*scale : u+Math.sign(u)*(half-5.06);
        const x=axis+d*stretch;
        write(x,path.elevation(d,s,half),row,u,path.surfaceInfo(x,s,half,axis,stretch));
      }
      continue;
    }
    const left=path.forkBranchX(section,row,-1), right=path.forkBranchX(section,row,1);
    const middle=info.anchorStart;
    const width=d=>d<=7.55 ? d*scale : d+(half-5.06);
    const add=(x,u)=>write(x,0,row,u,path.surfaceInfo(x,s,half));
    for(const d of outer)add(left-width(d),-d);
    add(left,0);
    for(const d of inner){
      const x=Math.min(middle,left+width(d));
      add(x,(x-left)/scale);
    }
    add(middle,(middle-left)/scale);
    for(let j=inner.length-1;j>=0;j--){
      const x=Math.max(middle,right-width(inner[j]));
      add(x,(right-x)/scale);
    }
    add(right,0);
    for(let j=outer.length-1;j>=0;j--)add(right+width(outer[j]),-outer[j]);
  }
  return {position,uv,color,index};
}
