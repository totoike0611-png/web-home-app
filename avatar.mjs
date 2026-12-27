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
function createMotion(random=Math.random,onAck){
  let time=0,greeting=0,kind="wave",lastTap=-Infinity,ack=null;
  const schedule=()=>time+4+random()*9;
  let next=schedule()+2.6;
  let side=0,end=2.6,previous=null,current=null;
  function tap(zone,direction=0){
    if(time-lastTap<.35)return false;
    lastTap=time;
    previous=current;
    side=direction;
    end=time+2.6;
    kind=zone;
    greeting=time;
    next=schedule()+2.6;
    return true;
  }
  function rub(){
    if(kind!=='head'||time>=end)return false;
    end=Math.max(end,time+1);
    next=Math.max(next,end+4);
    return true;
  }
  function update(dt){
    time+=dt;
    if(time>=next){
      ack={start:time,count:random()<.45?2:1,period:.63+.24*random(),
        depth:.09+.085*random(),tilt:random()<.4?(random()<.5?-1:1):0,
        hand:random()<.24};
      next=schedule()+1.8;
      onAck?.();
    }
    const t=time-greeting;
    const active=smooth(t/.24)*smooth((end-time)/.55);
    const lift=kind==='wave'?smooth(t/.4)*smooth((end-time)/.55):0;
    const pet=kind==='head'?active:0;
    const nuzzle=pet*Math.sin(t*6);
    const cheek=kind==='cheek'?smooth(t/.16)*smooth((1.45-t)/.8):0;
    const guard=kind==='guard'?smooth(t/.32)*smooth((1.85-t)/.75):0;
    const startle=kind==='body'||kind==='guard'?smooth(t/.12)*smooth((.92-t)/.6):0;
    const jump=kind==='body' ? .075*pulse(t/.48):0;
    const wave=pulse((t-.42)/1.7)*Math.sin((t-.42)*Math.PI*3.5);
    const bow=.08*pet+.19*(kind==='wave'?1:0)*pulse((t-.25)/1.52);
    let dip=lift*.105*pulse((t-.52)/.92)-.11*startle,mouth=.8*startle,lean=0,small=0;
    if(ack){
      const age=time-ack.start;
      const fade=greeting>=ack.start?1-smooth(t/.24):1;
      const phase=age/ack.period;
      const beat=fade*(pulse(phase)+(ack.count===2 ? .74*pulse(phase-1) : 0));
      dip+=ack.depth*beat;
      mouth+=.24*beat;
      lean=.12*ack.tilt*fade*pulse(age/1.8);
      if(ack.hand)small=fade*pulse(age/1.6);
      if(age>=1.8||fade===0)ack=null;
    }
    const sway=Math.sin(time*.94),breath=Math.sin(time*1.65);
    const pose={breath,roll:.032*sway+.07*nuzzle,bow,dip,mouth,jump,startle,
      squint:.58*pet+.26*cheek,smile:.95*active*(1-startle),
      yaw:.034*Math.sin(time*.73),tilt:.028*Math.sin(time*1.17)+lean+side*.19*cheek+.21*pet+.09*nuzzle,
      arms:[1,-1].map(sign=>{
        const raise=sign<0?lift:0;
        const flick=sign<0?small:0;
        const swing=.056*Math.sin(time*1.42+sign*.6);
        const rest=sign*1.326+.02*sway;
        // 両肘を前に出し、前腕を胸の前で内側へ向ける。
        if(guard){
          const mix=(a,b)=>a+(b-a)*guard;
          return {x:mix(swing,.32),y:-sign*2.35*guard,
            z:mix(rest,sign*1.28),elbow:sign*mix(.157,-2.18)};
        }
        // 右肘を前に出し、前腕を立てて肘を中心に振る。
        return {x:swing*(1-raise)-.12*raise+.18*flick,
          y:.87*raise+.36*flick,z:rest*(1-raise)-1.06*raise+.14*flick-sign*.52*startle,
          elbow:sign*.157*(1-raise)+raise*(2.43+.48*wave)-sign*.78*startle
            +flick*(.88+.16*Math.sin(time*11))};
      })};
    // 反応を切り替えるときも直前の姿勢から滑らかにつなぐ。
    if(t>=.24)previous=null;
    if(previous){
      const weight=smooth(t/.24);
      function blend(from,to){
        for(const key in to){
          if(typeof to[key]==='number')to[key]=from[key]+(to[key]-from[key])*weight;
          else blend(from[key],to[key]);
        }
      }
      blend(previous,pose);
    }
    current=pose;
    return pose;
  }
  return {tap,rub,update};
}

// 正射影をモデルの距離に戻し、動く頭と両肩を基準に判定する。
function touchZone(dx,down,lateral,below,width){
  const x=Math.abs(dx);
  if(x<.16&&down>=-.25&&down<.055){
    if(down<-.085)return 'head';
    return 'cheek';
  }
  if(lateral<width*.76&&below>=.05&&below<.23)return 'guard';
  if(lateral<width+.095&&below>=-.06&&below<.49)return 'body';
  if(lateral<width+.16&&below>=-.1&&below<.94)return 'wave';
  return null;
}

// アバターを原点に、奥の壁まで約3.3m。手前は画面に向けて開ける。
function createInterior(){
  const interior=new THREE.Group();
  const cube=new THREE.BoxGeometry();
  function box(color,x,y,z,w,h,d){
    const mesh=new THREE.Mesh(cube,new THREE.MeshStandardMaterial({color}));
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    interior.add(mesh);
    return mesh;
  }
  box(0x718aa4,0,1.25,-3.35,2,2.5,.1);
  box(0x9aaec3,0,2.55,-.65,2,.1,5.5);
  box(0x766b69,0,-.06,-.65,2,.1,5.5);
  for(let i=0;i<10;i++)
    box(i%2?0x998783:0xa18e85,(i-4.5)*.19,-.01,-.65,.188,.02,5.5);
  const trim=0xc3d3df;
  for(const side of [-1,1]){
    box(0x657d99,side,1.25,-.65,.1,2.5,5.5);
    box(trim,side*.93,.05,-.65,.04,.1,5.5);
  }
  box(trim,0,.05,-3.27,1.9,.1,.06);

  // 雪空と窓枠。外の雪をガラスから離し、桟越しに視差をつける。
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(1.45,1.44),
    new THREE.MeshBasicMaterial({color:0xa6d6fa}));
  sky.position.set(-.1,1.44,-3.28);
  interior.add(sky);
  const flakes=[];
  for(let i=0;i<90;i++)
    flakes.push(-.78+Math.random()*1.36,.78+Math.random()*1.32,-3.26+Math.random()*.07);
  const snow=new THREE.BufferGeometry();
  snow.setAttribute('position',new THREE.Float32BufferAttribute(flakes,3));
  interior.add(new THREE.Points(snow,new THREE.PointsMaterial({size:.014})));
  for(const x of [-.82,-.1,.62])box(trim,x,1.44,-3.15,.04,1.48,.07);
  for(const y of [.72,1.65,2.16])box(trim,-.1,y,-3.15,1.48,.04,.07);
  box(0xe0dbd7,-.1,.68,-3.1,1.6,.06,.26);
  box(0xaf9587,-.04,2.28,-2.95,1.78,.035,.035);
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const fold=box(i%2?0x8996bc:0xaebbd5,-.06+side*(.54+i*.038),
        1.23,-2.95,.055,2.05,.04);
      fold.rotation.y=side*(i%2?.7:-.7);
      fold.rotation.z=-side*.045;
    }
  }
  const glow=new THREE.PointLight(0xc1e6ff,4,4);
  glow.position.set(-.32,1.52,-2.68);
  interior.add(glow);
  for(const [radius,color,y] of [[.82,0x526784,.013],[.76,0xb5bccd,.017],[.73,0x788eac,.021]]){
    const rug=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.024,48),
      new THREE.MeshStandardMaterial({color}));
    rug.position.set(0,y,-1.03);
    rug.scale.z=1.55;
    interior.add(rug);
  }
  // 窓辺の小さな木製チェストと読書灯
  box(0x846859,.61,.31,-2.37,.61,.62,.48);
  for(const y of [.17,.45]){
    box(0xb38f77,.61,y,-2.12,.56,.25,.03);
    box(0xe1c292,.61,y,-2.09,.11,.025,.04);
  }
  box(0xd1bca0,.61,.78,-2.36,.04,.32,.04);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.11,.17,.21,24),
    new THREE.MeshBasicMaterial({color:0xffdfb3}));
  shade.position.set(.61,.99,-2.36);
  const lamp=new THREE.PointLight(0xffbf81,.65,1.4);
  lamp.position.set(.61,.86,-2.34);
  interior.add(shade,lamp);
  return interior;
}

export async function startAvatar(room,portrait,signal,failed,onReaction,isPlaying){
  const response=await fetch('https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm',{signal});
  if(!response.ok)throw new Error('VRM HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  signal.throwIfAborted();
  const loader=new GLTFLoader();
  loader.register(parser=>new VRMLoaderPlugin(parser));
  const gltf=await loader.parseAsync(bytes,'');
  let renderer,request,interior;
  function dispose(){
    cancelAnimationFrame(request);
    portrait.hidden=false;
    renderer?.domElement.remove();
    VRMUtils.deepDispose(gltf.scene);
    if(interior)VRMUtils.deepDispose(interior);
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
  const surprised=vrm.expressionManager.getExpression('surprised');
  const vowel=['aa','a'].find(name=>vrm.expressionManager.getExpression(name));
  let acknowledgements=0;
  const motion=createMotion(Math.random,()=>{
    if(++acknowledgements%3===0)onReaction('ack');
  });
  const scene=new THREE.Scene();
  const light=new THREE.DirectionalLight(0xfff5ec,2);
  light.position.set(1,2,3);
  scene.add(vrm.scene,new THREE.HemisphereLight(0xffffff,0xddeaff,1.7),light);
  interior=createInterior();
  scene.add(interior);
  scene.background=new THREE.Color(0x708aa5);
  const camera=new THREE.PerspectiveCamera(50,1,.04,12);
  const distance=1.55;
  let halfHeight,halfWidth;
  const headY=bone('head').getWorldPosition(new THREE.Vector3()).y;
  camera.position.set(0,headY-.29,distance);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const canvas=renderer.domElement;
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:auto';
  canvas.addEventListener('webglcontextlost',failed,{signal});
  canvas.className='avatar3d';
  const project=node=>node.getWorldPosition(new THREE.Vector3()).project(camera);
  function hit(event){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    const head=project(bone('head'));
    const [left,right]=arms.map(arm=>project(arm.upper));
    const x=((event.clientX-rect.left)*2/rect.width-1);
    const y=1-(event.clientY-rect.top)*2/rect.height;
    const dx=(x-head.x)*halfWidth;
    const down=(head.y-y)*halfHeight;
    const lateral=Math.abs(x-(left.x+right.x)/2)*halfWidth;
    const below=((left.y+right.y)/2-y)*halfHeight;
    const width=Math.abs(left.x-right.x)*halfWidth/2;
    const zone=touchZone(dx,down,lateral,below,width);
    return zone?{zone,side:dx<0?-1:1}:null;
  }
  let press=null;
  canvas.addEventListener('pointerdown',event=>{
    if(press||!event.isPrimary||event.button!==0)return;
    const target=hit(event);
    if(!target)return;
    press={...target,id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  },{signal});
  canvas.addEventListener('pointermove',event=>{
    if(press?.id!==event.pointerId)return;
    const dx=Math.abs(event.clientX-press.x),dy=Math.abs(event.clientY-press.y);
    if(Math.max(dx,dy)>10)press.moved=true;
    if(press.zone!=='head'||dx<4||dx<dy||hit(event)?.zone!=='head')return;
    press.x=event.clientX;
    press.y=event.clientY;
    if(!motion.rub()){
      if(!motion.tap('head'))return;
      onReaction('head');
    }
    press.rubbing=true;
  },{signal});
  canvas.addEventListener('pointerup',event=>{
    if(press?.id!==event.pointerId)return;
    const tap=press;
    press=null;
    if(!tap.rubbing&&!tap.moved&&hit(event)&&motion.tap(tap.zone,tap.side))
      onReaction(tap.zone);
  },{signal});
  for(const name of ['pointercancel','lostpointercapture']){
    canvas.addEventListener(name,event=>{
      if(press?.id===event.pointerId)press=null;
    },{signal});
  }
  room.classList.add('avatar-active');
  signal.addEventListener('abort',()=>room.classList.remove('avatar-active'),{once:true});
  portrait.after(canvas);
  function resize(){
    const w=room.clientWidth||1,h=room.clientHeight||1;
    const half=Math.max(.69,.33*h/w);
    halfHeight=half;
    halfWidth=half*w/h;
    camera.aspect=w/h;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(half/distance));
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
      const view=room.hasAttribute('disabled')?null:eye;
      // 視点を平行移動し、投影中心を補正して z=0 の表示倍率とタッチ座標を保つ。
      const gain=1-Math.exp(-12*dt);
      const offset=value=>THREE.MathUtils.clamp(value/Math.max(100,view.z),-.45,.45);
      camera.position.x+=((view?offset(view.x):0)-camera.position.x)*gain;
      const centerY=headY-.29;
      camera.position.y+=(centerY+(view?offset(view.y):0)-camera.position.y)*gain;
      camera.projectionMatrix.elements[8]=-camera.position.x/halfWidth;
      camera.projectionMatrix.elements[9]=-(camera.position.y-centerY)/halfHeight;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const target=view||pointer||front;
      const pose=gaze.update(origin,target,dt);
      const m=motion.update(dt);
      spine.rotation.set(-m.bow,0,m.roll);
      vrm.scene.position.y=.008*m.breath+m.jump;
      arms.forEach(({sign,shoulder,baseZ,upper,lower},i)=>{
        if(shoulder)shoulder.rotation.z=baseZ-sign*.032*m.breath;
        const arm=m.arms[i];
        upper.rotation.set(arm.x,arm.y,arm.z);
        lower.rotation.z=arm.elbow;
      });
      // お辞儀の一部を首で戻し、残る下向きの動きを目で補う。
      neck.rotation.set(-pose.headPitchRad-m.dip+.55*m.bow,
        pose.headYawRad+m.yaw,m.tilt,'YXZ');
      if(surprised)vrm.expressionManager.setValue('surprised',m.startle);
      if(smile)vrm.expressionManager.setValue(smile,m.smile);
      if(vowel){
        const lips=.68*Math.sin(now*.014)**2*(.82+.18*Math.sin(now*.009));
        vrm.expressionManager.setValue(vowel,isPlaying?.()?lips:m.mouth);
      }
      vrm.lookAt.yaw=pose.pupilX*90;
      vrm.lookAt.pitch=-pose.pupilY*90+THREE.MathUtils.radToDeg(.7*(m.dip+.45*m.bow));
      if(now>blink+100)blink=now+2800+Math.random()*2600;
      vrm.expressionManager.setValue('blink',Math.max(m.squint,1-Math.abs(now-blink)/100));
      vrm.update(dt);
      renderer.render(scene,camera);
      portrait.hidden=true;
      request=requestAnimationFrame(draw);
    }catch{failed()}
  }
  draw(last);
}
