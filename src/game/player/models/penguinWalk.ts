import { Vector3, type Object3D } from "three";
import { PLAYER } from "@/game/config/constants";

export interface PenguinLimbs {
  side: number;
  foot: Object3D;
  wing: Object3D;
  ankle: Object3D;
}

// Length of a full-speed left-right stride in world metres.
const MAX_STRIDE = 0.96;
const TURN = Math.PI * 2;

export function createPenguinWalk(torso: Object3D, limbs: PenguinLimbs[], modelScale: number) {
  const joints = limbs.map((limb) => ({
    ...limb, restFootZ: limb.foot.position.z, restWingRoll: limb.wing.rotation.z,
  }));
  const footTravel = MAX_STRIDE / (2 * modelScale);
  const hip = new Vector3();
  const heel = new Vector3();
  const up = new Vector3(0, 1, 0);
  let phase = 0.25;
  let weight = 0;

  function pose() {
    // Transfer the body over the supporting foot while the other one passes it.
    const balance = Math.sin(TURN * phase);
    torso.position.x = 0.03 * balance * weight;
    torso.position.y = (0.031 * balance * balance - 0.015) * weight;
    torso.rotation.z = -0.085 * balance * weight;
    torso.rotation.x = 0.035 * weight;

    for (const { side, foot, wing, ankle, restFootZ, restWingRoll } of joints) {
      const cycle = (phase + (side < 0 ? 0.5 : 0)) % 1;
      const swinging = cycle >= 0.5;
      const t = (cycle * 2) % 1;
      const lift = swinging ? Math.sin(Math.PI * t) ** 2 : 0;
      // During stance the foot moves back at ground speed.
      // The swing curve meets that same speed at lift-off and touchdown, with zero vertical velocity.
      const reach = swinging ? t - 0.5 - Math.sin(TURN * t) / Math.PI : 0.5 - t;
      foot.position.z = restFootZ + (reach * footTravel - 0.15) * weight;
      foot.position.y = 0.125 * lift * weight;
      foot.rotation.x = 0.46 * Math.cos(Math.PI * t) * lift * weight;
      wing.rotation.x = 0.23 * Math.cos(TURN * cycle) * weight;
      wing.rotation.z = restWingRoll + side * 0.055 * weight;

      // Keep a short ankle between the heel and the socket inside the rocking belly.
      heel.set(0, 0.055, -0.065).applyQuaternion(foot.quaternion).add(foot.position);
      hip.set(side * 0.14, 0.18, 0).applyQuaternion(torso.quaternion).add(torso.position);
      ankle.position.copy(heel).lerp(hip, 0.5);
      const axis = hip.sub(heel);
      ankle.scale.set(0.048, axis.length() / 2 + 0.012, 0.048);
      ankle.quaternion.setFromUnitVectors(up, axis.normalize());
    }
  }

  pose();
  return (distance: number, dt: number) => {
    if (dt <= 0 || (distance === 0 && weight === 0)) return;
    const speed = distance / dt;
    const target = Math.sqrt(Math.min(1, speed / PLAYER.maxSpeed));
    weight += (target - weight) * (1 - Math.exp(-14 * dt));
    if (target === 0 && weight < 0.001) weight = 0;
    // Shorten slow strides, with enough length for a gradual first step.
    const stride = MAX_STRIDE * Math.max(0.5, weight);
    phase = (phase + distance / stride) % 1;
    pose();
  };
}
