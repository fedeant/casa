// Render: cielo, sol con sombras, luz rebotada por ambiente, oclusión y exposición automática.
import * as THREE from 'three';
import { clip, rooms, lamps, wall, allMaterials } from './kit.js';
import { PROBES } from './plan.js';
import { sunDir } from './sun.js';
import { NIVEL } from './nivel.js';
import { MEDIDAS } from './medidas.js';

export const roofClip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4)];
export const scene = new THREE.Scene();
export const overlay = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(66, 1, .06, 420);
export let renderer; export const sunV = new THREE.Vector3(.5, .7, .3);
const mix = (a, b, t) => a + (b - a) * t, sat = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const skyU = { sun: { value: sunV }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, disc: { value: 1 }, night: { value: 0 } };
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; uniform vec3 sun,zen,hor,glow,gnd; uniform float disc,night;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y); } float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+3.)*.26+n2(p*4.3+9.)*.14+n2(p*8.7+1.)*.07; }
  void main(){ vec3 v=normalize(d); float y=v.y, m=max(dot(v,sun),0.); vec3 c=mix(hor,zen,pow(clamp(y,0.,1.),.52)); c+=glow*(pow(m,6.)*.35+pow(m,60.)*.7)*smoothstep(-.12,.05,y);
  if(y>.02){ vec2 q=v.xz/(y+.18)*1.25; float k=fb(q+11.); float w=smoothstep(.52,.74,k)*smoothstep(.02,.16,y)*(1.-smoothstep(.55,.95,y)); c=mix(c,(hor*1.3+glow*.34)*(1.02-.3*smoothstep(.6,.85,k)),w*.85); }
  if(night>.01&&y>0.){ vec3 q=floor(v*170.); float s=h(q); c+=night*step(.9985,s)*vec3(.09); }
  c+=disc*glow*smoothstep(.99985,.99994,m)*40.*step(0.,y); c=mix(c,gnd,smoothstep(.01,-.05,y)); gl_FragColor=vec4(c,1.); }` });
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat); skyMesh.frustumCulled = false; skyMesh.renderOrder = -10; scene.add(skyMesh);
const skyScene = new THREE.Scene(), skyCopy = new THREE.Mesh(skyMesh.geometry, skyMat); skyCopy.frustumCulled = false; skyScene.add(skyCopy);

const sun = new THREE.DirectionalLight('#fff', 10); sun.castShadow = true; sun.shadow.mapSize.setScalar([4096, 2048, 1024][NIVEL]); sun.shadow.bias = -.0002; sun.shadow.normalBias = .025; sun.shadow.radius = 1.6; scene.add(sun, sun.target);

const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const sm = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const D = `uniform sampler2D tDepth; uniform mat4 ip; varying vec2 u; vec3 vp(vec2 q){ vec2 s=vec2(textureSize(tDepth,0)); q=(floor(q*s-.25)+.5)/s; vec4 p=ip*vec4(q*2.-1.,texture2D(tDepth,q).x*2.-1.,1.); return p.xyz/p.w; }`;
const aoM = sm(D + `uniform vec2 px; uniform float pr; 
  void main(){ float z=texture2D(tDepth,u).x; if(z>=1.){ gl_FragColor=vec4(1.,1e4,0.,1.); return; } vec3 p=vp(u);
  vec3 r=vp(u+vec2(px.x,0.))-p,l=p-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-p,b=p-vp(u-vec2(0.,px.y)); vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b; vec3 n=normalize(cross(dx,dy));
  float R=.55, s=min(R*pr/-p.z,.22), a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283, o=0.; float asp=px.y/px.x;
  for(int i=0;i<16;i++){ float k=(float(i)+.5)/16.; float g=a+float(i)*2.4; vec2 q=u+vec2(cos(g)/asp,sin(g))*s*k; vec3 w=vp(q)-p; float dd=dot(w,w); o+=max(dot(w,n)-.012+p.z*.0006,0.)/(dd+.012)*max(0.,1.-dd/(R*R))*.17; }
  gl_FragColor=vec4(mix(clamp(1.-o*.42,.4,1.),1.,smoothstep(45.,110.,-p.z)),-p.z,0.,1.); }`, { tDepth: { value: null }, ip: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, pr: { value: 1 } });
const blM = sm(`uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec2 c=texture2D(t,u).xy; float s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=texture2D(t,u+px*float(i)).xy; float k=exp(-abs(q.y-c.y)/(.07*c.y+.03))*(1.-abs(float(i))*.18); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const exM = sm(`uniform sampler2D t,prev; uniform float k; varying vec2 u; void main(){ vec3 s=vec3(0.); float w=0.; for(int y=0;y<16;y++)for(int x=0;x<16;x++){ vec2 q=(vec2(float(x),float(y))+.5)/16.; vec3 c=min(texture2D(t,q).rgb,vec3(6.)); float g=1.1-length(q-.5); s+=log(max(c,vec3(1e-4)))*g; w+=g; } gl_FragColor=vec4(mix(texture2D(prev,vec2(.5)).rgb,s/w,k),1.); }`, { t: { value: null }, prev: { value: null }, k: { value: 1 } });
const fiM = sm(`uniform sampler2D t,ao,ex; uniform float wb,od; varying vec2 u;
  vec3 aces(vec3 c){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(b*c,0.,1.); }
  void main(){ vec3 c=texture2D(t,u).rgb; vec3 av=exp(texture2D(ex,vec2(.5)).rgb); float l=dot(av,vec3(.21,.71,.08)); float e=.4*pow(max(l,.004),-.9)*mix(.87,.7,od); c*=mix(vec3(1.),clamp(vec3(l)/av,.6,1.7),wb)*mix(vec3(1.),vec3(1.05,1.,.86),wb/.6); c*=texture2D(ao,u).x*e; c=aces(c*1.35); c=mix(vec3(dot(c,vec3(.21,.71,.08))),c,mix(1.08,1.1,od));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, ao: { value: null }, ex: { value: null }, wb: { value: 0 }, od: { value: 1 } });
export const view = { indoor: 0, cut: 0 }; let neutral; export const applyLevel = () => { const open = view.cut && !(lamps.on && sunV.y < .02); for (const m of allMaterials()) { const r = rooms[m.userData.room]; if (!r) continue; m.envMap = open ? neutral : r.env; m.envMapIntensity = open ? mix(.03, .5, ss(-.1, .15, sunV.y)) : view.cut ? 2 : m.userData.room === 'galpon' ? 3 : ['bano', 'banosuite'].includes(m.userData.room) && !lamps.on ? 3.2 : m.userData.room === 'distribuidor' && !lamps.on ? 3 : 1.15; } };
let main, aoA, aoB, ex = [], pm, pmSky, cube, skyRT, first = 2;
const HF = THREE.HalfFloatType, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

export function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !NIVEL, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  pm = new THREE.PMREMGenerator(renderer); pmSky = new THREE.PMREMGenerator(renderer); cube = new THREE.CubeCamera(.06, 200, new THREE.WebGLCubeRenderTarget(128, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  for (const id in PROBES) rooms[id] = {}; ex = [rt(1, 1, { minFilter: THREE.NearestFilter }), rt(1, 1, { minFilter: THREE.NearestFilter })];
  renderer.setClearColor('#fff4e6', 1); cube.renderTarget.clear(renderer, true, true, true); neutral = pm.fromCubemap(cube.renderTarget.texture).texture; renderer.setClearColor('#000', 1); cube.renderTarget.clear(renderer, true, true, true); for (const id in PROBES) { rooms[id].rt = pm.fromCubemap(cube.renderTarget.texture); rooms[id].env = rooms[id].rt.texture; }
}
export function resize(w, h, pr) { pr = Math.min(pr, [2, 1.6, 1.1][NIVEL]);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const W = Math.round(w * pr), H = Math.round(h * pr);
  [main, aoA, aoB].forEach(t => { t?.depthTexture?.dispose(); t?.dispose(); }); main = rt(W, H, { samples: [4, 4, 0][NIVEL], depthBuffer: true }); main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); aoA = rt(W >> 1, H >> 1); aoB = rt(W >> 1, H >> 1); aoM.uniforms.px.value.set(2 / W, 2 / H); first = 2;
}

const queue = []; let timer = 0, skyDirty = true;
export const shadowsDirty = () => { renderer.shadowMap.needsUpdate = true; };
export function refreshLight(delay = 160, near = '', solo) { clearTimeout(timer); timer = setTimeout(() => { const ids = Object.keys(PROBES); if (near && PROBES[near]) { ids.splice(ids.indexOf(near), 1); ids.unshift(near); } queue.length = 0; const top = PROBES[near] ? [near, near] : []; if (solo) queue.push(...top); else if (NIVEL) for (const id of [...top.slice(1), ...ids, ...ids]) for (let f = 0; f < 6; f++) queue.push([id, f]); else queue.push(...top, ...ids, ...ids, ...(lamps.on || near ? ids : [])); wakeCb(); }, delay); }
let wakeCb = () => {}; export const onWake = f => wakeCb = f;
export const busy = () => queue.length > 0;
export function setSun(p) { // p: {az, alt}
  sunDir(p, sunV); const a = p.alt * 180 / Math.PI, day = ss(-7, 8, a), low = 1 - ss(2, 28, a), tw = ss(-9, 1, a) * (1 - ss(6, 20, a));
  skyU.zen.value.setRGB(mix(.004, .025, day), mix(.007, .09, day), mix(.02, .43, day)); skyU.hor.value.setRGB(mix(.008, .22, day) + tw * .3, mix(.012, .38, day) - tw * .06, mix(.028, .72, day) - tw * .42); skyU.glow.value.setRGB(1, mix(.86, .42, low), mix(.62, .12, low)).multiplyScalar(ss(-8, 4, a)); skyU.gnd.value.setRGB(.13, .14, .08).multiplyScalar(mix(.01, 1.5, day)); skyU.night.value = 1 - day;
  const k = ss(-.8, 5, a) * mix(1, .75, low); sun.intensity = 11.5 * k; sun.color.setRGB(1, mix(.93, .6, low * low), mix(.8, .3, low * low)); sun.visible = k > .001;
  sun.position.copy(sunV).multiplyScalar(70).add(sun.target.position.set(2, 0, 3)); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const c = sun.shadow.camera; c.position.copy(sun.position); c.up.set(0, 1, 0); if (sunV.y > .99) c.up.set(1, 0, 0); c.lookAt(sun.target.position); c.updateMatrixWorld(); const inv = c.matrixWorldInverse, v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const X of [-26, 35.5]) for (const Y of [-1.7, 6.5]) for (const Z of [-5, 14.8]) { if (X > 30 && Z > 10) continue; v.set(X, Y, Z).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
  Object.assign(c, { left: x0, right: x1, bottom: y0, top: y1, near: Math.max(.5, -z1 - 25), far: -z0 + 2 }); c.updateProjectionMatrix(); shadowsDirty(); skyDirty = true; applyLevel();
}
// En celulares: lo que ocuparía menos de unos píxeles no se dibuja (salvo al rehacer las sombras, que quedan guardadas).
const bola = new THREE.Sphere(), ojo = new THREE.Vector3(); let podado = false;
function podar(cam, alto, px) {
  if (!NIVEL) return; const todo = renderer.shadowMap.needsUpdate || !cam.isPerspectiveCamera; if (todo && !podado) return; podado = !todo;
  const k = todo ? 0 : px / (alto * Math.abs(cam.projectionMatrix.elements[5])); cam.getWorldPosition(ojo);
  scene.traverseVisible(m => { if (!m.isMesh || !m.frustumCulled) return; let v = true; if (!todo) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); bola.copy(g.boundingSphere).applyMatrix4(m.matrixWorld); v = bola.radius > k * (ojo.distanceTo(bola.center) - bola.radius); } m.layers.mask = v ? 1 : 2; });
}
// una de las seis caras del cubo de luz; con la última se arma la luz del ambiente
function cara(f, r) {
  const t = cube.renderTarget, mip = t.texture.generateMipmaps, c = cube.children[f]; if (cube.coordinateSystem !== renderer.coordinateSystem) { cube.coordinateSystem = renderer.coordinateSystem; cube.updateCoordinateSystem(); } cube.updateMatrixWorld();
  podar(c, 128, 1.5); t.texture.generateMipmaps = f === 5 && mip; renderer.setRenderTarget(t, f); renderer.render(scene, c); t.texture.generateMipmaps = mip; if (f === 5) pm.fromCubemap(t.texture, r.rt); renderer.setRenderTarget(null);
}
function capture(id, f = -1) {
  const R = PROBES[id], c0 = clip[0].constant, r0 = roofClip[0].constant; clip[0].constant = roofClip[0].constant = 1e4; skyU.disc.value = 0; for (const m of allMaterials()) { const r = rooms[m.userData.room]; if (r) { m.envMap = r.env; m.envMapIntensity = 1; } } const B = [...allMaterials()].filter(m => m.userData.lamp && lamps.on), hid = hidden.filter(o => o.visible); B.forEach(m => m.emissiveIntensity = 85); hid.forEach(o => o.visible = false);
  cube.position.set(R.probe[0], 1.45, R.probe[1]); renderer.autoClear = true; if (f < 0) cube.update(renderer, scene); else cara(f, rooms[id]); renderer.autoClear = false; if (f < 0) pm.fromCubemap(cube.renderTarget.texture, rooms[id].rt);
  B.forEach(m => m.emissiveIntensity = 7); hid.forEach(o => o.visible = true); clip[0].constant = c0; roofClip[0].constant = r0; skyU.disc.value = 1; applyLevel();
}
export const hidden = []; // auxiliares que no participan de la luz
const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };
export function render(dt) {
  if (skyDirty) { skyDirty = false; skyU.disc.value = 0; const Z = skyU.zen.value, H = skyU.hor.value, z0 = Z.clone(), h0 = H.clone(), dl = ss(-7, 8, Math.asin(sunV.y) * 57.3), warm = (c, a) => { const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l * 1.04, l, l * 1.06), .72 * dl).multiplyScalar(mix(1, a, dl)); }; warm(Z, 4); warm(H, 2); const n = pmSky.fromScene(skyScene, 0, .1, 10); Z.copy(z0); H.copy(h0); skyU.disc.value = 1; skyRT?.dispose(); skyRT = n; scene.environment = n.texture; scene.environmentIntensity = 1.45; }
  if (queue.length) { const q = queue.shift(); if (NIVEL) capture(...q); else capture(q); }
  podar(camera, main.height, 5);
  renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
  aoM.uniforms.tDepth.value = main.depthTexture; aoM.uniforms.ip.value.copy(camera.projectionMatrixInverse); aoM.uniforms.pr.value = camera.projectionMatrix.elements[5] * .5; pass(aoM, aoA);
  for (const [a, b, x, y] of [[aoA, aoB, 1, 0], [aoB, aoA, 0, 1]]) { blM.uniforms.t.value = a.texture; blM.uniforms.px.value.set(x / a.width, y / a.height); pass(blM, b); }
  exM.uniforms.t.value = main.texture; exM.uniforms.prev.value = ex[0].texture; exM.uniforms.k.value = first > 0 ? 1 : 1 - Math.exp(-dt * 3.2); if (first > 0) first--; pass(exM, ex[1]); ex.reverse();
  fiM.uniforms.t.value = main.texture; fiM.uniforms.wb.value += ((view.indoor ? .6 : 0) - fiM.uniforms.wb.value) * (first > 0 ? 1 : .12); fiM.uniforms.od.value += ((view.indoor ? 0 : 1) - fiM.uniforms.od.value) * (first > 0 ? 1 : .12); fiM.uniforms.ao.value = aoA.texture; fiM.uniforms.ex.value = ex[0].texture; pass(fiM, null); renderer.setRenderTarget(null); if (overlay.children.some(o => o.visible)) renderer.render(overlay, camera);
}
// sube cada textura a la placa y suelta la copia; en equipos chicos, además, la achica
const subidas = new Set(); export function* subirTexturas(L, fotos) { const viejas = new Set(), tope = [4096, 512, 384][NIVEL]; for (const t of L) { const m = t.image; if (subidas.has(t) || !fotos && m instanceof HTMLImageElement) continue; const w = m?.naturalWidth || m?.width, h = m?.naturalHeight || m?.height; if (!w || !h || !(m instanceof HTMLImageElement || m instanceof HTMLCanvasElement)) continue; const T = NIVEL && !t.colorSpace ? tope / 2 : tope, q = NIVEL && MEDIDAS[t.name], k = Math.min(1, T / Math.max(w, h), q ? Math.max(Math.min(T, 256) / Math.max(w, h), 800 * q[0] / w, 800 * q[1] / h) : 1); let c = null; if (k < 1) { c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height); t.source.data = c; t.needsUpdate = true; } renderer.initTexture(t); t.source.data = null; subidas.add(t); viejas.add(m).add(c); yield; } for (const q of viejas) if (q instanceof HTMLCanvasElement) q.width = q.height = 0; }
export const snapExposure = () => { first = 2; };
export function setLamps(on) { lamps.on = on; wall.wlOn.value = on ? 1 : 0; for (const m of allMaterials()) if (m.userData.lamp) m.emissiveIntensity = on ? 7 : 0; }
