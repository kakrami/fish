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
(async()=>{
 const {renderer:R,imagesByKey:img}=await start({rigTest:true});
 let layered=0,projecting=0;
 for(const f of fish){
  const r=R.buildRig(f,img[f.photo]);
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
 console.log('PASS independent fin strokes on',fish.length,'species,',layered,'single-source side fins and',projecting,'projecting pectorals')
})().catch(e=>{console.error(e);process.exitCode=1})
