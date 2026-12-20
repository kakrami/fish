// Render source art through the public renderer at four phases, including a dart.
// No mocked draw calls. A rigid translation could pass a pixel-diff check,
// so compare silhouettes after normalizing for position and overall scale.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {file,fish,start}=require('./fixture.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const cv=createCanvas(390,320),c=cv.getContext('2d');
function shape(){
 const d=c.getImageData(0,0,390,320).data;
 let x0=390,x1=0,area=0;const spans=new Int32Array(390);
 for(let i=0;i<d.length;i+=4)if(d[i+3]>120){
  const x=(i/4)%390;spans[x]++;area++;x0=Math.min(x0,x);x1=Math.max(x1,x)
 }
 assert(area>2200 && x0>0 && x1<389,'Empty or cropped fish');
 const band=(l,h)=>{let sum=0;for(let x=x0;x<=x1;x++){const t=(x-x0)/(x1-x0);if(t>=l&&t<h)sum+=spans[x]}return sum};
 return band(0,.25)/area
}
(async()=>{
 console.log('SHA-256',createHash('sha256').update(file).digest('hex'));
 const {renderer:R,imagesByKey:img}=await start({storage:new Map()});
 const l={heroFish:{x:10,y:12,w:370,h:288},wide:false,w:390,titleY:315};
 const changes=[];
 for(const [i,f] of fish.entries()){
  const samples=[];
  for(const [t,kick] of [[0,0],[.19,1],[.37,1],[1.45,0]]){
   c.clearRect(0,0,390,320);R.swim(c,l,img,fish,i,t,kick);
   assert(R.motionAvailable,f.id+' failed to render');samples.push(shape())
  }
  const range=Math.max(...samples)-Math.min(...samples);
  assert(range>.001,f.id+' has a rigid silhouette');changes.push(range)
 }
 console.log('PASS ',changes.length,'species, four poses each, visible non-rigid motion');
})().catch(e=>{console.error(e);process.exitCode=1});
