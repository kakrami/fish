// Guard the actual fish silhouette over a complete idle cycle, including times
// where the original auto-turn collapsed the profile to a fraction of its width.
const {start,fish}=require('./fixture.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
(async()=>{
 const a=await start({storage:new Map()}),canvas=createCanvas(320,260),ctx=canvas.getContext('2d');
 const layout={heroFish:{x:10,y:8,w:300,h:244},wide:false,w:320,titleY:260};
 for(const id of ['yellow-lab','angelfish','guppy','pygmy-cory','upside-down-catfish','kuhli-loach']){
  const f=fish.find(item=>item.id===id);
  let min=Infinity,max=0,prev,maxJump=0;
  for(let i=0;i<=64;i++){
   ctx.clearRect(0,0,320,260);
   a.renderer.swim(ctx,layout,a.imagesByKey,[f],0,i*.25);
   const px=ctx.getImageData(0,0,320,260).data;
   let left=320,right=-1;
   for(let p=3;p<px.length;p+=4)if(px[p]>125){
    const x=(p>>2)%320;left=Math.min(left,x);right=Math.max(right,x)
   }
   assert(left>0&&right<319&&left<right,id+' empty or clipped');
   const width=right-left;
   min=Math.min(width,min);max=Math.max(width,max);
   if(prev!==undefined)maxJump=Math.max(maxJump,Math.abs(right-prev));prev=right
  }
  console.log(id,'minimum width ratio',(min/max).toFixed(3),'max nose shift',maxJump);
  assert(min/max>.85&&maxJump/max<.075,id+' lost side profile or moved abruptly')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
