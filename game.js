// MR7GAME Anadolu Cephesi - tarayıcıda oynanan gerçek zamanlı strateji oyunu.
// Tek oyunculu (bota karşı) ya da Firebase üzerinden online (kuran oyuncu oyunu yürütür,
// katılan oyuncu komut gönderir ve durumu görür).
{
const T = THREE;
const FIREBASE = "https://generals-hour-default-rtdb.firebaseio.com";
const $ = id => document.getElementById(id);
const H = 320;                       // harita yarı genişliği
const RENK = [0xd8282f, 0x2f7fd8, 0x3fae49, 0xe0a526, 0x9b4fd8, 0x2fc8c8];   // oyuncu renkleri: kırmızı, mavi, yeşil, sarı
const RENK_CSS = ["#ff4a4f", "#4fa3ff", "#5fd06a", "#ffc23a", "#b77cff", "#4fe0e0"], RENK_AD = ["Kırmızı", "Mavi", "Yeşil", "Sarı", "Mor", "Turkuaz"];
const ISIM = ["Türkiye", "Düşman"];

// ------------------------------------------------------------------ silahlar
// vs: zırh türüne göre çarpan; 0 olan hedef türüne ateş edilmez
const SILAH = {
  top:    {dmg: 60,  rng: 70,  cd: 2.2, p: "mermi",  ses: "mr7_tanktopu", vs: {inf: .5, veh: 1, bld: .8, air: 0}},
  super:  {dmg: 96,  rng: 85,  cd: 1.5, p: "mermi",  ses: "mr7_agirtop",  vs: {inf: 1, veh: 1, bld: 1, air: 0}},
  superAA:{dmg: 60,  rng: 115, cd: 1.0, p: "fuze",   ses: "mr7_roket",    vs: {inf: 0, veh: 0, bld: 0, air: 1}},
  tufek:  {dmg: 9,   rng: 45,  cd: .8,  p: "kursun", ses: "mr7_tufek",    vs: {inf: 1, veh: .25, bld: .2, air: .3}},
  roket:  {dmg: 45,  rng: 62,  cd: 2.5, p: "fuze",   ses: "mr7_roket",    vs: {inf: .4, veh: 1, bld: .7, air: 1}},
  heli:   {dmg: 32,  rng: 62,  cd: 1.2, p: "fuze",   ses: "mr7_roket",    vs: {inf: 1, veh: 1, bld: .8, air: 0}},
  ucak:   {dmg: 120, rng: 40,  cd: .45, p: "bomba",   ses: "mr7_roket",    vs: {inf: 1, veh: 1, bld: 1, air: .6}},
  lazer:  {dmg: 26,  rng: 120, cd: .6,  p: "lazer",  ses: "mr7_lazer",    vs: {inf: 1, veh: .6, bld: .3, air: 1}},
  emp:    {dmg: 5,   rng: 120, cd: 3.0, p: "emp",    ses: "mr7_roket",    vs: {inf: 1, veh: 1, bld: 1, air: 1}, emp: 5},
  nobet:  {dmg: 45,  rng: 175, cd: .7,  p: "fuze",   ses: "mr7_roket",    vs: {inf: .5, veh: .6, bld: .2, air: 2}},
  dron:   {dmg: 10,  rng: 50,  cd: 1.2, p: "kursun", ses: "mr7_tarama",   vs: {inf: 1, veh: .5, bld: .3, air: .5}},
};

// ------------------------------------------------------------------ birimler ve binalar
// tip b: bina, u: birim. m: model adı (null: oyunda çizilir). boy: modelin en uzun yatay boyu
const TUR = {
  komuta:  {ad: "Komuta Merkezi", tip: "b", m: "trkomuta",   boy: 34, hp: 4000, fiyat: 0,    guc: 5,  ayak: 5,  ap: ["dozer"]},
  santral: {ad: "Santral",        tip: "b", m: "trsantral",  boy: 20, hp: 900,  fiyat: 600,  guc: 10, ayak: 3,  sure: 10},
  ikmal:   {ad: "İkmal Merkezi",  tip: "b", m: "trikmal",    boy: 26, hp: 1500, fiyat: 1500, guc: -1, ayak: 4,  sure: 14, ap: ["kamyon"], depo: 1},
  kisla:   {ad: "Kışla",          tip: "b", m: "trkisla",    boy: 24, hp: 1200, fiyat: 500,  guc: -1, ayak: 3,  sure: 10, ap: ["asker", "roketci"], on: ["santral"]},
  fabrika: {ad: "Savaş Fabrikası",tip: "b", m: "trfabrika",  boy: 32, hp: 2000, fiyat: 2000, guc: -2, ayak: 4,  sure: 16, ap: ["tank", "heli", "araba"], on: ["ikmal"]},
  pist:    {ad: "Hava Üssü",      tip: "b", m: "trpist",     boy: 56, hp: 1800, fiyat: 1500, guc: -2, ayak: 7, sure: 16, ap: ["ucak"], on: ["fabrika"]},
  lazer:   {ad: "Lazer Taret",    tip: "b", m: "trlasertrt", boy: 10, hp: 900,  fiyat: 800,  guc: -2, ayak: 2,  sure: 9,  w: ["lazer"], on: ["santral"]},
  combat:  {ad: "Savaş Tareti",   tip: "b", m: "trcombat",   boy: 12, hp: 1100, fiyat: 1000, guc: -2, ayak: 2,  sure: 10, w: ["emp"], on: ["kisla"]},
  kumtorba:{ad: "Kum Torbası",    tip: "b", m: "trkumtorba", boy: 24, hp: 8400, fiyat: 300,  guc: 0,  ayak: 3,  sure: 6},   // can = 2 kışla + 5 tank + 2 hava üssü
  sentry:  {ad: "Nöbetçi Taret",  tip: "b", m: "trsentry",   boy: 13, hp: 1000, fiyat: 1200, guc: -3, ayak: 2,  sure: 10, w: ["nobet"], on: ["fabrika"]},
  dozer:   {ad: "Dozer",          tip: "u", m: "trdozer",    boy: 10, hp: 500,  fiyat: 1000, hiz: 22, sure: 8,  z: "veh",
            insa: ["santral", "ikmal", "kisla", "fabrika", "pist", "lazer", "combat", "sentry", "kumtorba"]},
  kamyon:  {ad: "İkmal Kamyonu",  tip: "u", m: "trsuptrk",   boy: 12, hp: 500,  fiyat: 600,  hiz: 26, sure: 7,  z: "veh", topla: 1},
  asker:   {ad: "Piyade",         tip: "u", m: null,         boy: 3,  hp: 120,  fiyat: 225,  hiz: 14, sure: 4,  z: "inf", w: ["tufek"]},
  roketci: {ad: "Roketatar",      tip: "u", m: null,         boy: 3,  hp: 110,  fiyat: 400,  hiz: 13, sure: 6,  z: "inf", w: ["roket"]},
  tank:    {ad: "Tank",           tip: "u", m: "trtank",     boy: 13, hp: 480,  fiyat: 900,  hiz: 20, sure: 9,  z: "veh", w: ["top"]},
  araba:   {ad: "Süper Araba",    tip: "u", m: "traraba",    boy: 13, hp: 2000, fiyat: 10000,hiz: 24, sure: 22, z: "veh", w: ["super", "superAA"], dron: 5, yolcu: 10},
  heli:    {ad: "Helikopter",     tip: "u", m: "trheli",     boy: 18, hp: 600,  fiyat: 1500, hiz: 32, sure: 12, z: "air", w: ["heli"], ucus: 28},
  ucak:    {ad: "Savaş Uçağı",    tip: "u", m: "trucak",     boy: 18, hp: 500,  fiyat: 1600, hiz: 62, sure: 12, z: "air", w: ["ucak"], ucus: 46, jet: 1},
  dron:    {ad: "Dron",           tip: "u", m: "trdron",     boy: 4,  hp: 150,  fiyat: 0,    hiz: 34, z: "air", w: ["dron"], ucus: 17},
  yigin:   {ad: "İkmal Yığını",   tip: "k", m: null,         boy: 14, hp: 1,    ayak: 3},
};
const TURLER = Object.keys(TUR);
for (const k of TURLER) { const t = TUR[k]; t.k = k; if (t.tip === "b") t.z = "bld"; }
const IKON = ["TRARABA","TRCOMBAT","TRDOZER","TRDRON","TRFABRIKA","TRFUZE","TRHELI","TRIKMAL","TRKISLA","TRKOMUTA","TRLASERTRT","TRPIST","TRSANTRAL","TRSENTRY","TRSUPTRK","TRTANK","TRUCAK"];
function ikonStil(k) {
  const m = TUR[k].m; if (!m) return "";
  const i = IKON.indexOf(m.toUpperCase()); if (i < 0) return "";
  const x = (i % 5) * 200, y = Math.floor(i / 5) * 100;
  // atlas 1024px; buton boyuna göre ölçeklenir
  return `background-image:url(ikonlar.png);background-size:${1024 / 128 * 100}% auto;background-position:${x / (1024 - 128) * 100}% ${y / (1024 - 96) * 100}%`;
}

// ------------------------------------------------------------------ yardımcılar
let tohum = 1;
const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const uz = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));
function gurultu(x, z) {
  return Math.sin(x * .021 + 1.3) * Math.cos(z * .017 - .7) * .6 + Math.sin(x * .047 + z * .039) * .3 + Math.cos(x * .011 - z * .013 + 2) * .5;
}
const USLER = [[-220, -220], [220, 220], [220, -220], [-220, 220], [0, -225], [0, 225]];   // 0-1 ve 2-3 çapraz
function yukseklik(x, z) {
  let maske = 1;
  for (const [ux, uz_] of USLER) maske = Math.min(maske, sinirla((Math.hypot(x - ux, z - uz_) - 70) / 80, 0, 1));
  const kenar = sinirla((Math.max(Math.abs(x), Math.abs(z)) - 250) / 60, 0, 1);
  return gurultu(x, z) * 9 * maske + kenar * 30 * (0.6 + 0.4 * gurultu(z, x));
}

// ------------------------------------------------------------------ ses
const SES = {};
let sesAcik = false, sonSes = {}, sesKapali = localStorage.getItem("mr7ses") === "0";
function sesYukle() {
  for (const n of ["mr7_agirtop","mr7_lazer","mr7_patlama_buyuk","mr7_patlama_kucuk","mr7_roket","mr7_tanktopu","mr7_tarama","mr7_tik","mr7_tufek",
                   "tr_secildi","tr_yuru","tr_saldir","tr_uretildi","tr_oldu","dsm_oldu"]) {
    const a = new Audio("sounds/" + n + ".wav"); a.preload = "auto"; SES[n] = a;
  }
}
function cal(n, x, z, ses = 1) {
  if (!sesAcik || sesKapali || !SES[n]) return;
  const now = performance.now();
  if (sonSes[n] && now - sonSes[n] < 90) return;
  sonSes[n] = now;
  let v = ses;
  if (x !== undefined) { const d = uz(x, z, kamHedef.x, kamHedef.z); v *= sinirla(1 - d / (260 + kamUzak), 0, 1); }
  if (v < .05) return;
  const a = SES[n].cloneNode(); a.volume = sinirla(v * .6, 0, 1); a.play().catch(() => {});
}

// ------------------------------------------------------------------ sahne
const sahneDiv = $("sahne");
const renderer = new T.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding;
sahneDiv.appendChild(renderer.domElement);
const scene = new T.Scene();
scene.background = new T.Color(0xb9a27a);
scene.fog = new T.Fog(0xb9a27a, 380, 900);
const kamera = new T.PerspectiveCamera(45, 1, 1, 2000);
const kamHedef = new T.Vector3(-220, 0, -220);
let kamUzak = 230;
scene.add(new T.HemisphereLight(0xfff1d6, 0x5a4630, .75));
const gunes = new T.DirectionalLight(0xffe2b0, 1.15);
gunes.position.set(-160, 260, 120); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, {left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 700});
scene.add(gunes, gunes.target);

const ust2d = $("ust2d"), c2 = ust2d.getContext("2d");
function boyutla() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); kamera.aspect = w / h; kamera.updateProjectionMatrix();
  ust2d.width = w * devicePixelRatio; ust2d.height = h * devicePixelRatio; ust2d.style.width = w + "px"; ust2d.style.height = h + "px";
}
addEventListener("resize", boyutla); boyutla();
function kameraGuncelle() {
  kamHedef.x = sinirla(kamHedef.x, -H + 20, H - 20); kamHedef.z = sinirla(kamHedef.z, -H + 20, H - 20);
  kamUzak = sinirla(kamUzak, 90, 520);
  kamera.position.set(kamHedef.x, kamHedef.y + kamUzak * .82, kamHedef.z + kamUzak * .62);
  kamera.lookAt(kamHedef);
  gunes.position.set(kamHedef.x - 160, 260, kamHedef.z + 120); gunes.target.position.copy(kamHedef);
}

// ------------------------------------------------------------------ arazi
let arazi;
function araziKur() {
  const n = 160, geo = new T.PlaneGeometry(H * 2, H * 2, n, n);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, renk = [];
  const kum = new T.Color(0xc9a46a), cim = new T.Color(0x7d8a45), kaya = new T.Color(0x8a7a66), toprak = new T.Color(0xa07a4a), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = yukseklik(x, z); p.setY(i, y);
    const g = gurultu(x * 2.3 + 40, z * 2.3 - 15);
    c.copy(kum).lerp(toprak, sinirla(.5 + gurultu(z * 3, x * 3) * .5, 0, 1) * .6);
    if (g > .35) c.lerp(cim, sinirla((g - .35) * 2, 0, .8));
    if (y > 12) c.lerp(kaya, sinirla((y - 12) / 15, 0, 1));
    renk.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(renk, 3));
  geo.computeVertexNormals();
  // ince taneli doku
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g2 = cv.getContext("2d"), img = g2.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 200 + Math.random() * 55; img.data.set([v, v * .97, v * .92, 255], i * 4); }
  g2.putImageData(img, 0, 0);
  const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(60, 60); tx.encoding = T.sRGBEncoding;
  arazi = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, map: tx}));
  arazi.receiveShadow = true; scene.add(arazi);
  // ağaçlar ve kayalar
  const govde = new T.CylinderGeometry(.5, .8, 4, 6), yaprak = new T.ConeGeometry(4, 9, 7), kayaG = new T.DodecahedronGeometry(3, 0);
  const mG = new T.MeshLambertMaterial({color: 0x5a3e26}), mY = new T.MeshLambertMaterial({color: 0x4f6b2c}), mK = new T.MeshLambertMaterial({color: 0x8c8070});
  const N = 260, ig = new T.InstancedMesh(govde, mG, N), iy = new T.InstancedMesh(yaprak, mY, N), ik = new T.InstancedMesh(kayaG, mK, 140);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3();
  let a = 0, b = 0, guv = 0;
  while ((a < N || b < 140) && guv++ < 6000) {
    const x = (rnd() * 2 - 1) * (H - 10), z = (rnd() * 2 - 1) * (H - 10);
    if (USLER.some(([ux, uz_]) => uz(x, z, ux, uz_) < 95) || (Math.abs(x - z) < 40 || Math.abs(x + z) < 40) && Math.abs(x) < 200) continue;
    const y = yukseklik(x, z), sc = .7 + rnd() * .8;
    if (a < N && rnd() < .65) {
      q.setFromAxisAngle(v.set(0, 1, 0), rnd() * 6); s.set(sc, sc, sc);
      ig.setMatrixAt(a, m4.compose(v.set(x, y + 2 * sc, z), q, s)); iy.setMatrixAt(a, m4.compose(v.set(x, y + 8 * sc, z), q, s)); a++;
    } else if (b < 140) {
      q.setFromEuler(new T.Euler(rnd() * 3, rnd() * 3, rnd() * 3)); s.set(sc * 1.4, sc, sc * 1.2);
      ik.setMatrixAt(b++, m4.compose(v.set(x, y + 1, z), q, s));
    }
  }
  ig.count = iy.count = a; ik.count = b;
  for (const im of [ig, iy, ik]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
}

// ------------------------------------------------------------------ modeller
const MODEL = {};
async function modelleriYukle(ilerle) {
  const yukleyici = new T.GLTFLoader();
  const adlar = [...new Set(TURLER.map(k => TUR[k].m).filter(Boolean)), "trfuze"];
  let bitti = 0;
  await Promise.all(adlar.map(ad => new Promise(ok => {
    yukleyici.load("models/" + ad + ".glb", g => {
      const kok = g.scene;
      kok.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material.map) o.material.map.encoding = T.sRGBEncoding; } });
      const kutu = new T.Box3().setFromObject(kok), boy = kutu.getSize(new T.Vector3()), mer = kutu.getCenter(new T.Vector3());
      const sar = new T.Group(); kok.position.set(-mer.x, -kutu.min.y, -mer.z); sar.add(kok);
      MODEL[ad] = {g: sar, en: Math.max(boy.x, boy.z)};
      ilerle(++bitti / adlar.length); ok();
    }, undefined, () => { ilerle(++bitti / adlar.length); ok(); });
  })));
}
function askerModeli(roket) {
  const g = new T.Group();
  const ten = new T.MeshLambertMaterial({color: 0xd2a77a}), uni = new T.MeshLambertMaterial({color: 0x5b6b3a}), koyu = new T.MeshLambertMaterial({color: 0x2b2b22});
  const govde = new T.Mesh(new T.BoxGeometry(1.1, 1.5, .7), uni); govde.position.y = 2.1;
  const kafa = new T.Mesh(new T.SphereGeometry(.42, 8, 6), ten); kafa.position.y = 3.15;
  const kask = new T.Mesh(new T.SphereGeometry(.5, 8, 6, 0, 6.3, 0, 1.6), uni); kask.position.y = 3.25;
  const b1 = new T.Mesh(new T.BoxGeometry(.4, 1.4, .45), koyu); b1.position.set(-.3, .7, 0);
  const b2 = b1.clone(); b2.position.x = .3;
  const silah = new T.Mesh(roket ? new T.CylinderGeometry(.25, .25, 2.2, 8) : new T.BoxGeometry(1.8, .22, .22), koyu);
  if (roket) { silah.rotation.z = Math.PI / 2; silah.position.set(.2, 2.9, .45); } else silah.position.set(.6, 2.1, .45);
  for (const m of [govde, kafa, kask, b1, b2, silah]) { m.castShadow = true; g.add(m); }
  return g;
}
function yiginModeli() {
  const g = new T.Group(), m1 = new T.MeshLambertMaterial({color: 0x6b5a32}), m2 = new T.MeshLambertMaterial({color: 0x4c5a2e});
  for (let i = 0; i < 14; i++) {
    const b = new T.Mesh(new T.BoxGeometry(3, 2.2, 3), i % 3 ? m1 : m2);
    const kat = i < 9 ? 0 : 1, j = kat ? i - 9 : i;
    b.position.set((j % 3 - 1) * 3.3 + kat * 1.6, 1.1 + kat * 2.2, (Math.floor(j / 3) - 1) * 3.3 + kat * 1.6);
    b.rotation.y = (rnd() - .5) * .3; b.castShadow = b.receiveShadow = true; g.add(b);
  }
  return g;
}
function gorselYap(tur, sahip) {
  const t = TUR[tur], g = new T.Group();
  let ic;
  if (tur === "asker" || tur === "roketci") ic = askerModeli(tur === "roketci");
  else if (tur === "yigin") ic = yiginModeli();
  else if (MODEL[t.m]) { ic = MODEL[t.m].g.clone(); ic.scale.setScalar(t.boy / MODEL[t.m].en); }
  else ic = new T.Mesh(new T.BoxGeometry(t.boy, t.boy / 2, t.boy), new T.MeshLambertMaterial({color: 0x888888}));
  g.add(ic); g.userData.ic = ic;
  if (sahip >= 0) {
    const r = (t.tip === "b" ? t.ayak * 4 : t.boy) * .62;
    const halka = new T.Mesh(new T.RingGeometry(r * .82, r, 28), new T.MeshBasicMaterial({color: RENK[sahip], transparent: true, opacity: .7, depthWrite: false}));
    halka.rotation.x = -Math.PI / 2; halka.position.y = .4; g.add(halka); g.userData.halka = halka;
    if (t.tip === "b" && t.w) { // taretin menzili: seçilince görünür
      const m = Math.max(...t.w.map(s => SILAH[s].rng));
      const mz = new T.Mesh(new T.RingGeometry(m - 1.2, m, 64), new T.MeshBasicMaterial({color: RENK[sahip], transparent: true, opacity: .5, depthWrite: false}));
      mz.rotation.x = -Math.PI / 2; mz.position.y = .6; mz.visible = false; g.add(mz); g.userData.menzil = mz;
    }
    const bayrak = new T.Mesh(new T.PlaneGeometry(t.tip === "b" ? 5 : 2, t.tip === "b" ? 3 : 1.2), new T.MeshBasicMaterial({color: RENK[sahip], side: T.DoubleSide}));
    bayrak.position.set(0, t.tip === "b" ? t.boy * .55 + 4 : 0, 0); if (t.tip !== "b") bayrak.visible = false; g.add(bayrak);
  }
  scene.add(g);
  return g;
}

// ------------------------------------------------------------------ oyun durumu (yalnız sunucu)
let G = null;          // {ents: Map, sira, oyuncular[2], zaman, bot}
let benim = 0;         // bu ekranın oyuncusu
let mod = "yok";       // "bot" | "kur" | "katil"
function yeniOyun(ayar) {
  tohum = 7;
  G = {ents: new Map(), sira: 1, zaman: 0, dalga: [0, 0, 0, 0, 0, 0],
    oyuncular: ayar.map(a => ({para: 10000, uretim: 0, tuketim: 0, kaybetti: a.tip === "bos", takim: a.takim, bot: a.tip === "bot", bos: a.tip === "bos"}))};
  for (const [i, [x, z]] of USLER.entries()) {
    if (G.oyuncular[i].bos) continue;
    const sx = Math.sign(x), sz = Math.sign(z);
    yarat("komuta", i, x, z, {bitti: 1});
    if (sx === 0) { // kenar ortasındaki üs
      yarat("dozer", i, x + 30, z - sz * 20);
      yarat("yigin", -1, x - 62, z - sz * 10); yarat("yigin", -1, x + 62, z - sz * 10);
      continue;
    }
    yarat("dozer", i, x - sx * 30, z - sz * 10);
    yarat("yigin", -1, x - sx * 60, z + sz * 25);
    yarat("yigin", -1, x + sx * 20, z - sz * 65);
  }
  for (const [x, z] of [[-40, 40], [40, -40], [-90, 120], [90, -120], [165, 0], [-165, 0]]) yarat("yigin", -1, x, z);
}
// aynı takım mı? (sunucu G'den, katılan yayından bakar)
const takimi = o => G ? (G.oyuncular[o] || {}).takim : (oyuncuBilgi[o] || [])[4];
const dost = (a, b) => a === b || (a >= 0 && b >= 0 && takimi(a) !== undefined && takimi(a) === takimi(b));
function yarat(tur, sahip, x, z, ek = {}) {
  const t = TUR[tur];
  const e = Object.assign({id: G.sira++, t: tur, o: sahip, x, z, r: sahip >= 0 ? Math.atan2(-z, -x) - Math.PI / 2 : 0, hp: t.hp, mh: t.hp,
    y: t.ucus || 0, emir: null, hedef: null, cd: {}, yol: null, emp: 0}, ek);
  if (t.tip === "b") { e.bitti = ek.bitti ? 1 : 0; e.ins = e.bitti ? 1 : 0; e.q = []; e.hp = e.bitti ? t.hp : t.hp * .1; }
  if (tur === "yigin") e.miktar = 1e9;
  if (t.yolcu) e.yolcu = t.yolcu;
  if (t.dron) e.dronlar = [];
  G.ents.set(e.id, e);
  if (t.dron) for (let i = 0; i < t.dron; i++) dronYap(e);
  return e;
}
function dronYap(araba) {
  const d = yarat("dron", araba.o, araba.x, araba.z, {sahipId: araba.id, aci: araba.dronlar.length * 1.256});
  araba.dronlar.push(d.id);
}

// ---------- yol bulma: 8 birimlik ızgarada A*
const HUC = 8, IZ = (H * 2) / HUC;
let engel = new Uint8Array(IZ * IZ);
function engelGuncelle() {
  engel.fill(0);
  for (const e of G.ents.values()) {
    const t = TUR[e.t]; if (t.tip !== "b" && t.tip !== "k") continue;
    const r = t.ayak * 4 / HUC, cx = (e.x + H) / HUC, cz = (e.z + H) / HUC;
    for (let i = Math.floor(cx - r); i < Math.ceil(cx + r); i++) for (let j = Math.floor(cz - r); j < Math.ceil(cz + r); j++)
      if (i >= 0 && j >= 0 && i < IZ && j < IZ) engel[j * IZ + i] = 1;
  }
}
function yolBul(sx, sz, hx, hz) {
  const si = sinirla(Math.floor((sx + H) / HUC), 0, IZ - 1), sj = sinirla(Math.floor((sz + H) / HUC), 0, IZ - 1);
  let hi = sinirla(Math.floor((hx + H) / HUC), 0, IZ - 1), hj = sinirla(Math.floor((hz + H) / HUC), 0, IZ - 1);
  let kaydi = false;
  if (engel[hj * IZ + hi]) { // hedef binanın içindeyse en yakın boş hücre
    let en = null, ed = 1e9;
    for (let r = 1; r < 10 && !en; r++) for (let i = hi - r; i <= hi + r; i++) for (let j = hj - r; j <= hj + r; j++)
      if (i >= 0 && j >= 0 && i < IZ && j < IZ && !engel[j * IZ + i]) { const d = Math.hypot(i - hi, j - hj) * 10 + Math.hypot(i - si, j - sj); if (d < ed) { ed = d; en = [i, j]; } }
    if (en) { [hi, hj] = en; kaydi = true; }
  }
  const bas = sj * IZ + si, son = hj * IZ + hi;
  if (bas === son) return kaydi ? [] : [[hx, hz]];
  const g = new Float32Array(IZ * IZ).fill(1e9), gel = new Int32Array(IZ * IZ).fill(-1), kapali = new Uint8Array(IZ * IZ);
  const acik = [bas]; g[bas] = 0;
  const hs = k => Math.hypot(k % IZ - hi, Math.floor(k / IZ) - hj);
  let adim = 0;
  while (acik.length && adim++ < 4000) {
    let bi = 0, bf = 1e9;
    for (let i = 0; i < acik.length; i++) { const f = g[acik[i]] + hs(acik[i]); if (f < bf) { bf = f; bi = i; } }
    const k = acik.splice(bi, 1)[0];
    if (k === son) break;
    kapali[k] = 1;
    const ki = k % IZ, kj = Math.floor(k / IZ);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = ki + di, nj = kj + dj; if (ni < 0 || nj < 0 || ni >= IZ || nj >= IZ) continue;
      const n = nj * IZ + ni; if (kapali[n] || (engel[n] && n !== son && n !== bas)) continue;
      if (di && dj && (engel[kj * IZ + ni] || engel[nj * IZ + ki])) continue;
      const ng = g[k] + (di && dj ? 1.414 : 1);
      if (ng < g[n]) { g[n] = ng; gel[n] = k; if (!acik.includes(n)) acik.push(n); }
    }
  }
  if (gel[son] < 0) return [[hx, hz]];
  const yol = []; let k = son;
  while (k !== bas && k >= 0) { yol.push([(k % IZ) * HUC - H + HUC / 2, Math.floor(k / IZ) * HUC - H + HUC / 2]); k = gel[k]; }
  yol.reverse(); if (!kaydi) yol[yol.length - 1] = [hx, hz];
  // gereksiz ara noktaları at
  const sonuc = yol.filter((_, i) => i % 2 === 1 || i === yol.length - 1);
  sonuc.kaydi = kaydi; return sonuc;
}

// ---------- yardımcı sorgular
const sahipBinalar = (o, tur) => [...G.ents.values()].filter(e => e.o === o && TUR[e.t].tip === "b" && e.bitti && (!tur || e.t === tur));
const varMi = (o, tur) => sahipBinalar(o, tur).length > 0;
function onKosul(o, tur) { return (TUR[tur].on || []).every(k => varMi(o, k)); }
function gucHesap() {
  for (const p of G.oyuncular) { p.uretim = 0; p.tuketim = 0; }
  for (const e of G.ents.values()) {
    const t = TUR[e.t]; if (t.tip !== "b" || !e.bitti || e.o < 0) continue;
    if (t.guc > 0) G.oyuncular[e.o].uretim += t.guc; else G.oyuncular[e.o].tuketim -= t.guc || 0;
  }
}
const gucVar = o => G.oyuncular[o].uretim >= G.oyuncular[o].tuketim;
function hedefOlabilir(s, e) {
  const w = SILAH[s]; const z = TUR[e.t].z;
  return e.o >= 0 && w.vs[z] > 0 && !(TUR[e.t].tip === "b" && !e.bitti && e.ins < .05);
}
function enYakinDusman(e, menzil) {
  let en = null, ed = menzil;
  for (const d of G.ents.values()) {
    if (d.o < 0 || dost(d.o, e.o) || d.hp <= 0) continue;
    if (!TUR[e.t].w.some(s => hedefOlabilir(s, d))) continue;
    const m = uz(e.x, e.z, d.x, d.z); if (m < ed) { ed = m; en = d; }
  }
  return en;
}

// ---------- efekt kuyruğu (online'da katılana da gönderilir)
let fxKuyruk = [];
function fx(o) { fxKuyruk.push(o); efektCiz(o); }

function ateset(e, sil, hedef) {
  const w = SILAH[sil];
  const ay = (e.y || 0) + (TUR[e.t].tip === "b" ? TUR[e.t].boy * .6 : TUR[e.t].z === "inf" ? 2.5 : 4);
  const hy = (hedef.y || 0) + (TUR[hedef.t].tip === "b" ? 5 : 3);
  const mesafe = uz(e.x, e.z, hedef.x, hedef.z);
  const sure = w.p === "lazer" || w.p === "kursun" ? .08 : w.p === "bomba" ? .9 : mesafe / (w.p === "fuze" || w.p === "emp" ? 120 : 260);
  G.mermiler.push({sahip: e.o, sil, hid: hedef.id, x: hedef.x, z: hedef.z, kalan: sure});
  fx({k: "a", w: w.p, a: [Math.round(e.x), Math.round(ay), Math.round(e.z)], b: [Math.round(hedef.x), Math.round(hy), Math.round(hedef.z)], s: +sure.toFixed(2), ses: w.ses});
}
function hasar(hedef, sil, sahip) {
  const w = SILAH[sil]; if (!hedef || hedef.hp <= 0) return;
  hedef.hp -= w.dmg * (w.vs[TUR[hedef.t].z] || 0);
  if (w.emp && TUR[hedef.t].z !== "inf") hedef.emp = w.emp;
  if (hedef.hp <= 0) olum(hedef, sahip);
}
function olum(e, katil) {
  G.ents.delete(e.id);
  const t = TUR[e.t];
  fx({k: "p", a: [Math.round(e.x), Math.round(e.y || 0), Math.round(e.z)], b: t.tip === "b" || t.z === "veh" || t.z === "air" ? 1 : 0, o: e.o, inf: t.z === "inf" ? 1 : 0});
  if (t.dron) for (const id of e.dronlar) { const d = G.ents.get(id); if (d) olum(d); }
  if (t.tip === "b") engelGuncelle();
}

// ---------- komutlar (oyuncu ya da bot verir)
function komutUygula(c, o) {
  const benimkiler = (c.ids || []).map(id => G.ents.get(id)).filter(e => e && e.o === o);
  if (c.c === "git" || c.c === "saldirGit") {
    benimkiler.forEach((e, i) => {
      if (TUR[e.t].tip !== "u") { e.toplanma = [c.x, c.z]; return; }
      const sat = Math.ceil(Math.sqrt(benimkiler.length)), ox = (i % sat - (sat - 1) / 2) * 9, oz = (Math.floor(i / sat) - (sat - 1) / 2) * 9;
      e.emir = {k: c.c, x: c.x + ox, z: c.z + oz}; e.hedef = null; e.yol = null; e.bekle = 0;
    });
  } else if (c.c === "saldir") {
    const h = G.ents.get(c.hid); if (!h || dost(h.o, o)) return;
    benimkiler.forEach(e => { if (TUR[e.t].w) { e.emir = {k: "saldir", hid: h.id}; e.hedef = h.id; e.yol = null; } });
  } else if (c.c === "dur") {
    benimkiler.forEach(e => { e.emir = null; e.hedef = null; e.yol = null; });
  } else if (c.c === "uret") {
    const b = benimkiler[0]; const t = TUR[c.tur];
    if (!b || !b.bitti || !(TUR[b.t].ap || []).includes(c.tur) || b.q.length >= 5 || G.oyuncular[o].para < t.fiyat) return;
    if (c.tur === "araba" && [...G.ents.values()].some(e => e.o === o && e.t === "araba")) { if (o === benim) mesaj("Aynı anda bir süper araba olabilir"); return; }
    G.oyuncular[o].para -= t.fiyat; b.q.push({t: c.tur, s: 0});
  } else if (c.c === "iptal") {
    const b = benimkiler[0]; if (!b || !b.q.length) return;
    const son = b.q.pop(); G.oyuncular[o].para += TUR[son.t].fiyat;
  } else if (c.c === "insa") {
    const t = TUR[c.tur], dozer = benimkiler.find(e => e.t === "dozer");
    if (!dozer || !t || t.tip !== "b" || G.oyuncular[o].para < t.fiyat || !onKosul(o, c.tur) || !yerUygun(c.tur, c.x, c.z)) return;
    G.oyuncular[o].para -= t.fiyat;
    const b = yarat(c.tur, o, c.x, c.z); engelGuncelle();
    dozer.emir = {k: "insa", bid: b.id}; dozer.yol = null;
  } else if (c.c === "devam") {
    const b = G.ents.get(c.bid); if (!b || b.o !== o || b.bitti) return;
    benimkiler.filter(e => e.t === "dozer").forEach(d => { d.emir = {k: "insa", bid: b.id}; d.yol = null; });
  } else if (c.c === "indir") {
    benimkiler.filter(e => e.yolcu > 0).forEach(e => {
      for (let i = 0; i < e.yolcu; i++) { const a = i / e.yolcu * 6.28; yarat("asker", o, e.x + Math.cos(a) * 12, e.z + Math.sin(a) * 12); }
      e.yolcu = 0; fx({k: "ses", n: "tr_uretildi", o});
    });
  } else if (c.c === "sat") {
    const b = benimkiler[0]; if (!b || TUR[b.t].tip !== "b" || b.t === "komuta") return;
    G.oyuncular[o].para += Math.round(TUR[b.t].fiyat * .5 * (b.hp / b.mh));
    G.ents.delete(b.id); engelGuncelle(); fx({k: "p", a: [Math.round(b.x), 0, Math.round(b.z)], b: 1, o});
  }
}
function yerUygun(tur, x, z) {
  const t = TUR[tur], r = t.ayak * 4;
  if (Math.abs(x) > H - r - 4 || Math.abs(z) > H - r - 4) return false;
  for (const e of G.ents.values()) {
    const u = TUR[e.t];
    // yalnız binalar ve ikmal yığınları engeller; birimler kenara çekilir
    const er = u.tip === "b" || u.tip === "k" ? u.ayak * 4 : 0;
    if (er && Math.abs(e.x - x) < (r + er) * .85 && Math.abs(e.z - z) < (r + er) * .85) return false;
  }
  return true;
}

// ---------- birim davranışı
function yuru(e, hx, hz, dt, yakin = 3) {
  const t = TUR[e.t];
  if (t.ucus) { // uçanlar dümdüz gider
    const d = uz(e.x, e.z, hx, hz); if (d < yakin) return true;
    const a = Math.atan2(hz - e.z, hx - e.x); donus(e, a, dt * (t.jet ? 2.2 : 4));
    const ad = Math.min(d, t.hiz * dt); e.x += Math.cos(e.r) * ad; e.z += Math.sin(e.r) * ad; return false;
  }
  if (!e.yol || !e.yolHedef || uz(e.yolHedef[0], e.yolHedef[1], hx, hz) > 6) { e.yol = yolBul(e.x, e.z, hx, hz); e.yolHedef = [hx, hz]; }
  const n = e.yol[0]; if (!n) return true;
  const d = uz(e.x, e.z, n[0], n[1]);
  if (d < (e.yol.length > 1 ? 5 : e.yol.kaydi ? 3 : yakin)) { e.yol.shift(); if (!e.yol.length) { e.yol = null; return uz(e.x, e.z, hx, hz) < yakin + 30; } return false; }
  const a = Math.atan2(n[1] - e.z, n[0] - e.x); donus(e, a, dt * 5);
  const egim = 1 - sinirla((yukseklik(e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4) - yukseklik(e.x, e.z)) / 10, 0, .5);
  const ad = Math.min(d, t.hiz * dt * egim * (Math.abs(aciFark(e.r, a)) < .8 ? 1 : .3));
  e.x += Math.cos(e.r) * ad; e.z += Math.sin(e.r) * ad;
  return false;
}
const aciFark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function donus(e, a, hiz) { const f = aciFark(e.r, a); e.r += sinirla(f, -hiz, hiz); }

// kare hedefin kenarına varınca true; takılıp kalırsa ve yakınsa yine de varmış say
function yaklas(e, h, r, dt) {
  const kenar = Math.max(Math.abs(e.x - h.x), Math.abs(e.z - h.z));
  if (kenar <= r) { e.takil = 0; return true; }
  // hedefin merkezine değil, bana en yakın kenarındaki boş noktaya yürü
  const ayak = (TUR[h.t].ayak || 2) * 4 + 6, k = Math.min(ayak, r - 3);
  const hx = h.x + sinirla(e.x - h.x, -k, k), hz = h.z + sinirla(e.z - h.z, -k, k);
  let vardi;
  if (e.takil > 1 || kenar < r + 16) { // son birkaç adım ya da takıldıysa dümdüz git
    const a = Math.atan2(hz - e.z, hx - e.x); donus(e, a, dt * 6);
    e.x += Math.cos(a) * TUR[e.t].hiz * dt; e.z += Math.sin(a) * TUR[e.t].hiz * dt; e.yol = null; vardi = false;
  } else vardi = yuru(e, hx, hz, dt, 3);
  e.takil = (vardi || e.sonUz !== undefined && Math.abs(e.sonUz - kenar) < dt * .5) ? (e.takil || 0) + dt : 0; e.sonUz = kenar;
  if (e.takil > 4) { e.takil = 0; return kenar < r + 40; }
  return false;
}
function birimGuncelle(e, dt) {
  const t = TUR[e.t];
  if (e.emp > 0) { e.emp -= dt; return; }
  for (const s of t.w || []) e.cd[s] = Math.max(0, (e.cd[s] || 0) - dt);
  // dron: arabanın etrafında döner, arabanın hedefine saldırır
  if (e.t === "dron") {
    const a = G.ents.get(e.sahipId); if (!a) { olum(e); return; }
    e.aci += dt * .8;
    let h = a.hedef && G.ents.get(a.hedef);
    if (!h || uz(a.x, a.z, h.x, h.z) > 90) h = enYakinDusman(e, 70);
    const ox = a.x + Math.cos(e.aci) * 14, oz = a.z + Math.sin(e.aci) * 14;
    yuru(e, h ? (h.x + ox) / 2 : ox, h ? (h.z + oz) / 2 : oz, dt, 2);
    if (h && uz(e.x, e.z, h.x, h.z) < SILAH.dron.rng && !e.cd.dron && hedefOlabilir("dron", h)) { e.cd.dron = SILAH.dron.cd; ateset(e, "dron", h); }
    return;
  }
  if (t.jet) { ucakGuncelle(e, dt); return; }
  const em = e.emir;
  // inşaat
  if (em && em.k === "insa") {
    const b = G.ents.get(em.bid);
    if (!b || b.bitti) { e.emir = null; return; }
    // kare bina: köşeden de çalışabilsin; takılırsa yakınsa yine de kursun
    if (e.insaEdiyor !== b.id && !yaklas(e, b, TUR[b.t].ayak * 4 + 4, dt)) return;
    e.insaEdiyor = b.id;
    b.ins += dt / TUR[b.t].sure; b.hp = Math.min(b.mh, b.hp + b.mh * .9 * dt / TUR[b.t].sure);
    if (b.ins >= 1) { b.ins = 1; b.bitti = 1; e.emir = null; e.insaEdiyor = 0; gucHesap(); if (b.o === benim) cal("tr_uretildi"); }
    return;
  }
  // ikmal kamyonu
  if (t.topla) {
    if (em && em.k === "git") {
      // yığına gönderildiyse onu toplasın
      const yy = [...G.ents.values()].find(k => k.t === "yigin" && uz(k.x, k.z, em.x, em.z) < 25);
      if (yy) { e.yigin = yy.id; e.emir = null; } else { if (yuru(e, em.x, em.z, dt)) e.emir = null; return; }
    }
    if (!e.yuk) {
      let y = e.yigin && G.ents.get(e.yigin);
      if (!y) { y = [...G.ents.values()].filter(k => k.t === "yigin").sort((a, b) => uz(e.x, e.z, a.x, a.z) - uz(e.x, e.z, b.x, b.z))[0]; e.yigin = y && y.id; }
      if (!y) return;
      if (!yaklas(e, y, 22, dt)) return;
      e.dolum = (e.dolum || 0) + dt; if (e.dolum > 3) { e.yuk = 300; e.dolum = 0; }
    } else {
      const depolar = [...G.ents.values()].filter(k => k.o === e.o && (k.t === "ikmal" || k.t === "komuta") && k.bitti);
      const d = depolar.sort((a, b) => uz(e.x, e.z, a.x, a.z) - uz(e.x, e.z, b.x, b.z))[0];
      if (!d) return;
      if (!yaklas(e, d, TUR[d.t].ayak * 4 + 14, dt)) return;
      G.oyuncular[e.o].para += e.yuk; e.yuk = 0;
      if (e.o === benim) cal("mr7_tik", undefined, undefined, .5);
    }
    return;
  }
  // savaş birimleri
  if (!t.w) { if (em && (em.k === "git" || em.k === "saldirGit") && yuru(e, em.x, em.z, dt)) e.emir = null; return; }
  let h = e.hedef && G.ents.get(e.hedef);
  if (h && h.hp <= 0) h = null;
  const menzil = Math.max(...t.w.map(s => SILAH[s].rng));
  if (!h && (!em || em.k === "saldirGit" || (em.k !== "git"))) {
    h = enYakinDusman(e, menzil * (em ? 1 : 1.4)); e.hedef = h ? h.id : null;
  }
  if (!h && em && em.k === "saldir") e.emir = null;
  if (h) {
    const d = uz(e.x, e.z, h.x, h.z);
    const atilabilir = t.w.filter(s => hedefOlabilir(s, h) && d <= SILAH[s].rng);
    if (atilabilir.length) {
      donus(e, Math.atan2(h.z - e.z, h.x - e.x), dt * 6);
      if (t.jet) { e.x += Math.cos(e.r) * t.hiz * dt * .6; e.z += Math.sin(e.r) * t.hiz * dt * .6; }
      for (const s of atilabilir) if (!e.cd[s]) { e.cd[s] = SILAH[s].cd; ateset(e, s, h); }
      return;
    }
    if (!em || em.k !== "git") { yuru(e, h.x, h.z, dt, menzil * .8); if (!t.w.some(s => hedefOlabilir(s, h))) e.hedef = null; return; }
  }
  if (em && (em.k === "git" || em.k === "saldirGit")) { if (yuru(e, em.x, em.z, dt, em.k === "saldirGit" ? 25 : 3)) e.emir = null; }
  else if (t.jet) { e.r += dt * .7; e.x += Math.cos(e.r) * t.hiz * dt * .5; e.z += Math.sin(e.r) * t.hiz * dt * .5; }
}
// savaş uçağı: hedefe uçar, 3 bomba atar, üssüne döner, iner ve yeniden dolar
function ucakGuncelle(e, dt) {
  const t = TUR[e.t];
  if (e.bomba === undefined) e.bomba = 3;
  let ev = e.ev && G.ents.get(e.ev);
  if (!ev || !ev.bitti) { ev = sahipBinalar(e.o, "pist")[0] || sahipBinalar(e.o, "komuta")[0]; e.ev = ev && ev.id; }
  const yer = ev ? [ev.x + (e.id % 3 - 1) * 10, ev.z + (e.id % 2 ? 8 : -8)] : [e.x, e.z];
  const em = e.emir;
  const ucus = (hx, hz) => { const a = Math.atan2(hz - e.z, hx - e.x); donus(e, a, dt * 2.5); e.x += Math.cos(e.r) * t.hiz * dt; e.z += Math.sin(e.r) * t.hiz * dt; e.y += (t.ucus - e.y) * Math.min(1, dt * 2); };
  // dönüş ve yeniden dolum
  if (e.donus && e.bomba >= 3 && em) e.donus = false; // dolu ve yeni emir var: hemen kalk
  if (e.bomba <= 0 || e.donus) {
    if (!e.donus) e.emir = null; // saldırı bitti, emri unut
    e.donus = true; e.hedef = null;
    const d = uz(e.x, e.z, yer[0], yer[1]);
    if (d > 8) { ucus(yer[0], yer[1]); return; }
    e.x = yer[0]; e.z = yer[1]; e.y += (3 - e.y) * Math.min(1, dt * 3);
    e.dolum = (e.dolum || 0) + dt;
    if (e.dolum > 6) { e.bomba = 3; e.dolum = 0; e.donus = false; }
    return;
  }
  let h = e.hedef && G.ents.get(e.hedef);
  if (em && em.k === "saldir") h = G.ents.get(em.hid);
  if ((!h || h.hp <= 0) && em && em.k === "saldirGit") h = enYakinDusman({...e, x: em.x, z: em.z}, 90);
  if (h && h.hp > 0) {
    e.hedef = h.id;
    ucus(h.x, h.z);
    if (uz(e.x, e.z, h.x, h.z) < SILAH.ucak.rng && !e.cd.ucak) { e.cd.ucak = SILAH.ucak.cd; ateset(e, "ucak", h); e.bomba--; }
    return;
  }
  if (em && (em.k === "git" || em.k === "saldirGit")) {
    if (uz(e.x, e.z, em.x, em.z) > 10) { ucus(em.x, em.z); return; }
    if (em.k === "saldirGit") { e.donus = true; return; }
    e.emir = null; return;
  }
  // emir yoksa: bir bomba bile atmadıysa üste beklesin
  if (e.bomba < 3 || uz(e.x, e.z, yer[0], yer[1]) > 8) { e.donus = true; return; }
  e.y += (3 - e.y) * Math.min(1, dt * 3);
}
function binaGuncelle(e, dt) {
  const t = TUR[e.t];
  if (!e.bitti) return;
  if (e.emp > 0) { e.emp -= dt; return; }
  if (t.w) {
    for (const s of t.w) e.cd[s] = Math.max(0, (e.cd[s] || 0) - dt);
    const gucsuz = !gucVar(e.o);
    let h = e.hedef && G.ents.get(e.hedef);
    const menzil = Math.max(...t.w.map(s => SILAH[s].rng));
    if (!h || uz(e.x, e.z, h.x, h.z) > menzil) { h = enYakinDusman(e, menzil); e.hedef = h ? h.id : null; }
    if (h) { e.r = Math.atan2(h.z - e.z, h.x - e.x); for (const s of t.w) if (!e.cd[s] && hedefOlabilir(s, h)) { e.cd[s] = SILAH[s].cd * (gucsuz ? 2.5 : 1); ateset(e, s, h); } }
  }
  if (e.q.length) {
    const is = e.q[0], ut = TUR[is.t];
    is.s += dt / ut.sure * (gucVar(e.o) ? 1 : .4);
    if (is.s >= 1) {
      e.q.shift();
      const a = Math.atan2(-e.z, -e.x), r = t.ayak * 4 + 8;
      const yeni = yarat(is.t, e.o, e.x + Math.cos(a) * r, e.z + Math.sin(a) * r);
      const tp = e.toplanma || [e.x + Math.cos(a) * (r + 20), e.z + Math.sin(a) * (r + 20)];
      if (!ut.topla) yeni.emir = {k: "git", x: tp[0] + (rnd() - .5) * 14, z: tp[1] + (rnd() - .5) * 14};
      if (e.o === benim) cal("tr_uretildi");
      else if (mod === "kur") fx({k: "ses", n: "tr_uretildi", o: e.o});
    }
  }
}
function ayir(dt) { // birimlerin üst üste binmesini önler
  const yer = [...G.ents.values()].filter(e => TUR[e.t].tip === "u" && !TUR[e.t].ucus);
  for (let i = 0; i < yer.length; i++) for (let j = i + 1; j < yer.length; j++) {
    const a = yer[i], b = yer[j], r = (TUR[a.t].boy + TUR[b.t].boy) * .35;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < r && d > .01) { const p = (r - d) * .5 * Math.min(1, dt * 8) / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; }
  }
  for (const e of yer) {
    const i = Math.floor((e.x + H) / HUC), j = Math.floor((e.z + H) / HUC);
    if (engel[j * IZ + i] && e.emir?.k !== "insa") { // binanın içine girdiyse dışarı it
      for (const b of G.ents.values()) {
        const u = TUR[b.t]; if (u.tip !== "b" && u.tip !== "k") continue;
        const r = u.ayak * 4 + 2; if (Math.abs(e.x - b.x) < r && Math.abs(e.z - b.z) < r) {
          const a = Math.atan2(e.z - b.z, e.x - b.x); e.x += Math.cos(a) * 20 * dt; e.z += Math.sin(a) * 20 * dt;
        }
      }
    }
    e.x = sinirla(e.x, -H + 5, H - 5); e.z = sinirla(e.z, -H + 5, H - 5);
  }
}

// ---------- bilgisayar rakibi
const BOT_PLAN = ["santral", "ikmal", "kisla", "santral", "fabrika", "lazer", "santral", "combat", "pist", "ikmal", "lazer", "sentry", "santral", "lazer"];
function botDusun(o) {
  const p = G.oyuncular[o], benimkiler = [...G.ents.values()].filter(e => e.o === o);
  const [ux, uz_] = USLER[o];
  const dozer = benimkiler.find(e => e.t === "dozer");
  const say = k => benimkiler.filter(e => e.t === k).length;
  // inşaat planı
  if (dozer && !dozer.emir) {
    const yarim = benimkiler.find(e => TUR[e.t].tip === "b" && !e.bitti);
    if (yarim) komutUygula({c: "devam", ids: [dozer.id], bid: yarim.id}, o);
    else {
      const sayac = {}; let istek = null;
      for (const k of BOT_PLAN) { sayac[k] = (sayac[k] || 0) + 1; if (say(k) < sayac[k]) { istek = k; break; } }
      if (istek && p.para >= TUR[istek].fiyat && onKosul(o, istek)) {
        for (let deneme = 0; deneme < 30; deneme++) {
          const a = rnd() * 6.28, r = 45 + rnd() * 55 + deneme * 2;
          const x = Math.round(ux + Math.cos(a) * r), z = Math.round(uz_ + Math.sin(a) * r);
          if (yerUygun(istek, x, z)) { komutUygula({c: "insa", ids: [dozer.id], tur: istek, x, z}, o); break; }
        }
      }
    }
  }
  if (!dozer) { const k = benimkiler.find(e => e.t === "komuta" && e.bitti); if (k && !k.q.length && p.para >= 1000) komutUygula({c: "uret", ids: [k.id], tur: "dozer"}, o); }
  const ikmal = benimkiler.find(e => e.t === "ikmal" && e.bitti);
  if (ikmal && say("kamyon") + ikmal.q.length < 3 + Math.min(2, say("ikmal") - 1)) komutUygula({c: "uret", ids: [ikmal.id], tur: "kamyon"}, o);
  if (p.para > 1200 || G.zaman > 300) {
    for (const b of benimkiler.filter(e => e.bitti && e.q && !e.q.length && e.t !== "ikmal" && e.t !== "komuta")) {
      const ap = TUR[b.t].ap; if (!ap) continue;
      const sec = ap.filter(k => k !== "araba" || (p.para > 14000 && !say("araba")));
      const k = sec[Math.floor(rnd() * sec.length)];
      if (k && p.para >= TUR[k].fiyat + 400) komutUygula({c: "uret", ids: [b.id], tur: k}, o);
    }
  }
  // saldırı dalgası
  const ordu = benimkiler.filter(e => TUR[e.t].tip === "u" && TUR[e.t].w && e.t !== "dron");
  const bosta = ordu.filter(e => !e.emir && !e.hedef);
  G.dalga = G.dalga || [0, 0, 0, 0, 0, 0];
  if (G.zaman > 240 && bosta.length >= 8 + G.dalga[o] * 3) {
    const dusmanBinalar = [...G.ents.values()].filter(e => e.o >= 0 && !dost(e.o, o) && TUR[e.t].tip === "b");
    const h = dusmanBinalar.sort((a, b) => uz(a.x, a.z, ux, uz_) - uz(b.x, b.z, ux, uz_))[0];
    if (h) { komutUygula({c: "saldirGit", ids: bosta.map(e => e.id), x: h.x, z: h.z}, o); G.dalga[o]++; }
  }
}

// ---------- ana güncelleme (sunucu)
let botSaat = 0;
function simule(dt) {
  G.zaman += dt; G.mermiler = G.mermiler || [];
  for (const m of [...G.mermiler]) {
    m.kalan -= dt;
    if (m.kalan <= 0) {
      G.mermiler.splice(G.mermiler.indexOf(m), 1);
      const h = G.ents.get(m.hid);
      // füze ve lazer güdümlü: hedef yaşıyorsa vurur; mermi ve bomba yere düşer, kaçan kurtulur
      const gudumlu = ["fuze", "lazer", "emp", "kursun"].includes(SILAH[m.sil].p);
      if (h && (gudumlu || uz(h.x, h.z, m.x, m.z) < 25)) hasar(h, m.sil, m.sahip);
    }
  }
  for (const e of [...G.ents.values()]) {
    if (!G.ents.has(e.id)) continue;
    const t = TUR[e.t];
    if (t.tip === "u") birimGuncelle(e, dt); else if (t.tip === "b") binaGuncelle(e, dt);
    if (e.t === "araba" && e.dronlar) {
      e.dronlar = e.dronlar.filter(id => G.ents.has(id));
      if (e.dronlar.length < 5) { e.dronSaat = (e.dronSaat || 0) + dt; if (e.dronSaat > 20) { e.dronSaat = 0; dronYap(e); } }
    }
  }
  ayir(dt);
  botSaat += dt;
  if (botSaat > 1.5) {
    botSaat = 0; gucHesap();
    G.oyuncular.forEach((p, o) => { if (p.bot && !p.kaybetti) botDusun(o); });
    for (const o of G.oyuncular.keys()) {
      const p = G.oyuncular[o];
      if (!p.kaybetti && !sahipBinalar(o).length && ![...G.ents.values()].some(e => e.o === o && e.t === "dozer")) {
        p.kaybetti = true;   // bitmiş binası ve dozeri kalmadı: yenildi, artakalanları da yok olur
        for (const e of [...G.ents.values()]) if (e.o === o) olum(e);
      }
    }
  }
}

// ------------------------------------------------------------------ görünüm (iki tarafta da)
// gor: id -> {e: son durum, g: three grubu, x,z,r: çizilen konum}
const gor = new Map();
let seciliIds = new Set();
function gorunumGuncelle(liste, dt, yumusak) {
  const gorulen = new Set();
  for (const e of liste) {
    gorulen.add(e.id);
    let v = gor.get(e.id);
    if (!v) { v = {g: gorselYap(e.t, e.o), x: e.x, z: e.z, r: e.r, y: e.y || 0}; gor.set(e.id, v); }
    v.e = e;
    const k = yumusak ? Math.min(1, dt * 8) : 1;
    v.x += (e.x - v.x) * k; v.z += (e.z - v.z) * k; v.y += ((e.y || 0) - v.y) * k;
    v.r += aciFark(v.r, e.r) * k;
    const t = TUR[e.t];
    const zy = yukseklik(v.x, v.z);
    v.g.position.set(v.x, zy + v.y + (t.ucus ? Math.sin(performance.now() / 600 + e.id) * .8 : 0), v.z);
    v.g.rotation.y = -v.r;
    if (t.tip === "b") {
      const p = e.bitti ? 1 : Math.max(.05, e.ins);
      v.g.userData.ic.scale.y = (t.boy / (MODEL[t.m] ? MODEL[t.m].en : t.boy)) * p;
      if (!t.w) v.g.rotation.y = [0, Math.PI, -Math.PI / 2, Math.PI / 2, 0, Math.PI][e.o] || 0;
    }
    if (v.g.userData.halka) v.g.userData.halka.material.opacity = seciliIds.has(e.id) ? 1 : .45;
    if (v.g.userData.menzil) v.g.userData.menzil.visible = seciliIds.has(e.id) || (insaModu && TUR[insaModu].w);
  }
  for (const [id, v] of gor) if (!gorulen.has(id)) { scene.remove(v.g); gor.delete(id); seciliIds.delete(id); }
}

// ---------- efektler
const efektler = [];
const efMat = {
  mermi: new T.MeshBasicMaterial({color: 0xffd27a}), kursun: new T.MeshBasicMaterial({color: 0xfff0b0}),
  lazer: new T.MeshBasicMaterial({color: 0xff3030, transparent: true, opacity: .9}), emp: new T.MeshBasicMaterial({color: 0x66ccff}),
  ates: new T.MeshBasicMaterial({color: 0xffa030, transparent: true, opacity: .9, depthWrite: false}),
  duman: new T.MeshLambertMaterial({color: 0x4a4540, transparent: true, opacity: .7, depthWrite: false}),
};
const kure = new T.SphereGeometry(1, 10, 8);
function efektCiz(o) {
  if (o.k === "a") {
    cal(o.ses, o.a[0], o.a[2], o.w === "kursun" ? .5 : .8);
    const a = new T.Vector3(o.a[0], o.a[1] + yukseklik(o.a[0], o.a[2]), o.a[2]), b = new T.Vector3(o.b[0], o.b[1] + yukseklik(o.b[0], o.b[2]), o.b[2]);
    if (o.w === "lazer") {
      const d = a.distanceTo(b), m = new T.Mesh(new T.CylinderGeometry(.35, .35, d, 6), efMat.lazer.clone());
      m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      scene.add(m); efektler.push({m, omur: .18, tip: "sol"});
      return;
    }
    let m;
    if (o.w === "fuze" || o.w === "emp") {
      m = MODEL.trfuze ? MODEL.trfuze.g.clone() : new T.Mesh(kure, efMat.emp);
      if (MODEL.trfuze) m.scale.setScalar(3.2 / MODEL.trfuze.en); else m.scale.setScalar(.8);
    } else if (o.w === "bomba") { m = new T.Mesh(new T.CylinderGeometry(.6, .6, 3, 8), efMat.bomba || (efMat.bomba = new T.MeshLambertMaterial({color: 0x3c4030}))); m.rotation.x = Math.PI / 2; }
    else { m = new T.Mesh(kure, o.w === "mermi" ? efMat.mermi : efMat.kursun); m.scale.setScalar(o.w === "mermi" ? .8 : .35); }
    m.position.copy(a); scene.add(m);
    efektler.push({m, a, b, t: 0, sure: Math.max(.05, o.s), tip: "ucan", w: o.w, yay: o.w === "fuze" ? 1 : 0});
  } else if (o.k === "p") {
    cal(o.b ? "mr7_patlama_buyuk" : "mr7_patlama_kucuk", o.a[0], o.a[2]);
    if (o.inf && o.o === benim) cal("tr_oldu", o.a[0], o.a[2], .7);
    patlama(o.a[0], o.a[1] + yukseklik(o.a[0], o.a[2]) + 2, o.a[2], o.b ? 7 : 2.5);
  } else if (o.k === "ses") { if (o.o === benim) cal(o.n); }
}
function patlama(x, y, z, r) {
  const m = new T.Mesh(kure, efMat.ates.clone()); m.position.set(x, y, z); m.scale.setScalar(r * .3); scene.add(m);
  efektler.push({m, omur: .5, max: .5, tip: "ates", r});
  for (let i = 0; i < (r > 4 ? 5 : 2); i++) {
    const d = new T.Mesh(kure, efMat.duman.clone()); d.position.set(x + (Math.random() - .5) * r, y, z + (Math.random() - .5) * r);
    d.scale.setScalar(r * .25); scene.add(d); efektler.push({m: d, omur: 2, max: 2, tip: "duman", r});
  }
}
function efektGuncelle(dt) {
  for (let i = efektler.length - 1; i >= 0; i--) {
    const f = efektler[i];
    if (f.tip === "ucan") {
      f.t += dt; const k = Math.min(1, f.t / f.sure);
      const p = f.a.clone().lerp(f.b, k); p.y += Math.sin(k * Math.PI) * f.yay * f.a.distanceTo(f.b) * .12;
      f.m.lookAt(p); f.m.rotateY(-Math.PI / 2); f.m.position.copy(p);
      if (k >= 1) { scene.remove(f.m); efektler.splice(i, 1); if (f.w !== "kursun") patlama(p.x, p.y, p.z, f.w === "mermi" ? 2.5 : f.w === "bomba" ? 8 : 3); if (f.w === "bomba") cal("mr7_patlama_buyuk", p.x, p.z); if (f.w === "emp") { const e = new T.Mesh(kure, efMat.emp.clone()); e.material.transparent = true; e.material.opacity = .5; e.position.copy(p); scene.add(e); efektler.push({m: e, omur: .6, max: .6, tip: "ates", r: 10}); } }
      continue;
    }
    f.omur -= dt;
    if (f.tip === "ates") { const k = 1 - f.omur / f.max; f.m.scale.setScalar(f.r * (.3 + k * .9)); f.m.material.opacity = Math.max(0, f.omur / f.max); }
    if (f.tip === "duman") { f.m.position.y += dt * 4; f.m.scale.multiplyScalar(1 + dt * .5); f.m.material.opacity = Math.max(0, f.omur / f.max * .7); }
    if (f.omur <= 0) { scene.remove(f.m); efektler.splice(i, 1); }
  }
}

// ------------------------------------------------------------------ online (Firebase)
let oda = null, odaKod = "", sonSt = null, sonStSaat = 0, fxSira = 0, olayKaynaklari = [];
const fb = (yol, yontem, veri) => fetch(`${FIREBASE}/mr7oda/${odaKod}/${yol}.json`, {method: yontem, body: veri === undefined ? undefined : JSON.stringify(veri)}).then(r => r.json()).catch(() => null);
function dinle(yol, f) {
  const es = new EventSource(`${FIREBASE}/mr7oda/${odaKod}/${yol}.json`);
  const isle = ev => { try { const m = JSON.parse(ev.data); f(m.path, m.data); } catch (_) {} };
  es.addEventListener("put", isle); es.addEventListener("patch", isle);
  olayKaynaklari.push(es); return es;
}
function odaKapat() { olayKaynaklari.forEach(e => e.close()); olayKaynaklari = []; }
const kodUret = () => Array.from({length: 4}, () => "ABCDEFGHJKLMNPRSTUVYZ"[Math.floor(Math.random() * 21)]).join("");

// lobi: 4 yer. 0 her zaman kuran kişi. tip: insan (sen), arkadas, bot, bos
let lobi = [], lobiOnline = false, atanan = {};   // atanan: katılan anahtarı -> yer
function lobiAc(online) {
  lobiOnline = online;
  lobi = [{tip: "insan", takim: 0}, {tip: online ? "arkadas" : "bot", takim: 1}, {tip: "bos", takim: 0}, {tip: "bos", takim: 1}, {tip: "bos", takim: 0}, {tip: "bos", takim: 1}];
  $("menu").style.display = "none"; $("lobi").style.display = "flex";
  lobiCiz();
}
function lobiCiz() {
  const dolu = new Set(Object.values(atanan));
  $("lobiSatir").innerHTML = lobi.map((y, i) => {
    const kilit = i === 0 || dolu.has(i);
    const tipler = i === 0 ? [["insan", "Sen"]] : [["bos", "Boş"], ["bot", "Bilgisayar"]].concat(lobiOnline ? [["arkadas", dolu.has(i) ? "Arkadaş (bağlandı)" : "Arkadaş (bekleniyor)"]] : []);
    return `<div class="ls"><i style="background:${RENK_CSS[i]}"></i><b>${RENK_AD[i]}</b>
      <select data-i="${i}" data-k="tip" ${kilit ? "disabled" : ""}>${tipler.map(([v, a]) => `<option value="${v}" ${y.tip === v ? "selected" : ""}>${a}</option>`).join("")}</select>
      <select data-i="${i}" data-k="takim" ${y.tip === "bos" ? "disabled" : ""}>${["A", "B", "C", "D"].map((h, t) => `<option value="${t}" ${y.takim === t ? "selected" : ""}>Takım ${h}</option>`).join("")}</select></div>`;
  }).join("");
  for (const sl of $("lobiSatir").querySelectorAll("select")) sl.onchange = () => {
    const y = lobi[+sl.dataset.i]; y[sl.dataset.k] = sl.dataset.k === "takim" ? +sl.value : sl.value; lobiCiz();
    if (lobiOnline) for (const [k, yer] of Object.entries(atanan)) if (yer >= 0) fb("oyuncu/" + k, "PUT", {yer, takim: lobi[yer].takim});
  };
  const oyuncular = lobi.filter(y => y.tip !== "bos"), takimlar = new Set(oyuncular.map(y => y.takim));
  const hazir = oyuncular.length >= 2 && takimlar.size >= 2;
  $("bLobiBasla").disabled = !hazir;
  $("lobiNot").textContent = hazir ? "" : "En az iki farklı takım olmalı.";
}
// hazır düzenler: boş olmayan yerleri sırayla takımlara dağıtır
const DUZEN = {"1v1": [0, 1, -1, -1, -1, -1], "2v2": [0, 1, 0, 1, -1, -1], "3v1": [0, 1, 0, 0, -1, -1], "3v3": [0, 1, 0, 1, 0, 1], "1v1v1": [0, 1, 2, -1, -1, -1], "herkes": [0, 1, 2, 3, -1, -1]};
function duzenUygula(ad) {
  const dz = DUZEN[ad];
  lobi.forEach((y, i) => {
    if (dz[i] < 0) { if (i > 0) y.tip = "bos"; return; }
    y.takim = dz[i];
    if (i === 0) return;
    const bagli = Object.values(atanan).includes(i);
    // online: senin takımındakiler arkadaş, karşı taraf bilgisayar (1'e 1 hariç)
    if (!lobiOnline) y.tip = "bot";
    else if (!bagli) y.tip = ad === "1v1" || dz[i] === 0 ? "arkadas" : "bot";
  });
  lobiCiz();
  if (lobiOnline) for (const [k, yer] of Object.entries(atanan)) if (yer >= 0) fb("oyuncu/" + k, "PUT", {yer, takim: lobi[yer].takim});
}
function lobiBasla() {
  // gelmeyen arkadaşın yerine bilgisayar oynar
  const dolu = new Set(Object.values(atanan));
  const ayar = lobi.map((y, i) => ({tip: y.tip === "arkadas" ? (dolu.has(i) ? "insan" : "bot") : y.tip, takim: y.takim}));
  if (lobiOnline) {
    fb("durum", "PUT", "basladi");
    for (const [k, yer] of Object.entries(atanan)) if (yer >= 0) fb("oyuncu/" + k, "PUT", {yer, takim: lobi[yer].takim, basla: 1});
    baslat("kur", ayar);
  }
  else baslat("bot", ayar);
}
async function odaKur() {
  odaKod = kodUret(); atanan = {};
  $("odaKodu").innerHTML = `Oda kodun: <b>${odaKod}</b> — arkadaşların bu kodu yazsın.`;
  await fb("", "PUT", {kurulus: {".sv": "timestamp"}, durum: "bekliyor"});
  // katılanlar ve komutlar tek dinleyiciden gelir: gelen/k/<anahtar>, gelen/c/<anahtar>
  dinle("gelen", (yol, veri) => {
    if (!veri) return;
    const parca = yol.split("/").filter(Boolean);
    const kume = parca.length === 0 ? veri : parca.length === 1 ? {[parca[0]]: veri} : {[parca[0]]: {[parca[1]]: veri}};
    if (kume.k && !G) {
      for (const k of Object.keys(kume.k)) {
        if (atanan[k] !== undefined) continue;
        const dolu = new Set(Object.values(atanan));
        const yer = lobi.findIndex((y, i) => y.tip === "arkadas" && !dolu.has(i));
        atanan[k] = yer; fb("oyuncu/" + k, "PUT", {yer, takim: yer >= 0 ? lobi[yer].takim : 0});
        if (yer >= 0) cal("tr_secildi");
      }
      lobiCiz();
    }
    if (kume.c && G) {
      const misafir = new Set(Object.values(atanan).filter(y => y > 0));
      for (const [anahtar, c] of Object.entries(kume.c)) {
        if (c && typeof c === "object" && c.c && misafir.has(c.s)) komutUygula(c, c.s);
        fb("gelen/c/" + anahtar, "DELETE");
      }
    }
  });
}
async function odaKatil(kod) {
  odaKod = kod.toUpperCase().replace(/[^A-Z]/g, "");
  if (odaKod.length !== 4) { $("odaDurum").textContent = "Kod 4 harf olmalı."; return; }
  $("odaDurum").textContent = "Bağlanılıyor…";
  const durum = await fb("durum", "GET");
  if (durum !== "bekliyor") { $("odaDurum").textContent = durum === "basladi" ? "Bu odada oyun başlamış." : "Bu kodla bir oda yok."; return; }
  const r = await fb("gelen/k", "POST", {".sv": "timestamp"});
  if (!r || !r.name) { $("odaDurum").textContent = "Bağlanılamadı."; return; }
  $("kod").style.display = "none"; $("bOdaTamam").style.display = "none";
  $("odaDurum").textContent = "Odaya girildi, yer bekleniyor…";
  const bekle = dinle("oyuncu/" + r.name, (y, v) => {
    if (!v || y !== "/" || G || mod === "katil") return;
    if (v.yer < 0) { $("odaDurum").textContent = "Oda dolu. Oyunu kuran kişi bir yeri 'Arkadaş' yapmalı."; return; }
    $("odaDurum").innerHTML = `Yerin: <b style="color:${RENK_CSS[v.yer]}">${RENK_AD[v.yer]}</b> · Takım ${["A", "B", "C", "D"][v.takim]}. Oyunu kuranın başlatması bekleniyor…`;
    if (!v.basla) return;
    bekle.close(); olayKaynaklari = olayKaynaklari.filter(e => e !== bekle);
    baslat("katil", null, v.yer);
    dinle("st", (yol, veri) => {
      if (yol !== "/" || !veri) return;
      sonSt = veri; sonStSaat = performance.now();
      if (veri.fx && veri.fx.n > fxSira) { fxSira = veri.fx.n; for (const o of veri.fx.l || []) efektCiz(o); }
    });
  });
}
const yol0 = y => y === "/";
// sunucu: durumu ve efektleri yayınlar
let yayinSaat = 0;
function yayinla(dt) {
  yayinSaat += dt;
  if (yayinSaat < .2) return;
  yayinSaat = 0;
  const e = [];
  for (const x of G.ents.values()) {
    const t = TUR[x.t];
    e.push([x.id, TURLER.indexOf(x.t), x.o, Math.round(x.x * 10) / 10, Math.round(x.z * 10) / 10, Math.round(x.r * 100) / 100, Math.round(x.y || 0),
      Math.round(x.hp), x.mh, t.tip === "b" ? (x.bitti ? 1 : Math.round(x.ins * 100) / 100) : 0, x.emp > 0 ? 1 : 0,
      x.q && x.q.length ? x.q.map(q => [TURLER.indexOf(q.t), Math.round(q.s * 100) / 100]) : 0, x.yolcu || 0, x.yuk ? 1 : 0, x.bomba === undefined ? -1 : x.bomba]);
  }
  const p = G.oyuncular.map(o => [o.para, o.uretim, o.tuketim, o.kaybetti ? 1 : 0, o.takim]);
  const paket = {e, p, z: Math.round(G.zaman)};
  if (fxKuyruk.length) { paket.fx = {n: ++fxSira, l: fxKuyruk.slice(-40)}; fxKuyruk = []; }
  fb("st", "PUT", paket);
}
function stCoz() {
  if (!sonSt || !sonSt.e) return [];
  return sonSt.e.map(a => ({id: a[0], t: TURLER[a[1]], o: a[2], x: a[3], z: a[4], r: a[5], y: a[6], hp: a[7], mh: a[8],
    bitti: a[9] === 1 ? 1 : 0, ins: a[9], emp: a[10], q: a[11] ? a[11].map(q => ({t: TURLER[q[0]], s: q[1]})) : [], yolcu: a[12], yuk: a[13], bomba: a[14] === -1 || a[14] === undefined ? undefined : a[14]}));
}
function komut(c) {
  if (mod === "katil") fb("gelen/c", "POST", Object.assign({s: benim}, c));
  else komutUygula(c, benim);
}

// ------------------------------------------------------------------ arayüz
let gorunenListe = [], oyuncuBilgi = [];
function ekrandaki() {
  if (mod === "katil") { gorunenListe = stCoz(); if (sonSt && sonSt.p) oyuncuBilgi = sonSt.p; }
  else { gorunenListe = [...G.ents.values()]; oyuncuBilgi = G.oyuncular.map(o => [o.para, o.uretim, o.tuketim, o.kaybetti ? 1 : 0, o.takim]); }
  return gorunenListe;
}
const bul = id => gorunenListe.find(e => e.id === id);
let mesajSaat = 0;
function mesaj(y) { $("mesaj").textContent = y; mesajSaat = 3; }

let insaModu = null, hayalet = null;
function panelCiz() {
  const p = oyuncuBilgi[benim] || [0, 0, 0, 0];
  $("para").textContent = "$" + Math.floor(p[0]).toLocaleString("tr-TR");
  const oran = p[1] ? Math.min(1, p[2] / p[1]) : 1;
  $("gucBar").firstElementChild.style.cssText = `width:${Math.min(100, oran * 100)}%;background:${p[2] > p[1] ? "var(--kirmizi)" : "var(--yesil)"}`;
  $("gucYazi").textContent = `${p[1] - p[2]}`;
  const sec = [...seciliIds].map(bul).filter(Boolean);
  const anahtar = sec.map(e => e.id + ":" + e.t + ":" + (e.bitti ? 1 : 0) + ":" + (e.q ? e.q.map(q => q.t).join(",") : "") + ":" + (e.yolcu || 0)).join("|") + "|" + (insaModu || "");
  const ilk = sec[0];
  // seçim bilgisi her karede, düğmeler değiştiğinde
  if (ilk) {
    const t = TUR[ilk.t];
    $("secimResim").style.cssText = ikonStil(ilk.t) ? ikonStil(ilk.t).replace(/background-size:[^;]*;/, "background-size:800% auto;") : "";
    $("secimYazi").innerHTML = `<div class="baslik"></div><div id="secimCan"><i></i></div><div class="bilgi"></div>`;
    $("secimYazi").querySelector(".baslik").textContent = sec.length > 1 ? `${t.ad} ve ${sec.length - 1} birim` : t.ad;
    $("secimYazi").querySelector("#secimCan i").style.width = Math.max(0, ilk.hp / ilk.mh * 100) + "%";
    let bilgi = `Can ${Math.max(0, Math.round(ilk.hp))}/${ilk.mh}`;
    if (t.tip === "b" && !ilk.bitti) bilgi += ` · İnşaat %${Math.round(ilk.ins * 100)}`;
    if (ilk.emp) bilgi += " · Elektriği kesik";
    if (ilk.yolcu) bilgi += ` · İçinde ${ilk.yolcu} asker`;
    if (ilk.t === "ucak") bilgi += ilk.bomba === undefined ? "" : ` · Bomba ${ilk.bomba}/3`;
    $("secimYazi").querySelector(".bilgi").textContent = bilgi;
  } else { $("secimResim").style.cssText = ""; $("secimYazi").innerHTML = `<div class="bilgi">Bir birim ya da bina seç.</div>`; }
  if (anahtar === panelCiz.son) {
    kuyrukDolumu(sec);
    for (const b of $("komutlar").children) if (b.dataset.fiyat) b.classList.toggle("yok", p[0] < +b.dataset.fiyat || b.dataset.kilit === "1");
    return;
  }
  panelCiz.son = anahtar;
  const k = $("komutlar"); k.innerHTML = "";
  const dugme = (yazi, fiyat, stil, yok, f, ek = "") => {
    const b = document.createElement("button"); b.className = "k" + (yok ? " yok" : "") + (stil ? "" : " yazi");
    if (stil) b.style.cssText = stil;
    if (fiyat) { b.dataset.fiyat = fiyat; b.dataset.kilit = yok && p[0] >= fiyat ? "1" : "0"; }
    b.innerHTML = `<span></span>${fiyat ? `<span class="fiyat"></span>` : ""}${ek}`;
    b.firstChild.textContent = yazi; if (fiyat) b.querySelector(".fiyat").textContent = "$" + fiyat;
    b.onclick = ev => { ev.stopPropagation(); f(); }; k.appendChild(b); return b;
  };
  if (!ilk) return;
  const benimMi = ilk.o === benim, t = TUR[ilk.t];
  if (!benimMi) return;
  if (t.tip === "b" && ilk.bitti && t.ap) {
    for (const ad of t.ap) {
      const u = TUR[ad], adet = (ilk.q || []).filter(q => q.t === ad).length;
      const b = dugme(u.ad, u.fiyat, ikonStil(ad) || null, p[0] < u.fiyat, () => komut({c: "uret", ids: [ilk.id], tur: ad}), adet ? `<span class="sira">${adet}</span><span class="dolum" data-t="${ad}"></span>` : "");
      if (!ikonStil(ad)) b.classList.add("yazi");
    }
    if ((ilk.q || []).length) dugme("İptal", 0, null, false, () => komut({c: "iptal", ids: [ilk.id]}));
  }
  if (t.tip === "b" && ilk.t !== "komuta") dugme("Sat", 0, null, false, () => komut({c: "sat", ids: [ilk.id]}));
  if (t.tip === "b" && !ilk.bitti) {
    const d = gorunenListe.find(e => e.o === benim && e.t === "dozer");
    if (d) dugme("Dozeri gönder", 0, null, false, () => komut({c: "devam", ids: [d.id], bid: ilk.id}));
  }
  if (ilk.t === "dozer") {
    for (const ad of t.insa) {
      const u = TUR[ad], olur = (u.on || []).every(o => gorunenListe.some(e => e.o === benim && e.t === o && e.bitti));
      dugme(u.ad, u.fiyat, ikonStil(ad), !olur || p[0] < u.fiyat, () => {
        if (!olur) { mesaj("Önce gerekli: " + u.on.map(o => TUR[o].ad).join(", ")); return; }
        if (p[0] < u.fiyat) { mesaj("Yeterli para yok"); return; }
        insaModu = ad; mesaj(dokunmatik ? u.ad + ": kurmak istediğin yere dokun" : u.ad + " için yere tıkla"); panelCiz.son = null;
      });
    }
  }
  if (sec.some(e => e.yolcu > 0)) dugme("Askerleri indir", 0, null, false, () => komut({c: "indir", ids: sec.map(e => e.id)}));
  if (t.tip === "u") dugme("Dur", 0, null, false, () => komut({c: "dur", ids: sec.map(e => e.id)}));
  if (insaModu) dugme("Vazgeç", 0, null, false, () => { insaModu = null; panelCiz.son = null; });
}
function bosYerBul(tur, cx, cz, ilkUzak) {
  const r = TUR[tur].ayak * 4;
  const uygun = (x, z) => {
    if (Math.abs(x) > H - r - 4 || Math.abs(z) > H - r - 4) return false;
    return !(G ? [...G.ents.values()] : gorunenListe).some(e => { const u = TUR[e.t]; const er = u.tip === "b" || u.tip === "k" ? u.ayak * 4 : 0;
      return er && Math.abs(e.x - x) < (r + er) * .85 && Math.abs(e.z - z) < (r + er) * .85; });
  };
  if (!ilkUzak && uygun(cx, cz)) return [cx, cz];
  for (let halka = 0; halka < 16; halka++) {
    const uzak = (ilkUzak || 8) + halka * 10, adim = Math.max(8, Math.round(uzak / 5));
    for (let i = 0; i < adim; i++) {
      const a = i / adim * Math.PI * 2 + halka;
      const x = Math.round(cx + Math.cos(a) * uzak), z = Math.round(cz + Math.sin(a) * uzak);
      if (uygun(x, z)) return [x, z];
    }
  }
  return null;
}
// dokunmatikte: düğmeye basınca dozerin yakınındaki ilk boş yere kendiliğinden kurar
function otomatikKur(tur, dozer) {
  const merkez = gorunenListe.find(e => e.o === benim && e.t === "komuta") || dozer;
  const yer = bosYerBul(tur, Math.round(merkez.x), Math.round(merkez.z), 40);
  if (!yer) { mesaj("Yer bulunamadı"); return; }
  komut({c: "insa", ids: [dozer.id], tur, x: yer[0], z: yer[1]}); mesaj(TUR[tur].ad + " kuruluyor"); cal("tr_yuru");
}
function kuyrukDolumu(sec) {
  const ilk = sec[0]; if (!ilk || !ilk.q || !ilk.q.length) return;
  const el = $("komutlar").querySelector(`.dolum[data-t="${ilk.q[0].t}"]`); if (el) el.style.width = Math.min(100, ilk.q[0].s * 100) + "%";
}

// ---------- seçim ve komut verme
const ray = new T.Raycaster(), fare = new T.Vector2();
function yerNoktasi(px, py) {
  fare.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(fare, kamera);
  const h = ray.intersectObject(arazi)[0]; return h ? h.point : null;
}
function ekranKonum(e) {
  const v = gor.get(e.id); if (!v) return null;
  const p = v.g.position.clone(); p.y += TUR[e.t].tip === "b" ? TUR[e.t].boy * .4 : 3;
  p.project(kamera); return {x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, z: p.z};
}
function noktadakiBirim(px, py) {
  // önce modelin kendisine isabet var mı bak (en doğrusu)
  fare.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(fare, kamera);
  const gruplar = [];
  for (const [id, v] of gor) if (v.e && v.e.t !== "yigin") { v.g.userData.id = id; gruplar.push(v.g); }
  for (const h of ray.intersectObjects(gruplar, true)) {
    let o = h.object; while (o && o.userData.id === undefined) o = o.parent;
    const e = o && bul(o.userData.id); if (e) return e;
  }
  // olmazsa ekrandaki en yakın birim, parmak için daha geniş alan
  let en = null, ed = 1e9;
  for (const e of gorunenListe) {
    if (e.t === "yigin") continue;
    const s = ekranKonum(e); if (!s || s.z > 1) continue;
    const t = TUR[e.t], r = Math.max(dokunmatik ? 38 : 24, (t.tip === "b" ? t.ayak * 4 : t.boy) * 260 / kamUzak * .9);
    const d = Math.hypot(s.x - px, s.y - py); if (d < r && d < ed) { ed = d; en = e; }
  }
  return en;
}
function secimDegisti() { panelCiz.son = null; }
function sagTik(px, py) {
  const sec = [...seciliIds].map(bul).filter(e => e && e.o === benim);
  if (!sec.length) return;
  const h = noktadakiBirim(px, py);
  if (h && h.o >= 0 && !dost(h.o, benim)) { komut({c: "saldir", ids: sec.map(e => e.id), hid: h.id}); cal("tr_saldir"); return; }
  if (h && h.o === benim && TUR[h.t].tip === "b" && !h.bitti && sec.some(e => e.t === "dozer")) { komut({c: "devam", ids: sec.map(e => e.id), bid: h.id}); return; }
  const p = yerNoktasi(px, py); if (!p) return;
  komut({c: "git", ids: sec.map(e => e.id), x: Math.round(p.x), z: Math.round(p.z)}); cal("tr_yuru");
  isaret(p);
}
function isaret(p) {
  const m = new T.Mesh(new T.RingGeometry(2, 3, 20), new T.MeshBasicMaterial({color: 0x7dff6a, transparent: true}));
  m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + .5, p.z); scene.add(m); efektler.push({m, omur: .6, max: .6, tip: "ates", r: 6});
}
function solTik(px, py, ekle) {
  if (insaModu) {
    const p = yerNoktasi(px, py); if (!p) return;
    const d = [...seciliIds].map(bul).find(e => e && e.t === "dozer" && e.o === benim) || gorunenListe.find(e => e.t === "dozer" && e.o === benim);
    if (!d) { mesaj("Dozer yok"); insaModu = null; return; }
    const yer = bosYerBul(insaModu, Math.round(p.x), Math.round(p.z), 0);
    if (!yer) { mesaj("Yakında boş yer yok"); return; }
    komut({c: "insa", ids: [d.id], tur: insaModu, x: yer[0], z: yer[1]}); mesaj(TUR[insaModu].ad + " kuruluyor");
    insaModu = null; panelCiz.son = null; cal("tr_yuru"); return;
  }
  const h = noktadakiBirim(px, py);
  if (!ekle) seciliIds.clear();
  if (h) {
    if (h.o === benim && TUR[h.t].tip === "u" && dokunmatik && seciliIds.size && !ekle) {}
    seciliIds.add(h.id); if (h.o === benim) cal("tr_secildi");
  }
  secimDegisti();
}
function kutuSec(x1, y1, x2, y2, ekle) {
  if (!ekle) seciliIds.clear();
  const [a, b] = [Math.min(x1, x2), Math.max(x1, x2)], [c, d] = [Math.min(y1, y2), Math.max(y1, y2)];
  for (const e of gorunenListe) {
    if (e.o !== benim || TUR[e.t].tip !== "u" || e.t === "dron") continue;
    const s = ekranKonum(e); if (s && s.x >= a && s.x <= b && s.y >= c && s.y <= d) seciliIds.add(e.id);
  }
  if (seciliIds.size) cal("tr_secildi");
  secimDegisti();
}

// ---------- fare ve dokunma
let dokunmatik = false, surukle = null, tuslar = {}, fareX = innerWidth / 2, fareY = innerHeight / 2, fareIcerde = false;
const tuval = renderer.domElement;
tuval.addEventListener("contextmenu", e => e.preventDefault());
tuval.addEventListener("pointerdown", e => {
  if (e.pointerType === "touch") return;
  fareIcerde = true;
  if (e.button === 2) { sagTik(e.clientX, e.clientY); return; }
  if (e.button === 0) surukle = {x: e.clientX, y: e.clientY, x2: e.clientX, y2: e.clientY, ekle: e.shiftKey};
});
addEventListener("pointermove", e => {
  if (e.pointerType === "touch") return;
  fareX = e.clientX; fareY = e.clientY; fareIcerde = true;
  if (surukle) { surukle.x2 = e.clientX; surukle.y2 = e.clientY; }
});
addEventListener("pointerup", e => {
  if (e.pointerType === "touch" || !surukle) return;
  const s = surukle; surukle = null;
  if (Math.hypot(s.x2 - s.x, s.y2 - s.y) < 10) solTik(s.x, s.y, s.ekle); else kutuSec(s.x, s.y, s.x2, s.y2, s.ekle);
});
document.addEventListener("mouseleave", () => fareIcerde = false);
tuval.addEventListener("wheel", e => { e.preventDefault(); kamUzak *= e.deltaY > 0 ? 1.1 : .9; }, {passive: false});
addEventListener("keydown", e => { tuslar[e.key.toLowerCase()] = true; if (e.key === "Escape") { insaModu = null; seciliIds.clear(); secimDegisti(); } });
addEventListener("keyup", e => tuslar[e.key.toLowerCase()] = false);
// dokunma: tek parmak dokun = seç / emir; tek parmak kaydır = kamera; iki parmak = yakınlaştır
let dokun = null, sonDokunma = 0;
tuval.addEventListener("touchstart", e => {
  dokunmatik = true; e.preventDefault();
  const t = e.touches;
  if (t.length === 1) dokun = {x: t[0].clientX, y: t[0].clientY, sx: t[0].clientX, sy: t[0].clientY, oynadi: false, zaman: performance.now()};
  else if (t.length === 2) dokun = {iki: true, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), mx: (t[0].clientX + t[1].clientX) / 2, my: (t[0].clientY + t[1].clientY) / 2};
}, {passive: false});
tuval.addEventListener("touchmove", e => {
  e.preventDefault(); if (!dokun) return;
  const t = e.touches;
  if (dokun.iki && t.length === 2) {
    const d = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), mx = (t[0].clientX + t[1].clientX) / 2, my = (t[0].clientY + t[1].clientY) / 2;
    kamUzak *= dokun.d / d; kaydir(mx - dokun.mx, my - dokun.my); dokun.d = d; dokun.mx = mx; dokun.my = my;
  } else if (!dokun.iki && t.length === 1) {
    const dx = t[0].clientX - dokun.x, dy = t[0].clientY - dokun.y;
    if (Math.hypot(t[0].clientX - dokun.sx, t[0].clientY - dokun.sy) > 20) dokun.oynadi = true;
    if (dokun.oynadi) kaydir(dx, dy);
    dokun.x = t[0].clientX; dokun.y = t[0].clientY;
  }
}, {passive: false});
tuval.addEventListener("touchend", e => {
  e.preventDefault();
  if (!dokun || dokun.iki || dokun.oynadi) { if (!e.touches.length) dokun = null; return; }
  const x = dokun.sx, y = dokun.sy; dokun = null;
  const simdi = performance.now();
  const h = noktadakiBirim(x, y);
  const secili = [...seciliIds].map(bul).filter(e => e && e.o === benim);
  if (insaModu) solTik(x, y, false);
  else if (h && h.o === benim) { seciliIds.clear(); seciliIds.add(h.id); secimDegisti(); cal("tr_secildi"); }
  else if (secili.length && secili.some(e => TUR[e.t].tip === "u")) sagTik(x, y);
  else if (secili.length && TUR[secili[0].t].tip === "b" && !h) { const p = yerNoktasi(x, y); if (p) komut({c: "git", ids: secili.map(e => e.id), x: Math.round(p.x), z: Math.round(p.z)}); }
  else solTik(x, y, false);
  sonDokunma = simdi;
}, {passive: false});
function kaydir(dx, dy) { const k = kamUzak / innerHeight * 1.6; kamHedef.x -= dx * k; kamHedef.z -= dy * k * 1.2; }
$("bHepsi").onclick = () => { seciliIds.clear(); for (const e of gorunenListe) if (e.o === benim && TUR[e.t].tip === "u" && TUR[e.t].w && e.t !== "dron") seciliIds.add(e.id); secimDegisti(); cal("tr_secildi"); };
$("bYardim").onclick = () => { const y = $("yardim"); y.style.display = y.style.display === "block" ? "none" : "block"; };

// ---------- mini harita
const mh = $("harita"), mc = mh.getContext("2d");
function miniHarita() {
  const W = mh.width, k = W / (H * 2);
  mc.fillStyle = "#6f5a3a"; mc.fillRect(0, 0, W, W);
  for (const e of gorunenListe) {
    const t = TUR[e.t], s = t.tip === "b" ? 7 : t.tip === "k" ? 6 : 3;
    mc.fillStyle = e.o < 0 ? "#e6c36a" : RENK_CSS[e.o];
    mc.fillRect((e.x + H) * k - s / 2, (e.z + H) * k - s / 2, s, s);
  }
  mc.strokeStyle = "#fff"; mc.lineWidth = 2;
  const w = kamUzak * 1.2 * k, h = kamUzak * .8 * k;
  mc.strokeRect((kamHedef.x + H) * k - w / 2, (kamHedef.z + H) * k - h / 2, w, h);
}
function miniTik(e) {
  const r = mh.getBoundingClientRect();
  kamHedef.x = ((e.clientX - r.left) / r.width) * H * 2 - H; kamHedef.z = ((e.clientY - r.top) / r.height) * H * 2 - H;
}
mh.addEventListener("pointerdown", e => { e.stopPropagation(); miniTik(e); mh.setPointerCapture(e.pointerId); });
mh.addEventListener("pointermove", e => { if (e.buttons) miniTik(e); });

// ---------- 2B katman: can çubukları, seçim kutusu, inşaat hayaleti
function ustCiz() {
  const r = devicePixelRatio; c2.setTransform(r, 0, 0, r, 0, 0); c2.clearRect(0, 0, innerWidth, innerHeight);
  for (const e of gorunenListe) {
    if (e.t === "yigin" || e.t === "dron" && !seciliIds.has(e.id)) continue;
    const hasarli = e.hp < e.mh * .999;
    if (!seciliIds.has(e.id) && !hasarli) continue;
    const s = ekranKonum(e); if (!s || s.z > 1) continue;
    const t = TUR[e.t], w = sinirla((t.tip === "b" ? 44 : 22) * 260 / kamUzak, 14, 70), oran = Math.max(0, e.hp / e.mh);
    const y = s.y - (t.tip === "b" ? t.boy * 1.2 : 18) * 260 / kamUzak;
    c2.fillStyle = "#000a"; c2.fillRect(s.x - w / 2 - 1, y - 1, w + 2, 6);
    c2.fillStyle = oran > .6 ? "#5fbf4a" : oran > .3 ? "#e3b23c" : "#d8282f"; c2.fillRect(s.x - w / 2, y, w * oran, 4);
    if (e.emp) { c2.fillStyle = "#66ccff"; c2.font = "700 12px Saira"; c2.fillText("EMP", s.x - 10, y - 4); }
  }
  if (surukle && Math.hypot(surukle.x2 - surukle.x, surukle.y2 - surukle.y) > 6) {
    c2.strokeStyle = "#7dff6a"; c2.lineWidth = 1.5; c2.strokeRect(surukle.x, surukle.y, surukle.x2 - surukle.x, surukle.y2 - surukle.y);
    c2.fillStyle = "#7dff6a18"; c2.fillRect(surukle.x, surukle.y, surukle.x2 - surukle.x, surukle.y2 - surukle.y);
  }
}
function hayaletGuncelle() {
  if (!insaModu) { if (hayalet) { scene.remove(hayalet); hayalet = null; } return; }
  if (!hayalet || hayalet.userData.tur !== insaModu) {
    if (hayalet) scene.remove(hayalet);
    hayalet = gorselYap(insaModu, benim); hayalet.userData.tur = insaModu;
    hayalet.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.castShadow = false; } });
  }
  const p = yerNoktasi(dokunmatik ? innerWidth / 2 : fareX, dokunmatik ? innerHeight / 2 : fareY);
  if (p) {
    hayalet.position.set(Math.round(p.x), p.y, Math.round(p.z));
    const ok = mod === "katil" || yerUygun(insaModu, Math.round(p.x), Math.round(p.z));
    hayalet.traverse(o => { if (o.isMesh && o.material.color) o.material.emissive && o.material.emissive.set(ok ? 0x003300 : 0x550000); });
  }
}

// ------------------------------------------------------------------ oyun döngüsü
let calisiyor = false, onceki = performance.now(), izleyici = false;
function baslat(m, ayar, yer = 0) {
  scene.children.filter(c => c.userData.vitrin).forEach(c => scene.remove(c));
  mod = m; benim = m === "katil" ? yer : 0;
  if (m !== "katil") yeniOyun(ayar);
  else { tohum = 7; G = null; }
  if (!arazi) { tohum = 7; araziKur(); }
  if (G) engelGuncelle();
  kamHedef.set(USLER[benim][0] - Math.sign(USLER[benim][0]) * 40, 0, USLER[benim][1] - Math.sign(USLER[benim][1]) * 40);
  $("giris").style.display = "none"; $("ui").style.display = "block";
  sesAcik = true; calisiyor = true; mesaj(m === "katil" ? `Oyuna katıldın. ${RENK_AD[benim]} renk sensin.` : "Üssünü kur, ikmal topla, düşmanı yık!");
  if (m !== "katil") { const k = [...G.ents.values()].find(e => e.o === 0 && e.t === "dozer"); if (k) { seciliIds = new Set([k.id]); secimDegisti(); } }
}
function dongu(simdi) {
  requestAnimationFrame(dongu);
  const dt = Math.min(.1, (simdi - onceki) / 1000); onceki = simdi;
  if (calisiyor) {
    // kamera kaydırma
    const hiz = kamUzak * 1.4 * dt;
    if (tuslar.w || tuslar.arrowup) kamHedef.z -= hiz; if (tuslar.s || tuslar.arrowdown) kamHedef.z += hiz;
    if (tuslar.a || tuslar.arrowleft) kamHedef.x -= hiz; if (tuslar.d || tuslar.arrowright) kamHedef.x += hiz;
    if (!dokunmatik && fareIcerde && !surukle && fareY < innerHeight - 190) {
      if (fareX < 8) kamHedef.x -= hiz; if (fareX > innerWidth - 8) kamHedef.x += hiz;
      if (fareY < 8) kamHedef.z -= hiz; if (fareY > innerHeight - 8) kamHedef.z += hiz;
    }
    const liste = ekrandaki();
    gorunumGuncelle(liste, dt, mod === "katil");
    efektGuncelle(dt); hayaletGuncelle();
    panelCiz(); miniHarita(); ustCiz();
    if (mesajSaat > 0) { mesajSaat -= dt; if (mesajSaat <= 0) $("mesaj").textContent = ""; }
    if (mod === "katil" && sonSt && performance.now() - sonStSaat > 8000) mesaj("Bağlantı bekleniyor…");
    if (oyuncuBilgi.length === USLER.length) {
      const ayakta = new Set(oyuncuBilgi.filter(p => !p[3]).map(p => p[4]));
      const benTakim = oyuncuBilgi[benim][4];
      if (!ayakta.has(benTakim)) bitir(false);
      else if (ayakta.size === 1) bitir(true);
      else if (oyuncuBilgi[benim][3] && !izleyici) { izleyici = true; mesaj("Üssün düştü. Takım arkadaşın savaşıyor."); }
    }
  } else girisDon(dt);
  kameraGuncelle(); renderer.render(scene, kamera);
}
// oyunun hesabı çizimden ayrı çalışır; sekme arka planda olsa da sürer
let simOnce = performance.now();
setInterval(() => {
  const simdi = performance.now(); let dt = Math.min(2, (simdi - simOnce) / 1000); simOnce = simdi;
  if (!calisiyor || !G) return;
  while (dt > 0) { const a = Math.min(.1, dt); simule(a); if (mod === "kur") yayinla(a); dt -= a; }
}, 50);
function sesDugmesi() { $("bSes").textContent = sesKapali ? "🔇" : "🔊"; }
$("bSes").onclick = () => { sesKapali = !sesKapali; localStorage.setItem("mr7ses", sesKapali ? "0" : "1"); sesDugmesi(); mesaj(sesKapali ? "Ses kapalı" : "Ses açık"); };
sesDugmesi();
addEventListener("keydown", e => { if (e.key === "m" || e.key === "M") $("bSes").click(); });
function bitir(kazandi) {
  calisiyor = false; odaKapat();
  $("sonYazi").textContent = kazandi ? "Zafer!" : "Yenildin";
  $("sonYazi").style.color = kazandi ? "var(--kum)" : "var(--kirmizi)";
  $("son").style.display = "grid";
}
$("bTekrar").onclick = () => location.reload();

// giriş ekranının arkasındaki dönen sahne
let girisAci = 0;
function girisDon(dt) { girisAci += dt * .08; kamHedef.set(Math.cos(girisAci) * 60 - 200, 0, Math.sin(girisAci) * 60 - 200); kamUzak = 170; }

// ------------------------------------------------------------------ menü
function hazir() { $("yukleme").textContent = "Hazır."; $("yukBar").style.display = "none"; }
$("bBot").onclick = () => { $("odaKodu").textContent = ""; lobiAc(false); };
$("bKur").onclick = () => { mod = "kur"; lobiAc(true); odaKur(); };
$("bLobiBasla").onclick = lobiBasla;
for (const b of document.querySelectorAll("#duzenler button")) b.onclick = () => duzenUygula(b.dataset.d);
$("bLobiGeri").onclick = () => location.reload();
$("bKatil").onclick = () => { mod = "katil-bekle"; $("menu").style.display = "none"; $("oda").style.display = "flex"; $("kod").style.display = ""; $("bOdaTamam").style.display = ""; $("odaDurum").textContent = "Arkadaşının verdiği 4 harfli kodu yaz."; $("kod").focus(); };
$("bOdaTamam").onclick = () => odaKatil($("kod").value);
$("kod").addEventListener("keydown", e => { if (e.key === "Enter") odaKatil($("kod").value); });
$("bGeri").onclick = () => location.reload();
for (const b of ["bBot", "bKur", "bKatil"]) $(b).disabled = true;

// giriş ekranındaki resim: sahnenin kendisi görünür, sol panel saydam
$("girisResim").style.display = "none";
$("giris").querySelector(".sol").style.background = "transparent";
$("giris").style.background = "linear-gradient(90deg,rgba(18,14,9,0) 0%,rgba(18,14,9,.2) 40%,rgba(18,14,9,.9) 75%)";

(async () => {
  sesYukle();
  tohum = 7; araziKur();
  await modelleriYukle(o => $("yukBar").firstElementChild.style.width = Math.round(o * 100) + "%");
  // girişte sahnede birkaç birim dursun
  tohum = 11; G = null;
  const vitrin = [["komuta", -220, -220], ["fabrika", -170, -240], ["tank", -180, -190], ["tank", -195, -175], ["heli", -205, -200], ["araba", -160, -205], ["santral", -250, -175]];
  for (const [t, x, z] of vitrin) { const g = gorselYap(t, 0); g.position.set(x, yukseklik(x, z) + (TUR[t].ucus || 0), z); g.rotation.y = .8; g.userData.vitrin = 1; }
  hazir();
  for (const b of ["bBot", "bKur", "bKatil"]) $(b).disabled = false;
})();
requestAnimationFrame(dongu);
}
