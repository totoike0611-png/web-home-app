import * as THREE from './vendor/avatar-lib.mjs?v=29';
const {GLTFLoader,VRMLoaderPlugin,VRMUtils}=THREE;
import {CompanionGazeController} from './vendor/window-box-standalone.mjs?v=29';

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

// 窓側の通路を原点にし、机と椅子はすべてアバターの後方に置く。
function createInterior(){
  const interior=new THREE.Group();
  const blocks=[];
  function box(color,x,y,z,w,h,d){
    blocks.push({color,x,y,z,w,h,d});
  }
  const wood=0x98603e,oak=0xe0aa69,steel=0x59656a,trim=0xf5dfbb;
  box(0xffebcb,1.5,1.6,-8.55,6.6,3.2,.1);
  box(0xe4d8c5,1.5,3.25,-3.25,6.6,.1,10.5);
  box(0xeadbc1,4.8,1.6,-3.25,.1,3.2,10.5);
  for(let i=0;i<33;i++)
    box([0xb77c51,0xca905e,0xc38959][i%3],-1.7+i*.2,-.05,-3.25,.198,.1,10.5);
  box(wood,1.5,.09,-8.45,6.6,.18,.1);
  // 黒板、木枠、チョーク受けと黒板消し
  box(wood,1.35,1.62,-8.4,4.7,1.56,.12);
  box(0x21564e,1.35,1.62,-8.32,4.58,1.44,.05);
  box(oak,1.35,.86,-8.24,4.75,.05,.22);
  box(0x344460,1.65,.93,-8.22,.2,.09,.09);
  for(let i=0;i<3;i++)box(trim,1.1+i*.13,.9,-8.2,.09,.025,.03);
  // 窓の外の夕空と遠景。窓枠から離して視差をつける。
  box(0xe9ccab,-1.8,.42,-3.25,.12,.84,10.5);
  box(trim,-1.8,3,-3.25,.12,.4,10.5);
  for(const y of [.85,2.19,2.8])box(trim,-1.76,y,-3.25,.14,.06,10.5);
  box(oak,-1.7,.8,-3.25,.28,.065,10.5);
  for(let i=0;i<=14;i++)
    box(trim,-1.76,1.82,-8.5+i*.75,.12,2,i%2?.035:.09);
  const sky=new THREE.Mesh(new THREE.BoxGeometry(.1,10,22),
    new THREE.MeshBasicMaterial({color:0xffdbab}));
  sky.position.set(-5,2,-6);
  interior.add(sky);
  for(let i=0;i<12;i++)box(0xad8990,-4,.3,-12+i,1,1.6+.33*(i%3),.96);
  for(const z of [-1,-4,-7]){
    for(const x of [-.6,1.5,3.6])box(0xfff8df,x,3.14,z,.23,.08,1.6);
    const sun=new THREE.PointLight(0xffab59,5,5);
    sun.position.set(-1.58,1.9,z);
    interior.add(sun);
  }
  for(let row=0;row<5;row++){
    const z=-1.8-row*1.27;
    for(const x of [-.83,.83,2.23,3.63]){
      box(oak,x,.74,z,.74,.05,.48);
      box(wood,x,.65,z,.65,.13,.39);
      box(oak,x,.43,z+.49,.39,.04,.36);
      box(wood,x,.8,z+.67,.42,.17,.04);
      for(const side of [-1,1]){
        for(const end of [-1,1]){
          box(steel,x+side*.3,.34,z+end*.17,.033,.68,.033);
          box(steel,x+side*.16,.21,z+.49+end*.14,.028,.42,.028);
        }
        box(steel,x+side*.16,.59,z+.64,.028,.38,.028);
      }
    }
  }
  // 机の脚などもまとめて描画し、スマートフォンでの描画呼び出しを抑える。
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),blocks.length);
  const matrix=new THREE.Matrix4();
  blocks.forEach(({color,x,y,z,w,h,d},i)=>{
    mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,new THREE.Color(color));
  });
  interior.add(mesh);
  return interior;
}

// 同じ画像を使う複数のマテリアルには縮小結果を共有する。
function limitTextures(scene){
  const scaled=new Map();
  scene.traverse(node=>{
    if(!node.material)return;
    for(const material of [node.material].flat()){
      for(const texture of Object.values(material)){
        if(!texture?.isTexture)continue;
        const image=texture.image;
        if(!image)continue;
        const scale=1024/Math.max(image.width,image.height);
        if(!(scale<1))continue;
        if(!scaled.has(image)){
          const small=document.createElement('canvas');
          small.width=Math.max(1,Math.round(image.width*scale));
          small.height=Math.max(1,Math.round(image.height*scale));
          const ctx=small.getContext('2d');
          if(!ctx)throw new Error('テクスチャ縮小用のメモリ不足');
          ctx.drawImage(image,0,0,small.width,small.height);
          scaled.set(image,small);
        }
        texture.image=scaled.get(image);
        texture.needsUpdate=true;
      }
    }
  });
  for(const image of scaled.keys())image.close?.();
}

export async function startAvatar(room,layer,signal,failed,onReaction,isPlaying,loading=()=>{},ready=()=>{}){
  loading('モデル取得');
  const response=await fetch('https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm',{signal});
  if(!response.ok)throw new Error('VRM HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  if(signal.aborted)return;
  loading('モデル解析');
  const loader=new GLTFLoader();
  loader.register(parser=>new VRMLoaderPlugin(parser));
  const gltf=await loader.parseAsync(bytes,'');
  let renderer,request,interior,restoreTimer;
  let recovering=false,attempts=0;

  function dispose(){
    clearTimeout(restoreTimer);
    cancelAnimationFrame(request);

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
  loading('テクスチャ調整');
  limitTextures(gltf.scene);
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
  scene.background=new THREE.Color(0xffdbab);
  const camera=new THREE.PerspectiveCamera(50,1,.04,26);
  const distance=1.55;
  let halfHeight,halfWidth;
  const headY=bone('head').getWorldPosition(new THREE.Vector3()).y;
  camera.position.set(0,headY-.29,distance);
  loading('WebGL初期化');
  renderer=new THREE.WebGLRenderer({alpha:false,antialias:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const canvas=renderer.domElement;
  renderer.debug.onShaderError=(gl,program)=>{throw new Error(gl.getProgramInfoLog(program)||'シェーダーのリンク失敗')};
  function waitForRestore(){
    if(recovering||signal.aborted)return;
    recovering=true;
    cancelAnimationFrame(request);
    request=null;
    canvas.style.visibility='hidden';
    loading('WebGL切断・復旧待ち');
    restoreTimer=setTimeout(()=>failed(new Error('15秒以内に復旧しませんでした')),15000);
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    waitForRestore();
  },{signal});
  // Three.js の復旧リスナーが GPU 状態を再構築した後に再描画する。
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!recovering)return;
    clearTimeout(restoreTimer);
    recovering=false;
    loading('WebGL復旧');
    if(++attempts>2)return failed(new Error('WebGL切断が繰り返されました'));
    try{
      renderer.resetState();
      renderer.setPixelRatio(1);
      resize();
      draw(performance.now());
    }catch(error){failed(error)}
  },{signal});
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
  layer.append(canvas);
  function resize(){
    const w=layer.clientWidth,h=layer.clientHeight;
    if(!w||!h)throw new Error('表示領域が 0px です');
    const half=Math.max(.69,.33*h/w);
    halfHeight=half;
    halfWidth=half*w/h;
    camera.aspect=w/h;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(half/distance));
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  resize();
  const observer=new ResizeObserver(()=>{try{if(!recovering)resize()}catch(error){failed(error)}});
  observer.observe(layer);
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
    if(recovering||signal.aborted)return;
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
      if(renderer.getContext().isContextLost())return waitForRestore();
      if(!request){
        const rect=canvas.getBoundingClientRect();
        if(!rect.width||!rect.height||!canvas.width||!canvas.height||!renderer.info.render.calls)
          throw new Error('初回描画に失敗しました');
        canvas.style.visibility='';
        ready();
      }
      request=requestAnimationFrame(draw);
    }catch(error){
      if(renderer.getContext().isContextLost())waitForRestore();
      else failed(error);
    }
  }
  loading('描画');
  draw(last);
}
