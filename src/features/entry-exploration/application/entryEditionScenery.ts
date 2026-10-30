import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";

import { ENTRY_EDITION_MODELS } from "../config/entryEditionModels";
import type { EntryIntroLayout } from "../config/entryIntroLayout";
import { ENTRY_MESSAGES_KO } from "../config/entryMessages.ko";
import type { EntryEditionPlace } from "../domain/entryEditionPlace";
import type { EntryExplorationScenePoint } from "../domain/entryExplorationSceneMath";
import { createEntryEditionModel } from "./entryEditionModel";
import { loadEntryExplorationGltf } from "./entryExplorationGltfLoader";

// getVisitLabel은 장소 버튼의 접근 이름을 만든다. 편집기는 기본값(한국어)을 쓰고, 인트로는 화면 언어를 넘긴다.
export function createEntryEditionScenery(
  places: readonly EntryEditionPlace[],
  onApproach: (destination: EntryExplorationScenePoint) => void,
  getVisitLabel: (placeName: string) => string = ENTRY_MESSAGES_KO.scene.visitPlace
) {
  const object = new THREE.Group();
  object.name = "entry-edition-places";
  const landmarks = new Map<string, THREE.Group>();
  const editionIndexes = places.map(
    (place, index) => ENTRY_EDITION_MODELS[place.id]?.editionIndex ?? index
  );
  const guideEditionIndex = Math.min(...editionIndexes);
  const disposers: (() => void)[] = [];
  const visitButtons = new Map<HTMLButtonElement, string>();
  let disposed = false;

  for (const place of places) {
    const landmark = new THREE.Group();
    landmark.name = `entry-place-${place.id}`;
    landmark.userData.placeId = place.id;
    object.add(landmark);
    landmarks.set(place.id, landmark);
    const showImage = () => {
      if (disposed) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "EntryEditionLandmark";
      button.dataset.placeId = place.id;
      button.setAttribute("aria-label", getVisitLabel(place.name));
      visitButtons.set(button, place.name);
      button.onclick = () => onApproach(landmark.position);
      const image = document.createElement("img");
      image.className = "EntryEditionLandmark-image";
      image.alt = "";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";
      image.src = place.imageUrl || "/images/seoul-characters/hachi.png";
      image.onerror = () => {
        image.onerror = null;
        image.src = "/images/seoul-characters/hachi.png";
      };
      button.append(image);
      const label = new CSS2DObject(button);
      label.center.set(0.5, 1);
      label.position.y = 0.1;
      landmark.add(label);
      disposers.push(() => {
        image.onerror = null;
        button.onclick = null;
        button.remove();
      });
    };
    const asset = ENTRY_EDITION_MODELS[place.id];
    if (!asset) {
      showImage();
      continue;
    }
    void loadEntryExplorationGltf(asset.url)
      .then((gltf) => {
        if (disposed) return;
        const model = createEntryEditionModel(gltf.scene, asset);
        landmark.add(model.object);
        disposers.push(model.dispose);
      })
      .catch(showImage);
  }

  return {
    object,
    landmarks,
    applyLayout(layout: EntryIntroLayout): EntryExplorationScenePoint | null {
      places.forEach((place, index) => {
        const point = layout.edition[editionIndexes[index]];
        landmarks.get(place.id)?.position.set(point.x, 0.06, point.z);
      });
      return places.length ? layout.edition[guideEditionIndex] : null;
    },
    // 언어가 바뀌면 이미 만든 장소 버튼의 접근 이름만 다시 붙인다(장면은 그대로).
    relabel(): void {
      visitButtons.forEach((placeName, button) => {
        button.setAttribute("aria-label", getVisitLabel(placeName));
      });
    },
    getPointerDestination(raycaster: THREE.Raycaster): EntryExplorationScenePoint | null {
      const hit = raycaster.intersectObject(object, true)[0];
      let target: THREE.Object3D | null = hit?.object ?? null;
      while (target && target.parent !== object) target = target.parent;
      return target ? { x: target.position.x, z: target.position.z } : null;
    },
    dispose(): void {
      disposed = true;
      disposers.forEach((dispose) => dispose());
      landmarks.clear();
      visitButtons.clear();
      object.removeFromParent();
      object.clear();
    },
  };
}
