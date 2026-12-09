import { Group } from "three";
import { expect, it } from "vitest";
import { createPenguinWalk } from "@/game/player/models/penguinWalk";

it("alternates planted feet and eases the penguin back to its standing pose", () => {
  const torso = new Group();
  const scale = 0.78;
  const limbs = [-1, 1].map((side) => {
    const foot = new Group();
    foot.position.z = 0.195;
    const wing = new Group();
    wing.rotation.z = side * 0.34;
    return { side, foot, wing, ankle: new Group() };
  });
  const walk = createPenguinWalk(torso, limbs, scale);
  const dt = 1 / 60;
  const distance = 1.5 * dt;
  for (let i = 0; i < 120; i++) walk(distance, dt);

  const lifted = new Set<number>();
  for (let frame = 0; frame < 60; frame++) {
    const previous = limbs.map(({ foot }) => foot.position.clone());
    walk(distance, dt);
    expect(limbs.some(({ foot }) => foot.position.y === 0)).toBe(true);
    for (const [i, { foot }] of limbs.entries()) {
      if (foot.position.y > 0.04) lifted.add(i);
      if (previous[i].y === 0 && foot.position.y === 0) {
        expect((foot.position.z - previous[i].z) * scale + distance).toBeCloseTo(0, 6);
      }
    }
  }
  expect(lifted.size).toBe(2);

  const tilt = torso.rotation.z;
  walk(0, dt);
  expect(Math.abs(torso.rotation.z)).toBeGreaterThan(0);
  expect(Math.abs(torso.rotation.z)).toBeLessThan(Math.abs(tilt));
  for (let i = 0; i < 60; i++) walk(0, dt);
  expect(torso.position.length()).toBe(0);
  expect(Math.abs(torso.rotation.z)).toBe(0);
  for (const { side, foot, wing } of limbs) {
    expect(foot.position.y).toBe(0);
    expect(foot.position.z).toBe(0.195);
    expect(wing.rotation.z).toBe(side * 0.34);
  }
});
