// Check the actual motion used by the renderer at 30 samples per second.
// A full-image diff alone would also pass if the profile just floated.
const {start,fish}=require('./fixture.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {renderer:R,imagesByKey:img}=await start({rigTest:true});
 let boundaries=0;
 for(const f of fish){
  const r=R.buildRig(f,img[f.photo]);
  let prev,prevTime,propel=false,coast=false,brake=false,rest=false;
  const lengths=new Set();
  for(let i=0;i<=600;i++){
   const t=i/30,m=R.bout(r,t,0);
   assert(Object.values(m).every(Number.isFinite),f.id+' invalid motion');
   lengths.add(m.duration);
   if(prev){
    const dx=m.advance-prev.advance;
    assert(Math.abs(dx)<.05&&Math.abs(m.level-prev.level)<.05,f.id+' position jump');
    if(m.drive>.3){
     assert(dx>=-1e-7,f.id+' drifting backward during propulsion');
     if(dx>.005)propel=true
    }
    if(m.drive===0&&dx>.002)coast=true;
    if(m.brake>.85&&m.effort>.8)brake=true;
    if(m.drive===0&&Math.abs(dx)<.001&&m.brake<.05)rest=true;
    if(m.age<prev.age){
     const boundary=t-m.age/r.pace;
     assert(boundary>=prevTime-1e-6&&boundary<=t);
     const a=R.bout(r,boundary-.00001,1),b=R.bout(r,boundary+.00001,1);
     for(const k of ['phase','stroke','rest']){
      assert(Math.abs(Math.sin(a[k])-Math.sin(b[k]))<.001&&Math.abs(Math.cos(a[k])-Math.cos(b[k]))<.001,f.id+' discontinuity during tap at '+k)
     }
     boundaries++
    }
   }
   prev=m;prevTime=t
  }
  assert(propel&&coast&&brake&&rest&&lengths.size>=2,f.id+' incomplete swim cycle');
 }
 console.log('PASS',fish.length,'species swim, glide, brake and hover;',boundaries,'smooth bout transitions during taps')
})().catch(err=>{console.error(err);process.exitCode=1})
