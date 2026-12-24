"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { collections } from "@/data/gallery";
import type { Illustration } from "@/types";

/*
 * A curved corridor of paintings. Seen from above the wall is one closed loop: around the outside
 * of a ring, a half circle, back along the inside, another half circle. Everything on the wall is
 * placed by its distance along that loop, so sliding the whole show round is one number: `offset`.
 */
const HALF = 3.1; // half the corridor's width
const ARC = 2.6; // how far the corridor runs either side of the middle, in radians
const WALL = 4.7; // wall height
const HANG = 2.3; // height of the middle of each picture
const GAP = 1.45;
const DEEP = 0.1; // how far each canvas stands off the wall
const FOV = Math.tan((50 * Math.PI) / 360);

type Piece = { s: number; w: number; h: number; room: number; art?: Illustration };

const pieces: Piece[] = [];
let run = 0;
collections.forEach(({ items }, room) => {
  const hang = (w: number, h: number, art?: Illustration) => {
    pieces.push({ s: -(run + w / 2), w, h, room, art }); // you walk towards lower numbers
    run += w + GAP;
  };
  hang(1.7, 2.1);
  for (const art of items) {
    const w = Math.min(Math.sqrt(4.7 / art.aspectRatio), 3.5, 2.55 / art.aspectRatio);
    hang(w, w * art.aspectRatio, art);
  }
});
const LOOP = run;
const RING = (LOOP - 2 * Math.PI * HALF) / (4 * ARC);
const OUTER = 2 * ARC * (RING + HALF);

/** Point on the wall, and the direction it faces, at distance s along the loop. The shader has the same function. */
function path(s: number) {
  s = ((s % LOOP) + LOOP) % LOOP;
  const cap = Math.PI * HALF;
  const inner = 2 * ARC * (RING - HALF);
  const at = (a: number, r: number, face: number) => ({ x: Math.sin(a) * r, z: -Math.cos(a) * r, nx: Math.sin(a) * face, nz: -Math.cos(a) * face });
  const turn = (a: number, t: number) => {
    const x = Math.sin(a) * Math.cos(t) + Math.cos(a) * Math.sin(t);
    const z = -Math.cos(a) * Math.cos(t) + Math.sin(a) * Math.sin(t);
    return { x: Math.sin(a) * RING + x * HALF, z: -Math.cos(a) * RING + z * HALF, nx: -x, nz: -z };
  };
  if (s < OUTER) return at(s / (RING + HALF) - ARC, RING + HALF, -1);
  if ((s -= OUTER) < cap) return turn(ARC, s / HALF);
  if ((s -= cap) < inner) return at(ARC - s / (RING - HALF), RING - HALF, 1);
  return turn(-ARC, Math.PI + (s - inner) / HALF);
}

const KIND = { wall: 0, picture: 1, floor: 2, ceiling: 3, track: 4, edge: 5 };

const vertex = `#version 300 es
precision highp float; precision highp int;
in vec2 a;
uniform mat4 view; uniform vec3 eye; uniform vec4 box; uniform float offset, lift, flip; uniform int kind;
out vec2 uv; out vec3 pos, face;
const float HALF=${HALF.toFixed(4)}, ARC=${ARC.toFixed(4)}, RING=${RING.toFixed(4)}, LOOP=${LOOP.toFixed(4)}, OUTER=${OUTER.toFixed(4)}, WALL=${WALL.toFixed(4)};
void at(float a, float r, float f){ face=vec3(sin(a),0,-cos(a)); pos=face*r; face*=f; }
void turn(float a, float t){ vec3 d=vec3(sin(a),0,-cos(a))*cos(t)+vec3(cos(a),0,sin(a))*sin(t); pos=vec3(sin(a),0,-cos(a))*RING+d*HALF; face=-d; }
void path(float s){
  float cap=3.14159265*HALF, inner=2.*ARC*(RING-HALF);
  if(s<OUTER){ at(s/(RING+HALF)-ARC,RING+HALF,-1.); return; } s-=OUTER;
  if(s<cap){ turn(ARC,s/HALF); return; } s-=cap;
  if(s<inner){ at(ARC-s/(RING-HALF),RING-HALF,1.); return; }
  turn(-ARC,3.14159265+(s-inner)/HALF);
}
void main(){
  uv=a;
  if(kind==1){ path(mod(box.x+offset+(a.x-.5)*box.z,LOOP)); pos+=face*lift; pos.y=box.y+(.5-a.y)*box.w; }
  else if(kind==5){ path(mod(box.x+offset,LOOP)); pos+=face*lift*a.x; pos.y=box.y+(.5-a.y)*box.w; }
  else if(kind==2||kind==3){ pos=vec3(a.x-.5,0,a.y-.5)*2.*(RING+HALF); pos.y=kind==2?0.:WALL; face=vec3(0,1,0); }
  else {
    path(min(a.x,.99999)*LOOP);
    uv=vec2(a.x-offset/LOOP,a.y);
    if(kind==0) pos.y=(1.-a.y)*WALL; else { pos+=face*lift; pos.y=WALL-a.y*.09; }
  }
  pos.y*=flip;
  gl_Position=view*vec4(pos-eye,1);
}`;

const fragment = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; in vec3 pos, face;
uniform vec3 eye; uniform float light, offset, flip, open; uniform int kind; uniform bool ghosts; uniform sampler2D map, grain;
out vec4 color;
const float HALF=${HALF.toFixed(4)}, ARC=${ARC.toFixed(4)}, RING=${RING.toFixed(4)}, LOOP=${LOOP.toFixed(4)}, WALL=${WALL.toFixed(4)}, SKY=4.4;
const vec3 PLASTER=vec3(.87,.835,.775), GLOW=vec3(1.,.83,.58);

/* Troweled plaster: broad clouds, finer smears, and a little relief lit from above */
float plaster(vec2 p){
  vec3 big=texture(grain,p*vec2(.13,.17)).rgb, small=texture(grain,p*vec2(.37,.31)+.3).rgb;
  return 1.+(big.r-.5)*.26+(small.r-.5)*.16+(big.b-.5)*.2+(small.b-.5)*.24+(small.g-.5)*.14;
}
vec2 spin(vec2 p){ float d=offset/(RING+HALF), c=cos(d), s=sin(d); return vec2(p.x*c+p.y*s,p.y*c-p.x*s); }

void main(){
  vec3 to=eye-pos; float away=length(to), alpha=1.;
  bool flat_=kind==2||kind==3;
  if(!flat_){ // walls are only there from the front, and melt away when the camera walks through them
    if(dot(to,face)<0.) discard;
    alpha=smoothstep(.7,2.2,away);
  } else if(length(pos.xz)>RING+HALF) discard;
  vec3 c;
  if(kind==1){
    if(flip>0.){ vec4 t=texture(map,uv); c=t.rgb; alpha*=t.a; }
    else { // in the polished floor: the same picture, out of focus
      vec2 q=(uv-.5)*1.16+.5+(texture(grain,uv*1.7).gb-.5)*.03;
      vec4 t=textureLod(map,q,3.6); c=t.rgb;
      vec2 e=smoothstep(vec2(-.07),vec2(.07),q)*smoothstep(vec2(-.07),vec2(.07),1.-q);
      alpha*=e.x*e.y*t.a;
    }
  }
  else if(kind==5) c=vec3(.8,.78,.74);
  else if(kind==4) c=vec3(.05);
  else if(kind==0){
    vec2 p=vec2(uv.x*LOOP,uv.y*WALL); float up=WALL-p.y;
    p.x*=ceil(LOOP*.13)/(LOOP*.13); // so the texture meets itself at the seam
    vec4 l=flip>0.?texture(map,uv):textureLod(map,uv,3.);
    vec3 lit=vec3(.80,.795,.785)-.1*smoothstep(1.2,0.,p.y)+l.r*vec3(.36,.345,.3);
    lit+=GLOW*(.24*exp(-up*5.)+.05*exp(-up*1.3));
    c=PLASTER*plaster(p)*lit*(1.-.42*l.g);
    c=mix(c,vec3(1.,.93,.78),smoothstep(.075,.05,up)); // light strip along the skirting
    c*=smoothstep(.0,.07,p.y)*.75+.25; // shadow gap under the ceiling
  }
  else {
    float r=length(pos.xz), a=atan(pos.x,-pos.z);
    float outer=RING+HALF-r, inner=r-RING+HALF;
    if(abs(a)>ARC){ vec2 m=RING*vec2(sin(ARC)*sign(a),-cos(ARC)); inner=HALF-length(pos.xz-m); outer=9.; }
    float wall=min(outer,inner<0.?9.:mix(inner,9.,open));
    vec2 p=spin(pos.xz);
    if(kind==3){
      c=PLASTER*plaster(p)*mix(.7,.8,open)*mix(.55,1.,smoothstep(0.,1.6,wall));
      float hole=smoothstep(.04,-.04,r-SKY); // skylight, with a rim and glazing bars
      vec2 g=abs(fract(p/1.1)-.5); float bars=smoothstep(.485,.465,max(g.x,g.y));
      c=mix(c,vec3(.93,.915,.88),smoothstep(.75,.7,r-SKY));
      c=mix(c,mix(vec3(.78,.8,.82),vec3(.97,.985,1.),bars),hole);
      c+=.2*exp(-max(r-SKY,0.)*.5)*(1.-hole);
    } else {
      float m=texture(grain,p*.07).r*.6+texture(grain,p*.23+.4).r*.4, fine=texture(grain,p*.9).g;
      c=vec3(.29,.283,.272)*(.55+m*.9+(fine-.5)*.2);
      c+=GLOW*(.5*exp(-wall*7.)+.09*exp(-wall*1.4));
      c*=mix(1.,1.35,open);
      vec3 d=normalize(vec3(-to.x,to.y,-to.z)); // where the ceiling would be mirrored
      float sky=length(pos.xz+d.xz*(WALL/max(d.y,.02)));
      c+=open*.3*smoothstep(SKY+1.5,SKY-1.5,sky);
      float graze=pow(1.-clamp(to.y/away,0.,1.),3.);
      alpha=1.-mix(.1,.42,graze)*(.7+m*.6);
    }
  }
  if(flip>0.&&kind!=2&&ghosts==(alpha>.995)) discard;
  color=vec4(c*light,alpha);
}`;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export function Gallery({ played, paused, onOpen, onRoom, onFail }: { played: React.RefObject<boolean>; paused: boolean; onOpen: (art: Illustration) => void; onRoom: (room: number) => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const step = useRef<(by: number) => void>(() => {});
  const enter = useRef<(room: number) => void>(() => {});
  const [room, setRoom] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const live = useRef({ paused, onOpen, onRoom, onFail });
  live.current = { paused, onOpen, onRoom, onFail };

  useEffect(() => {
    const c = canvas.current!;
    const gl = c.getContext("webgl2", { antialias: true });
    if (!gl) return live.current.onFail();
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return live.current.onFail();
    gl.useProgram(program);
    const u = Object.fromEntries(["view", "eye", "box", "offset", "kind", "light", "ghosts", "lift", "flip", "open", "grain"].map((n) => [n, gl.getUniformLocation(program, n)]));

    // Two flat strips that the shader bends round the loop: a fine one for the wall and floor, a short one for pictures
    const strip = (n: number) => Array.from({ length: n + 1 }, (_, i) => [i / n, 0, i / n, 1]).flat();
    const WALL_COLS = 600;
    const PIC_COLS = 16;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...strip(WALL_COLS), ...strip(PIC_COLS)]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    const texture = (source?: TexImageSource, into = gl.createTexture()) => {
      gl.bindTexture(gl.TEXTURE_2D, into);
      if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([70, 67, 62, 255]));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return into;
    };
    const load = (src: string, into: WebGLTexture) => {
      const img = new Image();
      img.onload = () => alive && texture(img, into);
      img.src = src;
    };
    const draw = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => {
      const d = Object.assign(document.createElement("canvas"), { width: w, height: h });
      paint(d.getContext("2d")!);
      return d;
    };
    let alive = true;

    // Spotlight cones (red) and picture shadows (green), worked out once for the whole wall
    const lights = texture(
      draw(4096, 256, (g) => {
        const img = g.createImageData(4096, 256);
        const smooth = (a: number, b: number, v: number) => {
          const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
        for (const { s, w, h, art } of pieces) {
          const top = WALL - HANG - h / 2;
          const apex = Math.max(0.3, top - 1.05);
          const reach = w / 2 + 1.3;
          for (let col = Math.floor(((s - reach) / LOOP) * 4096); col <= ((s + reach) / LOOP) * 4096; col++)
            for (let row = 0; row < 256; row++) {
              const x = Math.abs((col / 4096) * LOOP - s);
              const y = (row / 256) * WALL;
              const at = (row * 4096 + (((col % 4096) + 4096) % 4096)) * 4;
              const down = (y - apex) / (top + h - apex);
              if (down > 0) {
                const edge = x / ((w / 2 + 0.75) * Math.sqrt(down));
                const beam = smooth(1.05, 0.62, edge) * (1.05 - 0.6 * smooth(0, 1.35, down));
                img.data[at] = Math.min(255, img.data[at] + beam * 255);
              }
              if (art) {
                const out = Math.hypot(Math.max(0, x - w / 2 + 0.05), Math.max(0, Math.abs(y - (WALL - HANG) - 0.14) - h / 2 + 0.05));
                img.data[at + 1] = Math.max(img.data[at + 1], 255 * Math.exp(-out * 9));
              }
            }
        }
        g.putImageData(img, 0, 0);
      }),
    )!;

    // One tile of cloudy noise that everything rough is made from: height in red, its slopes in green and blue
    const grain = texture(
      draw(512, 512, (g) => {
        const N = 512;
        const height = new Float32Array(N * N);
        for (let cells = 4, gain = 0.5; cells <= 128; cells *= 2, gain *= 0.56) {
          const grid = Float32Array.from({ length: cells * cells }, () => Math.random());
          for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
              const [fx, fy] = [(x / N) * cells, (y / N) * cells];
              const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
              const [tx, ty] = [fx - ix, fy - iy].map((t) => t * t * (3 - 2 * t));
              const at = (i: number, j: number) => grid[((iy + j) % cells) * cells + ((ix + i) % cells)];
              height[y * N + x] += gain * ((at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty - 0.5);
            }
        }
        const img = g.createImageData(N, N);
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const h = height[y * N + x];
            const slope = (other: number) => 128 + (h - other) * 1500;
            img.data.set([128 + h * 230, slope(height[y * N + ((x + 1) % N)]), slope(height[((y + 1) % N) * N + x]), 255], (y * N + x) * 4);
          }
        g.putImageData(img, 0, 0);
      }),
    )!;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.grain, 1);
    const black = texture(draw(4, 4, (g) => g.fillRect(0, 0, 4, 4)))!;

    const hung = pieces.map((p) => {
      const picture = texture()!;
      if (p.art) load(p.art.src.replace(/^\/(art|arch)\//, "/$1/wall/"), picture);
      return { ...p, picture, label: null as WebGLTexture | null, full: false };
    });
    const fonts = getComputedStyle(document.documentElement);
    const display = fonts.getPropertyValue("--font-display");
    const body = fonts.getPropertyValue("--font-body");
    document.fonts.load(`40px ${display}`).then(() => {
      if (!alive) return;
      for (const p of hung) {
        const { title, items } = collections[p.room];
        if (p.art) {
          const art = p.art;
          p.label = texture(
            draw(640, 208, (g) => {
              g.fillStyle = "#faf8f2";
              g.fillRect(0, 0, 640, 208);
              g.fillStyle = "#161512";
              g.font = `58px ${display}`;
              g.fillText(art.title, 28, 78, 584);
              g.font = `30px ${body}`;
              g.fillText(art.client ? `For ${art.client}` : "Edward Lee", 28, 128, 584);
              g.fillStyle = "#77736a";
              g.fillText([art.medium, art.year].filter(Boolean).join(", "), 28, 172, 584);
            }),
          );
        } else
          texture(
            draw(680, 840, (g) => {
              g.fillStyle = "#161512";
              g.font = `112px ${display}`;
              title.split(" ").forEach((word, i) => g.fillText(word, 56, 170 + i * 122, 580));
              g.font = `38px ${body}`;
              g.fillText(`${items.length} pieces`, 56, 770);
            }),
            p.picture,
          );
      }
    });

    // Where you stand: in the corridor, looking along it with the outer wall on your right
    const STAND = 0.5;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const yawAt = (turn: number) => STAND - Math.PI / 2 + turn;
    const middle = (STAND - 0.24 + ARC) * (RING + HALF); // the bit of wall you are walking past
    const goal = { x: 0, z: 0, y: 1.95, yaw: 0 };
    const cam = { ...goal };
    // "/portfolio/gallery#architecture" starts you in that room
    const door = Math.max(0, collections.findIndex(({ title }) => location.hash === `#${title.toLowerCase().replace(/\W+/g, "-")}`));
    const entrance = (room: number) => middle + 1.5 - pieces.find((p) => p.room === room)!.s;
    let offset = entrance(door);
    let to = offset;
    let focus = -1;
    let current = -1;
    let pointer = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    let view = new Float32Array(16);

    const stand = () => {
      goal.x = Math.sin(STAND) * (RING - 1.2); // nearer the inside, so that wall curves into view
      goal.z = -Math.cos(STAND) * (RING - 1.2);
      goal.y = 1.95;
      goal.yaw = yawAt(c.width < c.height ? 0.12 : -0.1);
    };
    const approach = () => {
      const { s, w, h } = hung[focus];
      const p = path(s + to);
      const d = Math.max(3, h / (1.02 * FOV), w / ((1.6 * FOV * c.width) / c.height));
      goal.x = p.x + p.nx * d;
      goal.z = p.z + p.nz * d;
      goal.y = HANG - 0.3 * d * FOV;
      goal.yaw = Math.atan2(-p.nx, p.nz);
    };
    const setFocus = (i: number) => {
      focus = i;
      setNear(i >= 0);
      if (i < 0) return stand();
      const p = hung[i];
      if (p.art && !p.full) {
        p.full = true;
        load(p.art.src, p.picture);
      }
      approach();
    };
    step.current = (by) => {
      if (focus < 0) {
        to += by * 3.4;
        return;
      }
      let i = focus;
      do i = (i + by + hung.length) % hung.length;
      while (!hung[i].art);
      const d = hung[focus].s - hung[i].s;
      to += d - LOOP * Math.round(d / LOOP); // the next picture slides to where this one hangs
      setFocus(i);
    };

    enter.current = (room) => {
      setFocus(-1);
      const d = entrance(room) - to;
      to += d - LOOP * Math.floor(d / LOOP); // always walk forwards
    };

    const inside = (x: number, z: number) => {
      const r = Math.hypot(x, z);
      if (Math.abs(Math.atan2(x, -z)) < ARC) return Math.abs(r - RING) < HALF + 0.1;
      return [ARC, -ARC].some((e) => Math.hypot(x - Math.sin(e) * RING, z + Math.cos(e) * RING) < HALF + 0.1);
    };
    /** The picture under a point on the screen, or -1. */
    const pick = (e: MouseEvent) => {
      const box = c.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * 2 - 1;
      const py = 1 - ((e.clientY - box.top) / box.height) * 2;
      let best = -1;
      let depth = 1e9;
      hung.forEach(({ s, w, h }, i) => {
        const mid = path(s + offset);
        if ((cam.x - mid.x) * mid.nx + (cam.z - mid.z) * mid.nz < 0) return;
        const corners = [-1, 1].flatMap((side) => {
          const p = path(s + offset + (side * w) / 2);
          return [-side, side].map((up) => {
            const [x, y, z] = [p.x - cam.x, HANG + (up * h) / 2 - cam.y, p.z - cam.z];
            const at = (r: number) => view[r] * x + view[4 + r] * y + view[8 + r] * z + view[12 + r];
            return { x: at(0) / at(3), y: at(1) / at(3), w: at(3) };
          });
        });
        const far = Math.max(...corners.map((k) => k.w));
        if (corners.some((k) => k.w < 0.1) || far > depth) return;
        const sides = corners.map((k, n) => {
          const m = corners[(n + 1) % 4];
          return (m.x - k.x) * (py - k.y) - (m.y - k.y) * (px - k.x) > 0;
        });
        if (sides.some((v) => v !== sides[0])) return;
        if (focus < 0) for (let t = 0.05; t < 0.95; t += 0.05) if (!inside(cam.x + (mid.x - cam.x) * t, cam.z + (mid.z - cam.z) * t)) return;
        best = i;
        depth = far;
      });
      return best;
    };

    let drag: { x: number; moved: number } | null = null;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, moved: 0 };
    };
    let mouse: PointerEvent | null = null; // where it rests, so the cursor's word keeps up as the pictures move under it
    const leave = () => (mouse = null);
    const move = (e: PointerEvent) => {
      if (e.isTrusted && e.pointerType === "mouse") mouse = e;
      if (e.pointerType === "mouse") pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
      if (drag) {
        const dx = e.clientX - drag.x;
        drag.x = e.clientX;
        drag.moved += Math.abs(dx);
        if (drag.moved > 6) {
          if (!c.hasPointerCapture(e.pointerId)) c.setPointerCapture(e.pointerId);
          if (focus >= 0) setFocus(-1);
          to += dx * 0.014;
        }
      } else if (e.pointerType === "mouse") {
        const i = pick(e);
        const word = i < 0 || focus >= 0 ? "" : hung[i].art ? "Closer" : "Enter";
        if (word) c.dataset.cursor = word;
        else delete c.dataset.cursor;
        c.style.cursor = i >= 0 ? "pointer" : "grab";
      }
    };
    let dragged = false;
    const up = () => {
      dragged = !!drag && drag.moved > 6;
      drag = null;
    };
    const click = (e: MouseEvent) => {
      if (dragged) return;
      const i = pick(e);
      if (i < 0) setFocus(-1);
      else if (!hung[i].art) live.current.onRoom(hung[i].room);
      else if (i === focus) live.current.onOpen(hung[i].art!);
      else setFocus(i);
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // browser zoom
      e.preventDefault();
      const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1);
      if (focus >= 0) setFocus(-1);
      to += Math.max(-200, Math.min(200, d)) * 0.011;
    };
    const key = (e: KeyboardEvent) => {
      if (live.current.paused || (e.target as Element).closest("input, textarea, select, dialog")) return;
      if (e.key === "ArrowRight") step.current(1);
      else if (e.key === "ArrowLeft") step.current(-1);
      else if (e.key === "Escape") setFocus(-1);
      else if (e.key === "Enter" && focus >= 0 && e.target === c) live.current.onOpen(hung[focus].art!);
      else if (e.key === "Enter" && e.target === c) setFocus(hung.reduce((b, p, i) => (p.art && gap(p.s) < gap(hung[b].s) ? i : b), 1));
    };
    const gap = (s: number) => {
      const d = s + offset - middle;
      return Math.abs(d - LOOP * Math.round(d / LOOP));
    };

    const fit = () => {
      const k = Math.min(devicePixelRatio, 2);
      c.width = c.clientWidth * k;
      c.height = c.clientHeight * k;
      gl.viewport(0, 0, c.width, c.height);
      if (focus < 0) stand();
      else approach();
    };
    fit();
    Object.assign(cam, goal);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let intro = still || played.current ? 1 : 0;
    if (intro) setReady(true);
    let raf = 0;
    let last = 0;
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - (last || time)) / 1000);
      if (mouse && !drag && Math.floor(time / 200) !== Math.floor(last / 200))
        c.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: mouse.clientX, clientY: mouse.clientY }));
      last = time;
      if (live.current.paused) return;

      if (intro < 1 && (intro = Math.min(1, intro + dt / 5.4)) === 1) {
        played.current = true;
        setReady(true);
      }
      if (!still && !drag && focus < 0 && intro === 1) to += dt * 0.3;
      offset += (to - offset) * (still ? 1 : 1 - Math.exp(-dt * 6));
      const near = still ? 1 : 1 - Math.exp(-dt * 3.6);
      for (const k of ["x", "y", "z"] as const) cam[k] += (goal[k] - cam[k]) * near;
      cam.yaw += (goal.yaw - cam.yaw - 2 * Math.PI * Math.round((goal.yaw - cam.yaw) / (2 * Math.PI))) * near;
      look.x += ((still ? 0 : pointer.x) - look.x) * near;
      look.y += ((still ? 0 : pointer.y) - look.y) * near;

      // The opening: from across the room, under the skylight and through the inner wall, while the show sweeps past
      const back = 1 - ease(intro);
      const from = cam.yaw - 0.3;
      const eye = [cam.x + (-Math.sin(from) * 7 - cam.x) * back, cam.y + back * 0.3, cam.z + (Math.cos(from) * 7 - cam.z) * back];
      const yaw = cam.yaw + look.x * 0.05 - back * 0.3;
      const pitch = -look.y * 0.025 + back * 0.09;
      const slide = offset - (1 - (1 - (1 - intro) ** 2)) * LOOP * 0.55;

      const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const fy = 1 / FOV;
      const fx = (fy * c.height) / c.width;
      const [n, f] = [0.2, 80];
      const zz = (f + n) / (n - f);
      // Columns of projection times rotation: right (cy, 0, sy), up (-sy sp, cp, cy sp), forward (sy cp, sp, -cy cp)
      view = new Float32Array([
        fx * cy, fy * -sy * sp, zz * -sy * cp, sy * cp,
        0, fy * cp, zz * -sp, sp,
        fx * sy, fy * cy * sp, zz * cy * cp, -cy * cp,
        0, 0, (2 * f * n) / (n - f), 0,
      ]);
      const light = still ? 1 : Math.min(1, Math.max(0, intro * 7 - 0.35));
      gl.clearColor(0.5 * light, 0.48 * light, 0.45 * light, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.view, false, view);
      gl.uniform3fv(u.eye, eye);
      gl.uniform1f(u.offset, slide);
      gl.uniform1f(u.light, light);
      gl.uniform1f(u.open, back);

      const strip = (kind: number, lift = 0) => {
        gl.uniform1i(u.kind, kind);
        gl.uniform1f(u.lift, lift);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, WALL_COLS * 2 + 2);
      };
      const quad = (kind: number, map: WebGLTexture, lift = 0, x = 0, y = 0, w = 0, h = 0) => {
        gl.bindTexture(gl.TEXTURE_2D, map);
        gl.uniform1i(u.kind, kind);
        gl.uniform1f(u.lift, lift);
        gl.uniform4f(u.box, x, y, w, h);
        gl.drawArrays(gl.TRIANGLE_STRIP, WALL_COLS * 2 + 2, PIC_COLS * 2 + 2);
      };
      const walls = () => {
        gl.bindTexture(gl.TEXTURE_2D, lights);
        strip(KIND.wall);
      };

      // Upside down under the floor, then the floor over it like dark glass
      gl.uniform1f(u.flip, -1);
      walls();
      for (const { s, w, h, picture, art } of hung) if (art) quad(KIND.picture, picture, DEEP, s, HANG, w * 1.16, h * 1.16);
      gl.uniform1f(u.flip, 1);
      gl.uniform1i(u.ghosts, 0);
      quad(KIND.floor, lights);

      // Solid things first, then whatever is see-through in front of them
      for (const ghosts of [0, 1]) {
        gl.uniform1i(u.ghosts, ghosts);
        quad(KIND.ceiling, lights);
        walls();
        strip(KIND.track, 1.25);
        for (const { s, w, h, picture, label, art } of hung) {
          quad(KIND.picture, black, 1.25, s, WALL - 0.22, 0.09, 0.27); // spotlight on the track
          quad(KIND.picture, picture, art ? DEEP : 0.01, s, HANG, w, h);
          if (!art) continue;
          for (const side of [-0.5, 0.5]) quad(KIND.edge, picture, DEEP, s + side * w, HANG, 0, h);
          if (label) quad(KIND.picture, label, 0.02, s - w / 2 + 0.6, HANG - h / 2 - 0.36, 1.2, 0.39);
        }
      }

      const now = focus >= 0 ? hung[focus].room : hung.reduce((b, p) => (gap(p.s) < gap(b.s) ? p : b)).room;
      if (now !== current) setRoom((current = now));
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    seen.observe(c);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("click", click);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("resize", fit);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("click", click);
      c.removeEventListener("pointerleave", leave);
      c.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", fit);
    };
  }, [played]);

  const arrow = "pointer-events-auto grid h-12 w-12 place-items-center rounded-full bg-pitch/70 text-tan transition-colors hover:bg-vermilion hover:text-pitch";
  return (
    <section aria-label="Gallery" className="relative h-[100svh] bg-pitch">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="A curved gallery wall hung with Edward's art and architectural renderings. Use the arrow keys to walk, Enter to step closer and Escape to step back. The list view has every piece as text and images."
        className="block h-full w-full touch-pan-y focus-visible:outline-offset-[-4px]"
      />
      <div className={`pointer-events-none absolute inset-0 transition-[opacity,color] duration-700 ${ready ? "opacity-100" : "opacity-0"} ${near ? "text-[#f4f0e6] landscape:text-pitch" : "text-[#f4f0e6]"}`}>
        <div className="absolute inset-x-4 bottom-[5svh] text-center">
          <p className="font-medium">Walking past</p>
          <p className="mt-1 font-display text-4xl md:text-5xl">{collections[room].title}</p>
          <div className="pointer-events-auto mx-auto mt-2 flex w-fit gap-6 font-semibold">
            <button onClick={() => onRoom(room)} disabled={!ready} className="underline underline-offset-4 hover:text-vermilion">
              See the list
            </button>
            <button onClick={() => enter.current((room + 1) % collections.length)} disabled={!ready} className="underline underline-offset-4 hover:text-vermilion">
              Next room
            </button>
          </div>
        </div>
        <div className="absolute bottom-[19svh] right-4 flex flex-col items-end gap-4 md:bottom-[5svh] md:right-14">
          <div className="flex gap-2">
            <button aria-label="Walk back" onClick={() => step.current(-1)} disabled={!ready} className={arrow}>
              <ArrowLeft aria-hidden className="h-5 w-5" />
            </button>
            <button aria-label="Walk on" onClick={() => step.current(1)} disabled={!ready} className={arrow}>
              <ArrowRight aria-hidden className="h-5 w-5" />
            </button>
          </div>
          <p className="hidden rounded-xl bg-pitch/70 px-4 py-2.5 text-right font-medium leading-snug text-tan lg:block">
            {near ? "Click the picture to open it" : "Scroll or drag to walk round"}
            <br />
            {near ? "Esc or click away to step back" : "Click a picture to look closer"}
          </p>
        </div>
      </div>
    </section>
  );
}
