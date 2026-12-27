import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';
import {CompanionGazeController} from './vendor/window-box-standalone.mjs';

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
  // 上腕は少し外に開き、前腕はほぼ鉛直にする。視線と呼吸は腕に触れない。
  for(const [side,sign] of [['left',1],['right',-1]]){
    bone(side+'UpperArm').rotation.z=sign*THREE.MathUtils.degToRad(76);
    bone(side+'LowerArm').rotation.z=sign*THREE.MathUtils.degToRad(9);
  }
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
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  canvas.addEventListener('webglcontextlost',failed,{signal});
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
      neck.rotation.set(-pose.headPitchRad,pose.headYawRad,0,'YXZ');
      // 首の回転分を除いた視線を角度に変換。
      vrm.lookAt.yaw=pose.pupilX*90;
      vrm.lookAt.pitch=-pose.pupilY*90;
      if(now>blink+100)blink=now+2800+Math.random()*2600;
      vrm.expressionManager.setValue('blink',Math.max(0,1-Math.abs(now-blink)/100));
      vrm.scene.position.y=.006*Math.sin(now*.00165);
      vrm.update(dt);
      renderer.render(scene,camera);
      portrait.hidden=true;
      request=requestAnimationFrame(draw);
    }catch{failed()}
  }
  draw(last);
}
