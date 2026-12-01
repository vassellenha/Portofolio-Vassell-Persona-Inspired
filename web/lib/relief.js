// Relief 2.5D: ilustrasi karakter dipasang di permukaan 3D yang punya kedalaman (tangan & wajah menonjol,
// badan sedikit masuk, tepi melandai) dan rambut yang beriak. Dimiringkan pelan supaya ada paralaks nyata.
// Teksturnya frame animasi 2D (rambut/tangan bergerak), jadi bentuknya tetap 100% ilustrasi asli.
// Dipakai lewat import("three") dinamis di Intro.jsx; bila WebGL tidak tersedia, Intro memakai gambar 2D biasa.

const IW = 878; // ukuran ilustrasi potongan (oc-cut-blue.webp)
const IH = 898;

// peta kedalaman dibuat dari bentuk siluet + titik-titik tonjolan, kanal R = kedalaman, G = bobot rambut
function depthCanvas(cut) {
  const w = 192;
  const h = Math.round((w * IH) / IW);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  x.drawImage(cut, 0, 0, w, h);
  const src = x.getImageData(0, 0, w, h);
  const A = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) A[i] = src.data[i * 4 + 3] / 255;
  // blur kotak terpisah (3 lintasan ~ gaussian), tanpa ctx.filter supaya jalan di semua browser
  const blur = (arr, r) => {
    const tmp = new Float32Array(arr.length);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += arr[y * w + Math.min(w - 1, Math.max(0, k))];
        for (let xx = 0; xx < w; xx++) {
          tmp[y * w + xx] = s / (2 * r + 1);
          s += arr[y * w + Math.min(w - 1, xx + r + 1)] - arr[y * w + Math.max(0, xx - r)];
        }
      }
      for (let xx = 0; xx < w; xx++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += tmp[Math.min(h - 1, Math.max(0, k)) * w + xx];
        for (let y = 0; y < h; y++) {
          arr[y * w + xx] = s / (2 * r + 1);
          s += tmp[Math.min(h - 1, y + r + 1) * w + xx] - tmp[Math.max(0, y - r) * w + xx];
        }
      }
    }
    return arr;
  };
  const body = blur(Float32Array.from(A), 5);
  const bumps = [
    // [x, y, sx, sy, tinggi] dalam koordinat ilustrasi
    [445, 300, 120, 115, 0.32], // wajah
    [452, 300, 50, 40, 0.1], // topeng & hidung
    [715, 300, 110, 150, 0.55], // tangan kanan terangkat
    [690, 620, 85, 170, 0.32], // lengan kanan
    [560, 505, 90, 80, 0.45], // tangan kiri
    [420, 150, 170, 110, 0.12], // rambut atas
    [180, 680, 170, 220, 0.04], // bahu kiri
  ];
  const out = x.createImageData(w, h);
  const sm = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < h; y++) {
    for (let xx = 0; xx < w; xx++) {
      const i = y * w + xx;
      const px = (xx / w) * IW;
      const py = (y / h) * IH;
      let d = body[i] * 0.3;
      bumps.forEach(([bx, by, sx, sy, k]) => (d += k * Math.exp(-(((px - bx) / sx) ** 2 + ((py - by) / sy) ** 2))));
      d *= sm(0, 0.5, body[i]);
      const r = Math.hypot(px - 430, py - 260);
      const hair = sm(140, 260, r) * sm(430, 330, py) * sm(650, 590, px);
      out.data[i * 4] = Math.min(255, d * 255);
      out.data[i * 4 + 1] = hair * 255;
      out.data[i * 4 + 3] = 255;
    }
  }
  x.putImageData(out, 0, 0);
  return c;
}

export function createRelief(THREE, px, cut) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: false });
  renderer.setPixelRatio(1);
  renderer.setSize(px, px, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 0, 7.2);

  const PH = 3; // tinggi bidang (satuan dunia)
  const PW = (PH * IW) / IH;
  const depthTex = new THREE.CanvasTexture(depthCanvas(cut));
  depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter;
  const texCache = new Map();
  const texOf = (cv) => {
    let t = texCache.get(cv);
    if (!t) {
      t = new THREE.CanvasTexture(cv);
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      texCache.set(cv, t);
    }
    return t;
  };
  const U = {
    uTex: { value: null },
    uDepth: { value: depthTex },
    uTime: { value: 0 },
    uK: { value: 0.55 },
    uLight: { value: new THREE.Vector3(0.25, 1, 0.8).normalize() },
    uLightK: { value: 1 },
    uRim: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform sampler2D uDepth; uniform float uTime; uniform float uK; uniform vec3 uLight;
      varying vec2 vUv; varying float vShade; varying float vFacing;
      void main() {
        vUv = uv;
        vec4 d = texture2D(uDepth, uv);
        float hair = d.g;
        vec3 p = position;
        p.z += d.r * uK;
        // rambut beriak di sumbu kedalaman dan sedikit ke samping
        p.z += hair * 0.09 * sin(uTime * 2.0 + uv.x * 12.0 + uv.y * 9.0);
        p.x += hair * 0.035 * sin(uTime * 1.7 + uv.y * 14.0);
        p.y += hair * 0.025 * cos(uTime * 1.5 + uv.x * 11.0);
        float e = 1.0 / 160.0;
        float hx = texture2D(uDepth, uv + vec2(e, 0.0)).r - texture2D(uDepth, uv - vec2(e, 0.0)).r;
        float hy = texture2D(uDepth, uv + vec2(0.0, e)).r - texture2D(uDepth, uv - vec2(0.0, e)).r;
        vec3 n = normalize(vec3(-hx * uK * 18.0, -hy * uK * 18.0, 1.0));
        vec3 nw = normalize(normalMatrix * n);
        vShade = dot(nw, normalize((viewMatrix * vec4(uLight, 0.0)).xyz));
        vFacing = abs(nw.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uTex; uniform float uLightK; uniform float uRim;
      varying vec2 vUv; varying float vShade; varying float vFacing;
      void main() {
        vec4 c = texture2D(uTex, vUv);
        if (c.a < 0.02) discard;
        float l = 0.72 + 0.55 * clamp(vShade, 0.0, 1.0) * uLightK;
        c.rgb *= l;
        // cahaya pinggir cyan pada lereng relief
        c.rgb += vec3(0.37, 0.9, 1.0) * (pow(1.0 - vFacing, 2.0) * 0.6 + (1.0 - c.a) * 0.5) * uRim;
        gl_FragColor = c;
      }`,
  });
  const geo = new THREE.PlaneGeometry(PW, PH, 150, 150);
  const mesh = new THREE.Mesh(geo, mat);
  const roll = new THREE.Group();
  roll.add(mesh);
  scene.add(roll);
  const head = new THREE.Vector3();

  // o: { img (kanvas frame), rz (putaran dalam bidang), tilt (0..1), light, rim }
  function render(t, o) {
    if (o.img) U.uTex.value = texOf(o.img);
    U.uTime.value = t;
    U.uLightK.value = o.light ?? 1;
    U.uRim.value = o.rim ?? 1;
    const k = o.tilt ?? 1;
    roll.rotation.z = o.rz || 0;
    mesh.rotation.y = 0.38 * Math.sin(t * 0.5) * k;
    mesh.rotation.x = 0.16 * Math.sin(t * 0.37 + 1) * k;
    renderer.render(scene, cam);
    head.set((440 / IW - 0.5) * PW, (0.5 - 260 / IH) * PH, 0.3);
    mesh.localToWorld(head);
    head.project(cam);
    return { hx: (head.x + 1) / 2, hy: (1 - head.y) / 2 };
  }
  // proporsi tinggi figur terhadap sisi kanvas (untuk menyamakan ukuran dengan versi 2D)
  const fill = PH / (2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360));
  function dispose() {
    texCache.forEach((t) => t.dispose());
    depthTex.dispose();
    geo.dispose();
    mat.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }
  return { canvas: renderer.domElement, render, dispose, fill };
}
