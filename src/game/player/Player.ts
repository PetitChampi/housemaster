import { Group } from "three";
import { PLAYER } from "@/game/config/constants";
import type { CharacterModel } from "@/game/player/characters";
import {
  approachVelocity,
  clampToUnit,
  turnTowards,
  type Vec2,
} from "@/game/player/movement";

// Position and velocity are tracked on the floor plane (x, z). Each model faces +Z.
export class Player {
  readonly object = new Group();
  private position: Vec2;
  private velocity: Vec2 = { x: 0, y: 0 };
  private facing = 0;

  constructor(spawn: Vec2, private readonly model: CharacterModel) {
    this.position = { ...spawn };
    this.object.add(model);
    this.syncObject();
  }

  // Integrate one fixed step. The direction is camera-relative and already on the floor plane
  // The collide callback slides the move against the walls
  update(direction: Vec2, dt: number, collide: (from: Vec2, to: Vec2, radius: number) => Vec2) {
    const wish = clampToUnit(direction);
    const target = { x: wish.x * PLAYER.maxSpeed, y: wish.y * PLAYER.maxSpeed };
    this.velocity = approachVelocity(
      this.velocity,
      target,
      PLAYER.acceleration,
      PLAYER.friction,
      dt
    );

    const next: Vec2 = {
      x: this.position.x + this.velocity.x * dt,
      y: this.position.y + this.velocity.y * dt,
    };
    const from = this.position;
    this.position = collide(from, next, PLAYER.radius);
    this.model.updateWalk?.(Math.hypot(this.position.x - from.x, this.position.y - from.y), dt);

    // Keep the last heading when the player stops.
    const speedSq = this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y;
    if (speedSq > 0.0001) {
      const goal = Math.atan2(this.velocity.x, this.velocity.y);
      this.facing = turnTowards(this.facing, goal, PLAYER.turnSpeed * dt);
    }

    this.syncObject();
  }

  get worldPosition(): Vec2 {
    return { ...this.position };
  }

  private syncObject() {
    this.object.position.set(this.position.x, 0, this.position.y);
    this.object.rotation.y = this.facing;
  }
}
