import { Group } from "three";
import { describe, expect, it, vi } from "vitest";
import { modelBuilderFor } from "@/game/player/characters";
import { Player } from "@/game/player/Player";

describe("household characters", () => {
  it("selects models from the identity in a saved session, including unassigned residents", () => {
    const guest = modelBuilderFor({ name: "Reginald", role: "GUEST" });
    const esther = modelBuilderFor({ name: "Esther", role: "ADMIN" });
    const michael = modelBuilderFor({ name: "Michael", role: "MEMBER" });
    const unassigned = modelBuilderFor({ name: "New resident", role: "MEMBER" });

    expect(new Set([guest, esther, michael, unassigned]).size).toBe(4);
    expect(modelBuilderFor({ name: "Esther", role: "MEMBER" })).toBe(esther);
    expect(modelBuilderFor({ name: "New resident", role: "ADMIN" })).toBe(unassigned);
  });

  it("moves and turns the player while preserving the model's local pose", () => {
    const model = new Group();
    model.position.y = 0.12;
    model.rotation.y = Math.PI;
    const player = new Player({ x: 1, y: 2 }, model);
    player.update({ x: 1, y: 0 }, 0.1, (_from, to) => to);

    expect(model.parent).toBe(player.object);
    expect(player.object.position.x).toBeGreaterThan(1);
    expect(player.object.rotation.y).toBeGreaterThan(0);
    expect(model.position.y).toBe(0.12);
    expect(model.rotation.y).toBe(Math.PI);
  });

  it("feeds the walk the distance covered when sliding along a wall or stopping against it", () => {
    const updateWalk = vi.fn();
    const player = new Player({ x: 0, y: 0 }, Object.assign(new Group(), { updateWalk }));
    const direction = { x: 1, y: 1 };
    player.update(direction, 0.1, (from, to) => ({ x: from.x, y: to.y }));
    expect(player.worldPosition.y).toBeGreaterThan(0);
    expect(updateWalk).toHaveBeenLastCalledWith(player.worldPosition.y, 0.1);

    player.update(direction, 0.1, (from) => from);
    expect(updateWalk).toHaveBeenLastCalledWith(0, 0.1);
  });
});
