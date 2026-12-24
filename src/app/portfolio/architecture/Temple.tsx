"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

// A Doric temple as distance functions, shaded with printed dots. No models, no 3D library.
const shader = `
precision highp float;
uniform vec2 size; uniform float at, built, cell; uniform sampler2D head;
const vec3 INK=vec3(.051), PAPER=vec3(.94,.9,.816), SUN=vec3(.518,.588,.949);
const float DEPTH=22.;

float box(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }

float column(vec3 p){
  float r=length(p.xz), y=clamp(p.y,0.,5.);
  float R=mix(.56,.43,y/5.)+.03*sin(y*.63);
  float d=(r-R+.045*abs(cos(atan(p.z,p.x)*8.)))*.8;
  d=max(d,abs(p.y-2.5)-2.5);
  d=min(d,max(r-mix(.43,.74,clamp((p.y-4.95)/.35,0.,1.)),abs(p.y-5.12)-.18)*.75);
  return min(d,box(p-vec3(0,5.42,0),vec3(.78,.13,.78)));
}

float map(vec3 p){
  float ax=abs(p.x), late=1.-built;
  // steps
  float d=box(p-vec3(0,-.2,-DEPTH*.5),vec3(6.9,.2,DEPTH*.5+1.3));
  d=min(d,box(p-vec3(0,-.6,-DEPTH*.5),vec3(7.5,.2,DEPTH*.5+1.9)));
  d=min(d,box(p-vec3(0,-1.,-DEPTH*.5),vec3(8.1,.2,DEPTH*.5+2.5)));
  // columns rise out of the floor, the outer ones last
  vec3 q=p;
  float row=clamp(floor(-p.z/2.2+.5),0.,10.);
  q.z=p.z+row*2.2;
  float lane=ax<2.2&&(row<.5||row>9.5)?1.1:ax<4.4?3.3:5.5;
  q.x=ax-lane;
  q.y+=6.*smoothstep(0.,1.,clamp(late*2.4-(5.5-lane)*.1-(10.-row)*.03,0.,1.));
  d=min(d,column(q));
  // beams and roof come down on top
  vec3 u=p; u.y-=9.*smoothstep(0.,1.,clamp(late*1.6,0.,1.));
  float ends=min(abs(u.z),abs(u.z+DEPTH));
  d=min(d,box(vec3(u.x,u.y-6.05,ends),vec3(6.2,.5,.62)));
  d=min(d,box(vec3(abs(ax-4.4)-1.1,u.y-6.05,u.z+DEPTH*.5),vec3(.5,.5,DEPTH*.5)));
  float beam=u.z+clamp(floor(-u.z/2.2+.5),0.,10.)*2.2;
  d=min(d,box(vec3(u.x,u.y-6.3,beam),vec3(5.5,.2,.22)));
  d=min(d,box(vec3(u.x,u.y-6.68,ends),vec3(6.7,.13,.95)));
  float slope=(ax*.34+u.y-9.1)*.946;
  float gable=max(max(slope,6.8-u.y),ends-.75);
  float hollow=max(max(slope+.36,7.02-u.y),.35-ends);
  return min(d,max(gable,-hollow));
}

vec3 normal(vec3 p){ vec2 e=vec2(.004,0); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }

void main(){
  vec2 uv=(gl_FragCoord.xy*2.-size)/min(size.x*.9,size.y);
  float ease=at*at*(3.-2.*at);
  vec3 ro=vec3(0,mix(2.1,3.3,ease),mix(19.,-13.5,ease));
  float tilt=mix(.105,.05,ease);
  vec3 rd=normalize(vec3(uv,-1.75));
  rd.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*rd.yz;

  // sun and marble head far behind
  vec3 col=INK;
  float ts=(-46.-ro.z)/rd.z; vec2 s=(ro+rd*ts).xy-vec2(0,6.5);
  col=mix(col,SUN,smoothstep(.06,-.06,length(s)-15.));
  float th=(-29.-ro.z)/rd.z; vec2 h=((ro+rd*th).xy-vec2(0,4.1))/vec2(8.4,10.45)+.5;
  if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.){ vec4 t=texture2D(head,vec2(h.x,1.-h.y)); col=mix(col,t.rgb,t.a); }

  float t=0., d=0.; bool hit=false;
  for(int i=0;i<110;i++){ d=map(ro+rd*t); if(d<.0015*t+.0008){hit=true;break;} t+=d; if(t>48.)break; }
  if(hit){
    vec3 p=ro+rd*t, n=normal(p), l=normalize(vec3(.55,.62,.75));
    float sh=1., k=.06;
    for(int i=0;i<18;i++){ float m=map(p+n*.02+l*k); sh=min(sh,9.*m/k); k+=clamp(m,.08,.7); if(sh<.02)break; }
    float ao=clamp(map(p+n*.35)/.35,0.,1.);
    float lit=max(dot(n,l),0.)*clamp(sh,0.,1.)*.95+(.16+.1*n.y)*ao+.05;
    // 45 degree dot screen: bigger ink dots where it is darker
    vec2 g=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/cell;
    float dot_=.5+.25*(cos(g.x*6.283)+cos(g.y*6.283));
    float ink=smoothstep(-.12,.12,dot_*.9+.05-lit*1.15);
    vec3 paper=mix(PAPER,SUN,clamp((t-14.)/26.,0.,.8));
    col=mix(paper,INK,ink);
  }
  gl_FragColor=vec4(col,1);
}`;

/** Flies from the front of the temple, between the columns, to the head at the far end. */
export function Temple({ p }: { p: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const gl = c.getContext("webgl", { antialias: false });
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"],
      [gl.FRAGMENT_SHADER, shader],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const [size, at, built, cell] = ["size", "at", "built", "cell"].map(u);

    let dirty = true;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const img = new Image();
    img.onload = () => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      dirty = true;
    };
    img.src = "/collage/head.webp";

    const fit = () => {
      // ponytail: at most 1600 pixels wide, so big screens stay smooth. Raise it if the dots look soft.
      const k = Math.min(devicePixelRatio, 1.5, 1600 / c.clientWidth);
      c.width = c.clientWidth * k;
      c.height = c.clientHeight * k;
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(size, c.width, c.height);
      gl.uniform1f(cell, 6 * k);
      dirty = true;
    };
    fit();
    window.addEventListener("resize", fit);

    const start = matchMedia("(prefers-reduced-motion: reduce)").matches ? -1e9 : performance.now() + 150;
    let raf = 0;
    let now = p.get();
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      const b = Math.min(1, Math.max(0, (time - start) / 2200));
      const to = p.get();
      if (!dirty && b === 1 && Math.abs(to - now) < 0.0002) return;
      now += (to - now) * 0.16;
      gl.uniform1f(at, now);
      gl.uniform1f(built, 1 - (1 - b) ** 3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = b < 1;
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    seen.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [p]);

  return <canvas ref={canvas} className="h-full w-full" />;
}
