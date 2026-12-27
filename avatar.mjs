import * as THREE from './vendor/avatar-lib.mjs?v=33';
const {GLTFLoader,VRMLoaderPlugin,VRMUtils}=THREE;
import {CompanionGazeController} from './vendor/window-box-standalone.mjs?v=33';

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

// 同じ画像を使う複数のマテリアルには縮小結果を共有する。
function limitTextures(scene,low=false){
  const seen=new Set();
  const maxSize=low?1024:1280;
  const scaled=new Map();
  scene.traverse(node=>{
    if(!node.material)return;
    for(const material of [node.material].flat()){
      // MToon の map は getter。実体は ShaderMaterial の uniforms にある。
      const uniforms=Object.values(material.uniforms??{}).map(u=>u.value);
      for(const texture of [...Object.values(material),...uniforms]){
        if(!texture?.isTexture)continue;
        const image=texture.image;
        if(!image||seen.has(texture))continue;
        seen.add(texture);
        // 同梱 Three.js の LinearFilter / LinearMipmapLinearFilter。
        // 色空間と拡大フィルタはローダーの指定を保持する。
        texture.generateMipmaps=!low;
        texture.minFilter=low?1006:1008;
        texture.anisotropy=low?1:2;
        texture.needsUpdate=true;
        const scale=maxSize/Math.max(image.width,image.height);
        if(!(scale<1))continue;
        if(!scaled.has(image)){
          const small=document.createElement('canvas');
          small.width=Math.max(1,Math.round(image.width*scale));
          small.height=Math.max(1,Math.round(image.height*scale));
          const ctx=small.getContext('2d');
          if(!ctx)throw new Error('テクスチャ縮小用のメモリ不足');
          ctx.imageSmoothingEnabled=true;
          ctx.imageSmoothingQuality="high";
          ctx.drawImage(image,0,0,small.width,small.height);
          scaled.set(image,small);
        }
        texture.image=scaled.get(image);
      }
    }
  });
  for(const image of scaled.keys())image.close?.();
}

// 内側だけを描く箱。壁際の陰影と足元の影を頂点色に焼き込み、描画は1回。
function whiteRoom(){
  const geometry=new THREE.BoxGeometry(1,2.45,4,12,4,16);
  geometry.translate(0,1.225,0);
  const {position,normal}=geometry.attributes;
  const colors=normal.clone();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)*2,y=position.getY(i),z=position.getZ(i);
    const floor=normal.getY(i)<0;
    const corner=Math.pow(Math.abs(x),6);
    const back=Math.max(0,-z/2)**8;
    let value;
    if(floor){
      const shadow=Math.exp(-5*x*x-10*z*z);
      value=.94-.26*back-.16*corner-.37*shadow;
    }else if(normal.getY(i)>0)value=.99-.12*corner-.13*back;
    else if(normal.getX(i))value=.88+.05*x-.18*back-.14*Math.exp(-4*y);
    else value=.99-.11*corner-.16*Math.exp(-4*y)-.07*(y/2.45)**8;
    colors.setXYZ(i,value-.025,value-.01,value+.012);
  }
  geometry.setAttribute('color',colors);
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  material.side=1; // THREE.BackSide（軽量バンドルでは定数未公開）
  return new THREE.Mesh(geometry,material);
}

export async function startAvatar(room,layer,signal,failed,onReaction,isPlaying,loading=()=>{},ready=()=>{},diag={}){
  loading('モデル取得');
  const response=await fetch('https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm',{signal});
  if(!response.ok)throw new Error('VRM HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  if(signal.aborted)return;
  diag.bytes=bytes.byteLength;
  loading('モデル解析');
  const loader=new GLTFLoader();
  loader.register(parser=>new VRMLoaderPlugin(parser));
  const gltf=await loader.parseAsync(bytes,'');
  let shell;
  let renderer,request,restoreTimer;
  let recovering=false,attempts=0,pending=true;

  function dispose(){
    clearTimeout(restoreTimer);
    cancelAnimationFrame(request);

    renderer?.domElement.remove();
    shell?.geometry.dispose();
    shell?.material.dispose();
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
  shell=whiteRoom();
  scene.add(shell);
  const light=new THREE.DirectionalLight(0xfff5ec,2);
  light.position.set(1,2,3);
  scene.add(vrm.scene,new THREE.HemisphereLight(0xffffff,0xddeaff,1.7),light);
  function applyRoomLight(){
    const color=shell.material.color.set(layer.dataset.color||'#ffffff');
    // 部屋の光を弱めに反映し、夜間も表情を見やすく保つ。
    light.color.set(0xfff5ec).lerp(color,.32);
    light.intensity=2*(.72+.28*color.g);
  }
  applyRoomLight();
  layer.addEventListener('roomlight',applyRoomLight,{signal});
  const camera=new THREE.PerspectiveCamera(50,1,.04,26);
  const distance=1.55;
  let halfHeight,halfWidth;
  const headY=bone('head').getWorldPosition(new THREE.Vector3()).y;
  const centerY=headY-.29;
  camera.position.set(0,centerY,distance);
  loading('WebGL初期化');
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
  const canvas=renderer.domElement;
  const gl=renderer.getContext();
  diag.gl=gl;
  diag.canvas=canvas;
  renderer.setClearColor(0,0);
  renderer.debug.onShaderError=(gl,program)=>{throw new Error(gl.getProgramInfoLog(program)||'シェーダーのリンク失敗')};
  function waitForRestore(){
    if(recovering||signal.aborted)return;
    diag.lost++;
    recovering=true;
    pending=true;
    cancelAnimationFrame(request);
    request=null;
    canvas.style.visibility='hidden';
    loading('WebGL切断・復旧待ち');
    restoreTimer=setTimeout(()=>failed(new Error('15秒以内に描画を再開できませんでした')),15000);
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    waitForRestore();
  },{signal});
  // Three.js の復旧リスナーが GPU 状態を再構築した後に再描画する。
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!recovering)return;
    diag.restored++;
    recovering=false;
    loading('WebGL復旧');
    if(++attempts>2)return failed(new Error('WebGL切断が繰り返されました'));
    try{
      renderer.resetState();
      limitTextures(gltf.scene,true);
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
    shell.scale.x=halfWidth*3.2;
    camera.aspect=w/h;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(half/distance));
    camera.updateProjectionMatrix();
    // 大画面では従来の倍率を超える分だけを制限する。
    const cap=Math.max(1.5,Math.min(1.75,Math.sqrt(1100000/(w*h))));
    const ratio=attempts?1:Math.min(devicePixelRatio,cap);
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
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
      diag.frames++;
      // 合成後はバッファが消去されるため、描画直後に中央の縦一列だけ読む。
      if(!request || diag.frames===10 || diag.frames===60){
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
        if(!w||!h)throw new Error('描画バッファが 0px です');
        const pixels=new Uint8Array(h*4);
        gl.readPixels(Math.floor(w/2),0,1,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const code=gl.getError();
        if(gl.isContextLost())return waitForRestore();
        if(code)throw new Error('WebGL 0x'+code.toString(16));
        let count=0;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i])count++;
        diag.sample=count+'/'+h+' px';
        if(!count)throw new Error('中央列が全て透明');
      }
      if(!request){
        const rect=canvas.getBoundingClientRect();
        if(!rect.width||!rect.height||!canvas.width||!canvas.height||!renderer.info.render.calls)
          throw new Error('初回描画に失敗しました');
        canvas.style.visibility='';
      }else if(pending){
        pending=false;
        clearTimeout(restoreTimer);
        canvas.style.visibility='';
        ready();
      }
      request=requestAnimationFrame(draw);
    }catch(error){
      if(renderer.getContext().isContextLost())waitForRestore();
      else failed(error);
    }
  }
  loading('初回描画');
  draw(last);
}
