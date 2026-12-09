import * as THREE from "three";
import { createPenguinWalk, type PenguinLimbs } from "@/game/player/models/penguinWalk";

function plumage(coatColour: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable");
  ctx.fillStyle = `#${coatColour.toString(16).padStart(6, "0")}`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height);
  ctx.scale(canvas.width * 0.88, -canvas.height);

  ctx.fillStyle = "#fff7e8";
  ctx.beginPath();
  ctx.moveTo(0, 0.835);
  ctx.bezierCurveTo(0.047, 0.895, 0.101, 0.888, 0.122, 0.812);
  ctx.bezierCurveTo(0.142, 0.746, 0.101, 0.683, 0.101, 0.633);
  ctx.bezierCurveTo(0.101, 0.557, 0.124, 0.457, 0.119, 0.365);
  ctx.bezierCurveTo(0.115, 0.263, 0.078, 0.224, 0, 0.224);
  ctx.bezierCurveTo(-0.078, 0.224, -0.115, 0.263, -0.119, 0.365);
  ctx.bezierCurveTo(-0.124, 0.457, -0.101, 0.557, -0.101, 0.633);
  ctx.bezierCurveTo(-0.101, 0.683, -0.142, 0.746, -0.122, 0.812);
  ctx.bezierCurveTo(-0.101, 0.888, -0.047, 0.895, 0, 0.835);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function bodyGeometry() {
  // Main shape (base body)
  const profile = new THREE.Path();
  profile.moveTo(0, 0.052);
  profile.bezierCurveTo(0.265, 0.052, 0.398, 0.138, 0.398, 0.313);
  profile.bezierCurveTo(0.398, 0.463, 0.345, 0.634, 0.319, 0.765);
  profile.bezierCurveTo(0.292, 0.903, 0.198, 1, 0, 1);
  const geometry = new THREE.LatheGeometry(profile.getPoints(12), 48, Math.PI);
  geometry.scale(1, 1, 0.88);

  // Place the marking by height
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i));
  return geometry;
}

function roundedOutline(outline: THREE.Shape, centre: THREE.Vector2, halfDepth: number) {
  const edge = outline.getPoints(10).slice(0, -1);
  if (THREE.ShapeUtils.isClockWise(edge)) edge.reverse();
  const positions = [centre.x, centre.y, halfDepth];
  const indices: number[] = [];
  const rings = 12;
  for (let ring = 1; ring < rings; ring++) {
    const angle = Math.PI * ring / rings;
    const scale = Math.sin(angle);
    const z = halfDepth * Math.cos(angle);
    for (const point of edge) {
      positions.push(centre.x + (point.x - centre.x) * scale, centre.y + (point.y - centre.y) * scale, z);
    }
  }
  const pole = positions.length / 3;
  positions.push(centre.x, centre.y, -halfDepth);
  const lastRing = pole - edge.length;
  for (let i = 0; i < edge.length; i++) {
    const next = (i + 1) % edge.length;
    indices.push(0, 1 + i, 1 + next);
    for (let row = 1; row < lastRing; row += edge.length) {
      const below = row + edge.length;
      indices.push(row + i, below + i, below + next, row + i, below + next, row + next);
    }
    indices.push(lastRing + i, pole, lastRing + next);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function wingGeometry() {
  const outline = new THREE.Shape();
  outline.moveTo(-0.092, -0.065);
  outline.bezierCurveTo(-0.087, 0.046, 0.047, 0.058, 0.079, -0.057);
  outline.bezierCurveTo(0.11, -0.168, 0.155, -0.33, 0.155, -0.425);
  outline.absarc(0.082, -0.425, 0.073, 0, Math.PI, true);
  outline.bezierCurveTo(0.009, -0.364, -0.121, -0.171, -0.092, -0.065);
  const geometry = roundedOutline(outline, new THREE.Vector2(0.006, -0.19), 0.057);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

function footGeometry() {
  const outline = new THREE.Shape();
  outline.moveTo(0, -0.165);
  outline.bezierCurveTo(0.075, -0.165, 0.07, -0.035, 0.088, 0.035);
  outline.bezierCurveTo(0.117, 0.139, 0.094, 0.173, 0.045, 0.134);
  outline.bezierCurveTo(0.032, 0.207, -0.032, 0.207, -0.045, 0.134);
  outline.bezierCurveTo(-0.094, 0.173, -0.117, 0.139, -0.088, 0.035);
  outline.bezierCurveTo(-0.07, -0.035, -0.075, -0.165, 0, -0.165);
  const geometry = roundedOutline(outline, new THREE.Vector2(0, -0.018), 0.054);
  geometry.rotateX(Math.PI / 2);
  const sole = geometry.attributes.position;
  for (let i = 0; i < sole.count; i++) sole.setY(i, Math.max(0, sole.getY(i) + 0.035));
  geometry.computeVertexNormals();
  return geometry;
}

function beakGeometry() {
  const profile = new THREE.Path();
  profile.moveTo(0, 0);
  profile.quadraticCurveTo(0.086, -0.008, 0.082, 0.029);
  profile.bezierCurveTo(0.077, 0.086, 0.026, 0.161, 0, 0.18);
  const geometry = new THREE.LatheGeometry(profile.getPoints(8), 24);
  geometry.rotateX(Math.PI / 2);
  geometry.scale(1, 0.62, 1);
  return geometry;
}

export function buildPenguin(coatColour: number) {
  const model = new THREE.Group();
  model.name = "penguin";
  model.scale.setScalar(0.78);
  const torso = new THREE.Group();
  torso.name = "torso";
  model.add(torso);

  const coat = new THREE.MeshStandardMaterial({ color: coatColour, roughness: 0.82 });
  const body = new THREE.Mesh(bodyGeometry(), new THREE.MeshStandardMaterial({
    map: plumage(coatColour), roughness: coat.roughness,
  }));
  body.name = "body";
  const gold = new THREE.MeshStandardMaterial({ color: 0xeda137, roughness: 0.64 });
  const beak = new THREE.Mesh(beakGeometry(), gold);
  beak.name = "beak";
  beak.position.set(0, 0.735, 0.263);
  beak.rotation.x = 0.19;
  torso.add(body, beak);

  const wing = wingGeometry();
  const foot = footGeometry();
  const sphere = new THREE.SphereGeometry(1, 20, 12);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x17151a, roughness: 0.28 });
  const glintMaterial = new THREE.MeshBasicMaterial({ color: 0xfff7e8 });
  const limbs: PenguinLimbs[] = [];
  for (const side of [-1, 1]) {
    const flipper = new THREE.Mesh(wing, coat);
    flipper.name = "wing";
    flipper.position.set(side * 0.312, 0.658, -0.005);
    flipper.rotation.set(0, -side * 0.18, side * 0.34, "YXZ");

    const paddle = new THREE.Mesh(foot, gold);
    paddle.name = "foot";
    paddle.position.set(side * 0.15, 0, 0.195);
    paddle.rotation.y = side * 0.19;
    const ankle = new THREE.Mesh(sphere, gold);
    ankle.name = "ankle";

    const eye = new THREE.Mesh(sphere, eyeMaterial);
    eye.name = "eye";
    eye.position.set(side * 0.13, 0.785, 0.248);
    eye.rotation.set(-0.24, side * 0.43, 0, "YXZ");
    eye.scale.set(0.038, 0.042, 0.025);
    const glint = new THREE.Mesh(sphere, glintMaterial);
    glint.position.set(-0.27, 0.37, 0.86);
    glint.scale.set(0.21, 0.19, 0.16);
    eye.add(glint);
    torso.add(flipper, eye);
    model.add(paddle, ankle);
    limbs.push({ side, foot: paddle, wing: flipper, ankle });
  }

  model.traverse((part) => {
    if (part instanceof THREE.Mesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });
  return Object.assign(model, { updateWalk: createPenguinWalk(torso, limbs, model.scale.x) });
}
