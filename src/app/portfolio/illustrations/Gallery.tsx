"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { collections } from "@/data/illustrations";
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
const GAP = 1.35;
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

const vertex = `#version 300 es
precision highp float; precision highp int;
in vec2 a;
uniform mat4 view; uniform vec3 eye; uniform vec4 box; uniform float offset; uniform int kind;
out vec2 uv; out vec3 pos, face;
const float HALF=${HALF.toFixed(4)}, ARC=${ARC.toFixed(4)}, RING=${RING.toFixed(4)}, LOOP=${LOOP.toFixed(4)}, OUTER=${OUTER.toFixed(4)};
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
  if(kind==1){ path(mod(box.x+offset+(a.x-.5)*box.z,LOOP)); pos+=face*.03; pos.y=box.y+(.5-a.y)*box.w; }
  else {
    path(min(a.x,.99999)*LOOP);
    uv=vec2(a.x-offset/LOOP,a.y);
    if(kind==0) pos.y=(1.-a.y)*${WALL.toFixed(2)}; else pos+=face*HALF*a.y;
  }
  gl_Position=view*vec4(pos-eye,1);
}`;

const fragment = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; in vec3 pos, face;
uniform vec3 eye; uniform float light; uniform int kind; uniform bool ghosts; uniform sampler2D map;
out vec4 color;
void main(){
  vec3 to=eye-pos; float away=length(to), alpha=1.;
  if(kind!=2){ // the wall is only there from the front, and melts away when the camera walks through it
    if(dot(to,face)<0.) discard;
    alpha=smoothstep(.7,2.2,away);
  }
  if(ghosts==(alpha>.995)) discard;
  vec3 c;
  if(kind==1) c=texture(map,uv).rgb;
  else if(kind==0){ vec4 l=texture(map,uv); c=mix(vec3(.8,.79,.765),vec3(1.,.995,.97),l.r)*(1.-.3*l.g)*(.93+.07*smoothstep(0.,.4,1.-uv.y)); }
  else c=vec3(.125,.125,.14)+vec3(.17,.165,.155)*textureLod(map,vec2(uv.x,.55),4.).r*smoothstep(0.,.12,uv.y)*exp(-pow((uv.y-.16)*4.2,2.));
  color=vec4(c*light,alpha);
}`;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export function Gallery({ played, paused, onOpen, onRoom, onFail }: { played: React.RefObject<boolean>; paused: boolean; onOpen: (art: Illustration) => void; onRoom: (room: number) => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const step = useRef<(by: number) => void>(() => {});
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
    const u = Object.fromEntries(["view", "eye", "box", "offset", "kind", "light", "ghosts"].map((n) => [n, gl.getUniformLocation(program, n)]));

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

    // Spotlights (red) and picture shadows (green), painted once for the whole wall
    const lights = texture(
      draw(4096, 128, (g) => {
        g.fillRect(0, 0, 4096, 128);
        g.globalCompositeOperation = "lighter";
        const X = 4096 / LOOP;
        const Y = 128 / WALL;
        for (const { s, w, h } of pieces)
          for (const x of [s + LOOP, s, s + 2 * LOOP]) {
            const top = WALL - HANG - h / 2;
            g.fillStyle = g.shadowColor = "#f00";
            g.shadowBlur = 44;
            g.shadowOffsetX = 1e4; // only the soft shadow lands on the canvas, not the shape
            g.beginPath();
            g.roundRect((x - w / 2 - 0.35) * X - 1e4, (top - 0.6) * Y, (w + 0.7) * X, (h + 1) * Y, [w * 0.4 * Y, w * 0.4 * Y, 12, 12]);
            g.fill();
            g.fillStyle = g.shadowColor = "#0f0";
            g.shadowBlur = 5;
            g.fillRect((x - w / 2) * X - 1e4, (top + 0.08) * Y, w * X, h * Y);
          }
      }),
    )!;

    const hung = pieces.map((p) => {
      const picture = texture()!;
      if (p.art) load(p.art.src.replace("/art/", "/art/wall/"), picture);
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
              g.fillText("Edward Lee", 28, 128);
              g.fillStyle = "#77736a";
              g.fillText(`${art.medium}, ${art.year}`, 28, 172, 584);
            }),
          );
        } else
          texture(
            draw(680, 840, (g) => {
              g.fillStyle = "#e9e6de";
              g.fillRect(0, 0, 680, 840);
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
    let offset = middle + 1.5 - pieces[0].s;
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

      // The opening: from the middle of the ring, through the inner wall, while the whole show sweeps past
      const back = 1 - ease(intro);
      const eye = [cam.x * (1 - back * 0.86), cam.y + back * 0.5, cam.z * (1 - back * 0.86)];
      const yaw = cam.yaw + look.x * 0.05 - back * 0.3;
      const pitch = -look.y * 0.025 - back * 0.05;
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
      gl.clearColor(0.052 * light, 0.066 * light, 0.105 * light, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.view, false, view);
      gl.uniform3fv(u.eye, eye);
      gl.uniform1f(u.offset, slide);
      gl.uniform1f(u.light, light);
      // Solid things first, then whatever is melting away in front of them
      for (const ghosts of [0, 1]) {
        gl.uniform1i(u.ghosts, ghosts);
        gl.bindTexture(gl.TEXTURE_2D, lights);
        for (const kind of [2, 0]) {
          gl.uniform1i(u.kind, kind);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, WALL_COLS * 2 + 2);
        }
        gl.uniform1i(u.kind, 1);
        const hang = (map: WebGLTexture, x: number, y: number, w: number, h: number) => {
          gl.bindTexture(gl.TEXTURE_2D, map);
          gl.uniform4f(u.box, x, y, w, h);
          gl.drawArrays(gl.TRIANGLE_STRIP, WALL_COLS * 2 + 2, PIC_COLS * 2 + 2);
        };
        for (const { s, w, h, picture, label } of hung) {
          hang(picture, s, HANG, w, h);
          if (label) hang(label, s - w / 2 + 0.6, HANG - h / 2 - 0.36, 1.2, 0.39);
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
        aria-label="A curved gallery wall hung with Edward's illustrations. Use the arrow keys to walk, Enter to step closer and Escape to step back. The list view has every piece as text and images."
        className="block h-full w-full touch-pan-y focus-visible:outline-offset-[-4px]"
      />
      <div className={`pointer-events-none absolute inset-0 transition-[opacity,color] duration-700 ${ready ? "opacity-100" : "opacity-0"} ${near ? "text-[#f4f0e6] landscape:text-pitch" : "text-[#f4f0e6]"}`}>
        <div className="absolute inset-x-4 bottom-[5svh] text-center">
          <p className="font-medium">Walking past</p>
          <p className="mt-1 font-display text-4xl md:text-5xl">{collections[room].title}</p>
          <button onClick={() => onRoom(room)} disabled={!ready} className="pointer-events-auto mt-2 font-semibold underline underline-offset-4 hover:text-vermilion">
            See the collection
          </button>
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
