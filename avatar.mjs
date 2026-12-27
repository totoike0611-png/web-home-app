import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';
import {CompanionGazeController} from './vendor/window-box-standalone.mjs';

// 各時刻の姿勢を絶対角で求め、フレームをまたいで回転を加算しない。
function smooth(t){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}
function pulse(t){
  return t>0&&t<1?Math.sin(Math.PI*t)**2:0;
}
function createMotion(random=Math.random){
  let time=0,greeting=0,ack=null;
  const schedule=()=>time+4+random()*9;
  let next=schedule()+2.6;
  function tap(){
    if(time-greeting<2.6)return;
    greeting=time;
    next=schedule()+2.6;
  }
  function update(dt){
    time+=dt;
    if(time>=next){
      ack={start:time,count:random()<.45?2:1,period:.63+.24*random(),
        depth:.09+.085*random(),tilt:random()<.4?(random()<.5?-1:1):0,
        hand:random()<.24};
      next=schedule()+1.8;
    }
    const t=time-greeting;
    const lift=smooth(t/.63)*smooth((2.6-t)/.68);
    const wave=pulse((t-.42)/1.7)*Math.sin((t-.42)*Math.PI*3.5);
    const bow=.19*pulse((t-.25)/1.52);
    let dip=.105*pulse((t-.52)/.92),mouth=0,lean=0,small=0;
    if(ack){
      const age=time-ack.start;
      const fade=greeting>=ack.start?1-smooth(t/.24):1;
      const phase=age/ack.period;
      const beat=fade*(pulse(phase)+(ack.count===2 ? .74*pulse(phase-1) : 0));
      dip+=ack.depth*beat;
      mouth=.24*beat;
      lean=.12*ack.tilt*fade*pulse(age/1.8);
      if(ack.hand)small=fade*pulse(age/1.6);
      if(age>=1.8||fade===0)ack=null;
    }
    const sway=Math.sin(time*.94),breath=Math.sin(time*1.65);
    return {breath,roll:.032*sway,bow,dip,mouth,smile:.78*lift,
      yaw:.034*Math.sin(time*.73),tilt:.028*Math.sin(time*1.17)+lean,
      arms:[1,-1].map(sign=>{
        const raise=sign<0?lift:0;
        const flick=sign<0?small:0;
        const swing=.056*Math.sin(time*1.42+sign*.6);
        const rest=sign*1.326+.02*sway;
        // 右肘を前に出し、前腕を立てて肘を中心に振る。
        return {x:swing*(1-raise)-.12*raise+.18*flick,
          y:.87*raise+.36*flick,z:rest*(1-raise)-1.06*raise+.14*flick,
          elbow:sign*.157*(1-raise)+raise*(2.43+.34*wave)
            +flick*(.88+.16*Math.sin(time*11))};
      })};
  }
  return {tap,update};
}

export async function startAvatar(room,portrait,signal,failed){
  const response=await fetch('https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm',{signal});
  if(!response.ok)throw new Error('VRM HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  signal.throwIfAborted();
  const loader=new GLTFLoader();
  loader.register(parser=>new VRMLoaderPlugin(parser));
  const gltf=await loader.parseAsync(bytes,'');
  let renderer,request;
  function dispose(){
    cancelAnimationFrame(request);
    portrait.hidden=false;
    renderer?.domElement.remove();
    VRMUtils.deepDispose(gltf.scene);
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  // parseAsync はキャンセルできない。古いセッションは表示に触れない。
  if(signal.aborted){
    VRMUtils.deepDispose(gltf.scene);
    return;
  }
  signal.addEventListener('abort',dispose,{once:true});
  const vrm=gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  const bone=name=>vrm.humanoid.getNormalizedBoneNode(name);
  const neck=bone('neck')||bone('head');
  // rotateVRM0 はルートを回す。ローカルでは左腕が -X、右腕が +X に伸びる。
  const spine=bone('spine');
  const arms=['left','right'].map((side,i)=>{
    const shoulder=bone(side+'Shoulder');
    return {sign:i===0?1:-1,shoulder,baseZ:shoulder?.rotation.z,
      upper:bone(side+'UpperArm'),lower:bone(side+'LowerArm')};
  });
  const smile=['happy','joy'].find(name=>vrm.expressionManager.getExpression(name));
  const vowel=['aa','a'].find(name=>vrm.expressionManager.getExpression(name));
  const motion=createMotion();
  const scene=new THREE.Scene();
  const light=new THREE.DirectionalLight(0xfff5ec,2);
  light.position.set(1,2,3);
  scene.add(vrm.scene,new THREE.HemisphereLight(0xffffff,0xddeaff,1.7),light);
  const camera=new THREE.OrthographicCamera();
  const headY=bone('head').getWorldPosition(new THREE.Vector3()).y;
  camera.position.set(0,headY-.29,3);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const canvas=renderer.domElement;
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:auto';
  canvas.addEventListener('webglcontextlost',failed,{signal});
  canvas.className='avatar3d';
  canvas.addEventListener('click',()=>{
    motion.tap();
    document.getElementById('charTap').click();
  },{signal});
  portrait.after(canvas);
  function resize(){
    const w=room.clientWidth||1,h=room.clientHeight||1;
    const half=Math.max(.69,.33*h/w);
    Object.assign(camera,{top:half,bottom:-half,left:-half*w/h,right:half*w/h});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(room);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});

  const gaze=new CompanionGazeController({eyeLineOffset:0});
  const origin={x:0,y:0,z:0},front={x:0,y:0,z:1};
  let eye=null,pointer=null;
  room.addEventListener('wb-frame',({detail})=>{
    eye=detail.activeSource==='idle'?null:detail.eye;
  },{signal});
  window.addEventListener('pointermove',event=>{
    const rect=room.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    pointer={x:(event.clientX-rect.left)/rect.width-.5,
      y:.4-(event.clientY-rect.top)/rect.height,z:.85};
  },{signal,passive:true});
  window.addEventListener('pointerout',event=>{
    if(!event.relatedTarget)pointer=null;
  },{signal});
  let last=performance.now(),blink=last+3000;
  function draw(now){
    try{
      const dt=Math.min(.05,Math.max(0,(now-last)/1000));
      last=now;
      const target=(!room.hasAttribute('disabled')&&eye)||pointer||front;
      const pose=gaze.update(origin,target,dt);
      const m=motion.update(dt);
      spine.rotation.set(-m.bow,0,m.roll);
      vrm.scene.position.y=.008*m.breath;
      arms.forEach(({sign,shoulder,baseZ,upper,lower},i)=>{
        if(shoulder)shoulder.rotation.z=baseZ-sign*.032*m.breath;
        const arm=m.arms[i];
        upper.rotation.set(arm.x,arm.y,arm.z);
        lower.rotation.z=arm.elbow;
      });
      // お辞儀の一部を首で戻し、残る下向きの動きを目で補う。
      neck.rotation.set(-pose.headPitchRad-m.dip+.55*m.bow,
        pose.headYawRad+m.yaw,m.tilt,'YXZ');
      if(smile)vrm.expressionManager.setValue(smile,m.smile);
      if(vowel)vrm.expressionManager.setValue(vowel,m.mouth);
      vrm.lookAt.yaw=pose.pupilX*90;
      vrm.lookAt.pitch=-pose.pupilY*90+THREE.MathUtils.radToDeg(.7*(m.dip+.45*m.bow));
      if(now>blink+100)blink=now+2800+Math.random()*2600;
      vrm.expressionManager.setValue('blink',Math.max(0,1-Math.abs(now-blink)/100));
      vrm.update(dt);
      renderer.render(scene,camera);
      portrait.hidden=true;
      request=requestAnimationFrame(draw);
    }catch{failed()}
  }
  draw(last);
}
