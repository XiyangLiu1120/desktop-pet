// 桌宠的画面和动作。人物部分来自版本 2；宠物部分每个姿势用一张完整的图，不拆开，所以不会断。
// 整个引擎写在一个函数里，下载的单文件网页直接用它的源码（PetEngine.toString()）。
// page：整页都是桌宠时为 true，会接管整页的键盘和右键。
// still：自己不走动，由 film.js 一帧一帧推着走，用来做海报和视频。
function PetEngine({ cv, menu, acts, page = false, still = false }) {
/*!
胳膊的形状、落点和运动轨迹取自 YIERBUBU（https://github.com/RedIce007/YIERBUBU，提交 638b219），
除去类型标注、加了描边粗细参数外未改动。坐标是原项目的角色坐标。

MIT License

Copyright (c) 2026 RedIce007

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var YierArms = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var arms_exports = {};
  __export(arms_exports, {
    clamp: () => clamp,
    crossover: () => crossover,
    drawChubbyBearArm: () => drawChubbyBearArm,
    mix: () => mix,
    pawPaths: () => pawPaths,
    posePaw: () => posePaw,
    smoothStep: () => smoothStep,
    torsoPaths: () => torsoPaths,
    updateHand: () => updateHand
  });
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const mix = (from, to, weight) => from + (to - from) * weight;
  function smoothStep(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }
  const mixPoint = (from, to, weight) => ({
    x: mix(from.x, to.x, weight),
    y: mix(from.y, to.y, weight)
  });
  const offset = (point, direction, length) => ({
    x: point.x + direction.x * length,
    y: point.y + direction.y * length
  });
  function shoulderUnderHead(shoulder, control, overlap, music = 0) {
    const length = Math.hypot(shoulder.x - control.x, shoulder.y - control.y);
    const point = mixPoint(shoulder, control, -overlap * Math.min(1, (15 - 6 * music) / length));
    if (music) point.y = mix(point.y, Math.min(point.y, 132), music);
    return point;
  }
  function torsoPaths(left, right, neckLift, overlap, music = 0) {
    const { armpit } = left;
    const edge = new Path2D();
    const leftBottom = Math.max(75, armpit.x - 3);
    edge.moveTo(armpit.x, armpit.y);
    edge.bezierCurveTo(armpit.x - 1, armpit.y + 7, leftBottom, 196, Math.max(80, leftBottom + 5), 201);
    edge.lineTo(148, 201);
    if (right) {
      const x = 240 - right.armpit.x;
      const y = right.armpit.y;
      const rightBottom = 240 - Math.max(75, right.armpit.x - 3);
      edge.bezierCurveTo(rightBottom, 196, x + 1, y + 7, x, y);
    } else {
      const rest = 1 - (left.reach - left.mouseReach);
      const shoulder = { x: 157, y: 145 };
      const shoulderControl = { x: 173 - 6 * rest, y: 148 + 2 * rest };
      edge.bezierCurveTo(155, 191, 158 - 8 * rest, 177 + 9 * rest, 158 - 11 * rest, 164 + 16 * rest);
      edge.bezierCurveTo(164 - 12 * rest, 172 + 15 * rest, 177 - 6 * rest, 171 + 16 * rest, 179 - 8 * rest, 163 + 14 * rest);
      edge.bezierCurveTo(182 - 10 * rest, 155 + 10 * rest, shoulderControl.x, shoulderControl.y, shoulder.x, shoulder.y);
      if (overlap > 0) {
        const underHead = shoulderUnderHead(shoulder, shoulderControl, overlap, music);
        edge.lineTo(underHead.x, underHead.y);
      }
    }
    const torso = new Path2D(edge);
    if (right) {
      torso.bezierCurveTo(
        240 - right.innerShoulder.x,
        right.innerShoulder.y,
        240 - (right.shoulder.x + right.innerShoulder.x) * 0.5,
        (right.shoulder.y + right.innerShoulder.y) * 0.5,
        157,
        145 - neckLift
      );
    }
    const top = 139 - neckLift - 10 * music;
    torso.bezierCurveTo(134, top, 104, top, 82, 145 - neckLift - 8 * music);
    torso.bezierCurveTo(
      (left.shoulder.x + left.innerShoulder.x) * 0.5,
      (left.shoulder.y + left.innerShoulder.y) * 0.5,
      left.innerShoulder.x,
      left.innerShoulder.y,
      armpit.x,
      armpit.y
    );
    return { edge, fill: torso };
  }
  const palmRadius = 11.5;
  const gripRadius = 10.5;
  const crossover = 0.5;
  const keyBend = { rest: 0.28, lift: 0.14, press: 0.08, across: 0.06 };
  const mouseBend = { rest: 0.15, lift: 0.1, press: 0.08 };
  const aRestPoint = { x: 61.028, y: 183.007 };
  function pawPaths(pose, overlap, music = 0) {
    const { palm, shoulder, outerControl, innerShoulder, innerControl, chest, angle, palmRadius: palmRadius2 } = pose;
    const across = { x: Math.cos(angle), y: Math.sin(angle) };
    const back = { x: across.y, y: -across.x };
    const outer = offset(palm, across, -palmRadius2);
    const inner = offset(palm, across, palmRadius2);
    const outerWrist = offset(outer, back, pose.outerTangent);
    const innerWrist = offset(inner, back, pose.innerTangent);
    const arm = new Path2D();
    const underHead = shoulderUnderHead(shoulder, outerControl, overlap, music);
    arm.moveTo(underHead.x, underHead.y);
    if (overlap > 0) arm.lineTo(shoulder.x, shoulder.y);
    arm.bezierCurveTo(outerControl.x, outerControl.y, outerWrist.x, outerWrist.y, outer.x, outer.y);
    arm.arc(palm.x, palm.y, palmRadius2, angle - Math.PI, angle, true);
    arm.bezierCurveTo(innerWrist.x, innerWrist.y, innerControl.x, innerControl.y, innerShoulder.x, innerShoulder.y);
    const filledArm = new Path2D(arm);
    const grip = music * pose.mouseReach;
    if (grip > 0) {
      const bridge = mixPoint(innerShoulder, chest, 0.5);
      filledArm.quadraticCurveTo(bridge.x + 5 * grip, bridge.y + 4 * grip, chest.x, chest.y);
    } else {
      filledArm.lineTo(chest.x, chest.y);
    }
    filledArm.closePath();
    return { edge: arm, fill: filledArm };
  }
  function posePaw(motion, reach, mirrored, neckLift, toBear, music = 0) {
    const pressDepth = motion?.pressDepth ?? 0;
    const mouseGrip = motion?.mouseGrip ?? 0;
    const mouseReach = mouseGrip * reach;
    const lift = Math.sin(Math.PI * reach);
    const lowered = Math.max(0, 1 - reach / crossover) ** 2;
    const key = motion ? toBear.transformPoint(motion.aim) : aRestPoint;
    const x = mirrored ? 240 - key.x : key.x;
    const radius = mix(palmRadius, gripRadius, mouseReach);
    const weight = smoothStep(reach / crossover);
    const tipRadius = radius * weight * (1 - mouseGrip);
    const readyY = aRestPoint.y - 10;
    const target = {
      x: mix(79, x, mix(reach, reach ** 1.25, mouseGrip)) - lift * mix(4, 8, mouseGrip),
      y: mix(155, readyY, reach) + (key.y - readyY - tipRadius) * reach ** 3 + tipRadius - mix(10, 6, mouseGrip) * lift + (28 + 7 * music) * lowered
    };
    const rootX = mix(78 + clamp((x - 78) * 0.46, -10, 19) * reach, 68, mouseReach);
    const baseRootY = 143 - neckLift - 3 * mouseReach;
    const outwardSin = Math.sin(Math.max(0, Math.atan2(rootX - target.x, Math.max(12, target.y - baseRootY))));
    const root = {
      x: rootX,
      y: baseRootY + mix(12.5, 9.5, mouseReach) * outwardSin * weight
    };
    const dx = target.x - root.x;
    const dy = target.y - root.y;
    const distance = Math.hypot(dx, dy);
    const acrossChest = smoothStep((dx - 5) / 36);
    const keyFlex = keyBend.rest + keyBend.lift * lift - keyBend.press * pressDepth - keyBend.across * acrossChest;
    const gripFlex = mouseBend.rest + mouseBend.lift * lift - mouseBend.press * pressDepth;
    const flex = mix(keyFlex, gripFlex, mouseGrip);
    const bend = Math.min(flex, Math.max(0, distance - tipRadius) / (2 * (radius + 5))) * weight;
    const wrist = Math.atan2(-dx, dy) - bend + Math.asin(tipRadius * Math.sin(bend) / Math.max(1, distance));
    const angle = mix(-1.05, wrist, weight);
    const palm = offset(target, { x: Math.sin(angle), y: -Math.cos(angle) }, tipRadius);
    const shoulderAngle = angle + 2 * bend;
    const across = { x: Math.cos(shoulderAngle), y: Math.sin(shoulderAngle) };
    const along = { x: -across.y, y: across.x };
    const shoulder = offset(root, across, -radius);
    const rawInnerShoulder = offset(root, across, radius);
    const length = Math.hypot(palm.x - root.x, palm.y - root.y);
    const spread = 2 * radius * Math.sin(bend);
    const tangentScale = 2 / (3 * (1 + Math.cos(bend)));
    const outerTangent = (length + spread) * tangentScale;
    const rawInnerTangent = (length - spread) * tangentScale;
    const rawInnerControl = offset(rawInnerShoulder, along, rawInnerTangent);
    const wristAcross = { x: Math.cos(angle), y: Math.sin(angle) };
    const innerPalm = offset(palm, wristAcross, radius);
    const outward = smoothStep((90 - rawInnerShoulder.x) / 12);
    const sideReach = Math.max(mouseReach, smoothStep((46 - innerPalm.x) / 18));
    const innerDrop = innerPalm.y - rawInnerShoulder.y;
    let innerShoulder = rawInnerShoulder;
    let innerControl = rawInnerControl;
    let innerTangent = rawInnerTangent;
    const gripBlend = music * mouseReach;
    if (outward > 0 && (sideReach < 1 || gripBlend > 0) && innerDrop > 8) {
      const wristBack = { x: wristAcross.y, y: -wristAcross.x };
      const keyTrim = outward * (1 - sideReach) * smoothStep((innerDrop - 8) / 10) * clamp((170 - rawInnerShoulder.y) / innerDrop, 0, 0.62);
      const gripTrim = gripBlend * smoothStep((innerDrop - 8) / 10) * clamp((162 - rawInnerShoulder.y) / innerDrop, 0, 0.35);
      const trim = Math.max(keyTrim, gripTrim);
      if (trim > 0) {
        const rawInnerWrist = offset(innerPalm, wristBack, rawInnerTangent);
        const p01 = mixPoint(rawInnerShoulder, rawInnerControl, trim);
        const p12 = mixPoint(rawInnerControl, rawInnerWrist, trim);
        const p23 = mixPoint(rawInnerWrist, innerPalm, trim);
        const p012 = mixPoint(p01, p12, trim);
        innerControl = mixPoint(p12, p23, trim);
        innerShoulder = mixPoint(p012, innerControl, trim);
        innerTangent = rawInnerTangent * (1 - trim);
      }
    }
    const hiddenArmpit = { x: Math.max(82, shoulder.x + 5), y: 171 };
    const mixedArmpit = mixPoint(hiddenArmpit, innerShoulder, outward);
    const armpit = { x: mixedArmpit.x, y: mix(Math.max(mixedArmpit.y, 171), mixedArmpit.y, mouseReach) };
    return {
      palm,
      reach,
      angle,
      pressDepth,
      mouseReach,
      palmRadius: radius,
      shoulder: mixPoint({ x: 73, y: 141 }, shoulder, weight),
      outerControl: mixPoint({ x: 61, y: 148 }, offset(shoulder, along, outerTangent), weight),
      armpit: mixPoint({ x: 86, y: 171 + 11 * music }, armpit, weight),
      innerShoulder: mixPoint({ x: 86, y: 171 + 11 * music }, innerShoulder, weight),
      innerControl: mixPoint({ x: 83, y: 168 + 17 * music }, innerControl, weight),
      chest: mixPoint({ x: 100, y: 146 }, { x: Math.max(87, root.x), y: 138 - neckLift }, weight),
      outerTangent: mix(8, outerTangent, weight),
      innerTangent: mix(8, innerTangent, weight),
      headTurn: clamp((115 - x) / 84, 0, 1),
      headDip: clamp((key.y - 165) / 43, 0, 1),
      forwardReach: smoothStep((key.y - 193) / 5) * (reach - mouseReach)
    };
  }
  const mouseReachSeconds = 0.215;
  const fullTravelDistance = 130;
  function updateHand(hand, target, seconds) {
    if (!target) {
      hand.target = null;
      hand.pose = null;
      hand.from = null;
      return false;
    }
    const next = target.pose;
    if (hand.target !== target.id) {
      const from = hand.pose;
      hand.keyDistance = hand.target !== "mouse" && target.id !== "mouse" && from ? Math.min(1, Math.hypot(next.aim.x - from.aim.x, next.aim.y - from.aim.y) / fullTravelDistance) : 0;
      hand.target = target.id;
      hand.from = hand.pose;
      hand.travel = 0;
    }
    const travelSeconds = target.id === "mouse" ? mouseReachSeconds : 0.028 + 0.016 * hand.keyDistance;
    hand.travel = Math.min(1, hand.travel + seconds / travelSeconds);
    if (hand.from && hand.travel < 1) {
      const t = smoothStep(hand.travel);
      const from = hand.from;
      const arc = Math.sin(Math.PI * t);
      const betweenKeys = !from.mouseGrip && target.id !== "mouse";
      hand.pose = {
        aim: {
          x: mix(from.aim.x, next.aim.x, t),
          y: mix(from.aim.y, next.aim.y, t) - (betweenKeys ? 3 + 5 * hand.keyDistance : 0) * arc
        },
        swing: Math.max(0, mix(from.swing, next.swing, t) - (betweenKeys ? 0 : 0.26 * arc)),
        pressDepth: mix(from.pressDepth, next.pressDepth, t),
        mouseGrip: mix(from.mouseGrip ?? 0, next.mouseGrip ?? 0, t)
      };
      return true;
    }
    hand.pose = next;
    hand.from = null;
    return false;
  }
  function drawChubbyBearArm(ctx, fur, shX, shY, palmX, palmY, radius, bowX, bowY, ink = "#48241c", lineWidth = 3.5) {
    const dx = palmX - shX;
    const dy = palmY - shY;
    const len = Math.max(1e-3, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const rootR = radius + 1.2;
    const s1x = shX + nx * rootR;
    const s1y = shY + ny * rootR;
    const s2x = shX - nx * rootR;
    const s2y = shY - ny * rootR;
    const p1x = palmX + nx * radius;
    const p1y = palmY + ny * radius;
    const p2x = palmX - nx * radius;
    const p2y = palmY - ny * radius;
    const midX = (shX + palmX) * 0.5 + bowX;
    const midY = (shY + palmY) * 0.5 + bowY;
    const c1x = midX + nx * (radius + 0.5);
    const c1y = midY + ny * (radius + 0.5);
    const c2x = midX - nx * (radius + 0.5);
    const c2y = midY - ny * (radius + 0.5);
    const a1 = Math.atan2(p1y - palmY, p1x - palmX);
    const a2 = Math.atan2(p2y - palmY, p2x - palmX);
    const traceArm = () => {
      ctx.beginPath();
      ctx.moveTo(s1x, s1y);
      ctx.quadraticCurveTo(c1x, c1y, p1x, p1y);
      ctx.arc(palmX, palmY, radius, a1, a2, true);
      ctx.quadraticCurveTo(c2x, c2y, s2x, s2y);
    };
    traceArm();
    ctx.closePath();
    ctx.fillStyle = fur;
    ctx.fill();
    traceArm();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  return __toCommonJS(arms_exports);
})();
const W = 810, H = 460, TOP = 50, KB = 300, CX = 300;
const INK = '#3b2016';
const DOG_X = 652, DOG_Y = 388;   // 宠物脚下的位置
let g = cv.getContext('2d');
const calm = still ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const hold = (t, D, a, b) => seg(t, a, b) * (1 - seg(t, D - b, D - a));   // 进入、保持、退出

/* ---------- 角色 ---------- */
// 人物由上传的头像和标出的眼睛、嘴算出来，见 load()
const BASE = { k: .37, neckY: 219, s: 1.72, neck: [107, 140], fur: false, raise: 8 }, FUR = { k: .37, neckY: 262, s: 1.72, neck: [98, 126], fur: true };
// mode：'both' 是人上班、宠物陪着；'pet' 是宠物自己上班。OFF 把宠物自己上班的画面挪到正中间
let mode = 'both', given = null, OFF = 0;
let rig, art, badge = null, me = '我';
// 嘴在画面上的位置，跟着头一起移动和倾斜，贴着嘴的道具就不会错开
function mouthAt() {
  const x = (rig.mouth.x - rig.pivot[0]) * rig.k, y = (rig.mouth.y - rig.pivot[1]) * rig.k, c = Math.cos(head.tilt), s = Math.sin(head.tilt);
  return { x: CX + head.dx + x * c - y * s + head.fx * rig.k, y: rig.neckY + head.dy + x * s + y * c + head.fy * rig.k };
}

/* ---------- 键盘 ---------- */
const rows = [
  [['Backquote', 1], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => ['Digit' + n, 1]), ['Minus', 1], ['Equal', 1], ['Backspace', 2]],
  [['Tab', 1.5], ...[...'QWERTYUIOP'].map(c => ['Key' + c, 1]), ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1.5]],
  [['CapsLock', 1.75], ...[...'ASDFGHJKL'].map(c => ['Key' + c, 1]), ['Semicolon', 1], ['Quote', 1], ['Enter', 2.25]],
  [['ShiftLeft', 2.25], ...[...'ZXCVBNM'].map(c => ['Key' + c, 1]), ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 2.75]],
  [['ControlLeft', 1.25], ['AltLeft', 1.25], ['MetaLeft', 1.25], ['Space', 6.25], ['MetaRight', 1.25], ['AltRight', 1.25], ['ArrowLeft', 1.25], ['ArrowRight', 1.25]],
];
const same = { ArrowUp: 'ArrowRight', ArrowDown: 'ArrowLeft', ControlRight: 'AltRight', NumpadEnter: 'Enter', Escape: 'Backquote', Delete: 'Backspace' };
const at = (u, v) => { const half = 172 + v * 2.2; return { x: CX + (u / 7.5 - 1) * half, y: 305 + v * 15.6 }; };
const keys = new Map();
rows.forEach((row, v) => { let u = 0; for (const [code, w] of row) { keys.set(code, { code, u, v, w, depth: 0, held: false, until: 0, mid: at(u + w / 2, v + .45) }); u += w; } });
const label = k => /^(Key|Digit)/.test(k.code) ? k.code.at(-1) : '';


/* ---------- 图片与表情 ---------- */
function face(r, base, open, bend, half) {
  const c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
  const x = c.getContext('2d'); x.drawImage(base, 0, 0);
  x.strokeStyle = r.lid || INK; x.lineWidth = r.eyeLine; x.lineCap = 'round';
  for (const [ex, ey] of r.eyes) {
    if (half) {
      const w = r.eyeR * 1.4, y = ey - r.eyeR * .1, lid = () => { x.moveTo(ex - w, y + 3); x.quadraticCurveTo(ex, y - r.eyeR * .5, ex + w, y + 3); };
      x.save(); x.beginPath(); lid(); x.lineTo(ex + w, y + w * 2); x.lineTo(ex - w, y + w * 2); x.clip(); x.drawImage(open, 0, 0); x.restore();
      x.beginPath(); lid(); x.stroke();
    } else { x.beginPath(); x.moveTo(ex - r.eyeR, ey); x.quadraticCurveTo(ex, ey + bend * 2, ex + r.eyeR, ey); x.stroke(); }
  }
  return c;
}
// 头像上的坐标都按 cutout.js 统一后的大小：下巴在 y=652 附近，两眼相距约 255
function loadPerson(p, look, fur) {
  const q = p.r, [l, r] = p.eyes, m = p.mouth;
  rig = { ...(fur ? FUR : BASE), name: fur ? look.pet : look.owner, lid: p.ink, pivot: p.pivot, eyes: p.eyes, eyeR: q * .8, eyeLine: 10, mouth: { x: m[0], y: m[1], w: fur ? p.lipW || 44 : 40, cat: !!fur, line: 8, ink: p.lip }, balls: [[...l, q * 1.08], [...r, q * 1.08]], chin: p.chinAt, skin: p.skin, ...look.clothes, ...(fur ? { cloth: look.coat?.body || p.skin, shade: look.coat?.shade || p.shadow, coat: look.coat || null, collar: (look.collar ?? look.clothes.cloth) || null } : {}) };
  const sheet = () => { const c = document.createElement('canvas'); c.width = p.open.width; c.height = p.open.height; return c; }, open = p.open, none = p.none, b = rig.eyeR * .36;
  art = { open, none, chin: p.chin, blink: p.blink, closed: face(rig, none, open, b), happy: face(rig, none, open, -b * 1.4) };
  if (!p.blink) art.closed = art.happy = open;
  art.balls = rig.balls.map(([x, y, q]) => { const c = sheet(), k = c.getContext('2d'), f = k.createRadialGradient(x, y, q - 4, x, y, q + 1); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); k.fillStyle = f; k.fillRect(x - q - 2, y - q - 2, q * 2 + 4, q * 2 + 4); k.globalCompositeOperation = 'source-in'; k.drawImage(open, 0, 0); return c; });
  if (fur && p.torso) { art.coat = coatOf(p, look); }   // 身体的形状和胳膊都是一二的，毛色和花纹从坐姿图上来
  art.buf = sheet(); if (fur && look.poses.sleep) art.sleep = look.poses.sleep.open; if (fur && look.scarf) { art.scarf = look.scarf; rig.collar = null; }
}

/* ---------- 画法 ---------- */
function shape(fill, path, line = 3.4) { g.beginPath(); path(); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } }
const quad = (a, b, c, d) => { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); };
const line = (w, c, ...p) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const placed = (x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
function drawMouse() {
  g.save(); g.translate(mouse.x, mouse.y); g.scale(1.2, 1.2);
  g.fillStyle = 'rgba(80,35,20,.22)'; g.beginPath(); g.ellipse(3, 12, 20, 15, 0, 0, 7); g.fill();
  shape('#fff6ee', () => g.ellipse(0, 0, 16, 22, 0, 0, 7), 3);
  g.lineWidth = 2; g.beginPath(); g.moveTo(-15, -4); g.lineTo(15, -4); g.moveTo(0, -21); g.lineTo(0, -4); g.stroke();
  if (mouse.down > .1) { g.fillStyle = '#e2674c'; g.globalAlpha = mouse.down; g.beginPath(); g.ellipse(-7, -11, 5, 6, 0, 0, 7); g.fill(); }
  g.restore();
}
function drawKeyboard() {
  g.fillStyle = 'rgba(80,35,20,.2)'; g.beginPath(); g.ellipse(CX, 394, 205, 10, 0, 0, 7); g.fill();
  const a = at(-.35, -.35), b = at(15.35, -.35), c = at(15.35, 5.25), d = at(-.35, 5.25);
  g.lineJoin = 'round';
  shape('#b98a78', () => quad(a, b, { x: c.x, y: c.y + 7 }, { x: d.x, y: d.y + 7 }));
  shape('#f3d9cb', () => quad(a, b, c, d));
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 10px system-ui,sans-serif';
  for (const k of keys.values()) {
    const m = .06, dy = -4 + k.depth * 3.6;
    const q = [at(k.u + m, k.v + .06), at(k.u + k.w - m, k.v + .06), at(k.u + k.w - m, k.v + .9), at(k.u + m, k.v + .9)];
    const t = q.map(p => ({ x: p.x, y: p.y + dy }));
    const accent = k.code === 'Enter' || k.code === 'Space', side = /^(Key|Digit)|Comma|Period|Slash|Semi|Quote|Bracket|Minus|Equal|Backslash|Backquote/.test(k.code);
    g.fillStyle = '#8c5f50'; g.beginPath(); quad(t[0], t[1], q[2], q[3]); g.fill();
    g.fillStyle = accent ? '#ee9a84' : side ? '#fffaf5' : '#f9cdbd';
    if (k.depth > .3) g.fillStyle = '#e2674c';
    g.beginPath(); quad(...t); g.fill(); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
    if (label(k)) { g.fillStyle = k.depth > .3 ? '#fff' : INK; g.fillText(label(k), k.mid.x, k.mid.y + dy + .5); }
  }
}
// 椅背：平时只从头的两侧和下面露出来一点
function drawChair(dx) {
  g.save(); g.translate(CX + 14 + dx, -4);
  shape('#7fae9f', () => { g.moveTo(-122, 330); g.bezierCurveTo(-140, 270, -146, 160, -66, 146); g.quadraticCurveTo(0, 138, 66, 146); g.bezierCurveTo(146, 160, 140, 270, 122, 330); g.closePath(); });
  g.fillStyle = '#98c4b5'; g.beginPath(); g.moveTo(-105, 330); g.bezierCurveTo(-122, 270, -126, 176, -60, 163); g.quadraticCurveTo(0, 156, 60, 163); g.bezierCurveTo(126, 176, 122, 270, 105, 330); g.closePath(); g.fill();
  g.restore();
}
// 椅面：平时藏在键盘后面，睡觉时椅子往后退才看得到
function drawSeat() {
  const x = CX + 14;
  shape('#7fae9f', () => { g.moveTo(x - 156, 326); g.bezierCurveTo(x - 158, 398, x + 158, 398, x + 156, 326); g.closePath(); });
  shape('#98c4b5', () => g.ellipse(x, 326, 156, 34, 0, 0, 7));
}
// 身体和胳膊照搬一二的画法（yier-arms.js）。角色坐标里 x=120 是身体中线，y=166 是键盘后沿；
// rig.s 是角色坐标到画面的倍数，按头宽换算，所以胳膊和头的比例与一二相同。
const { posePaw, torsoPaths, pawPaths, updateHand, crossover } = YierArms;
const toBearX = x => 120 + (x - CX) / rig.s, toBearY = y => 166 + (y - KB) / rig.s;
const camera = () => new DOMMatrix().translate(CX, KB).scale(rig.s).translate(-120, -166);
function inBear(f) {
  const q = camera().multiply(body.m); g.save(); g.transform(q.a, q.b, q.c, q.d, q.e, q.f); g.fillStyle = furOf(0); g.strokeStyle = INK; g.lineWidth = 3.8 / rig.s; g.lineCap = g.lineJoin = 'round'; f(); g.restore();
}
// 前腿和脚的颜色按它自己的来：白袜子、两边不一样的腿。k：0 是画面左边，1 是右边；r：胳膊的粗细
let coatSide = 0;
function socks(x, y, k, r) { const c = art.coat ? null : rig.coat; if (!c?.paws) return; for (const [q, v] of [[c.legs[k], 2.7], [c.paws[k], 1.45]]) if (q) { g.fillStyle = q; g.beginPath(); g.arc(x, y, r * v, 0, 7); g.fill(); } }
// 把坐姿图上脖子和胸口的花纹铺成一块布，正好盖住身体的轮廓。图上的脖子比身体窄时，往两边拉开，花纹左右的比例不变
const dots = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };   // 软件里读到的是图片，不是画布
const SKIN = { x: -40, y: 120, w: 320, h: 90, k: 4 };   // 角色坐标里的范围，每个单位画几个点
function coatOf(p, look) {
  const c = p.torso, k = rig.k * p.torsoK, W0 = c.width, H0 = c.height, X = CX + (p.torsoAt[0] - p.pivot[0] / p.torsoK) * k, Y = rig.neckY + (p.torsoAt[1] - p.pivot[1] / p.torsoK) * k, d = dots(c);
  const n = SKIN.h * SKIN.k, rows = [], inset = 7 / k;   // inset：避开描边
  for (let j = 0; j < n; j++) {
    const v = Math.round((KB + (SKIN.y + j / SKIN.k - 166) * rig.s - Y) / k), y = clamp(v, 0, H0 - 1); let a = -1, b = -1; for (let i = 0; i < W0; i++) if (d[(y * W0 + i) * 4 + 3] > 200) { if (a < 0) a = i; b = i; }
    rows.push(b - a > inset * 4 ? [y, a + inset, b - inset] : null);
  }
  const first = rows.find(Boolean); if (!first) return null; let last = first; for (let j = 0; j < n; j++) last = rows[j] = rows[j] || last;
  const soft = i => rows.map((_, j) => { let t = 0, m = 0; for (let u = Math.max(0, j - 24); u <= Math.min(n - 1, j + 24); u++) { t += rows[u][i]; m++; } return t / m; }), A = soft(1), B = soft(2);
  const o = document.createElement('canvas'); o.width = SKIN.w * SKIN.k; o.height = n; const x = o.getContext('2d'), un = q => toBearX(X + q * k); x.fillStyle = rig.cloth; x.fillRect(0, 0, o.width, n); x.imageSmoothingQuality = 'high';
  for (let j = 0; j < n; j++) {
    const y = rows[j][0], l = Math.min(un(A[j]), 62), r = Math.max(un(B[j]), 178), X0 = (l - SKIN.x) * SKIN.k, X1 = (r - SKIN.x) * SKIN.k;
    x.drawImage(c, A[j], y, B[j] - A[j], 1, X0, j, X1 - X0, 1); x.drawImage(c, A[j], y, 1, 1, 0, j, Math.max(0, X0 + 1), 1); x.drawImage(c, B[j] - 1, y, 1, 1, X1 - 1, j, Math.max(0, o.width - X1 + 1), 1);
  }
  const im = x.getImageData(0, 0, o.width, n), white = unshade(im.data); if (look.collar) dropCollar(im, look.collar); x.putImageData(im, 0, 0);
  const make = m => { const t = x.createPattern(o, 'no-repeat'); t.setTransform(m.translate(SKIN.x, SKIN.y).scale(1 / SKIN.k)); return t; };
  return { skin: [make(new DOMMatrix()), make(new DOMMatrix([-1, 0, 0, 1, 240, 0]))], legs: [p.arm0, p.arm1].map(c => legOf(c, white)) };
}
// 白毛上画的阴影拉开以后像一块灰斑，把它还原成白的。真的灰毛更深，不会动到。返回白毛的颜色
function unshade(d, white) {
  if (!white) { let r = 0, a = 0, b = 0, c = 0, n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { n++; if (Math.min(d[i], d[i + 1], d[i + 2]) > 222) { r++; a += d[i]; b += d[i + 1]; c += d[i + 2]; } } if (r < n * .15) return null; white = [a / r, b / r, c / r]; }
  for (let i = 0; i < d.length; i += 4) { const k = (d[i] + d[i + 1] + d[i + 2]) / (white[0] + white[1] + white[2]); if (k > .99 || k < .66) continue; if (Math.abs(d[i] / white[0] - k) + Math.abs(d[i + 1] / white[1] - k) + Math.abs(d[i + 2] / white[2] - k) < .17) { d[i] = white[0]; d[i + 1] = white[1]; d[i + 2] = white[2]; } }
  return white;
}
// 项圈另外画，花纹里的这一条和它上面的部分用下面的毛色接上去
function dropCollar(im, color) {
  const t = document.createElement('canvas').getContext('2d'); t.fillStyle = color; t.fillRect(0, 0, 1, 1); const q = t.getImageData(0, 0, 1, 1).data, { data: d, width: w, height: h } = im, m = Math.max(q[0], q[1], q[2]) || 1, like = i => { const v = Math.max(d[i], d[i + 1], d[i + 2]) || 1; return v > m * .62 && Math.abs(d[i] / v - q[0] / m) + Math.abs(d[i + 1] / v - q[1] / m) + Math.abs(d[i + 2] / v - q[2] / m) < .3; };
  const low = [], tone = []; for (let x = 0; x < w; x++) { let run = 0; low[x] = -1; for (let y = 0; y < h * .42; y++) if (like((y * w + x) * 4)) { if (++run >= 6) low[x] = y; } else run = 0; }
  const wide = low.map((_, x) => Math.max(...low.slice(Math.max(0, x - 10), x + 11)));   // 项圈的下沿，抹平小缺口
  for (let x = 0; x < w; x++) if (wide[x] >= 0) { const px = []; for (let u = Math.max(0, x - 14); u <= Math.min(w - 1, x + 14); u += 2) for (let y = wide[x] + 12; y <= wide[x] + 36; y += 3) { const i = (Math.min(h - 1, y) * w + u) * 4; if (d[i] + d[i + 1] + d[i + 2] > (q[0] + q[1] + q[2]) * .55) px.push([d[i], d[i + 1], d[i + 2]]); } px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); tone[x] = px[px.length * .6 | 0]; }   // 取一小片的中间色，细毛和描边不会被拉成竖条
  for (let x = 0; x < w; x++) if (tone[x]) for (let y = 0; y <= Math.min(h - 1, wide[x] + 9); y++) { const i = (y * w + x) * 4; [d[i], d[i + 1], d[i + 2]] = tone[x]; d[i + 3] = 255; }
}
// 前腿从脚到肩的颜色，分成几段。脚趾的线和阴影不算
function legOf(c, white) {
  if (!c) return null; const N = 10, h = c.height, d = dots(c), out = []; unshade(d, white);
  for (let i = 0; i < N; i++) { const px = []; for (let y = Math.floor(h * i / N); y < Math.floor(h * (i + 1) / N); y++) for (let x = 5; x < c.width - 5; x++) { const q = (y * c.width + x) * 4; if (d[q + 3] > 200) px.push([d[q], d[q + 1], d[q + 2]]); } if (!px.length) { out.push(out.at(-1) || null); continue; } px.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); out.push(px[Math.floor(px.length * .6)]); }
  return out[0] ? out : null;
}
const furOf = k => art.coat?.skin[k] || rig.cloth;
// 胳膊的颜色：以爪子为圆心往外一圈一圈换，到肩头慢慢化进身上的花纹里
function sleeve(palm, root) {
  const c = art.coat?.legs[coatSide]; if (!c) return null; const R = Math.max(18, Math.hypot(palm.x - root.x, palm.y - root.y) + 9), LEG = 46, f = g.createRadialGradient(palm.x, palm.y, 0, palm.x, palm.y, R), css = (v, a = 1) => `rgba(${v[0]},${v[1]},${v[2]},${a})`, near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 60; let v = c[0]; f.addColorStop(0, css(v));
  for (let i = 1; i < c.length; i++) { const t = (6 + i / c.length * LEG) / R; if (t > .62) break; if (near(c[i], v)) continue; f.addColorStop(Math.max(0, t - 1.2 / R), css(v)); v = c[i]; f.addColorStop(t + 1.2 / R, css(v)); }
  f.addColorStop(Math.max(.63, 1 - 13 / R), css(v)); f.addColorStop(1, css(v, 0)); return f;
}
function drawChest() {   // 胸口那一块毛
  if (art.coat || !rig.coat?.chest || rig.coat.chest === rig.cloth) return;
  inBear(() => { g.clip(torsoPaths(body.L, body.R, body.lift, 0).fill); g.fillStyle = rig.coat.chest; g.beginPath(); g.ellipse(120, 163, 21, 36, 0, 0, 7); g.fill(); });
}
function drawArm(pose, mirrored) {
  coatSide = mirrored ? 1 : 0; g.save(); if (mirrored) { g.translate(240, 0); g.scale(-1, 1); } g.fillStyle = furOf(coatSide);
  // 肩线：从头后面的脖子斜着接到胳膊外沿，中间填满，头和胳膊之间就不会露出椅子
  const a = pawPaths(pose, 0), s = pose.shoulder, c = pose.outerControl, d = Math.hypot(s.x - c.x, s.y - c.y) || 1, [nx, ny] = rig.neck;
  const slope = () => { g.moveTo(nx, ny); g.quadraticCurveTo(s.x + (s.x - c.x) / d * 9, s.y + (s.y - c.y) / d * 9, s.x, s.y); };
  g.beginPath(); slope(); g.lineTo(pose.innerShoulder.x, pose.innerShoulder.y); g.lineTo(pose.chest.x, pose.chest.y + 6); g.closePath(); g.fill();
  if (pose.reach < crossover) { const q = pose.palm, i = pose.innerShoulder; g.beginPath(); g.moveTo(i.x, i.y); g.lineTo(q.x, q.y); g.lineTo(q.x + 6, 201); g.lineTo(106, 201); g.lineTo(106, 140); g.closePath(); g.fill(); }   // 收手途中，胳膊和身体之间也填满
  g.fill(a.fill); g.beginPath(); slope(); g.stroke(); if (rig.fur && pose.reach > .06) { g.save(); g.clip(a.fill); socks(pose.palm.x, pose.palm.y, coatSide, 11); const f = sleeve(pose.palm, pose.shoulder); if (f) { g.fillStyle = f; g.fill(a.fill); g.fillStyle = furOf(coatSide); } g.restore(); }
  if (!rig.fur && pose.reach > .06) { g.save(); g.clip(a.fill); const q = pose.palm; g.fillStyle = rig.trim; g.beginPath(); g.arc(q.x, q.y + 3, 16.5, 0, 7); g.fill(); g.lineWidth *= .6; g.stroke(); g.fillStyle = rig.skin; g.beginPath(); g.arc(q.x, q.y + 3, 12, 0, 7); g.fill(); g.stroke(); g.restore(); }
  if (pose.reach < crossover && pose.mouseReach < .01) { g.beginPath(); g.rect(-200, 0, 200 + pose.palm.x, 400); g.clip(); }   // 还没伸出来时，内侧的线藏在身体里
  g.stroke(a.edge);
  if (pose.reach < crossover && pose.mouseReach >= .01) { g.beginPath(); g.arc(pose.innerShoulder.x, pose.innerShoulder.y, rig.fur ? 15 : 7, 0, 7); g.fill(); }
  g.restore();
}
// 抬爪不到一半时画在键盘后面，过了一半画到键盘前面
const drawArms = above => inBear(() => { if ((body.L.reach >= crossover) === above) drawArm(body.L); if ((body.R.reach >= crossover) === above) drawArm(body.R, true); });
function drawBody() {
  if (!rig.fur) shape(rig.skin, () => g.roundRect(CX + body.x - 21, rig.neckY + body.y - 24, 42, 60, 12));
  g.save(); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB + 40 + (out ? 60 : 0)); g.clip();
  inBear(() => { if (!rig.fur) g.fillRect(79, 170, 82, 40); const t = torsoPaths(body.L, body.R, body.lift, 0); g.fill(t.fill); if (art.coat) { const [nx, ny] = rig.neck; g.beginPath(); g.moveTo(nx, ny); g.lineTo(240 - nx, ny); g.lineTo(160, 145); g.lineTo(152, 156); g.lineTo(88, 156); g.lineTo(80, 145); g.fill(); } g.stroke(t.edge); }); drawArms(false); if (!rig.fur && body.L.reach < .04 && body.R.reach < .04) inBear(() => g.fillRect(82, 170, 76, 30)); if (rig.fur) drawChest(); drawShirt(); g.restore();
}
// 毛衣：米色罗纹领口，胸前织着宠物。画在身体上、胳膊下面，跟着身体一起动
function drawShirt() {
  if (rig.fur) return;
  // 下巴落在脖子上的影子
  g.save(); g.beginPath(); g.rect(CX + body.x - 19.5, rig.neckY + body.y - 10, 39, 40); g.clip(); g.fillStyle = rig.shadow; g.beginPath(); g.ellipse(CX + head.dx, rig.neckY + head.dy - 8, 60, 16, 0, 0, 7); g.fill(); g.restore();
  inBear(() => {
    const w = g.lineWidth, collar = () => { g.beginPath(); g.moveTo(106.5, 139.6); g.quadraticCurveTo(120, 147.4, 133.5, 139.6); };
    g.lineCap = 'round'; collar(); g.lineWidth = 6.4; g.stroke(); collar(); g.strokeStyle = rig.trim; g.lineWidth = 6.4 - w * 2; g.stroke();
    g.strokeStyle = '#d9bfa0'; g.lineWidth = .7; for (const x of [111, 114.5, 118, 122, 125.5, 129]) { const y = 143.5 - (x - 120) ** 2 * .0215; g.beginPath(); g.moveTo(x, y - 1.3); g.lineTo(x, y + 1.3); g.stroke(); }
    if (badge) g.drawImage(badge, 120 - 14, 146.6, 28, 28);
  });
}
function drawScarf() {
  if (rig.collar) placed(CX + body.x, rig.neckY + body.y, body.a, 1, () => {   // 项圈和铃铛
    const band = () => { g.beginPath(); g.moveTo(-54, -10); g.quadraticCurveTo(0, 24, 54, -10); }; g.lineCap = 'round'; band(); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); band(); g.lineWidth = 10.5; g.strokeStyle = rig.collar; g.stroke();
    shape('#f1c65b', () => g.arc(0, 19, 9, 0, 7), 3); line(2.4, INK, [0, 20], [0, 25]);
  });
  else if (art.scarf) { const k = rig.k * .7; placed(CX + body.x, rig.neckY + body.y, body.a, 1, () => g.drawImage(art.scarf, -191 * k, -30, 392 * k, 274 * k)); }
}
function drawTail() {
  if (art.tail) placed(CX + 92 + body.x, KB + 14, .62 + Math.sin(tailPhase) * tailAmp, 1, () => g.drawImage(art.tail, -18, -84, 59, 93));
}
// 做动作时的胳膊：从肩头到手是一整根圆管，粗细和打字的胳膊相同。肩头正好压在身体轮廓上，
// 画完再用毛色把肩头落在身体里面的那段描边抹平，所以胳膊和身体是连着的一整块，没有接缝。
const LIMB = { x: 77.6, y: 152, r: 11 };          // 肩头，角色坐标，右边镜像
function limb(side, f) { coatSide = side > 0 ? 1 : 0; inBear(() => { if (side > 0) { g.translate(240, 0); g.scale(-1, 1); } f(); }); }
const half = (fill) => {      // 身体的半边轮廓，和坐着时一致
  const [nx, ny] = rig.neck; g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(80.8, 136.5, 73, 141); g.bezierCurveTo(61, 148, 66.4, 189, 73.3, 193);
  if (fill) { g.lineTo(121, 193); g.lineTo(121, ny); g.closePath(); }
};
function tube(a, c, b, o = {}) {
  const w = g.lineWidth, path = () => { g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(c.x, c.y, b.x, b.y); };
  const pass = (color, width, pad) => {
    g.save();
    if (o.from) {   // 只画靠手的一段；填色比描边多退一点，接口处不留细缝
      const x = mix(a.x, b.x, o.from), y = mix(a.y, b.y, o.from), t = Math.atan2(b.y - a.y, b.x - a.x);
      g.translate(x, y); g.rotate(t); g.beginPath(); g.rect(-pad, -99, 199, 198); g.rotate(-t); g.translate(-x, -y); g.clip();
    }
    path(); g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.restore();
  };
  pass(INK, LIMB.r * 2 + w, 0);
  if (o.join) { half(); g.strokeStyle = INK; g.lineWidth = w * 1.6; g.stroke(); }
  pass(furOf(coatSide), LIMB.r * 2 - w, 1.5);
  const f = rig.fur && sleeve(b, a); if (f) pass(f, LIMB.r * 2 - w, 3);
  if (!art.coat && rig.coat?.paws) for (const [q, v] of [[rig.coat.legs[coatSide], 2.7], [rig.coat.paws[coatSide], 1.45]]) if (q) { g.save(); g.beginPath(); g.arc(b.x, b.y, LIMB.r * v, 0, 7); g.clip(); pass(q, LIMB.r * 2 - w, 1.5); g.restore(); }
  if (!rig.fur) { g.save(); g.beginPath(); g.arc(b.x, b.y, LIMB.r + 6, 0, 7); g.clip(); pass(INK, LIMB.r * 2, 0); g.beginPath(); g.arc(b.x, b.y, LIMB.r + 5, 0, 7); g.clip(); pass(rig.trim, LIMB.r * 2 - w, 0);
    g.beginPath(); g.arc(b.x, b.y, LIMB.r + 1.6, 0, 7); g.clip(); pass(INK, LIMB.r * 2, 0); g.beginPath(); g.arc(b.x, b.y, LIMB.r + .6, 0, 7); g.clip(); pass(rig.skin, LIMB.r * 2 - w, 0); g.restore(); }
  if (o.join) { half(true); g.fillStyle = furOf(coatSide); g.fill(); }
}
function melt(a) {             // 胳膊在身前时，抹平肩头下半边，再把身体侧面的线补完整
  const w = g.lineWidth;
  g.save(); g.beginPath(); g.rect(a.x - 30, a.y, 60, 60); g.clip();
  g.save(); half(true); g.clip(); g.fillStyle = furOf(coatSide); g.beginPath(); g.ellipse(a.x - 5, a.y, 13, 15, 0, 0, 7); g.fill(); g.restore();
  half(); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); g.restore();
}
// 整条胳膊先画在另一张画布上，再一起淡入，这样淡入时不会透出里面的线
const veil = document.createElement('canvas'), vg = veil.getContext('2d');
function fade(alpha, f) {
  if (alpha >= 1) return f();
  const main = g; if (veil.width !== cv.width || veil.height !== cv.height) { veil.width = cv.width; veil.height = cv.height; }
  vg.save(); vg.setTransform(1, 0, 0, 1, 0, 0); vg.clearRect(0, 0, veil.width, veil.height); vg.setTransform(main.getTransform()); vg.lineJoin = 'round';
  g = vg; f(); g = main; vg.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.drawImage(veil, 0, 0); g.restore();
}
function drawReach(h, side, layer) {   // 向外伸的胳膊根部在头后面、手在头前面；向里伸的整条在头前面，和一二一样从身体两侧低处斜着举上来
  if (h.u < .02) return;
  const wide = h.wide > .5; if (layer === 'back' ? !wide : wide && h.back) return;
  if (wide && layer !== 'back' && h.by > 156 && !h.hold) return;   // 手还没碰到头，后面那一层就够了
  fade(wide ? Math.min(rig.fur || layer === 'back' ? 1 : .999, clamp(h.u * 2.5)) : 1, () => limb(side, () => {
    const a = wide ? LIMB : { x: LIMB.x, y: mix(190, LIMB.y + 12, ease(h.u)) + (rig.raise ? rig.raise + 5 : 0) }, b = { x: side > 0 ? 240 - h.bx : h.bx, y: h.by }, c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (wide ? 3 : 0) };
    // 向外伸的手还低的时候，连身体侧面一起重画，道具才夹在手后面
    if (layer === 'back') tube(a, c, b, { join: true }); else if (wide) { if (rig.fur) { if (b.y > 156) { g.save(); g.beginPath(); g.rect(-200, 143, 284, 300); g.clip(); tube(a, c, b, { join: true }); g.restore(); if (art.coat) { g.fillStyle = furOf(coatSide); g.fillRect(82.6, 146, 2.8, 47); g.fillRect(76.5, 141.8, 9, 2.6); } } else tube(a, c, b, { from: h.hold || .55 }); return; }
      // 穿衣服的人：手离身体近时连身体侧面一起重画，再把多余的部分裁掉，衣服上不留接缝
      const from = Math.min(h.hold || .55, 1 - (LIMB.r + 9) / Math.hypot(b.x - a.x, b.y - a.y)), near = from < .25;
      if (b.y <= 156 && !near) return tube(a, c, b, { from });
      tube(a, c, b, { join: true }); g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.rect(-200, b.y > 156 ? 143 : -200, 284, 600); g.fill();
    } else { tube(a, c, b); melt(a); }
  }));
}
// 趴着：两只前爪向里卷，垫在下巴底下
function drawFold(f) {
  if (f < .02) return;
  const e = ease(f), paw = clamp((e - .6) / .4), pad = mix(165, 180, clamp((e - .7) / .3));
  fade(clamp(f * 4), () => {
    // 胸口的毛垫在两只前爪后面，下巴和爪子之间不露出键盘
    inBear(() => { g.beginPath(); g.moveTo(72, 150); g.lineTo(168, 150); g.lineTo(162, pad); g.lineTo(78, pad); g.closePath(); g.fill(); });
    for (const side of [1, -1]) limb(side, () => {
      const a = LIMB, b = { x: mix(a.x + 1, side > 0 ? 112 : 107, e), y: mix(a.y + 12, side > 0 ? 180 : 182, e) }, c = { x: mix(a.x, 42, e), y: mix(a.y + 6, 188, e) };
      tube(a, c, b);
      g.save(); half(true); g.clip(); g.fillStyle = furOf(coatSide); g.beginPath(); g.ellipse(a.x - 2, a.y - 5, 16, 14, 0, 0, 7); g.fill(); g.restore();
      if (paw) { g.globalAlpha *= paw; g.strokeStyle = rig.fur ? '#8a6552' : INK; g.lineWidth = 1.5; for (const o of [-3.4, 2.6]) { g.beginPath(); g.moveTo(b.x + 9, b.y + o); g.lineTo(b.x + 4, b.y + o - .4); g.stroke(); } }
    });
  });
}
// 蜷着睡：按全身图的画法补出蜷起来的身子。先画身子，再画头，最后画垫在下巴下的前爪和绕到身前的尾巴。
// 坐标是椅子还在原位时的画面坐标，椅面在 y=330 左右。
function fluff(pts, bulge, on) {   // 一串点之间用往外鼓的小弧连起来，就是卷毛的轮廓；点按顺时针排
  if (!on) g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1, q = bulge * l;
    const nx = (by - ay) / l * q, ny = -(bx - ax) / l * q;
    g.bezierCurveTo(mix(ax, bx, .12) + nx, mix(ay, by, .12) + ny, mix(ax, bx, .82) + nx, mix(ay, by, .82) + ny, bx, by);
  }
}
const strokes = (w, c, list) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; for (const [a, b, d] of list) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...d); g.stroke(); } };
const COAT = [[222, 330], [214, 306], [214, 280], [228, 256], [252, 238], [284, 227], [318, 222], [352, 224], [384, 233], [412, 250], [433, 274], [444, 302], [443, 330], [428, 352]];
const TAIL = [[446, 292], [458, 314], [456, 338], [440, 357], [414, 367], [384, 369], [354, 364], [330, 352]];
function drawNest() {
  const coat = () => { fluff(COAT, .26); g.quadraticCurveTo(320, 362, 222, 330); g.closePath(); };
  shape(rig.cloth, coat, 0);
  g.save(); g.beginPath(); coat(); g.clip(); g.fillStyle = rig.shade;
  g.beginPath(); g.moveTo(470, 270); g.quadraticCurveTo(436, 336, 330, 340); g.lineTo(330, 390); g.lineTo(470, 390); g.closePath(); g.fill();
  g.restore();
  g.beginPath(); coat(); g.lineWidth = 3.8; g.strokeStyle = INK; g.stroke();
  // 后腿和背上的毛
  strokes(2.6, '#8a6552', [[[374, 300], [378, 270], [408, 272]], [[374, 300], [368, 318], [376, 334]], [[330, 240], [340, 236], [346, 244]], [[352, 246], [362, 243], [367, 252]], [[396, 256], [405, 258], [407, 267]]]);
}
function drawPaws() {
  // 前爪收在下巴下面，只露出两个爪尖
  for (const [x, y] of [[232, 350], [276, 353]]) {
    shape(rig.cloth, () => g.ellipse(x, y, 23, 13, .04, 0, 7), 3.6);
    strokes(2.4, '#7b5546', [[[x - 7, y + 3], [x - 8, y + 7], [x - 6, y + 11]], [[x + 6, y + 3], [x + 5, y + 7], [x + 7, y + 11]]]);
  }
}
function drawWrap(sway) {   // 尾巴从身后绕到身前，尾巴尖搭在脸旁边
  g.save(); g.translate(446, 320); g.rotate(sway); g.translate(-446, -320);
  const tail = () => { fluff(TAIL, .24); g.bezierCurveTo(322, 340, 334, 326, 350, 331); fluff([[350, 331], [376, 335], [400, 328], [417, 312], [446, 292]], .2, true); g.closePath(); };
  shape(rig.cloth, tail, 0);
  g.save(); g.beginPath(); tail(); g.clip(); g.fillStyle = rig.shade; g.beginPath(); g.moveTo(470, 320); g.quadraticCurveTo(440, 356, 372, 354); g.quadraticCurveTo(350, 352, 324, 346); g.lineTo(324, 390); g.lineTo(480, 390); g.closePath(); g.fill(); g.restore();
  g.beginPath(); tail(); g.lineWidth = 3.8; g.strokeStyle = INK; g.stroke();
  strokes(2.4, '#8a6552', [[[352, 346], [366, 353], [382, 351]], [[396, 352], [412, 351], [422, 341]], [[432, 334], [441, 325], [441, 313]]]);
  g.restore();
}
// 嘴由程序画：wide 是嘴的宽度，open 是下巴张开的程度，shift 是咀嚼时的左右错动。
// 上唇始终是同一条线，张嘴时只有下唇往下走，所以从闭到开是连续的。
function drawMouth(p) {
  const m = rig.mouth, w = m.w * p.wide, d = 50 * p.open * (m.cat ? 1 : .8), lip = m.cat ? 13 * Math.min(1, p.wide + .15) : 9 * p.wide, cx = p.shift * 7, y0 = Math.abs(p.shift) * 3;
  const upper = () => {
    if (m.cat) { g.moveTo(cx - w, y0 + 3); g.bezierCurveTo(cx - w * .75, y0 + lip + 3, cx - w * .2, y0 + lip, 0, 0); g.bezierCurveTo(cx + w * .2, y0 + lip, cx + w * .75, y0 + lip + 3, cx + w, y0 + 4); }
    else { g.moveTo(cx - w, y0); g.quadraticCurveTo(cx, y0 + lip * 2, cx + w, y0); }
  };
  g.save(); g.translate(m.x - rig.pivot[0], m.y - rig.pivot[1]); g.lineCap = g.lineJoin = 'round';
  if (d > 2) {
    const i = w * .7, t = lip * .85 + y0, jaw = () => { g.beginPath(); g.moveTo(cx - i, t); g.bezierCurveTo(cx - i * .95, t + d * 1.2, cx + i * .95, t + d * 1.2, cx + i, t); if (m.cat) { g.quadraticCurveTo(cx + i * .35, t + 1, 0, 1); g.quadraticCurveTo(cx - i * .35, t + 1, cx - i, t); } else g.quadraticCurveTo(cx, t + lip * .8, cx - i, t); g.closePath(); };
    jaw(); g.fillStyle = '#8a322e'; g.fill();
    g.save(); jaw(); g.clip(); g.fillStyle = '#f0958c'; g.beginPath(); g.ellipse(cx, t + d * .98, i * .72, d * .42, 0, 0, 7); g.fill(); g.restore();
    jaw(); g.lineWidth = m.line * .85; g.strokeStyle = m.ink; g.stroke();
  }
  g.beginPath(); upper(); g.lineWidth = m.line; g.strokeStyle = m.ink; g.stroke();
  if (p.puff > .05) {   // 嚼东西时鼓起来的腮帮
    g.globalAlpha = p.puff; g.lineWidth = m.line * .75; g.strokeStyle = m.cat ? '#c9a48c' : '#d98f7c';
    for (const s of [-1, 1]) { const q = m.w * 1.55 + 5 * s * p.shift; g.beginPath(); g.moveTo(s * q, -9); g.quadraticCurveTo(s * (q + 13), 6, s * (q - 1), 20); g.stroke(); }
  }
  g.restore();
}
// 看键盘的眼睛：眼珠往下、往按键那边移，上眼皮跟着垂下来一点。gaze 从 0（看前面）到 1（看键盘）。
function drawGaze(c, p) {
  c.drawImage(art.none, 0, 0); c.strokeStyle = INK; c.lineWidth = rig.eyeLine; c.lineCap = 'round';
  rig.balls.forEach(([x, y, q], i) => {
    const ey = y - q * mix(1.25, .56, p.gaze), w = q * .92, lid = () => { c.moveTo(x - w, ey + q * .3); c.quadraticCurveTo(x, ey - q * .32, x + w, ey + q * .3); };
    c.save(); c.beginPath(); lid(); c.lineTo(x + q * 2, y + q * 2); c.lineTo(x - q * 2, y + q * 2); c.closePath(); c.clip();
    c.drawImage(art.balls[i], p.look * 5, p.gaze * q * .2); c.restore();
    if (p.gaze > .5) { c.globalAlpha = (p.gaze - .5) * 2; c.beginPath(); lid(); c.stroke(); c.globalAlpha = 1; }
  });
}
function drawHead(p) {
  const b = art.buf.getContext('2d'); b.clearRect(0, 0, art.buf.width, art.buf.height);
  if (art.blink && p.eyes === 'open' && p.gaze > .03) drawGaze(b, p); else b.drawImage(art[p.eyes], 0, 0);
  const moved = art.mask && Math.hypot(p.fx, p.fy) > .3, ox = -rig.pivot[0], oy = -rig.pivot[1];
  g.save(); g.translate(CX + p.dx, rig.neckY + p.dy); g.rotate(p.tilt); g.scale(rig.k * p.size * (1 + p.squash), rig.k * p.size * (1 - p.squash));
  g.drawImage(art.buf, ox, oy);
  if (moved) {   // 低头、转头时五官一起往那边挪一点，毛和耳朵不动，看起来就有转头的感觉
    const l = art.layer.getContext('2d'); l.globalCompositeOperation = 'copy'; l.drawImage(art.mask, 0, 0); l.globalCompositeOperation = 'source-in'; l.drawImage(art.buf, 0, 0);
    g.drawImage(art.layer, ox + p.fx, oy + p.fy); g.translate(p.fx, p.fy);
  }
  // 平时用原图的嘴；嘴要动时才盖住它，换成程序画的
  if (p.open > .03 || p.puff > .05 || Math.abs(p.wide - 1) > .04) { g.drawImage(art.chin, rig.chin[0] + ox, rig.chin[1] + oy); drawMouth(p); }
  g.restore();
}

/* ---------- 道具 ---------- */
const paw = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 2 * s, 4 * s, 3.3 * s, 0, 0, 7); for (const [a, b] of [[-5, -2], [-1.8, -4.6], [1.8, -4.6], [5, -2]]) { g.moveTo(x + a * s, y + b * s); g.arc(x + a * s, y + b * s, 1.5 * s, 0, 7); } g.fill(); };
const PROPS = {
  mug() { g.lineCap = 'round'; line(11, INK, [17, -6], [27, -4], [26, 9], [16, 11]); line(4.6, '#fff6ee', [17, -6], [27, -4], [26, 9], [16, 11]); shape('#fff6ee', () => g.roundRect(-19, -21, 38, 43, 7)); shape('#9fd0e6', () => g.ellipse(0, -20, 16, 4, 0, 0, 7), 2.4); paw(0, 4, 1.7, '#e2674c'); },
  boba(t, sip) {
    line(11, INK, [0, -34], [0, -56]); line(6.5, '#e2674c', [0, -34], [0, -56]);
    if (sip) for (let i = 0; i < 2; i++) { const q = (sip / 420 + i / 2) % 1; g.fillStyle = '#4a271c'; g.beginPath(); g.arc(0, mix(-40, -55, q), 2.8, 0, 7); g.fill(); }
    shape('#f3e3d3', () => { g.moveTo(-23, -32); g.lineTo(23, -32); g.lineTo(17, 34); g.quadraticCurveTo(0, 39, -17, 34); g.closePath(); });
    const lv = mix(-22, 8, clamp(t)); g.fillStyle = '#d3a077'; g.beginPath(); g.moveTo(-21.5, lv); g.lineTo(21.5, lv); g.lineTo(16, 32); g.quadraticCurveTo(0, 36, -16, 32); g.closePath(); g.fill();
    g.fillStyle = '#4a271c'; for (const [x, y] of [[-10, 28], [-2, 30], [7, 28], [12, 22], [-12, 20], [-5, 22], [3, 21]]) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
    shape('#fff6ee', () => g.roundRect(-26, -37, 52, 9, 4), 3);
  },
  can() { shape('#d8412f', () => g.roundRect(-14, -24, 28, 48, 6)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-12, 4); g.bezierCurveTo(-4, -10, 4, 12, 12, -4); g.lineTo(12, 3); g.bezierCurveTo(4, 18, -4, -3, -12, 11); g.fill(); shape('#d9dde0', () => g.ellipse(0, -23, 12, 3.6, 0, 0, 7), 2.6); },
  bowl() { shape('#fffaf5', () => { g.moveTo(-28, -8); g.bezierCurveTo(-24, -26, 24, -26, 28, -8); g.closePath(); }, 2.8); g.fillStyle = '#e2674c'; g.beginPath(); g.arc(9, -16, 5, 0, 7); g.fill(); g.fillStyle = '#7fae5c'; g.beginPath(); g.ellipse(-9, -15, 8, 4, -.3, 0, 7); g.fill(); shape('#5d8fb5', () => { g.moveTo(-32, -9); g.lineTo(32, -9); g.bezierCurveTo(30, 14, 16, 22, 0, 22); g.bezierCurveTo(-16, 22, -30, 14, -32, -9); g.closePath(); }); },
  phone() { shape('#4c4a55', () => g.roundRect(-40, -22, 80, 44, 9)); shape('#8fc3dc', () => g.roundRect(-33, -16, 13, 24, 4), 2); paw(6, 2, 1.7, '#f4b9a7'); },
  handset() { shape('#4c4a55', () => g.roundRect(-19, -34, 38, 68, 9)); shape('#8fc3dc', () => g.roundRect(-12, -27, 15, 15, 4), 2); paw(1, 12, 1.6, '#f4b9a7'); },
  dumbbell() { line(13, INK, [-26, 0], [26, 0]); line(7, '#c9ced2', [-26, 0], [26, 0]); for (const s of [-1, 1]) { shape('#4c4a55', () => g.roundRect(s * 41 - 6, -13, 12, 26, 4)); shape('#d8412f', () => g.roundRect(s * 31 - 7, -21, 14, 42, 6)); } },
};

/* ---------- 动作库 ---------- */
// 每个动作按已经过的毫秒数 t 给出姿势。L、R 是左右手的目标，坐标以画面为准。
// 不写的参数沿用平时坐姿；手会自己平滑移动，所以随时可以切换。
// 动作都很简单：道具从键盘后面拿上来，凑到嘴边，再放回去。
// L、R 是手的位置，u 是抬手的进度：0 搭在键盘上，1 到达目标。
const SEAT = { L: { x: CX - 69, y: 336 }, R: { x: CX + 69, y: 336 } };   // 动作开始前，爪子垂在键盘后面的位置
const down = u => (1 - u) * (96 + 262 - rig.neckY);                   // 道具藏在键盘后面时往下移的距离
const ACTIONS = {
  water: { name: '喝水', ms: 5600, pose(t, D, m) {
    const u = hold(t, D, 250, 800), sip = hold(t, D, 1000, 1300), drink = sip > .9, back = t > D - 1000, x = m.x, y = m.y + mix(42, 27, sip) + down(u);
    return { u, L: { x: x - 38, y: y + 8 }, R: { x: x + 38, y: y + 8 }, eyes: drink ? 'closed' : back ? 'happy' : 'open', dy: -5 * sip + (drink ? Math.sin(t / 130) : 0), wide: mix(1, .4, sip), open: back && sip < .4 ? .35 : 0,
      goods: () => placed(x, y, 0, 1.3, PROPS.mug) };
  } },
  boba: { name: '喝奶茶', ms: 7000, pose(t, D, m) {
    const u = hold(t, D, 250, 850), c = t % 2400, sip = u > .95 && c < 1500, x = m.x, y = m.y + 56 + down(u);
    return { u, L: { x: x - 40, y: y - 2 }, R: { x: x + 40, y: y - 2 }, eyes: sip ? 'closed' : u > .9 ? 'happy' : 'open', dy: -6 * u, wide: mix(1, sip ? .26 : .7, u), open: u > .6 ? .1 : 0, puff: sip ? .5 + .5 * Math.sin(t / 110) : u > .95 ? .8 : 0, shift: u > .95 && !sip ? Math.sin(t / 95) * .8 : 0,
      goods: () => placed(x, y, 0, .98, () => PROPS.boba(t / D, sip ? t : 0)) };
  } },
  cola: { name: '喝可乐', ms: 5600, pose(t, D, m) {
    const u = hold(t, D, 250, 800), gulp = seg(t, 900, 1300) * (1 - seg(t, 3200, 3600)), ah = t > 3700 && t < 4900, a = -.4 * gulp;
    // 罐口始终对着嘴，只轻轻倾斜
    const x = mix(m.x + 44, m.x + 5, gulp), y = mix(m.y + 10, m.y + 8, gulp) + down(u);
    return { u, R: { x: x + 24 * Math.cos(a) + 30 * Math.sin(-a), y: y + 36 }, eyes: ah ? 'happy' : gulp > .5 ? 'closed' : 'open', open: ah ? .5 : gulp > .6 ? .12 : 0, wide: mix(1, .4, gulp), puff: gulp > .9 ? .5 + .5 * Math.sin(t / 110) : 0, dy: -6 * gulp,
      goods: () => placed(x, y, a, 1.2, () => { g.translate(0, 23); PROPS.can(); }) };
  } },
  eat: { name: '吃饭', ms: 9000, pose(t, D, m) {
    const u = hold(t, D, 250, 850), c = (t % 1800) / 1800, up = seg(c, .1, .32) * (1 - seg(c, .46, .64)), chew = c > .5 && u > .9, x = CX - 24, y = 270 + down(u);
    const tx = mix(x + 14, m.x + 4, up), ty = mix(y - 14, m.y + 12 + down(u), up);   // 筷子尖
    return { u, L: { x: x - 36, y: y + 6 }, R: { x: tx + 54, y: ty + 20 }, open: up > .35 && c < .47 ? .42 : 0, wide: chew ? .62 : 1, shift: chew ? Math.sin(t / 85) : 0, puff: chew ? 1 : 0, eyes: chew ? 'happy' : 'open', gaze: chew ? 0 : u * .9, dy: -6 * u + (chew ? Math.abs(Math.sin(t / 85)) * 1.5 : 0),
      goods: () => { placed(x, y, 0, 1.05, PROPS.bowl); if (up > .1 && c < .47) shape('#fffaf5', () => g.ellipse(tx, ty, 9, 7, 0, 0, 7), 2.6); for (const o of [-3, 4]) { line(6, INK, [tx + 56, ty + 16 + o], [tx, ty + o * .5]); line(3, '#e8b27c', [tx + 56, ty + 16 + o], [tx, ty + o * .5]); } } };
  } },
  phone: { name: '摸鱼', ms: 9000, pose(t, D) {
    const u = hold(t, D, 250, 800), c = t % 4200, peek = c > 2900 && c < 3900 && u > .9, w = Math.sin((c - 2900) / 1000 * Math.PI * 2), y = 270 + down(u), tap = u > .9 && !peek ? Math.max(0, Math.sin(t / 70)) * 2 : 0;
    return { u, L: { x: CX - 48, y: y + 4 + tap }, R: { x: CX + 48, y: y + 6 - tap }, eyes: peek ? 'open' : c > 1500 && c < 2400 ? 'happy' : 'open', gaze: peek ? 0 : u, dx: peek ? 10 * w : 0, dy: peek ? -8 : -3 * u, tilt: peek ? .04 * w : 0, wide: peek ? .5 : 1, open: !peek && c > 1500 && c < 2400 && u > .9 ? .22 : 0,
      goods: () => placed(CX, y, 0, 1, PROPS.phone) };
  } },
  stretch: { name: '伸懒腰', ms: 4600, pose(t, D) {
    const u = hold(t, D, 300, 1100), q = u > .95 ? Math.sin(t / 45) * 1.2 : 0;
    return { u, L: { x: CX - 142 + q, y: 236 }, R: { x: CX + 142 - q, y: 236 }, back: true, arms: 1, eyes: u > .3 ? 'closed' : 'open', open: .95 * hold(t, D, 800, 1300), wide: mix(1, .62, hold(t, D, 800, 1300)), dy: -14 * u, body: -8 * u, tilt: .02 * Math.sin(t / 700) * u };
  } },
  lift: { name: '举铁', ms: 8600, pose(t, D) {
    // 一手一只小哑铃，左右轮流举
    const u = hold(t, D, 250, 800), c = clamp((t - 1000) / (D - 2400)) * 6, f = c % 1, n = Math.floor(c), done = c >= 6, up = done ? 0 : seg(f, .05, .42) * (1 - seg(f, .58, .95)), hard = !done && f > .05 && f < .6;
    const y = 260, l = done ? .7 : n % 2 ? 0 : up, r = done ? .7 : n % 2 ? up : 0, L = { x: CX - 124, y: y - 36 * l }, R = { x: CX + 124, y: y - 36 * r };
    return { u, L, R, arms: 1, hold: 0.55, eyes: done ? 'happy' : hard ? 'closed' : 'open', wide: hard ? .55 : 1, open: done ? .45 : 0, dy: -3 * up,
      goods: () => { for (const [h, s] of [[hands.L, -1], [hands.R, 1]]) placed(h.x, h.y, Math.atan2(h.y - 276, h.x - CX - s * 73) + Math.PI / 2, .78, PROPS.dumbbell); }, sweat: hard };
  } },
  call: { name: '打电话', ms: 7500, pose(t, D) {
    const u = hold(t, D, 250, 850), c = t % 2400, talk = u > .9 && c < 1300, x = CX + 108 + head.dx, y = rig.neckY - 60 + down(u) * 1.6;
    return { u, arms: 1, hold: 0.36, R: { x: x + 2, y: rig.neckY - 28 + head.dy }, eyes: c > 1500 ? 'happy' : 'open', open: talk ? .24 + .18 * Math.sin(t / 75) : 0, wide: talk ? .8 + .12 * Math.sin(t / 120) : 1, tilt: .04 * u, dy: c > 1500 && u > .9 ? 3 * Math.sin((c - 1500) / 900 * Math.PI * 4) : 0,
      goods: () => placed(x, y, .1, 1.05, PROPS.handset) };
  } },
  sleep: { name: '睡觉', ms: 16000, out: 2200, pose(t, D) {
    const b = Math.sin(t / 900);
    if (!rig.fur) {   // 人是趴在桌前睡
      const u = hold(t, D, 0, 700);
      return { fold: u, eyes: u > .4 ? 'closed' : 'open', dx: -30 * u, dy: 66 * u, body: 4 * u, tilt: -.07 * u, squash: .014 * b * u, open: u > .9 ? .07 + .05 * b : 0, wide: mix(1, .5, u) };
    }
    // 先在椅子上蜷下来，椅子再载着它往后退；醒来时倒着来
    const n = clamp(t / 2200) * clamp((D - t) / 2200), u = seg(n, 0, .5);
    return { nap: n, eyes: u > .4 ? 'closed' : 'open', dx: -40 * u, dy: 84 * u, size: mix(1, .68, u), body: 110 * u, tilt: -.1 * u, squash: .01 * b * u };
  } },
};

// 一起玩的动作：人和宠物同时动。pet 给出宠物这一刻的样子（写法同 PET_ACTIONS），over 画在最前面。
const arc = (a, b, q, h) => ({ x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) - Math.sin(Math.PI * clamp(q)) * h });
const snack = () => pet.kind === 'cat' ? fish() : pet.kind === 'dog' ? bone() : biscuit();   // 狗啃骨头，猫吃鱼干，别的动物吃小饼干
const WALK = { ms: 27000, out: 1900, sniff: t => seg(t, 8500, 8900) * (1 - seg(t, 11300, 11700)), pat: t => seg(t, 16800, 17300) * (1 - seg(t, 20300, 20800)) };
Object.assign(ACTIONS, {
  // 遛弯：站起来，桌椅收走，和宠物一起逛公园。路上停两次，一次宠物闻闻地面，一次摸摸它的头。没有走路图时宠物坐推车
  walk: { name: '出去遛弯', solo: '出去溜达', us: true, ms: WALK.ms, out: WALK.out, pose(t, D) {
    const u = hold(t, D, 250, 1250), sniff = WALK.sniff(t), pat = mode === 'both' ? WALK.pat(t) : 0, pace = hold(t, D, 1300, 1900) * (1 - Math.max(sniff, pat)), a = Math.sin(stride), cart = !pet.poses.walk;
    const hand = { x: CX + 108, y: 318 }, q = homeward({ x: pet.top.x - 26, y: pet.top.y + 8 }), k = Math.min(1, 138 / Math.hypot(q.x - CX - 73, q.y - 268)), touch = { x: CX + 73 + (q.x - CX - 73) * k, y: 268 + (q.y - 268) * k + 5 * Math.sin(t / 110) };
    if (given.walker && mode === 'both') return { out: u, pace, u: 0, eyes: pat > .5 || (pace > .9 && t % 5200 > 3900) ? 'happy' : 'open' };
    return { out: u, pace, u, arms: 1, L: { x: CX - 104 - 7 * a * pace, y: 320 - 5 * Math.abs(a) * pace }, R: { x: mix(hand.x + (cart ? 0 : 5 * a * pace), touch.x, pat), y: mix(hand.y, touch.y, pat) },
      dy: -5 * Math.abs(Math.cos(stride)) * pace, tilt: .025 * a * pace + .07 * Math.max(sniff, pat), dx: 5 * Math.max(sniff, pat), eyes: pat > .5 || (pace > .9 && t % 5200 > 3900) ? 'happy' : 'open', open: pat > .5 ? .3 : 0 };
  }, pet(t, D) {
    const away = t > 900 && t < D - 1150, sniff = WALK.sniff(t), pat = WALK.pat(t), cart = !pet.poses.walk;
    if (!away) return { pose: 'sit', wag: 1.4 };
    if (given.walker && pat > .02) return { pose: 'sit', x: mix(552, 402, pat), wag: 1.5, shut: pat > .9, ha: -.05 * pat + pat * .03 * rub(t, 150), glad: pat > .9 };   // 坐下来让人摸头
    return { pose: cart ? 'sit' : 'walk', x: mix(cart ? 540 : 552, cart ? 470 : 408, pat), cart, wag: .5 + pat, shut: pat > .5, ha: pat * .05 * rub(t, 150) + (cart ? .02 * rub(t, 260) : .02 * Math.sin(stride)), hy: (cart ? .04 : .26) * sniff + sniff * .03 * rub(t, 70) + .025 * Math.sin(stride * 2) * (1 - sniff), glad: pat > .5 };
  } },
  fetch: { name: '扔球', us: true, ms: 10500, pose(t, D) {
    const u = seg(t, 200, 800) * (1 - seg(t, 3300, 3900)), w = windUp(t);
    return { u, arms: 1, hold: .5, R: { x: CX + 122 + 12 * w, y: 262 - 34 * w }, tilt: .04 * hold(t, D, 200, 700), dx: 4 * u, eyes: t > 3600 && t < 7600 ? 'happy' : 'open', open: t > 2100 && t < 6000 ? .3 : 0, dy: -5 * w };
  }, pet(t, D) {   // 先趴低前身等着，球落到跟前就趴下来抱住玩
    if (t < 3000) return { pose: pet.poses.play ? 'play' : 'sit', wag: 1.4, rear: .03 * rub(t, 135) * seg(t, 700, 1100), ha: .02 * rub(t, 420) };
    const a = PET_ACTIONS.ball.go(Math.max(0, t - 3000), D - 3000, 1); return { ...a, pose: pet.poses.lie ? 'lie' : 'sit', front: null, glad: t > 4200 && t < 6000 };
  }, over(t, D) {
    if (t < 350 || t > D - 200) return; const floor = { x: pet.nose - 4, y: DOG_Y - 16 }, q = (t - THROW) / 620;
    if (q < 1) { const hand = { x: hands.R.x + 4, y: hands.R.y - 24 }, b = q > 0 ? arc(from0(hand), floor, q, 90) : hand; return toyBall(b.x, b.y, t / 160); }
    const b = clamp((t - THROW - 620) / 420), a = PET_ACTIONS.ball, c = t > 3000 ? a.away(t - 3000, D - 3000) : 0, v = ease((D - 250 - t) / 260);   // 落地弹一下，再停在两只爪子中间
    if (v > .02) placed(floor.x - 44 * c, floor.y - Math.sin(Math.PI * b) * 26, 0, v, () => toyBall(0, 0, -44 * c / 18));
  } },
  treat: { name: '喂小饼干', names: { dog: '喂骨头', cat: '喂鱼干' }, us: true, ms: 10000, pose(t, D) {
    const u = seg(t, 200, 800) * (1 - seg(t, 3300, 3900)), w = windUp(t);
    return { u, arms: 1, hold: .5, R: { x: CX + 124 + 10 * w, y: 252 - 24 * w }, tilt: .04 * hold(t, D, 200, 700), dx: 4 * u, eyes: t > 3900 && t < 8200 ? 'happy' : 'open', open: t > 2100 && t < 6000 ? .25 : 0, dy: -4 * w };
  }, pet(t, D) {
    if (t < 2700) return { pose: 'sit', wag: 1.4, ha: -.07 * seg(t, 500, 900), hx: -.04 * seg(t, 500, 900) };
    const a = PET_ACTIONS.bone.go(Math.max(0, t - 3200), 7e3, seg(t, 3300, 3700) * (1 - seg(t, D - 1000, D - 500))); return { ...a, pose: pet.poses.lie ? 'lie' : 'sit', front: null, glad: t > 4300 && t < 6200 };
  }, over(t, D) {
    if (t < 350 || t > D - 200) return; const floor = { x: pet.nose, y: DOG_Y - 15 }, q = clamp((t - THROW) / 620), hand = { x: hands.R.x + 5, y: hands.R.y - 20 }, b = q ? arc(from0(hand), floor, q, 90) : hand, v = ease((D - 250 - t) / 260);
    if (v > .02) placed(b.x, b.y, q * 6.22 - .5 * (1 - q), mix(.62, 1.05, q) * v, snack);
  } },
});
const THROW = 2080, windUp = t => seg(t, 1500, 1900) * (1 - seg(t, 1960, 2200));     // 扔出去的时刻
let thrown = { x: 0, y: 0, el: 1e9 };
const from0 = hand => { if (act.el < thrown.el) thrown = { ...hand, el: act.el }; return thrown; };   // 记住松手时的位置，扔出去以后不再跟着手动
// 当前这一版里能不能用某个动作
const can = id => { const a = ACTIONS[id]; return !a.us || (mode === 'pet' ? id === 'walk' && !!pet.poses.walk : !!pet.poses.sit); };

/* ---------- 状态 ---------- */
let now = 0, lastInput = 0, nextIdle = 0, act = null, lastPick = '', busySince = 0;
let fold = 0, nap = 0, speed = 0, look = 0, ready = 0, hit = 0, lastKey = -1e9, typingSince = 0, tailPhase = 0, tailAmp = .1, joy = 0, bitAt = 0;
const head = { dx: 0, dy: 0, tilt: 0, squash: 0, size: 1, open: 0, wide: 1, shift: 0, puff: 0, fx: 0, fy: 0, gaze: 0, look: 0, eyes: 'open' }; 
const body = { x: 0, y: 0, a: 0, lift: 0, m: new DOMMatrix(), L: null, R: null, dx: 0, dy: 0 };
const mouse = { x: 78, y: 345, tx: 78, ty: 345, swing: 0, until: 0, down: 0 };
const hands = { L: { u: 0, wide: 0, x: 0, y: 0 }, R: { u: 0, wide: 0, x: 0, y: 0 } };          // 做动作的手
const newPaw = () => ({ target: null, pose: null, from: null, travel: 1, keyDistance: 0 });
const paws = { L: newPaw(), R: newPaw() };          // 打字和握鼠标的爪子
const motions = new Map();                          // 正在按下或回弹的键，progress 从 0 到 1，过了 0.75 碰到键帽
const bits = [], IDLE_FIRST = 8000, IDLE_GAP = 5000, REST_AFTER = 60000;   // 一分钟没有键鼠，就睡觉或摸鱼，一直到再有动静
const resting = () => !!act && act.rest && !act.quit;
let out = 0, trip = 0, stride = 0, trot = 0;      // out：出门的程度；trip：走过的路；stride：迈步的相位
function start(id, manual, rest) {
  act = { id, el: 0, manual, rest, quit: false, next: null }; thrown.el = 1e9; lastPick = id; if (rest && mode === 'both' && pet.act && pet.act.id !== nap4()) setPet(nap4(), false);
  if (ACTIONS[id].pet && pet.act) { pet.act.quit = true; pet.then = null; pet.act.el = Math.max(pet.act.el, pet.list[pet.act.id].ms - 700); }   // 宠物先放下手里的事
}
function setAct(id, manual, rest) {
  if (!act) { if (id) start(id, manual, rest); return; }
  // 每个动作的收尾和开头对称，从对应的位置接着往回放，就能平顺地放下
  if (!act.quit) { act.quit = true; act.el = Math.max(act.el, ACTIONS[act.id].ms - Math.min(act.el, ACTIONS[act.id].out || 1100)); }
  act.next = id ? { id, manual, rest } : null;
}
// 自己选的动作会完整播完，自动触发的动作一有输入就停下
function wake() { lastInput = now; nextIdle = now + IDLE_FIRST; if (act && !act.quit && !act.manual) setAct(null); }
function press(code, held) {
  const k = keys.get(same[code] || code) || keys.get('Space');
  if (now - lastInput > 700) busySince = now;
  if (now - lastKey > 700) typingSince = now;
  lastKey = now; wake(); if (act && act.id === 'walk' && !act.quit) setAct(null); k.held = held; speed = Math.min(1, speed + .16);
  const o = motions.get(k) || { key: k, progress: 0 };
  o.lifting = o.progress > .46; o.tap = true; motions.delete(k); motions.set(k, o);   // 重敲同一个键时先抬起一点再落下
  mouse.until = 0;
}
const add = (kind, x, y) => bits.push({ kind, x, y, t: 0, life: { heart: 1300, sweat: 700 }[kind], p: Math.random() * 6, s: .7 + Math.random() * .4 });
function drawBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.t += dt / b.life; if (b.t >= 1) { bits.splice(i, 1); continue; }
    g.save(); g.globalAlpha = Math.min(1, (1 - b.t) * 2);
    const side = Math.cos(b.p) < 0 ? -1 : 1;
    if (b.kind === 'sweat') g.translate(b.x + side * b.t * 16, b.y + b.t * b.t * 40 - b.t * 14); else g.translate(b.x + Math.sin(b.t * 6 + b.p) * 6, b.y - b.t * 52);
    g.scale(b.s, b.s);
    if (b.kind === 'heart') shape('#ee6a6a', () => { g.moveTo(0, 8); g.bezierCurveTo(-16, -3, -8, -14, 0, -6); g.bezierCurveTo(8, -14, 16, -3, 0, 8); g.closePath(); }, 2.6);
    else shape('#8fd0ec', () => { g.moveTo(0, -10); g.quadraticCurveTo(9, 2, 0, 7); g.quadraticCurveTo(-9, 2, 0, -10); g.closePath(); }, 2.4);
    g.restore();
  }
}
/* ---------- 宠物：每个姿势一张完整的图 ---------- */
// 图片不拆开。动起来靠 warp：在图上圈出几块（头、尾巴、屁股……），每块柔和地转一点或挪一点，边缘自然过渡。
const warp = (() => {
  const c = document.createElement('canvas'), gl = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl || gl.isContextLost()) return null;   // 没有显卡能用时，不做这种变形
  const N = 5, PAD = .12, sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
  // a = 圆心 xy、里外半径；b = 转动中心 xy、位移 xy；r = 角度。单位都是图上的像素
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 z,o,f;uniform vec4 a[${N}],b[${N}];uniform float r[${N}];
    void main(){vec2 q=v*(z+2.*o)-o,d=vec2(0.);for(int i=0;i<${N};i++){float w=1.-smoothstep(a[i].z,a[i].w,distance(q,a[i].xy));if(i==0)w*=1.-smoothstep(f.x,f.y,q.y);float c=cos(-r[i]),s=sin(-r[i]);vec2 e=q-b[i].xy-b[i].zw;d+=w*(vec2(e.x*c-e.y*s,e.x*s+e.y*c)+b[i].xy-q);}
    vec2 u=(q+d)/z;gl_FragColor=u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec4(0.):texture2D(t,u);}`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const u = n => gl.getUniformLocation(pr, n), U = { z: u('z'), o: u('o'), f: u('f'), a: u('a'), b: u('b'), r: u('r') }; let tex = new Map(), lost = false;
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  const use = img => {
    let x = tex.get(img); if (x) return gl.bindTexture(gl.TEXTURE_2D, x);
    x = gl.createTexture(); tex.set(img, x); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  return {
    clear() { for (const x of tex.values()) gl.deleteTexture(x); tex = new Map(); },
    // 返回 [画布, 四周多出来的边]
    draw(img, moves, fresh) {   // fresh：图每一帧都在变，要重新传给显卡
      if (lost) return [img, 0];
      const w = img.width, h = img.height, o = Math.round(Math.max(w, h) * PAD), A = new Float32Array(N * 4), B = new Float32Array(N * 4), Q = new Float32Array(N);
      for (let i = 0; i < N; i++) { const m = moves[i] || { x: 0, y: 0, r: 1, px: 0, py: 0, dx: 0, dy: 0, a: 0 }; A.set([m.x, m.y, m.r * (m.soft ?? .6), m.r], i * 4); B.set([m.px ?? m.x, m.py ?? m.y, m.dx || 0, m.dy || 0], i * 4); Q[i] = m.a || 0; }
      if (c.width !== w + 2 * o || c.height !== h + 2 * o) { c.width = w + 2 * o; c.height = h + 2 * o; }
      gl.viewport(0, 0, c.width, c.height); use(img); if (fresh) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.uniform2f(U.z, w, h); gl.uniform2f(U.o, o, o); gl.uniform2f(U.f, ...(moves[0].floor || [1e5, 2e5])); gl.uniform4fv(U.a, A); gl.uniform4fv(U.b, B); gl.uniform1fv(U.r, Q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return [c, o];
    },
  };
})();
const swapCv = document.createElement('canvas');        // 换姿势的一瞬间，旧姿势先画到这里再淡出
const pet = { x: DOG_X, top: { x: DOG_X, y: 200 }, nose: DOG_X, mouthY: 260, name: '', kind: 'dog', poses: {}, list: {}, act: null, next: 5000, last: '', joy: 0, wag: 0, amp: .1, bitAt: 0, pose: 'sit', from: null, since: 1e9, h: {} };
const rub = (t, w) => Math.sin(t / w);
// 图里没标眼睛时，头大概在哪里（占图宽、图高的比例）
const HEADS = { sit: [.4, .33], lie: [.33, .4], sleep: [.33, .55], play: [.33, .5], scratch: [.45, .35], roll: [.33, .3], walk: [.68, .36] };
const TAILS = { sit: [.92, .77, .83, .8], lie: [.92, .4, .82, .62], play: [.86, .16, .78, .36], scratch: [.92, .82, .82, .86], roll: [.92, .78, .8, .84], walk: [.08, .36, .24, .6] };   // 尾巴的中心和根部
function loadPet(c) {
  warp?.clear(); Object.assign(pet, { name: c.pet || '宠物', kind: c.kind, poses: {}, act: null, then: null, pose: 'sit', from: null, since: 1e9, h: {}, x: DOG_X, next: (now || performance.now()) + 5000 });
  const sit = c.poses.sit; if (!sit) { pet.name = ''; pet.list = {}; return; }
  const base = Math.min(226 / sit.open.height, 235 / sit.open.width);
  for (const id in c.poses) {
    const p = id === 'walk' ? facingRight(c.poses[id]) : c.poses[id], w = p.open.width, h = p.open.height, [hx, hy] = HEADS[id], e = p.eyes, E = e ? [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2] : [hx * w, hy * h];
    // 同一套图里头应该一样大：两张图都标了眼睛时，按两眼的距离对齐
    const gap = q => q.eyes ? Math.hypot(q.eyes[0][0] - q.eyes[1][0], q.eyes[0][1] - q.eyes[1][1]) / q.unit : 0, fit = id !== 'sit' && gap(p) && gap(sit) ? clamp(gap(sit) / gap(p), .75, 1.35) : 1;
    const k = Math.min(base * sit.unit / p.unit * fit * (p.size || 1), 296 / w, 236 / h);
    pet.poses[id] = { ...p, k, w, h, head: E, gap: e ? gap(p) * p.unit : w * .27, tail: TAILS[id], ...(id === 'walk' ? { gait: p.f1 ? { frames: true } : p.rig ? { rig: p.rig, cv: Object.assign(document.createElement('canvas'), { width: w, height: h }) } : gait(p.open) } : {}) };
  }
  if (pet.poses.walk && !pet.poses.walk.gait) delete pet.poses.walk;   // 分不清几条腿，就改坐推车
  pet.list = Object.fromEntries(Object.entries(PET_ACTIONS).filter(([, a]) => pet.poses[a.pose]).map(([id, a]) => [id, { ...a, name: a.names?.[pet.kind] || a.name }]));
}
// 每个动作给出这一刻的样子。n 是进入和退出的程度（0 到 1）。
// hx、hy、ha：头挪多少、转多少（以两眼距离为单位，角度是弧度）；rock：整只摇晃；hop：跳起的高度；sx、sy：整只拉宽拉高；
// rear：身体后半截左右扭；limb：图里靠近耳朵的那只后爪抖动；front：放在身前的玩具，x 是头的正下方。
const PET_ACTIONS = {
  rest: { name: '趴着休息', pose: 'lie', ms: 22000, go(t, D, n) {   // 趴着看看四周，偶尔眯一会儿
    const look = seg(t, 4000, 4900) * (1 - seg(t, 8200, 9100)), nap = seg(t, 12000, 13200) * (1 - seg(t, 18200, 19000));
    return { ha: -.05 * look * n, hx: -.05 * look * n, hy: .07 * nap, shut: nap > .5, wag: .15 + .4 * look, slow: true };
  } },
  ball: { name: '趴着玩球', pose: 'lie', ms: 11700,
    away(t, D) { const c = (t - 900) % 3300 / 3300; return t < 900 || t > D - 900 ? 0 : c < .42 ? 1 - (1 - clamp((c - .07) / .35)) ** 2 : 1 - ease((c - .42) / .46); },
    go(t, D, n) {   // 用鼻子把球轻轻顶出去，看着它滚远一点，再滚回来
    const c = (t - 900) % 3300 / 3300, dip = t > 900 && t < D - 900 ? seg(c, 0, .07) * (1 - seg(c, .08, .2)) : 0, away = this.away(t, D);
    return { hy: .13 * dip * n, ha: -.07 * away * n, hx: -.05 * away * n, wag: .8, front: q => toyBall(q - 4 - 44 * away, -16, -44 * away / 18) };
  } },
  bone: { name: '吃小饼干', names: { dog: '啃骨头', cat: '吃鱼干' }, pose: 'lie', ms: 11000, go(t, D, n) {
    const c = t % 3600, bite = seg(c, 300, 700) * (1 - seg(c, 2700, 3100)) * n, k = .5 - .5 * Math.cos(t / 105);
    return { hy: (.09 + .035 * k) * bite, ha: .03 * rub(t, 420) * bite, shut: bite > .5 && c > 1300, wag: .4, front: q => placed(q, -15 + k * bite, -.06 + .03 * rub(t, 420) * bite, 1.05, snack) };
  } },
  eat: { name: '吃饭', names: { dog: '吃狗粮', cat: '吃猫粮' }, pose: 'lie', ms: 10500, go(t, D, n) {
    const c = t % 3400, dip = seg(c, 200, 750) * (1 - seg(c, 1900, 2400)), chew = seg(c, 2300, 2500) * (1 - seg(c, 3150, 3350));
    return { hy: (.17 * dip + dip * .025 * rub(t, 95) + chew * .014 * rub(t, 90)) * n, shut: chew > .5, wag: .6, front: q => placed(q, 3, 0, .8, () => dish(1 - t / D)) };
  } },
  roll: { name: '打滚', pose: 'roll', ms: 9000, go(t, D, n) {
    return { rock: .1 * rub(t, 480) * n, ha: .035 * rub(t, 480) * n, rear: .025 * rub(t, 240) * n, shut: t % 4200 > 2600, wag: .8 };
  } },
  wiggle: { name: '扭屁股求玩', pose: 'play', ms: 6400, go(t, D, n) {
    const on = seg(t % 2600, 200, 500) * (1 - seg(t % 2600, 1700, 2100));
    return { rear: .035 * rub(t, 135) * n * on, ha: .025 * rub(t, 420) * n, wag: 1.3 };
  } },
  stretch: { name: '伸懒腰', pose: 'play', ms: 5200, go(t, D) {
    const u = hold(t, D, 500, 1100);
    return { hy: .07 * u, ha: -.03 * u, shut: u > .4, wag: .1, slow: true };
  } },
  scratch: { name: '挠痒痒', pose: 'scratch', ms: 5600, go(t, D, n) {
    const on = n > .95 ? seg(t % 2500, 0, 200) * (1 - seg(t % 2500, 1500, 1800)) : 0;
    return { limb: on * rub(t, 38), ha: .03 * n + .008 * on * rub(t, 38), shut: on > .4, wag: .1 };
  } },
  tilt: { name: '歪头看你', pose: 'sit', ms: 6000, go(t, D) {
    const u = seg(t, 300, 800) * (1 - seg(t, 2500, 2900)) - seg(t, 3000, 3500) * (1 - seg(t, D - 900, D - 300));
    return { ha: .13 * u, hx: .03 * u, wag: .6 };
  } },
  doze: { name: '打瞌睡', pose: 'sit', ms: 9000, go(t, D, n) {
    const c = t % 4500, u = seg(c, 0, 3300) * (1 - seg(c, 3500, 3900));
    return { hy: .12 * u * n, ha: .03 * u * n, shut: n > .3 && c < 3600, wag: 0, slow: true };
  } },
  sleep: { name: '睡觉', pose: 'sleep', ms: 16000, go: () => ({ wag: 0, slow: true, breath: 2 }) },
};
// 走路图应该朝右走；画反了就左右翻过来
function facingRight(p) {
  const e = p.eyes; if (!e || (e[0][0] + e[1][0]) / 2 > p.open.width * .5) return p;
  const w = p.open.width, turn = i => { if (!i) return i; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(i, 0, 0); return c; };
  return { ...p, open: turn(p.open), closed: turn(p.closed), eyes: [[w - e[1][0], e[1][1]], [w - e[0][0], e[0][1]]] };
}
// 从走路图里找出每条腿：从脚往上，直到和旁边的腿或肚子连上。腿根不动，越往下挪得越多，脚掌整块平移，所以腿和身体始终连着
function gait(img) {
  const w = 190, h = Math.round(w * img.height / img.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, rows = [];
  for (let y = 0; y < h; y++) { const r = []; let a = -1; for (let i = 0; i <= w; i++) { const on = i < w && d[(y * w + i) * 4 + 3] > 110; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > 3) r.push([a, i]); a = -1; } } rows.push(r); }
  let best = 0, at = 0; for (let y = Math.round(h * .97); y > h * .68; y--) { const n = Math.min(4, rows[y].length); if (n > best) { best = n; at = y; } }
  if (best < 2 || rows[at].length > 4) return null;
  const legs = rows[at].map(r => {
    const line = new Map([[at, r]]); let top = at, foot = at;
    const next = (y, q) => { const o = rows[y]?.filter(e => e[0] < q[1] && e[1] > q[0]); return o?.length === 1 && o[0][1] - o[0][0] < (q[1] - q[0]) * 1.5 + 3 && o[0][1] - o[0][0] < w * .3 ? o[0] : null; };
    for (let q = r, y = at - 1; y > h * .5 && (q = next(y, q)); y--) { line.set(y, q); top = y; }
    for (let q = r, y = at + 1; y < h; y++) { const o = rows[y].filter(e => e[0] < q[1] && e[1] > q[0]); if (!o.length) break; q = [Math.max(o[0][0], q[0] - 5), Math.min(o[0][1], q[1] + 5)]; line.set(y, q); foot = y; }
    return { line, top, foot, x: (r[0] + r[1]) / 2 };
  });
  if (legs.some(l => l.foot - l.top < h * .04)) return null;
  // 前腿一对、后腿一对，每对轮流迈；对角的两条腿同时迈
  const mid = (legs[0].x + legs.at(-1).x) / 2, pairs = [legs.filter(l => l.x < mid), legs.filter(l => l.x >= mid)], k = img.width / w;
  pairs.forEach((p, j) => p.forEach((l, i) => { const len = l.foot - l.top, C = p.length > 1 ? (p[0].x + p.at(-1).x) / 2 : l.x, sgn = i ? 1 : -1, half = Math.max(p.length > 1 ? Math.min(Math.abs(l.x - C), len * .6) : 0, len * .28); Object.assign(l, { C, sgn: p.length > 1 ? sgn : j ? 1 : -1, half }); }));
  const cv2 = document.createElement('canvas'); cv2.width = img.width; cv2.height = img.height;
  return { legs: legs.sort((a, b) => a.foot - b.foot), k, cv: cv2 };
}
function drawGait(G, img, ph, amount) {   // 把这一步的腿画到一张临时图上
  const c = G.cv, x = c.getContext('2d'), k = G.k, T = 2; x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-over';
  for (const l of G.legs) for (const [y, [a, b]] of l.line) x.clearRect((a - 1.5) * k, y * k, (b - a + 3) * k, k + .6);
  for (const l of G.legs) {
    const len = l.foot - l.top, go = (l.C + l.sgn * l.half * Math.cos(ph) - l.x) * amount, lift = Math.max(0, -l.sgn * Math.sin(ph)) * .3 * amount;
    for (let y = l.top; y <= l.foot; y += T) {   // 一条一条斜着画，上一条的底边正好接下一条的顶边，边缘是平滑的
      const r = l.line.get(y), r2 = l.line.get(Math.min(l.foot, y + T)); if (!r) continue; const a = Math.min(r[0], r2?.[0] ?? r[0]) - 1.5, b = Math.max(r[1], r2?.[1] ?? r[1]) + 1.5, f = z => { const e = (z - l.top) / len; return [go * ease(e / .72), l.top + (z - l.top) * (1 - lift * e)]; }, [d1, y1] = f(y), [d2, y2] = f(y + T);
      const sh = (d2 - d1) / T, sc = (y2 - y1) / T; x.setTransform(1, 0, sh, sc, (d1 - sh * y) * k, (y1 - sc * y) * k); x.drawImage(img, a * k, y * k, (b - a) * k, T * k + 1, a * k, y * k, (b - a) * k, T * k + 1);
    }
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
// 腿单独画好时用这个：身体一层，四条腿各一层。脚踩在地上时跟着地面往后走，抬起来时收腿、勾爪、往前迈
const GAIT = { T: .56, D: .62, V: 96, off: [0, .4, .5, .9] };   // 一轮几秒；着地占多少；地面每秒退多少；近后、近前、远后、远前各晚多少
function drawRig(G, p, img, ph, amount, rise) {
  const c = G.cv, x = c.getContext('2d'), T = 1.5, S = GAIT.V * GAIT.D * GAIT.T / 2 / (p.k * rise), bob = amount * p.h * .009, dy = bob * (1.35 - Math.cos(ph * 2 + .6)), tip = .012 * Math.sin(ph * 2) * amount;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
  const cx = p.w * .45, cy = p.h * .75, body = (a, b) => [cx + (a - cx) - (b - cy) * tip, cy + (b - cy) + (a - cx) * tip + dy];
  const limb = i => {
    const l = G.rig[i], pic = p['l' + i], q = (((ph / 6.28318 - GAIT.off[i]) % 1) + 1) % 1, D = GAIT.D, u = q < D ? q / D : (q - D) / (1 - D), H = p.h;
    const go = (q < D ? 1 - 2 * u : 2 * ease(u) - 1) * S * amount, up = q < D ? 0 : Math.sin(Math.PI * u ** .85) * H * .055 * amount, bend = (q < D ? .22 * clamp((u - .8) / .2) : mix(.22, -.06, u) + (i % 2 ? .5 : .32) * Math.sin(Math.PI * u ** .75)) * amount;
    const [hx, hy] = body(l.hip[0], l.hip[1]), ax = l.foot[0] + go, y0 = l.hip[1], y1 = l.foot[1], ay = y1 - up, knee = (i % 2 ? 1 : -.8) * up * .5;
    const at = y => {   // 这一行的中心落在哪里、转多少
      const s = (y - y0) / (y1 - y0), rest = mix(l.hip[0], l.foot[0], clamp(s)); if (s >= 1) return [ax - Math.sin(bend) * (y - y1), ay + Math.cos(bend) * (y - y1), bend, l.foot[0]];
      const e = s * s * (3 - 2 * s) * .4 + s * .6; return [rest + (hx - l.hip[0]) * (1 - e) + go * e + knee * Math.sin(Math.PI * s), mix(hy, ay, s), bend * ease((s - .25) / .75), rest];
    };
    x.setTransform(1, 0, 0, 1, hx - l.hip[0], hy - y0); x.drawImage(pic, 0, 0, pic.width, y0 - l.y + 1, l.x, l.y, pic.width, y0 - l.y + 1);   // 大腿根是整块的
    for (let y = y0; y < l.y + pic.height; y += T) { const [a, b, r, m] = at(y), [a2, b2, , m2] = at(y + T), cs = Math.cos(r), sn = Math.sin(r), sx = ((a2 - a) - cs * (m2 - m)) / T, sy = ((b2 - b) - sn * (m2 - m)) / T, h = Math.min(T + 1, l.y + pic.height - y); x.setTransform(cs, sn, sx, sy, a - cs * m - sx * y, b - sn * m - sy * y); x.drawImage(pic, 0, y - l.y, pic.width, h, l.x, y, pic.width, h); }
  };
  limb(2); limb(3); x.setTransform(1, tip, -tip, 1, cy * tip, dy - cx * tip); x.drawImage(img, 0, 0); limb(0); limb(1); x.setTransform(1, 0, 0, 1, 0, 0); return c;
}
// 走路图没有时用的宠物推车，手柄伸到人手里
function drawCart(hand, roll) {
  const wheel = x => { shape('#4c4a55', () => g.arc(x, -13, 13, 0, 7), 3.4); g.save(); g.translate(x, -13); g.rotate(roll); line(3, '#c9ced2', [-7, 0], [7, 0]); line(3, '#c9ced2', [0, -7], [0, 7]); g.restore(); };
  for (const [w, c] of [[9, INK], [4, '#c9ced2']]) line(w, c, [-78, -36], [-94, -70], [hand.x, hand.y]);
  shape('#e98a74', () => { g.moveTo(-92, -88); g.lineTo(92, -88); g.quadraticCurveTo(92, -26, 62, -24); g.lineTo(-62, -24); g.quadraticCurveTo(-92, -26, -92, -88); g.closePath(); });
  shape('#fff3df', () => g.roundRect(-98, -98, 196, 18, 9)); paw(0, -52, 2.6, '#fff3df'); wheel(-52); wheel(52);
}
const nap4 = () => pet.list.sleep ? 'sleep' : 'doze';
const setPet = (id, manual) => {
  if (!pet.list[id]) return;
  if (act && ACTIONS[act.id].pet) setAct(null);
  const start = () => { pet.act = { id, el: 0, manual }; pet.last = id; pet.then = null; };
  if (!pet.act) return start();
  const D = pet.list[pet.act.id].ms;            // 正在做别的动作时先收尾，再开始新的
  pet.act.el = Math.max(pet.act.el, D - Math.min(pet.act.el, 800)); pet.act.quit = true; pet.then = start;
};
function petPet() { if (!pet.name) return; pet.joy = 1; pet.next = Math.max(pet.next, now + 3000); if (pet.act && /sleep|doze/.test(pet.act.id) && !pet.act.quit) { pet.act.quit = true; pet.act.el = Math.max(pet.act.el, pet.list[pet.act.id].ms - 800); } }
function fish() {
  shape('#e9a45c', () => { g.moveTo(-30, 0); g.quadraticCurveTo(-8, -19, 20, -2); g.lineTo(38, -13); g.quadraticCurveTo(32, 0, 38, 13); g.lineTo(20, 2); g.quadraticCurveTo(-8, 19, -30, 0); g.closePath(); });
  g.fillStyle = INK; g.beginPath(); g.arc(-17, -2, 2.4, 0, 7); g.fill(); strokes(2, '#b8733a', [[[-7, -6], [-3, 0], [-7, 6]], [[3, -6], [7, 0], [3, 6]]]);
}

function toyBall(x, y, a) {
  placed(x, y, a, 1, () => { shape('#e2674c', () => g.arc(0, 0, 18, 0, 7), 3.4); g.save(); g.beginPath(); g.arc(0, 0, 16, 0, 7); g.clip(); line(5, '#fff1e4', [-20, -3], [20, 3]); g.restore(); });
  g.fillStyle = '#ffffff99'; g.beginPath(); g.ellipse(x - 7, y - 9, 4, 2.6, -.6, 0, 7); g.fill();
}
function bone() {
  const p = () => { g.moveTo(-26, -6); g.bezierCurveTo(-30, -20, -48, -16, -43, -3); g.bezierCurveTo(-52, 8, -34, 20, -26, 7); g.lineTo(26, 7); g.bezierCurveTo(34, 20, 52, 8, 43, -3); g.bezierCurveTo(48, -16, 30, -20, 26, -6); g.closePath(); };
  shape('#fffaf0', p); strokes(2, '#d9c3ac', [[[-18, 2], [0, 4], [18, 2]]]);
}
function biscuit() {
  shape('#e3a765', () => { for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 21 + 1.8 * Math.cos(a * 12); g.lineTo(r * Math.cos(a), r * .82 * Math.sin(a)); } g.closePath(); });
  g.fillStyle = '#a66a35'; for (const [x, y] of [[-8, -6], [8, -6], [0, 1], [-9, 7], [9, 7]]) { g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); }
}
function dish(left) {
  const h = mix(3, 13, clamp(left * 1.1));
  shape('#b9794f', () => { g.moveTo(-34, -27); g.quadraticCurveTo(0, -27 - h * 2, 34, -27); g.closePath(); }, 3);
  g.fillStyle = '#8c5534'; for (const [x, y] of [[-20, .3], [-8, .8], [5, .5], [17, .7], [-1, .1]]) { g.beginPath(); g.arc(x, -28 - y * h * .7, 3, 0, 7); g.fill(); }
  shape('#5d8fb5', () => { g.moveTo(-38, -28); g.lineTo(38, -28); g.quadraticCurveTo(42, -6, 47, 0); g.lineTo(-47, 0); g.quadraticCurveTo(-42, -6, -38, -28); g.closePath(); });
  paw(0, -13, 1.6, '#fff6ee');
}


// 画一个姿势，脚底在原点。h 是平滑过的动作量
function drawPose(id, h, eyes, sx, sy, breathe, ph = 0, amount = 0, rise = 1) {
  const p = pet.poses[id], [ex, ey] = p.head, e = p.gap, [tx, ty, rx, ry] = (p.tail || [1, 1, 1, 1]).map((v, i) => v * (i % 2 ? p.h : p.w));
  const moves = [{ x: ex, y: ey + e * .2, r: e * 2.5, soft: .6, floor: [Math.min(ey + e * 1.05, p.h * .74), Math.min(ey + e * 2, p.h * .9)], px: ex, py: ey + e * 1.15, dx: h.hx * e, dy: h.hy * e - breathe * .012 * e, a: h.ha }];
  if (p.tail) moves.push({ x: tx, y: ty, r: p.w * .17, soft: .35, px: rx, py: ry, a: Math.sin(pet.wag) * pet.amp * .8 });
  if (id === 'play' || id === 'roll') { const [x, y] = id === 'play' ? [.76, .36] : [.8, .5]; moves.push({ x: x * p.w, y: y * p.h, r: p.w * .42, soft: .3, px: p.w * (id === 'play' ? .74 : .55), py: p.h * (id === 'play' ? 1 : .8), a: h.rear }); }
  if (id === 'scratch') moves.push({ x: ex + e * 1.5, y: ey + e * 1.25, r: e * .95, soft: .4, dy: h.limb * e * .07, dx: h.limb * e * .035 });
  let img = eyes && p.closed ? p.closed : p.open; if (p.f1) {   // 有画好的几张迈步图：收腿 → 小步 → 大步 → 小步，一张张换
    const n = amount < .3 ? 0 : [0, 1, 2, 1][Math.floor(((ph / Math.PI) % 1) * 4)]; if (n) img = eyes && p.closed ? p['f' + n + 'c'] : p['f' + n];
  } else if (p.rig) img = drawRig(p.gait, p, img, ph, amount, rise);
  else if (p.gait) img = drawGait(p.gait, img, ph, amount);
  const [c, o] = warp ? warp.draw(img, moves, !!p.gait && !p.f1) : [img, 0];
  g.save(); g.scale(sx, sy); g.imageSmoothingQuality = 'high'; g.drawImage(c, (-p.w / 2 - o) * p.k, (-p.h - o) * p.k + 3, (p.w + 2 * o) * p.k, (p.h + 2 * o) * p.k); g.restore();
}
function drawPet(t, dt) {
  const d = pet, solo = mode === 'pet', both = act && ACTIONS[act.id].pet; if (solo && out < .4 || !d.poses.sit) return;
  const s = dt / 1000, to = (v, goal, r) => (v || 0) + (goal - (v || 0)) * (1 - Math.exp(-r * s)), m = calm.matches ? 0 : 1;
  if (solo) { d.act = null; d.pose = 'walk'; d.from = null; d.since = 1e9; }
  if (d.act) {
    d.act.el += dt * (d.act.quit ? 1.6 : 1); const A = d.list[d.act.id], dozing = d.act.id === nap4() && !d.act.manual && !d.act.quit;
    if (dozing && resting()) d.act.el = Math.min(d.act.el, A.ms - 1400);   // 主人睡着时一起睡，主人醒了再醒
    if (d.act.el >= A.ms) { d.act = null; d.next = t + 7000 + Math.random() * 8000; if (d.then) d.then(); }
  } else if (resting() && act.el > 1500) setPet(nap4(), false);
  else if (both) d.next = t + 5000;
  else if (t > d.next) { const pool = Object.keys(d.list).filter(a => a !== d.last && !/sleep|doze|rest/.test(a)), calmly = d.list.rest && d.last !== 'rest' && Math.random() < .5; if (calmly || pool.length) setPet(calmly ? 'rest' : pool[Math.floor(Math.random() * pool.length)], false); }
  const A = d.act && d.list[d.act.id], n = A ? hold(d.act.el, A.ms, 150, 650) : 0, duo = both && !A ? both(act.el, ACTIONS[act.id].ms) : null, want = solo ? 'walk' : A ? A.pose : duo ? duo.pose : 'sit';
  // 换姿势：旧的先动起来，头走到半路时换成新姿势的图，新的从头的同一个位置接着走到位，所以看不到跳
  const DOWN = 230, FADE = 90, UP = 330;
  if (want !== d.pose && d.since > DOWN + UP) { d.from = d.pose; d.pose = want; d.since = 0; }
  d.since += dt; const turning = d.since < DOWN + UP;
  const c = t % 9000, peek = c > 4200 && c < 7200, p = A && d.pose === want && d.since > DOWN ? A.go(d.act.el, A.ms, n) : duo ? duo : { ha: peek ? -.06 : .012 * rub(t, 1700), hx: peek ? -.05 : 0, wag: peek ? .8 : .2 };
  d.x = solo ? CX : Math.abs(d.x - (duo?.x || DOG_X)) < .3 ? duo?.x || DOG_X : to(d.x, duo?.x || DOG_X, 7);
  d.joy = Math.max(0, d.joy - s * .6); if (duo?.glad) d.joy = Math.max(d.joy, .07); const glad = d.joy > .05, breathe = Math.sin(t / (p.slow ? 900 : 620)) * m * (p.breath || 1);
  const goal = { hx: 0, hy: 0, ha: 0, rock: 0, hop: 0, sx: 1, sy: 1, rear: 0, limb: 0, ...p }; if (glad) goal.ha += .03 * rub(t, 150) * m;
  for (const a of ['hx', 'hy', 'ha', 'rock', 'hop', 'sx', 'sy', 'rear', 'limb']) d.h[a] = a in d.h ? to(d.h[a], goal[a], a === 'limb' || a === 'rear' ? 60 : 22) : goal[a];
  const h = d.h, wag = glad ? 1.5 : p.wag ?? .2; d.amp = to(d.amp, .05 + .15 * Math.min(1.3, wag), 6); d.wag += s * (1.6 + wag * 8) * m;
  const shut = glad || p.shut || (t + 1500) % 3700 < 140, q = d.poses[d.pose], wide = q.w * q.k;
  const headOf = id => { const p = d.poses[id]; return { x: (p.head[0] - p.w / 2) * p.k, y: (p.h - p.head[1]) * p.k }; }, one = id => {
    let sy = 1, dx = 0;
    if (turning && d.from && d.poses[d.from]) {   // 两张图的头各走一半，在中间碰上
      const a = headOf(d.from), b = headOf(d.pose), me = id === d.from ? a : b, w = id === d.from ? ease(d.since / DOWN) : 1 - (1 - (1 - clamp((d.since - DOWN) / UP)) ** 3), my = Math.sqrt(a.y * b.y);
      sy = mix(1, clamp(my / me.y, .75, 1.3), w); dx = ((a.x + b.x) / 2 - me.x) * w;
    }
    g.save(); g.translate(dx, 0); drawPose(id, h, shut, h.sx, sy * h.sy * (1 + breathe * .006), breathe, q.rig ? trot : stride * 1.25, pace * m, rise); g.restore();
  };
  const old = d.from && d.since < DOWN + FADE && d.poses[d.from];
  const cart = duo?.cart && d.since > DOWN ? ease((act.el - 900) / 350) * ease((ACTIONS.walk.ms - act.el - 1150) / 300) : 0, rise = solo ? seg(out, .45, .85) : given.walker ? mix(1, .8, seg(out, .1, .9)) : 1, lift = 30 * cart;
  // 头顶、鼻子和嘴在画面上的位置，人的手、球和零食都对着这里
  const K = q.k * rise;
  d.top = { x: d.x + (q.head[0] - q.w / 2) * K, y: DOG_Y - lift - (q.h - q.head[1] + q.gap * .75) * K }; d.nose = d.top.x; d.mouthY = DOG_Y - (q.h - q.head[1] - q.gap * .55) * K - h.hop;
  g.save(); g.translate(d.x, DOG_Y); g.scale(rise, rise);
  g.fillStyle = 'rgba(80,35,20,.2)'; g.beginPath(); g.ellipse(0, 1, (d.since < DOWN && old ? old.w * old.k : wide) * .46, 9, 0, 0, 7); g.fill();
  g.translate(0, -h.hop - lift - (d.pose === 'walk' && !q.rig ? 3 * Math.abs(Math.sin(stride * 1.25)) * pace * m : 0));
  if (Math.abs(h.rock) > .002) { const r = q.h * q.k * .5, e = wide * .2; g.translate(h.rock * r, -Math.abs(Math.sin(h.rock)) * e); g.rotate(h.rock); }   // 像不倒翁一样贴着地晃
  if (d.since >= DOWN || !old) one(d.pose);
  if (old) {
    if (d.since < DOWN) one(d.from);
    else { const main = g; swapCv.width = cv.width; swapCv.height = cv.height; g = swapCv.getContext('2d'); g.setTransform(main.getTransform()); one(d.from); g = main; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - (d.since - DOWN) / FADE; g.drawImage(swapCv, 0, 0); g.restore(); }
  }
  const T1 = A ? d.act.el : act?.el, T2 = A ? A.ms : act && ACTIONS[act.id].ms, pop = p.front && !turning ? ease((T1 - 450) / 300) * ease((T2 - T1 - 250) / 260) : 0;   // 玩具和饭碗从地上冒出来，再收回去
  if (cart > .02) { g.save(); g.translate(0, h.hop + lift); g.scale(cart, cart); drawCart({ x: fist.x - d.x, y: fist.y - DOG_Y }, trip / 13); g.restore(); }
  if (pop > .02) { const x = (q.head[0] - q.w / 2) * q.k; g.save(); g.translate(x, 0); g.scale(pop, pop); p.front(0); g.restore(); }
  g.restore();
  if (glad && t > d.bitAt) { add('heart', d.x + 5 + Math.random() * 110, DOG_Y - q.h * q.k * .9); d.bitAt = t + 260; }
}

/* ---------- 每一帧 ---------- */
// 蜷在椅子里：前半段坐着的身子沉下去、蜷着的身子升上来，后半段整把椅子往后退，露出椅面。全程都在键盘后面。
function drawNap(skull, breathe) {
  const down = seg(nap, 0, .5), up = (1 - seg(nap, .08, .5)) * 170, back = seg(nap, .45, 1), s = mix(1, .86, back), x = CX + 10;
  g.save(); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB + 60); g.clip();
  g.translate(x, mix(330, 250, back)); g.scale(s, s); g.translate(-x, -330);
  drawChair(body.x * .58 * (1 - down)); drawSeat();
  if (down < 1) { g.save(); g.translate(0, 110 * down); drawTail(); g.restore(); drawBody(); drawScarf(); }
  if (art.sleep) {   // 用它自己睡觉的那张图：坐着的先沉到键盘后面，睡着的再升上来
    const i = art.sleep, w = Math.min(268, 190 * i.width / i.height), h = w * i.height / i.width, rise = 1 - seg(nap, .3, .62);
    if (rise < 1) { g.save(); g.translate(CX + 14, 352 + rise * 260); g.scale(1, 1 + breathe * .012); g.imageSmoothingQuality = 'high'; g.drawImage(i, -w / 2, -h, w, h); g.restore(); }
    if (nap < .5) drawHead({ ...skull, dx: head.dx * .4, dy: skull.dy + 330 * seg(nap, .1, .5), size: 1 }); g.restore(); return;
  }
  const curled = f => { g.save(); g.translate(0, up + 350); g.scale(1, 1 + breathe * .012); g.translate(0, -350); f(); g.restore(); };
  curled(drawNest);
  if (art.scarf && !art.sleep && down > .5) curled(() => placed(312, 302, -.5, .7, () => g.drawImage(art.scarf, -92, -30, 184, 129)));
  curled(drawPaws); drawHead(skull); curled(() => drawWrap(Math.sin(tailPhase) * .012));
  g.restore();
}
// 出门时人的画面怎么缩放和移动：脚踩在宠物旁边的地上。homeward 把画面上的点换算回人自己的坐标
let pace = 0; const fist = { x: 0, y: 0 };
const spot = () => ({ x: mix(CX, 262, out), y: mix(362, DOG_Y, out), z: mix(1, .8, out), foot: 344 + mix(18, 62, seg(out, .1, .8)) });
const homeward = p => { const o = spot(); return { x: CX + (p.x - o.x) / o.z, y: o.foot + (p.y - o.y) / o.z }; };
const outward = p => { const o = spot(); return { x: o.x + (p.x - CX) * o.z, y: o.y + (p.y - o.foot) * o.z }; };
const asWalker = f => { if (out < .004) return f(); const o = spot(); g.save(); g.translate(o.x, o.y); g.scale(o.z, o.z); g.translate(-CX, -o.foot); f(); g.restore(); };
// 画好的走路全身图（given.walker）：从坐着的头的位置接过来，两张脸对齐着交替淡入淡出。坐标都以两眼中点为准
const WALKER = 335;   // 站着有多高
function walkerAt() {
  const w = given.walker, k = rig.k, [l, r] = rig.eyes, zf = WALKER / w.tall, zs = Math.hypot(r[0] - l[0], r[1] - l[1]) * k / w.gap * .885, e = ease(out / .62);
  const sx = CX + head.dx + ((l[0] + r[0]) / 2 - rig.pivot[0]) * k, sy = rig.neckY + head.dy + ((l[1] + r[1]) / 2 - rig.pivot[1]) * k;
  return { sx, sy, zs, x: mix(sx, 262 + (w.eye[0] - w.foot[0]) * zf, e), y: mix(sy, DOG_Y + 4 - (w.foot[1] - w.eye[1]) * zf, e), z: mix(zs, zf, e) };
}
const stepAt = () => pace < .3 ? 0 : Math.floor(((stride / Math.PI) % 1) * 4);   // 走到第几张图
// 走路：两条腿一前一后轮流迈。脚踩着地时跟着地面往后退，不打滑；抬起来时屈膝、勾脚尖。两只手和腿反着摆，身子每一步起伏一次
const legCv = document.createElement('canvas'); let farLeg = null, farOf = null;
function drawStride(w, happy, put) {
  const c = legCv, x = c.getContext('2d'), G = w.step, V = pet.poses.walk?.rig ? GAIT.V : 128, D = .6, zf = WALKER / w.tall, A = 25 / zf, turn = 2 * A * zf / D, ph = trip / turn, m = pace, up = happy ? w.upc : w.up, H = w.tall, T = g.getTransform(), U = Math.min(1.5, Math.max(.5, Math.ceil(zf * Math.hypot(T.a, T.b) * 5) / 4));   // U：按屏幕上实际显示的大小来画，不多画
  if (farOf !== w.leg) { farOf = w.leg; farLeg = document.createElement('canvas'); farLeg.width = w.leg.width; farLeg.height = w.leg.height; const k = farLeg.getContext('2d'); k.drawImage(w.leg, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(30,12,18,.2)'; k.fillRect(0, 0, 9999, 9999); }
  if (c.width !== up.width * U || c.height !== up.height * U) { c.width = up.width * U; c.height = up.height * U; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
  const bob = m * H * .011 * Math.cos(ph * 4 * Math.PI - .5), tip = m * .014 * Math.sin(ph * 4 * Math.PI), y0 = G.hip[1], y1 = G.ankle, mx = G.hip[0], len = y1 - y0;
  const legAt = (pic, off, side) => {
    const q = (((ph + off) % 1) + 1) % 1, u = q < D ? q / D : (q - D) / (1 - D), hx = G.waist[0] + side * G.half * .3, hy = y0 + bob;
    const go = (q < D ? 1 - 2 * u : 2 * ease(u) - 1) * A * m, toe = (q < D ? -.3 * clamp(1 - u / .2) + .55 * clamp((u - .72) / .28) ** 1.5 : mix(.55, -.3, ease(u))) * m, fx = hx + go, fy = y1 - (q < D ? Math.max(0, toe) * H * .05 : (Math.sin(Math.PI * u) * .05 + .0275 * (1 - u)) * H * m);
    const dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy), half = len * .515, out = Math.sqrt(Math.max(0, half * half - d * d / 4)), kx = (hx + fx) / 2 + dy / d * out * 1.7, ky = (hy + fy) / 2 - dx / d * out * 1.7;
    const at = y => {   // 腿上第 y 行的中心落在哪里、转多少
      const s = (y - y0) / len; if (s <= 0) return [hx, hy + (y - y0), 0]; if (s >= 1) return [fx - Math.sin(toe) * (y - y1), fy + Math.cos(toe) * (y - y1), toe];
      const e = 1 - s, X = e * e * hx + 2 * e * s * kx + s * s * fx, Y = e * e * hy + 2 * e * s * ky + s * s * fy, tx = 2 * e * (kx - hx) + 2 * s * (fx - kx), ty = 2 * e * (ky - hy) + 2 * s * (fy - ky); return [X, Y, mix(-.45 * Math.atan2(tx, ty) * ease(s / .4), toe, ease((s - .72) / .28))];
    }, step = Math.max(1.25, 1.25 / U), end = G.top + pic.height;
    for (let y = G.top; y < end; y += step) { const [a, b, rr] = at(y), [a2, b2] = at(y + step), cs = Math.cos(rr), sn = Math.sin(rr), sx = (a2 - a) / step, sy = (b2 - b) / step, h = Math.min(step + 1, end - y); x.setTransform(cs * U, sn * U, sx * U, sy * U, (a - cs * mx - sx * y) * U, (b - sn * mx - sy * y) * U); x.drawImage(pic, 0, y - G.top, pic.width, h, 0, y, pic.width, h); }
  };
  legAt(farLeg, .5, 1); legAt(w.leg, 0, -1);
  const swing = .17 * m * Math.cos(ph * 2 * Math.PI), sh = w.eye[1] + (G.waist[1] - w.eye[1]) * .55, hand = w.hand.g, back = w.back, r = H * .2; let img = up, o = 0;
  if (warp && m > .02) [img, o] = warp.draw(up, [{ x: hand[0], y: hand[1], r, soft: .35, px: G.waist[0] + G.half * .9, py: sh, a: -swing }, { x: back[0], y: back[1], r, soft: .35, px: G.waist[0] - G.half * .9, py: sh, a: swing }], false);
  x.setTransform(U, 0, 0, U, 0, 0); x.translate(G.waist[0], G.waist[1] + bob); x.rotate(tip); x.translate(-G.waist[0], -G.waist[1]); x.drawImage(img, -o, -o); x.setTransform(1, 0, 0, 1, 0, 0); put(c, U);
}
function drawWalker(t) {
  const w = given.walker, a = walkerAt(), v = seg(out, .1, .38), pat = act?.id === 'walk' ? WALK.pat(act.el) : 0; if (v < .01) return;
  const f = out < .6 && w.u ? w.u : [w.g, w.s, w.b, w.s][stepAt()], fc = f === w.u ? w.u : f === w.g ? w.gc : f === w.s ? w.sc : w.bc, near = pat > .02 && pet.pose === 'sit' && Math.abs(pet.x - 402) < 30, happy = near || head.eyes !== 'open' || out < .78 /* 先眨一下眼，再转过头看宠物 */;
  const zf = WALKER / w.tall, show = seg(out, .5, .9);
  g.save(); g.globalAlpha = show; g.fillStyle = 'rgba(80,35,20,.2)'; g.beginPath(); g.ellipse(262, DOG_Y + 1, 62, 8, 0, 0, 7); g.fill(); g.restore();
  const paint = (img, o = 0) => { g.save(); g.translate(a.x, a.y - 4 * Math.abs(Math.sin(stride)) * pace); g.translate(0, (w.foot[1] - w.eye[1]) * a.z); g.rotate(.018 * Math.sin(stride) * pace); g.translate(0, -(w.foot[1] - w.eye[1]) * a.z); g.scale(a.z, a.z); g.imageSmoothingQuality = 'high'; g.drawImage(img, -w.eye[0] - o, -w.eye[1] - o); g.restore(); };
  if (near) { const [px, py] = w.palm; if (warp) paint(...warp.draw(w.p, [{ x: px, y: py, r: 150, soft: .25, dx: 7 * Math.sin(t / 150), dy: 3 * Math.sin(t / 75) }], false)); else paint(w.p); }
  else fade(v, () => { g.save(); if (out < .62) { g.beginPath(); g.rect(-60, -100, W + 120, 100 + DOG_Y + 5); g.clip(); } if (w.step && f !== w.u) drawStride(w, happy, (c, U) => { g.save(); g.translate(a.x, a.y); g.scale(a.z / U, a.z / U); g.imageSmoothingQuality = 'high'; g.drawImage(c, -w.eye[0] * U, -w.eye[1] * U); g.restore(); }); else paint(happy ? fc : f); g.restore(); });
}
// 两条腿：一条往前迈时另一条往后，抬起来的那条短一点
function drawLegs() {
  const o = spot(), hip = 336 + body.dy, a = Math.sin(stride) * pace, b = Math.cos(stride) * pace;
  for (const s of [-1, 1]) {
    const x = CX + body.x + s * 27, fx = x + s * a * 17 + 3, fy = o.foot - 9 - Math.max(0, s * b) * 13;
    const leg = () => { g.beginPath(); g.moveTo(x, hip); g.lineTo(x, hip + 14); g.quadraticCurveTo(x, (hip + fy) / 2 + 8, fx - 3, fy - 17); g.stroke(); };
    g.lineCap = 'round'; g.lineWidth = 47; g.strokeStyle = INK; leg(); g.lineWidth = 40; g.strokeStyle = '#5f6f94'; leg();
    shape('#fff6ee', () => { g.moveTo(fx - 24, fy + 9); g.quadraticCurveTo(fx - 27, fy - 13, fx - 3, fy - 13); g.quadraticCurveTo(fx + 30, fy - 12, fx + 30, fy + 9); g.closePath(); });
  }
}
const TREES = [[40, 0], [205, 3], [330, 1], [470, 2], [560, 3], [700, 0], [860, 4], [960, 3], [1080, 1], [1190, 2]];   // 位置和种类
const SCENERY = [
  () => { line(20, INK, [0, 0], [0, -70]); line(13, '#a9785a', [0, 0], [0, -70]); shape('#9ac48a', () => { g.moveTo(-34, -72); g.bezierCurveTo(-78, -84, -70, -140, -44, -146); g.bezierCurveTo(-40, -194, 34, -198, 42, -150); g.bezierCurveTo(76, -140, 76, -84, 34, -72); g.closePath(); }); strokes(3, '#77a56a', [[[-30, -112], [-20, -102], [-8, -110]], [[8, -146], [20, -138], [28, -148]]]); },
  () => { line(16, INK, [0, 0], [0, -40]); line(9, '#a9785a', [0, 0], [0, -40]); for (const [y, w] of [[-34, 46], [-74, 37], [-112, 27]]) shape('#7fae9f', () => { g.moveTo(-w, y); g.quadraticCurveTo(0, y + 12, w, y); g.lineTo(0, y - 62); g.closePath(); }); },
  () => { line(11, INK, [0, 0], [0, -150]); line(5, '#6d7a86', [0, 0], [0, -150]); shape('#ffe2a0', () => g.roundRect(-15, -186, 30, 36, 8)); shape('#6d7a86', () => { g.moveTo(-21, -184); g.lineTo(0, -202); g.lineTo(21, -184); g.closePath(); }); },
  () => { shape('#9ac48a', () => { g.moveTo(-46, 2); g.bezierCurveTo(-58, -26, -34, -42, -20, -32); g.bezierCurveTo(-10, -54, 20, -50, 24, -32); g.bezierCurveTo(44, -40, 56, -16, 44, 2); g.closePath(); }); for (const [x, y] of [[-24, -16], [4, -30], [26, -14]]) { g.fillStyle = '#fff3df'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#ee9a84'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } },
  () => { for (const x of [-42, 42]) { line(11, INK, [x, 0], [x, -34]); line(5, '#6d7a86', [x, 0], [x, -34]); } for (const y of [-64, -40]) shape('#d3a077', () => g.roundRect(-58, y, 116, 13, 5), 3); },
];
// 公园：树、灯、长椅从右边冒出来，走到左边再缩回去，所以窗口边上不会切出半棵树
function drawPark(v) {
  if (v < .01) return; const X0 = 30 - OFF, X1 = 780 - OFF, P = 1300, y = DOG_Y - 12, far = trip * .75;
  g.save(); g.translate(W / 2 - OFF, 0); g.scale(v, 1); g.translate(OFF - W / 2, 0); shape('#b9d59f', () => g.roundRect(X0 - 8, y, X1 - X0 + 16, 30, 15)); g.restore();
  for (const [at, kind] of TREES) { const x = X0 - 60 + (((at - far) % P) + P) % P, half = (X1 - X0) / 2 * v, e = ease((half - 8 - Math.abs(x - (X0 + X1) / 2)) / 80) * v; if (e > .02) placed(x, y + 4, 0, e, SCENERY[kind]); }
  g.save(); g.translate(W / 2 - OFF, 0); g.scale(v, 1); g.translate(OFF - W / 2, 0); g.beginPath(); g.roundRect(X0 - 6, y + 2, X1 - X0 + 12, 26, 13); g.clip(); for (let i = 0; i < 14; i++) { const x = X0 + (((i * 61 - trip) % 854) + 854) % 854 - 40, q = i % 3; strokes(2.4, '#8fb574', [[[x, y + 9 + q * 6], [x + 7, y + 6 + q * 6], [x + 15, y + 9 + q * 6]]]); } g.restore();
}
function step(t, dt) {
  now = t;
  const s = dt / 1000, to = (v, goal, rate) => v + (goal - v) * (1 - Math.exp(-rate * s)), m = calm.matches ? 0 : 1;
  if (act) act.el += dt * (act.quit ? 2.4 : 1);
  if (resting()) { const [end, back] = act.id === 'sleep' ? [ACTIONS.sleep.ms - ACTIONS.sleep.out, 900 * 2 * Math.PI] : [7000, 4200]; if (act.el > end) act.el -= back; }   // 往回接一个完整的周期，看不出接缝
  if (act && act.el >= ACTIONS[act.id].ms) {
    const { quit, next } = act; act = null;
    if (next) start(next.id, next.manual, next.rest); else { if (!quit) nextIdle = t + IDLE_GAP; }
  }
  if (t - lastInput > REST_AFTER) { if (!act || !act.manual && !act.rest && !act.quit) setAct(Math.random() < .5 ? 'sleep' : 'phone', false, true); }
  else if (!act && t > nextIdle) { const pool = Object.keys(ACTIONS).filter(a => a !== 'sleep' && a !== 'walk' && a !== lastPick && can(a)); setAct(pool[Math.floor(Math.random() * pool.length)], false); }
  const D = act ? ACTIONS[act.id].ms : 0, el = act ? act.el : 0, p = act ? ACTIONS[act.id].pose(el, D, mouthAt()) : {};
  speed = Math.max(0, speed - s * .55); joy = Math.max(0, joy - s * .6);
  // 键程：落键 98 毫秒，回弹 140 毫秒，轻点一下也会完整碰到键帽
  const many = motions.size > 1, depthOf = v => Math.max(0, (v - .75) / .25);
  for (const [k, o] of motions) {
    if (act && !act.quit) { o.tap = false; o.lifting = false; }
    if (o.lifting) { o.progress = Math.max(.46, o.progress - s / .065); o.lifting = o.progress > .46; }
    else if (o.tap || k.held && (!act || act.quit)) { o.progress = Math.min(1, o.progress + (k.held ? 1 : 1 + 4 * o.progress) * s / (many ? .085 : .098)); if (o.progress === 1) o.tap = false; }
    else o.progress = Math.max(0, o.progress - s / (many ? .098 : .14));
    k.depth = depthOf(o.progress); if (!o.progress && !o.tap && !k.held) motions.delete(k);
  }

  // 做动作的手。u 是手离开垂手位置的程度，没放下之前不开始打字
  for (const side of ['L', 'R']) {
    const h = hands[side], q = p[side], v = q ? p.u ?? 1 : 0, S = SEAT[side];
    if (h.u < .02) { h.wide = p.arms || 0; h.back = !!p.back; h.hold = p.hold || 0; }
    h.x = to(h.x || S.x, q ? mix(S.x, q.x, v) : S.x, 24); h.y = to(h.y || S.y, q ? mix(S.y, q.y, v) : S.y, 24);
    h.u = clamp((Math.hypot(h.x - S.x, h.y - S.y) - 1) / 30);
  }
  out = to(out, p.out || 0, 20); if (!p.out && out < .004) out = 0; pace = p.pace || 0; stride += s * 6.4 * pace; trip += s * (pet.poses.walk?.rig ? GAIT.V : 128) * pace; trot += s * 6.28318 / GAIT.T * pace;
  { const v = act?.id === 'walk' ? WALK.pat(act.el) : 0, q = outward({ x: mix(hands.R.x, hands.L.x, v), y: mix(hands.R.y, hands.L.y, v) }); fist.x = q.x; fist.y = q.y; if (given.walker && mode === 'both') { const a = walkerAt(), w = given.walker, hand = w.hand?.[['g', 's', 'b', 's'][stepAt()]] || w.fist, z = i => mix(hand[i], w.back[i], v); fist.x = a.x + (z(0) - w.eye[0]) * a.z; fist.y = a.y + (z(1) - w.eye[1]) * a.z; } }
  fold = to(fold, p.fold || 0, 20); nap = to(nap, p.nap || 0, 22);
  // 打字和鼠标：以下的节奏、悬停位置和换手规则与一二相同
  const useMouse = mouse.until > t && !act; let leftKey = null, rightKey = null, activeKey = null;
  for (const [k, o] of motions) {
    if (useMouse || !(k.u + k.w / 2 < [7, 7.5, 7.75, 8.25, 7][k.v] || k.code === 'Space')) rightKey = o;
    else if (k.held || o.tap || o.progress > .3 || paws.L.target === k) leftKey = o;
    if (k.held || o.tap) activeKey = k;
  }
  const typing = !act && (!!activeKey || !useMouse && t - lastKey < 320);
  ready = to(ready, typing ? 1 : 0, typing ? 14 : 7); if (ready < .008) ready = 0;
  mouse.swing = leftKey || act ? 0 : clamp(mouse.swing + (useMouse ? 1 : -1) * s / (!useMouse && rightKey ? .098 : .215));
  const brace0 = paws.L.pose ? (paws.L.pose.mouseGrip || 0) * paws.L.pose.swing : 0;
  const target = (side, o) => {
    const brace = side === 'R' ? brace0 : 0, hover = Math.max(.78 * ready, .7 * brace), home = { x: mix(side === 'L' ? 78 : 162, 125, brace), y: 179 + 4.5 * ready };
    if (!o) return hover > .01 ? { id: 'hover', pose: { aim: home, swing: hover, pressDepth: 0 } } : null;
    const k = o.key, depth = depthOf(o.progress), q = at(k.u + k.w * (k.code === 'Space' ? .31 : .5), k.v + .28), swing = Math.min(1, o.progress / .75), travel = k.held || o.tap ? hover : ready;
    let aim = { x: toBearX(q.x), y: toBearY(q.y + 3 * depth) };
    if (swing < travel) { const back = ease(1 - swing / travel); aim = { x: mix(aim.x, home.x, back), y: mix(aim.y, home.y, back) }; }
    return { id: k, pose: { aim, swing: Math.max(swing, hover), pressDepth: depth } };
  };
  updateHand(paws.L, !leftKey && mouse.swing ? { id: 'mouse', pose: { aim: { x: toBearX(mouse.x), y: toBearY(mouse.y - 6) }, swing: mouse.swing, pressDepth: mouse.down * .25, mouseGrip: 1 } } : target('L', leftKey), s);
  updateHand(paws.R, target('R', rightKey), s);
  mouse.x = to(mouse.x, mouse.tx, 26); mouse.y = to(mouse.y, mouse.ty, 26); mouse.down = to(mouse.down, mouse.hold ? 1 : 0, 25);
  // 头：打字时整个低下去，每敲一下再点一下，并朝正在敲的键偏一点
  if (activeKey || !typing) look = to(look, activeKey ? clamp((activeKey.mid.x - CX) / 130, -1, 1) : useMouse ? -1 : 0, 12);
  hit = m * Math.max(0, ...[...motions].map(([k]) => k.depth));
  // 眼睛：大多时候看着键盘，隔几秒抬头看一眼前面
  const watch = typing ? ((t - typingSince) % 4400 < 3300 ? 1 : 0) : useMouse ? .8 : p.gaze || 0;
  const breathe = Math.sin(t / 800) * m;
  const free = 1 - Math.max(hands.L.u, hands.R.u, clamp(fold * 3), clamp(nap * 12)), swing = q => q ? ease(q.swing) * free : 0, reachL = swing(paws.L.pose), reachR = swing(paws.R.pose);
  const grip = reachL * (paws.L.pose?.mouseGrip || 0), lean = (grip + .35 * grip * (1 - grip)) * (1 - .38 * reachR);   // 够鼠标时整个身子靠过去
  const goal = { dx: (p.dx || 0) + look * (1 - grip) * 6, dy: (p.dy || 0) + ready * 5 + watch * ready * 5 - breathe * 1.2, tilt: (p.tilt || 0) + look * (1 - grip) * .045 + joy * .06 * Math.sin(t / 90) * m, squash: (p.squash || 0) + breathe * .004, size: p.size || 1, open: p.open || (joy > .05 ? .4 : 0), wide: p.wide ?? 1, shift: p.shift || 0, puff: p.puff || 0,
    gaze: watch, look, fx: look * 11, fy: watch * 9 };
  for (const a in goal) head[a] = to(head[a], goal[a], a === 'shift' || a === 'open' ? 26 : a === 'gaze' || a === 'fy' ? 12 : 18);
  body.dy = to(body.dy, (p.body || 0) - breathe, 14); body.dx = to(body.dx, (p.dx || 0) * .5, 18);
  const push = (33 + (78 - mouse.x) * .42) * lean, drop = 4.5 * Math.max(lean, grip * reachR);
  body.m = new DOMMatrix().translate(body.dx / rig.s - push, body.dy / rig.s + drop + 4.5 * ready * (1 - grip) - (rig.raise || 0)).translate(120, 172).rotate(-5.5 * lean).translate(-120, -172);
  body.a = -.096 * lean; body.x = body.dx - push * rig.s; body.y = body.dy + (drop + 4.5 * ready * (1 - grip)) * rig.s;
  body.lift = 1.6 * ease(Math.min(reachL - grip, reachR) / .86);
  const inv = body.m.inverse();
  body.L = posePaw(paws.L.pose, reachL, false, body.lift, inv); body.R = posePaw(paws.R.pose, reachR, true, body.lift, inv);
  for (const h of [hands.L, hands.R]) { const q = inv.transformPoint({ x: toBearX(h.x), y: toBearY(h.y) }); h.bx = q.x; h.by = q.y; }
  const blink = (t + 700) % 3900 < 140;
  head.eyes = joy > .05 ? 'happy' : p.eyes && p.eyes !== 'open' ? p.eyes : blink ? 'closed' : 'open';
  const glad = joy > .05 || head.eyes === 'happy'; tailAmp = to(tailAmp, glad ? .24 : .1, 6); tailPhase += s * (glad ? 16 : act && act.id === 'sleep' ? 1 : 4 + speed * 8) * m;

  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H); g.translate(OFF, TOP); g.lineJoin = 'round';
  // 从后到前：椅子、尾巴、身体和肩膀、领巾、键盘鼠标、头、道具、爪子。伸懒腰和趴下时，爪子在头后面。
  const reachers = layer => {
    g.save(); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB - 1.5 + (out > .15 ? 200 : 0)); g.clip();
    drawReach(hands.L, -1, layer); drawReach(hands.R, 1, layer); g.restore();
  };
  const skull = { ...head, dx: head.dx + body.x - body.dx, dy: head.dy + drop * rig.s + hit * 5, tilt: head.tilt + body.a, squash: head.squash + hit * .008 };
  const desk = given.walker && !rig.fur ? 1 - seg(out, .3, .68) : 1 - seg(out, .12, .6), packed = f => { if (desk > .01) fade(desk, () => { g.save(); if (out) { g.translate(CX, 394); g.scale(mix(.8, 1, desk), mix(.8, 1, desk)); g.translate(-CX, -394); } f(); g.restore(); }); };
  if (out > .004) {
    drawPark(seg(out, .3, 1)); packed(() => drawChair(body.x * .58));
    const sit = () => { drawTail(); drawBody(); };
    if (rig.fur) { if (out < .5) { g.save(); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB + 50); g.clip(); g.translate(0, 340 * seg(out, 0, .45)); sit(); drawScarf(); drawHead(skull); g.restore(); } }
    else if (given.walker) { if (out < .5) { const a = walkerAt(), z = a.z / a.zs; fade(1 - seg(out, .3, .48), () => { g.save(); g.translate(a.x, a.y); g.scale(z, z); g.translate(-a.sx, -a.sy); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB + 50); g.clip(); sit(); drawScarf(); drawHead(skull); g.restore(); }); } }
    else asWalker(() => { drawLegs(); sit(); inBear(() => { g.fillStyle = rig.trim; g.beginPath(); g.roundRect(76.5, 198.5, 87, 12.5, 4.5); g.fill(); g.lineWidth *= .8; g.stroke(); }); reachers('back'); drawShirt(); });
  } else if (nap > .004) drawNap(skull, breathe);
  else { drawChair(body.x * .58); drawTail(); drawBody(); reachers('back'); if (Math.max(hands.L.wide * hands.L.u, hands.R.wide * hands.R.u) > .02) rig.fur ? drawChest() : drawShirt(); drawScarf(); }
  if (given.walker && !rig.fur && out > .004 && out < .68) drawWalker(t);   // 刚站起来时还在桌子后面
  if (out > .004) { packed(() => { drawKeyboard(); drawMouse(); }); if (!rig.fur && !given.walker) asWalker(() => { drawArms(true); drawHead(skull); reachers('front'); }); }
  else { drawKeyboard(); drawMouse(); drawArms(true); drawFold(fold); }
  if (nap <= .004 && out <= .004) drawHead(skull);
  if (p.goods) { g.save(); g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB - 1.5); g.clip(); p.goods(); g.restore(); }   // 道具从键盘后面拿上来
  if (out <= .004) reachers('front');
  const top = rig.neckY + head.dy - rig.pivot[1] * rig.k;
  if (t > bitAt) {
    if (out > .3) bitAt = t + 200;
    else if (joy > .05) { add('heart', CX - 110 + Math.random() * 220, top + 16); bitAt = t + 260; }
    else if (p.sweat || (speed > .85 && t - busySince > 3000)) { const x = Math.random() < .5 ? -1 : 1; add('sweat', CX + x * 122, top + 40); bits.at(-1).p = x < 0 ? Math.PI : 0; bitAt = t + 330; }
  }
  drawPet(t, dt); if (given.walker && !rig.fur && out >= .68) drawWalker(t);
  if (out > .9 && !rig.fur && !given.walker && act?.id === 'walk' && WALK.pat(act.el) > .15) asWalker(() => drawReach({ ...hands.R, hold: .3 }, 1, 'front'));   // 摸头的手在宠物前面
  if (act && ACTIONS[act.id].over) { g.save(); if (act.el < 1000) { g.beginPath(); g.rect(-60, -100, W + 120, 100 + KB - 1.5); g.clip(); } ACTIONS[act.id].over(act.el, ACTIONS[act.id].ms); g.restore(); }   // 手刚抬起来时，手里的东西还在键盘后面
  drawBits(dt);
}
let prev = 0, running = false;
function frame(t) { const dt = Math.min(50, t - prev || 16); prev = t; step(t, dt); if (document.hidden) running = false; else requestAnimationFrame(frame); }
const run = () => { if (!running && art && !still) { running = true; prev = performance.now(); requestAnimationFrame(frame); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
function size() { const r = cv.clientWidth, d = Math.min(2.5, devicePixelRatio || 1); cv.width = Math.round(r * d); cv.height = Math.round(r * d * H / W); }
cv.style.aspectRatio = W + '/' + H; size(); new ResizeObserver(size).observe(cv);

/* ---------- 输入 ---------- */
// 网页里听页面自己的键鼠；桌面版由外壳（window.petHost）把全局键鼠传进来。两边走同样的几个函数。
const release = () => { for (const k of keys.values()) k.held = false; mouse.hold = false; };
const keyUp = code => { const k = keys.get(same[code] || code) || keys.get('Space'); k.held = false; if (/^Meta/.test(code)) release(); };
function moveMouse(dx, dy) {
  mouse.tx = clamp(mouse.tx + dx * .16, 66, 90); mouse.ty = clamp(mouse.ty + dy * .12, 336, 354);
  if (now - lastKey < 120) return;
  mouse.until = now + 500; wake();
}
const clickMouse = () => { mouse.hold = true; mouse.until = now + 500; wake(); };
function tap(clientX, clientY) {   // 点到宠物或自己是摸一下，点到键帽是按键
  const r = cv.getBoundingClientRect(), x = (clientX - r.left) / r.width * W - OFF, y = (clientY - r.top) / r.height * H - TOP;
  if (mode === 'both' && Math.abs(x - pet.x) < 110 && y > DOG_Y - 225 && y < DOG_Y + 8) { petPet(); return true; }
  if (out > .1) return false;
  if (Math.abs(x - CX) < 120 && y > rig.neckY + head.dy - 207 && y < Math.min(KB, rig.neckY + head.dy)) { wake(); joy = 1; return true; }
  for (const k of keys.values()) { const a = at(k.u, k.v), b = at(k.u + k.w, k.v + 1); if (x >= a.x && x < b.x && y >= a.y - 4 && y < b.y - 4) { press(k.code, false); return true; } }
  return false;
}
const host = window.petHost;
if (host) {
  document.documentElement.classList.add('desktop');
  host.on('key', (code, down, meta) => down ? press(code, !meta) : keyUp(code));
  host.on('move', moveMouse);
  host.on('button', down => { if (down) clickMouse(); else mouse.hold = false; });
  host.on('release', release);
  host.on('mode', m => setMode(m));
  host.on('play', (key, id) => (key === 'pet' ? setPet : setAct)(id, true));
  // 透明的地方让鼠标穿过去，所以外壳会来问指针下面有没有画面
  host.on('probe', (x, y) => { const r = cv.getBoundingClientRect(), q = cv.width / r.width; host.hit(cv.getContext('2d').getImageData(Math.round((x - r.left) * q), Math.round((y - r.top) * q), 1, 1).data[3] > 25); });
  let from = null;
  cv.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.screenX, y: e.screenY, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!from) return; if (!from.moved && Math.hypot(e.screenX - from.x, e.screenY - from.y) > 4) { from.moved = true; host.drag(true); } });
  const drop = e => { if (!from) return; if (from.moved) host.drag(false); else if (e.type === 'pointerup') tap(e.clientX, e.clientY); from = null; };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
} else {
  const typing = e => !page && e.target.closest?.('input,textarea,select,button,a,dialog');   // 在网站上填表时，桌宠不抢按键
  addEventListener('keydown', e => {
    if (e.code === 'Tab' || e.repeat || typing(e)) return;
    if ((page || document.activeElement === cv) && !e.metaKey && !e.ctrlKey && !e.altKey && /^(Space|Arrow|Backspace|Quote|Slash)/.test(e.code)) e.preventDefault();
    press(e.code, !e.metaKey);   // macOS 按住 Command 时可能收不到其他键的松开事件
  });
  addEventListener('keyup', e => keyUp(e.code));
  addEventListener('blur', release);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) >= 2) moveMouse(e.movementX, e.movementY); });
  cv.addEventListener('pointerdown', e => { if (!e.button && !tap(e.clientX, e.clientY)) clickMouse(); });
  addEventListener('pointerup', () => { mouse.hold = false; });
}
/* ---------- 右键菜单：动作，再到具体动作 ---------- */
let GROUPS = [];
const item = (text, box) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.append(Object.assign(document.createElement('span'), { textContent: text })); box.append(b); return b; };
let more = null;
function buildMenu() {
  menu.replaceChildren(); const own = {}, us = {}; for (const id in ACTIONS) if (can(id)) { const a = ACTIONS[id]; if (a.us && mode === 'both') us[id] = { ...a, name: a.names?.[pet.kind] || a.name }; else own[id] = mode === 'pet' && a.solo ? { ...a, name: a.solo } : a; }
  GROUPS = [['me', me + '的动作', own, id => setAct(id, true)]]; if (mode === 'both' && pet.name) GROUPS.unshift(['us', '一起玩', us, id => setAct(id, true)]);
  if (mode === 'both' && pet.name) GROUPS.push(['pet', pet.name + '的动作', pet.list, id => setPet(id, true)]);
  for (const [key, title, list, play] of GROUPS) {
    const b = item(title, menu), arrow = document.createElement('span'); arrow.textContent = '▸'; arrow.setAttribute('aria-hidden', 'true'); b.append(arrow);
    b.dataset.group = key; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
    b.onpointerenter = b.onclick = () => openActs(b, title, list, play);
  }
}
const closeActs = () => { acts.hidden = true; if (more) more.setAttribute('aria-expanded', 'false'); more = null; };
function closeMenu() { if (menu.hidden) return; closeActs(); menu.hidden = true; cv.focus({ preventScroll: true }); }
function openMenu(x, y) {
  closeActs(); menu.hidden = false; const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px'; menu.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
}
function openActs(top, title, list, play) {   // 右边放不下就往左边展开
  if (more === top) return;
  closeActs(); more = top; acts.replaceChildren(); acts.setAttribute('aria-label', title);
  for (const id in list) { const b = item(list[id].name, acts); b.dataset.act = id; b.onclick = () => { closeMenu(); play(id); }; }
  acts.hidden = false; more.setAttribute('aria-expanded', 'true');
  const m = menu.getBoundingClientRect(), row = top.getBoundingClientRect(), r = acts.getBoundingClientRect(), right = m.right + 2;
  acts.style.left = Math.max(4, right + r.width + 4 <= innerWidth ? right : m.left - r.width - 2) + 'px';
  acts.style.top = Math.max(4, Math.min(row.top - 5, innerHeight - r.height - 4)) + 'px';
}
(page ? document : cv).addEventListener('contextmenu', e => {
  e.preventDefault(); if (e.target.closest('.menu')) return;
  if (host) { host.menu(GROUPS.map(([key, title, list]) => [key, title, Object.entries(list).map(([id, a]) => [id, a.name])]), given.petHead && given.person ? mode : ''); return; }   // 桌面版用系统菜单，不受小窗口大小限制
  const r = cv.getBoundingClientRect(), key = !e.clientX && !e.clientY;
  openMenu(key ? r.left + r.width / 2 : e.clientX, key ? r.top + r.height / 2 : e.clientY); if (key) menu.firstChild.focus();
});
addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) closeMenu(); }, true);
addEventListener('blur', closeMenu); addEventListener('resize', closeMenu);
addEventListener('keydown', e => {   // 菜单开着时，按键归菜单
  if (menu.hidden) return;
  const inActs = !acts.hidden && acts.contains(document.activeElement), items = [...(inActs ? acts : menu).children], i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') closeMenu();
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') items[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + items.length) % items.length].focus();
  else if (e.key === 'ArrowRight' && !inActs || (e.key === 'Enter' || e.key === ' ') && menu.contains(document.activeElement)) { if (i < 0) items[0].focus(); document.activeElement.click(); acts.firstChild.focus(); }
  else if (e.key === 'ArrowLeft' && inActs) { const top = more; closeActs(); top.focus(); }
  else if (!(e.key === 'Enter' || e.key === ' ')) { closeMenu(); return; }
  else return e.stopImmediatePropagation();
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

// 切换谁上班。没有宠物头像的旧文件只能是 both；单独版里没有人，只能是 pet
function setMode(m) {
  mode = given.petHead && (m === 'pet' || !given.person) ? 'pet' : 'both'; OFF = mode === 'pet' ? W / 2 - CX : 0; act = null; fold = nap = out = pace = 0; pet.x = DOG_X; for (const h of [hands.L, hands.R]) h.u = h.x = h.y = 0;
  me = mode === 'pet' ? given.pet || '宠物' : given.owner || '我'; loadPerson(mode === 'pet' ? given.petHead : given.person, given, mode === 'pet'); buildMenu(); closeMenu(); wake();
}

// character = { owner, pet, kind, clothes, person, poses }，图片已经是画布或图片对象
return {
  cv, step, ACTIONS, pet, hands,
  load(c, m) { given = c; loadPet(c); badge = c.badge || null; now = performance.now(); setMode(m || c.mode || 'both'); run(); },
  press, lift: keyUp, setMode, get mode() { return mode; }, get now() { return act && act.id; },
  play: id => setAct(id, true), playPet: id => setPet(id, true), petPet,
  reset: () => { act = null; out = 0; pet.x = DOG_X; wake(); pet.act = null; pet.then = null; pet.next = 1e12; },
};
}
