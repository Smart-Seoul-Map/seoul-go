import { assetUrl } from "@shared/lib/asset/assetUrl";

export const HAECHI_CHARACTER_NAME = "해치";

export const HAECHI_CHARACTER_MODEL_MANIFEST = {
  mesh: assetUrl("models/haechi_v1.glb"),
  animations: {
    idlePrimary: assetUrl("models/haechi_idle_01_v1.glb"),
    idleSecondary: assetUrl("models/haechi_idle_02_v1.glb"),
    walk: assetUrl("models/haechi_walk_v1.glb"),
  },
} as const;

export const HAECHI_CHARACTER_ANIMATION_TIME_SCALE = {
  idlePrimary: 1,
  idleSecondary: 1,
  walk: 1.5,
} as const satisfies Record<HaechiCharacterModelKey, number>;

export type HaechiCharacterModelKey = keyof typeof HAECHI_CHARACTER_MODEL_MANIFEST.animations;
