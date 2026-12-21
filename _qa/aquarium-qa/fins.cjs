// Hold body time, breathing and tail beat fixed. Change only the fin phase.
// Read the real canvas before and after the pectoral pass, so moving the
// whole animal, or wiggling its scales, cannot satisfy the side-fin check.
const {start,fish}=require('./fixture.cjs');
const assert=require('node:assert/strict');
// Alter only the interior of the source fin. The change must travel with
// that fin and contribute no color to the exposed flank underneath it.
function checkCut(R,r,f){
 const {fin,w,h}=r;
 const {width,height}=fin.layer;
 const read=c=>c.getContext('2d').getImageData(0,0,width,height).data;
 const old=read(fin.layer),copy=r.ctx.getImageData(0,0,w,h).data;
 const left=Math.round(w*fin.x+fin.dx),top=Math.round(h*fin.y+fin.dy);
 let marked=0;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  if(old[(j*width+i)*4+3]<200||i+fin.dx>-.24*fin.length)continue;
  const k=4*((j+top)*w+i+left);
  copy[k]=255-copy[k];copy[k+1]=255-copy[k+1];marked++
 }
 assert(marked>4,f.id+' missing source fin interior');
 const moved=R.separateFin(copy,w,h,R.landmarks[f.id].slice(5),f.id);
 assert(!Buffer.from(read(moved.layer)).equals(Buffer.from(old)),f.id+' ignored the original rays');
 assert(Buffer.from(copy).equals(Buffer.from(r.texture)),f.id+' retained a stationary copy of the fin')
}
// Signed area catches a folded or collapsed patch even when the overall
// silhouette still passes. Cover both triangles of every cell, including
// the transparent spaces between rays. No rasterization in this sweep.
function checkGeometry(R,r,f){
 const {mesh,w,h}=r;
 const stride=mesh.findIndex(p=>p.v>0),cols=stride-1,rows=mesh.length/stride-1;
 const scale=cols*rows/(w*h);
 let min=Infinity,max=-Infinity;
 function check(a,b,c){
  const area=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*scale;
  min=Math.min(min,area);max=Math.max(max,area)
 }
 for(let i=0;i<64;i++){
  const t=i%32*.37,m=R.bout(r,t,i<32?0:1);
  R.deform(r,t,m.stroke,m);
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const a=j*stride+k,b=a+stride;
   check(mesh[a],mesh[a+1],mesh[b]);check(mesh[b+1],mesh[b],mesh[a+1])
  }
 }
 assert(min>.25&&max<1.65,f.id+' mesh area ratios '+min+' to '+max);
 if(f.id!=='angelfish')return;
 // Nearest vertices to the common insertion and two separate lower tips.
 const at=(u,v)=>mesh[Math.round(v*rows)*stride+Math.round(u*cols)];
 const base=at(.80,.65),tips=[at(.60,.90),at(.625,.95)];
 const travel=tips.map(()=>[]);
 let shortest=1,longest=1;
 for(let i=0;i<120;i++){
  const t=i/12,m=R.bout(r,t,i<60?0:1);
  R.deform(r,t,m.stroke,m);
  tips.forEach((p,j)=>{
   const ratio=Math.hypot(p.x-base.x,p.y-base.y)/Math.hypot((p.u-base.u)*w,(p.v-base.v)*h);
   shortest=Math.min(shortest,ratio);longest=Math.max(longest,ratio);
   travel[j].push(p.x-base.x)
  });
  const [a,b]=tips,gap=Math.hypot(a.x-b.x,a.y-b.y);
  assert(gap>14&&gap<23&&a.x<b.x&&a.y<b.y,'Angelfish pelvic tips crossed or spread apart')
 }
 assert(shortest>.95&&longest<1.05,'Angelfish pelvic rays changed length');
 for(const x of travel)assert(Math.max(...x)-Math.min(...x)>w*.025,'Frozen Angelfish pelvic ray');
 console.log('PASS Angelfish paired tips, 120 poses, length ratios',shortest.toFixed(3),longest.toFixed(3))
}
(async()=>{
 const {renderer:R,imagesByKey:img}=await start({rigTest:true});
 let layered=0,projecting=0;
 for(const f of fish){
  const r=R.buildRig(f,img[f.photo]);
  checkGeometry(R,r,f);
  if(r.fin.length)checkCut(R,r,f);
  const center=()=>r.joint.reduce(([x,y],[p,w])=>[x+p.x*w,y+p.y*w],[0,0]);
  function sample(phase){
   R.articulate(r,0,0,phase);
   const {width,height,data}=r.picture;
   const out=r.ctx.getImageData(0,0,width,height).data;
   const [cx,cy]=center();
   let weight=0,sum=0;
   if(r.fin.length)for(let y=Math.floor(cy-r.fin.length);y<cy+r.fin.length;y++){
    for(let x=Math.floor(cx-r.fin.length);x<cx;x++){
     const i=4*(y*width+x);
     if(data[i+3]<240)continue;
     const d=Math.abs(data[i]-out[i])+Math.abs(data[i+1]-out[i+1])+Math.abs(data[i+2]-out[i+2]);
     if(d>7){weight+=d;sum+=(y-cy)*d}
    }
   }
   return {cx,cy,weight,offset:sum/weight,body:data.slice()}
  }
  const a=sample(Math.PI/2),b=sample(3*Math.PI/2);
  assert(Math.hypot(a.cx-b.cx,a.cy-b.cy)<.5,f.id+' displaced joint');
  if(r.fin.length){
   assert(Math.min(a.weight,b.weight)>100,f.id+' invisible paddle');
   assert(a.offset-b.offset>r.fin.length*.14,f.id+' no vertical sweep');
   layered++;
   // An empty texture must leave the body alone. This catches a synthetic
   // fan drawn on top of the extracted artwork.
   const layer=r.fin.layer;
   layer.getContext('2d').clearRect(0,0,layer.width,layer.height);
   assert.equal(sample(.6).weight,0,f.id+' drew an extra fin')
  }else projecting++;
  let upper=0,lower=0;
  for(let k=3;k<a.body.length;k+=4){
   const delta=Math.abs(a.body[k]-b.body[k]);
   if(delta<16)continue;
   const x=((k>>2)%r.picture.width-r.border)/r.w;
   const y=(Math.floor((k>>2)/r.picture.width)-r.border)/r.h;
   if(x<.17||x>.93)assert.fail(f.id+' moved the nose or tail');
   if(y<.5)upper++;else lower++
  }
  assert(upper>4,f.id+' dorsal fin stayed still');
  assert(lower>4,f.id+' lower fin stayed still')
 }
 console.log('PASS 64 normal and accelerated poses per species with no compressed, stretched or inverted triangles outside the area limits');
 console.log('PASS independent fin strokes on',fish.length,'species,',layered,'single-source side fins and',projecting,'projecting pectorals')
})().catch(e=>{console.error(e);process.exitCode=1})
