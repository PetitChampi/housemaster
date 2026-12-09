import type { Object3D } from "three";
import type { User } from "@/store/authStore";
import { buildPenguin } from "@/game/player/models/penguin";

export interface CharacterModel extends Object3D {
  // Distance actually travelled on the floor during this simulation step, in metres.
  updateWalk?(distance: number, dt: number): void;
}

type ModelBuilder = () => CharacterModel;

const reginald: ModelBuilder = () => buildPenguin(0x25272c);
const defaultMember: ModelBuilder = () => buildPenguin(0x657c96);
const memberModels = new Map<string, ModelBuilder>([
  ["Esther", () => buildPenguin(0x80253e)],
  ["Michael", () => buildPenguin(0x233b65)],
]);

// Look up the current model from the signed-in identity, including saved sessions.
export function modelBuilderFor(user: Pick<User, "name" | "role">): ModelBuilder {
  if (user.role === "GUEST") return reginald;
  return memberModels.get(user.name) ?? defaultMember;
}
