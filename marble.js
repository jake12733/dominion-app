// Dominion 대리석 배경: 첫 화면(index.html)과 OPCT 새 창(opct-brand.js 가 부름)이 같이 씀. #bg 가 없으면 만들어 맨 뒤에 깖
// 움직이는 검은 대리석 (금·크림 결, 흰 잔금, 금가루, 광택). 무늬는 화면 크기로 한 번만 굽고, 매 장면엔 빛만 더함 (GPU 아낌)
(() => {
  const cv = document.getElementById('bg') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'bg', style: 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none' })), gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return cv.remove();   // shortcut: WebGL 없으면 검은 바탕만, 필요하면 정적 그림으로 대체
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 2D simplex noise: Ashima Arts / Stefan Gustavson (MIT)
  const NOISE = `precision highp float;
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;} vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
  float snoise(vec2 v){const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
    vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx); vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
    vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
    vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
    vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
    vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
    m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
    vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.0*dot(m,g);}
  float fbm(vec2 p){float s=0.0,a=0.5; for(int i=0;i<6;i++){s+=a*snoise(p); p=p*2.03+vec2(17.1,9.7); a*=0.5;} return s;}
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
  mat2 rot(float a){float c=cos(a),s=sin(a); return mat2(c,-s,s,c);}
  uniform vec2 uRes;`;
  const GEN = `uniform vec2 uSeed;
  // 나란히 흐르는 결 한 묶음: sp 간격 후보 줄 중 일부만 결이 되고, 굵기·끊김·흔들림은 줄마다·길이마다 다름
  float veins(vec2 p, float y, float sp, float wmin, float wmax, float keep, float k, float rough, out float core, out float halo, out float wht){
    float idx=floor(y/sp), fy=(fract(y/sp)-0.5)*sp;
    float on=step(1.0-keep,hash(vec2(idx,k)))*smoothstep(-0.6,-0.1,snoise(vec2(p.x*0.55+k,idx*9.7)));
    float w=mix(wmin,wmax,pow(hash(vec2(idx,k+3.3)),2.0))*(0.45+0.9*smoothstep(-0.5,0.8,snoise(vec2(p.x*0.9+k,idx*3.3))));
    float d=abs(fy-sp*0.14*snoise(vec2(p.x*1.3+k,idx*5.1)))+(rough-0.5)*w*0.8;
    core=on*(1.0-smoothstep(0.0,w*0.3,d)); halo=on*(1.0-smoothstep(w,w*4.0,d)); wht=hash(vec2(idx,k+7.7));
    return on*(1.0-smoothstep(w*0.5,w,d));
  }
  void main(){
    vec2 uv=gl_FragCoord.xy/uRes.y, p=rot(0.6)*(uv*1.3)+uSeed;
    float tb=fbm(p*vec2(0.35,1.0)+vec2(3.0,1.0)), tf=fbm(p*vec2(2.2,3.5)+vec2(8.0,4.0)), y=p.y+0.28*tb+0.05*tf;
    vec3 col=mix(vec3(0.022,0.019,0.017),vec3(0.070,0.058,0.046),smoothstep(-0.4,0.9,fbm(p*vec2(0.9,1.8)+vec2(11.0,3.0))));
    col*=0.85+0.25*smoothstep(-0.7,0.7,fbm(p*0.45-vec2(4.0,2.0)));
    float gr=0.5+0.5*snoise(gl_FragCoord.xy*0.42), gr2=0.5+0.5*snoise(gl_FragCoord.xy*0.11+40.0);
    float c1,h1,c2,h2,e1,e2;
    float v1=veins(p,y,0.46,0.010,0.046,0.7,1.0,gr2,c1,h1,e1);
    float v2=veins(p,y+0.11,0.17,0.002,0.010,0.55,20.0,gr,c2,h2,e2);
    float crack=(1.0-smoothstep(0.0,0.011,abs(snoise(vec2(p.x*0.8,y*6.0)+vec2(30.0,1.0)))))*smoothstep(-0.3,0.5,fbm(p*1.7+vec2(40.0,9.0)));
    vec2 pc=rot(0.75)*p;
    float crack2=(1.0-smoothstep(0.0,0.010,abs(snoise(vec2(pc.x*1.2,(pc.y+0.2*tb)*7.0)+vec2(50.0,5.0)))))*smoothstep(0.1,0.8,fbm(p*1.3+vec2(61.0,3.0)));
    vec3 gold=mix(vec3(0.62,0.45,0.20),vec3(0.90,0.72,0.40),gr), cream=mix(vec3(0.82,0.75,0.60),vec3(0.98,0.94,0.86),gr);
    col+=vec3(0.36,0.24,0.10)*0.35*clamp(h1*0.8+h2*0.3,0.0,1.0);
    col=mix(col,mix(gold,cream,e1*0.55),clamp(v1*(0.6+0.4*gr),0.0,1.0));
    col=mix(col,cream,clamp(c1*(0.45+0.55*gr)*(0.6+0.4*gr2),0.0,1.0));
    col=mix(col,mix(gold,cream,0.3+0.6*e2*gr2),clamp(v2*0.85,0.0,1.0));
    col=mix(col,vec3(0.88,0.85,0.79),clamp(crack*0.7+crack2*0.5,0.0,1.0));
    vec2 cell=floor(gl_FragCoord.xy/2.0), fp=fract(gl_FragCoord.xy/2.0)-(0.2+0.6*vec2(hash(cell+1.7),hash(cell+9.2)));
    float dens=0.015+0.06*smoothstep(0.1,0.9,snoise(p*3.0+80.0))+0.10*(h1+h2), b=hash(cell+3.3);
    col+=vec3(0.85,0.64,0.32)*step(hash(cell),dens)*smoothstep(0.55,0.0,length(fp))*(0.15+0.85*b*b*b)*0.7;
    gl_FragColor=vec4(col,clamp(v1+v2*0.7,0.0,1.0));
  }`;
  const SHOW = `uniform sampler2D uTex; uniform float uT; uniform vec2 uM;
  void main(){
    vec2 uv=gl_FragCoord.xy/uRes;
    float z=1.05+0.02*sin(uT*0.04);
    vec2 c=vec2(0.5)+0.012*vec2(sin(uT*0.023),cos(uT*0.019))+(uM-0.5)*0.008;
    vec4 m=texture2D(uTex,c+(uv-0.5)/z); vec3 col=m.rgb;
    vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y); float d=dot(q,vec2(0.92,0.39))+(uM.x-0.5)*0.12;
    float a1=mod(uT*0.035+1.0,3.2)-0.9, a2=mod(uT*0.035+2.6,3.2)-0.9;
    float L=exp(-pow((d-a1)/0.16,2.0))*0.9+exp(-pow((d-a2)/0.05,2.0))*0.5;
    col+=vec3(1.0,0.92,0.78)*L*0.075+vec3(1.0,0.85,0.5)*m.a*L*0.45;
    col+=vec3(1.0,0.8,0.42)*m.a*pow(0.5+0.5*sin(d*24.0-uT*0.7),14.0)*0.18;
    vec2 g=floor(gl_FragCoord.xy/9.0); float h=hash(g);
    if(h<0.008){vec2 f=fract(gl_FragCoord.xy/9.0)-0.5;
      float tw=pow(0.5+0.5*sin(uT*(0.6+1.8*hash(g+4.0))+h*600.0),8.0);
      float star=smoothstep(0.22,0.0,length(f))+0.5*smoothstep(0.06,0.0,abs(f.x))*smoothstep(0.5,0.0,abs(f.y))+0.5*smoothstep(0.06,0.0,abs(f.y))*smoothstep(0.5,0.0,abs(f.x));
      col+=vec3(1.0,0.88,0.6)*star*tw*0.55;}
    gl_FragColor=vec4(col,1.0);
  }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, NOISE + fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = (n) => gl.getUniformLocation(p, n); return { p, uRes: u('uRes'), uSeed: u('uSeed'), uTex: u('uTex'), uT: u('uT'), uM: u('uM') }; };
  let G, S, tex, fb, W = 0, H = 0, raf = 0, last = 0, rt = 0; const t0 = performance.now(), M = [0.5, 0.5], Mt = [0.5, 0.5];
  function init() {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    G = prog(GEN); S = prog(SHOW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); tex = fb = null;
  }
  function build() {   // 대리석 무늬를 지금 화면 크기로 한 번 굽기 (결 굵기가 화면 높이에 맞춰짐)
    const dpr = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
    if (tex) gl.deleteTexture(tex); if (fb) gl.deleteFramebuffer(fb);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, W, H); gl.useProgram(G.p); gl.uniform2f(G.uRes, W, H); gl.uniform2f(G.uSeed, 3.7, 1.9); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function frame(now) {
    if (!still) raf = requestAnimationFrame(frame);
    if (!still && now - last < 33) return; last = now;   // 초당 30장이면 충분
    M[0] += (Mt[0] - M[0]) * 0.05; M[1] += (Mt[1] - M[1]) * 0.05;
    gl.viewport(0, 0, W, H); gl.useProgram(S.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(S.uTex, 0); gl.uniform2f(S.uRes, W, H); gl.uniform1f(S.uT, still ? 20 : (now - t0) / 1000); gl.uniform2f(S.uM, M[0], M[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const start = () => { try { init(); build(); raf = requestAnimationFrame(frame); } catch (e) { console.warn('대리석 배경 실패', e); cv.remove(); } };
  addEventListener('pointermove', (e) => { Mt[0] = e.clientX / innerWidth; Mt[1] = 1 - e.clientY / innerHeight; }, { passive: true });
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (still) frame(performance.now()); }, 250); });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  cv.addEventListener('webglcontextrestored', start);
  start();
})();
