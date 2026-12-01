/* eslint-disable */
// assets-src/models 원본 GLB를 압축해 public/models 같은 경로에 쓴다.
//
//   pnpm models:optimize                     원본 전체 처리
//   pnpm models:optimize -- places/foo.glb   assets-src/models 기준 경로 하나만 처리
//
// 처리 순서: 읽기 → 텍스처 webp·해상도 상한 → reorder → quantize(모델별) → meshopt → 비교 검사 → Validator → 쓰기
// 비교 검사·Validator가 실패한 파일은 쓰지 않고 종료 코드 1로 끝난다.
// 압축 결과가 원본보다 크면 원본을 그대로 복사한다.
// 새 모델: 원본을 assets-src/models에 넣고, 텍스처가 있으면 TEXTURE_GROUPS에,
// 노드를 코드에서 움직이거나 정점을 코드에서 변형하면 GEOMETRY_RULES에 추가한 뒤 실행한다.
// public/models에 직접 넣지 않는다. 해치 애니메이션은 generate-haechi-animations.mjs → 이 스크립트 순서.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { NodeIO, PropertyType } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  EXTTextureWebP,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import {
  compressTexture,
  getTextureColorSpace,
  quantize,
  reorder,
} from "@gltf-transform/functions";
import validator from "gltf-validator";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SOURCE_DIR = path.join(PROJECT_ROOT, "assets-src/models");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "public/models");

// 형상 설정. 목록에 없으면 quantized(위치·UV 양자화, 법선 8비트 필터)
// float-position: 위치를 양자화하지 않음(노드 변환 보정이 생기지 않음)
// float-position-normal: 위치·법선 모두 양자화·필터 없음
const GEOMETRY_RULES = [
  { pattern: /^haechi_v1\.glb$/, mode: "float-position", reason: "skin 메시" },
  { pattern: /^slot_v1\.glb$/, mode: "float-position", reason: "entrySlotModel이 노드 회전" },
  {
    pattern: /^markers\//,
    mode: "float-position-normal",
    reason: "explorationPlaceMarkerModels가 정점에 applyMatrix4",
  },
];

// 텍스처 해상도 상한(긴 변). keepFormat이면 webp로 바꾸지 않음(알파 스프라이트)
const TEXTURE_GROUPS = [
  { pattern: /^places\//, maxSize: 1024 },
  { pattern: /^(haechi_v1|slot_v1)\.glb$/, maxSize: 1024 },
  { pattern: /^(bow_v1|arrow_v2)\.glb$/, maxSize: 512 },
  { pattern: /^markers\//, maxSize: 512 },
  { pattern: /^decorations\//, maxSize: 512, keepFormat: true },
];

const COLOR_WEBP_QUALITY = 85;
const QUANTIZE_PATTERNS = {
  quantized: /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
  "float-position": /^(TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
  "float-position-normal": /^(TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
};

// 비교 허용오차
const TRS_TOLERANCE = 1e-6;
const MATRIX_TOLERANCE = 1e-6;
const BOUNDS_TOLERANCE_RATIO = 0.001; // 경계상자 가장 긴 축 범위의 0.1%
const ANIMATION_TOLERANCE = { rotation: 1e-4, translation: 1e-3, scale: 1e-3, weights: 1e-6 };

function printHelp() {
  console.log(
    [
      "사용법: pnpm models:optimize [-- <assets-src/models 기준 경로>]",
      "  경로 없이 실행하면 assets-src/models/**/*.glb 전체를 public/models로 압축한다.",
      "  비교 검사·Validator 실패 파일은 쓰지 않고 종료 코드 1.",
    ].join("\n")
  );
}

function listGlbFiles(rootDir) {
  if (!fs.existsSync(rootDir)) return [];

  return fs
    .readdirSync(rootDir, { recursive: true })
    .map((file) => String(file).split(path.sep).join("/"))
    .filter((file) => file.endsWith(".glb"))
    .sort();
}

function findRule(rules, relativePath) {
  return rules.find((rule) => rule.pattern.test(relativePath));
}

function isReferenced(property) {
  return property.listParents().some((parent) => parent.propertyType !== PropertyType.ROOT);
}

// reorder·quantize의 cleanup(prune·dedup)을 쓰지 않으므로, 교체되어 고아가 된 accessor만 지운다.
async function transformWithoutCleanup(document, transform) {
  const usedAccessors = new Set(document.getRoot().listAccessors().filter(isReferenced));

  await document.transform(transform);

  for (const accessor of document.getRoot().listAccessors()) {
    if (usedAccessors.has(accessor) && !isReferenced(accessor)) accessor.dispose();
  }
}

function describeTextures(document) {
  return document
    .getRoot()
    .listTextures()
    .map((texture) => {
      const [width, height] = texture.getSize() ?? [0, 0];

      return `${texture.getMimeType().replace("image/", "")} ${width}x${height}`;
    });
}

async function compressTextures(document, relativePath) {
  const textures = document.getRoot().listTextures();
  if (textures.length === 0) return;

  const group = findRule(TEXTURE_GROUPS, relativePath);
  if (!group) throw new Error("TEXTURE_GROUPS에 해당 그룹이 없음 — 해상도 상한을 정해 추가");

  for (const texture of textures) {
    const [width, height] = texture.getSize();
    const exceedsMax = Math.max(width, height) > group.maxSize;
    const resize = exceedsMax ? [group.maxSize, group.maxSize] : undefined;

    if (group.keepFormat) {
      if (exceedsMax) await compressTexture(texture, { encoder: sharp, resize });
      continue;
    }

    if (texture.getMimeType() === "image/webp" && !exceedsMax) continue;

    const isColor = getTextureColorSpace(texture) === "srgb";
    await compressTexture(texture, {
      encoder: sharp,
      targetFormat: "webp",
      resize,
      quality: isColor ? COLOR_WEBP_QUALITY : null,
      lossless: !isColor,
    });
  }

  const hasWebp = textures.some((texture) => texture.getMimeType() === "image/webp");
  if (hasWebp) document.createExtension(EXTTextureWebP).setRequired(true);
}

async function compressGeometry(document, mode) {
  const hasPrimitives = document
    .getRoot()
    .listMeshes()
    .some((mesh) => mesh.listPrimitives().length > 0);

  if (hasPrimitives) {
    await transformWithoutCleanup(
      document,
      reorder({ encoder: MeshoptEncoder, target: "size", cleanup: false })
    );
    await transformWithoutCleanup(
      document,
      quantize({ pattern: QUANTIZE_PATTERNS[mode], cleanup: false })
    );
  }

  const method =
    mode === "float-position-normal"
      ? EXTMeshoptCompression.EncoderMethod.QUANTIZE
      : EXTMeshoptCompression.EncoderMethod.FILTER;
  const hasNormals = document
    .getRoot()
    .listMeshes()
    .some((mesh) => mesh.listPrimitives().some((primitive) => primitive.getAttribute("NORMAL")));

  // FILTER 방식은 NORMAL을 8비트 정수로 쓰므로, quantize가 확장을 붙이지 않은 경우에도 선언한다
  if (method === EXTMeshoptCompression.EncoderMethod.FILTER && hasNormals) {
    document.createExtension(KHRMeshQuantization).setRequired(true);
  }
  document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method });
}

// ---- 비교 검사 ----

function multiplyMatrices(a, b) {
  const out = new Array(16).fill(0);

  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 4; k++) out[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
    }
  }

  return out;
}

function transformPoint(m, [x, y, z]) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

function nodePath(node) {
  const names = [];

  for (let current = node; current; current = current.getParentNode()) {
    names.unshift(current.getName());
  }

  return names.join("/");
}

function skinMatrices(skin) {
  const inverseBindMatrices = skin.getInverseBindMatrices();

  return skin.listJoints().map((joint, index) => {
    const ibm = inverseBindMatrices ? inverseBindMatrices.getElement(index, []) : identity();

    return multiplyMatrices(joint.getWorldMatrix(), ibm);
  });
}

function identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function expandBounds(bounds, point) {
  for (let axis = 0; axis < 3; axis++) {
    bounds.min[axis] = Math.min(bounds.min[axis], point[axis]);
    bounds.max[axis] = Math.max(bounds.max[axis], point[axis]);
  }
}

// skin이 있으면 스펙대로 메시 노드 변환을 무시하고 관절 행렬(바인드 포즈)을 적용한 월드 좌표
function computeNodeBounds(node) {
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const skin = node.getSkin();
  const jointMatrices = skin ? skinMatrices(skin) : null;
  const worldMatrix = node.getWorldMatrix();
  const position = [];
  const joints = [];
  const weights = [];

  for (const primitive of node.getMesh().listPrimitives()) {
    const positions = primitive.getAttribute("POSITION");
    const jointsAttribute = primitive.getAttribute("JOINTS_0");
    const weightsAttribute = primitive.getAttribute("WEIGHTS_0");

    for (let i = 0; i < positions.getCount(); i++) {
      positions.getElement(i, position);

      if (!jointMatrices || !jointsAttribute || !weightsAttribute) {
        expandBounds(bounds, transformPoint(worldMatrix, position));
        continue;
      }

      jointsAttribute.getElement(i, joints);
      weightsAttribute.getElement(i, weights);
      const skinned = [0, 0, 0];

      for (let k = 0; k < 4; k++) {
        if (weights[k] === 0) continue;
        const point = transformPoint(jointMatrices[joints[k]], position);
        for (let axis = 0; axis < 3; axis++) skinned[axis] += weights[k] * point[axis];
      }

      expandBounds(bounds, skinned);
    }
  }

  return bounds;
}

function maxAbsDifference(a, b) {
  let max = 0;

  for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - b[i]));

  return max;
}

// q와 -q는 같은 회전이므로 부호를 맞춘 쪽의 차이를 쓴다
function maxQuaternionDifference(a, b) {
  let max = 0;

  for (let i = 0; i < a.length; i += 4) {
    const sourceQuaternion = a.slice(i, i + 4);
    const outputQuaternion = b.slice(i, i + 4);
    const sameSign = maxAbsDifference(sourceQuaternion, outputQuaternion);
    const flipped = maxAbsDifference(
      sourceQuaternion,
      outputQuaternion.map((value) => -value)
    );
    max = Math.max(max, Math.min(sameSign, flipped));
  }

  return max;
}

function compareNodes(source, output, mode, errors) {
  const sourceNodes = source.getRoot().listNodes();
  const outputNodes = output.getRoot().listNodes();

  if (sourceNodes.length !== outputNodes.length) {
    errors.push(`노드 수 ${sourceNodes.length} → ${outputNodes.length}`);
    return;
  }

  const jointNodes = new Set(
    source
      .getRoot()
      .listSkins()
      .flatMap((skin) => skin.listJoints())
  );

  sourceNodes.forEach((sourceNode, index) => {
    const outputNode = outputNodes[index];
    const label = nodePath(sourceNode);

    if (label !== nodePath(outputNode)) errors.push(`노드 계층 ${label} → ${nodePath(outputNode)}`);
    if (!!sourceNode.getMesh() !== !!outputNode.getMesh()) errors.push(`mesh 유무 ${label}`);
    if (!!sourceNode.getSkin() !== !!outputNode.getSkin()) errors.push(`skin 유무 ${label}`);

    const checkTrs = mode !== "quantized" || !sourceNode.getMesh() || jointNodes.has(sourceNode);
    if (!checkTrs) return;

    for (const key of ["getTranslation", "getRotation", "getScale"]) {
      const difference = maxAbsDifference(sourceNode[key](), outputNode[key]());
      if (difference > TRS_TOLERANCE) errors.push(`TRS ${label} ${key} 차이 ${difference}`);
    }
  });

  sourceNodes.forEach((sourceNode, index) => {
    const outputNode = outputNodes[index];
    if (!sourceNode.getMesh() || !outputNode.getMesh()) return;

    const before = computeNodeBounds(sourceNode);
    const after = computeNodeBounds(outputNode);
    const longestRange = Math.max(...before.max.map((max, axis) => max - before.min[axis]));
    const difference = Math.max(
      maxAbsDifference(before.min, after.min),
      maxAbsDifference(before.max, after.max)
    );

    if (difference > longestRange * BOUNDS_TOLERANCE_RATIO) {
      errors.push(
        `월드 경계상자 ${nodePath(sourceNode)} 차이 ${difference} (범위 ${longestRange})`
      );
    }
  });
}

function compareMeshes(source, output, errors) {
  const sourceMeshes = source.getRoot().listMeshes();
  const outputMeshes = output.getRoot().listMeshes();
  const sourceMaterials = source.getRoot().listMaterials();
  const outputMaterials = output.getRoot().listMaterials();

  if (sourceMeshes.length !== outputMeshes.length) {
    errors.push(`메시 수 ${sourceMeshes.length} → ${outputMeshes.length}`);
    return;
  }

  sourceMeshes.forEach((sourceMesh, meshIndex) => {
    const sourcePrimitives = sourceMesh.listPrimitives();
    const outputPrimitives = outputMeshes[meshIndex].listPrimitives();
    const label = `mesh ${meshIndex}(${sourceMesh.getName()})`;

    if (sourcePrimitives.length !== outputPrimitives.length) {
      errors.push(`${label} primitive 수 ${sourcePrimitives.length} → ${outputPrimitives.length}`);
      return;
    }

    sourcePrimitives.forEach((sourcePrimitive, primitiveIndex) => {
      const outputPrimitive = outputPrimitives[primitiveIndex];
      const where = `${label} primitive ${primitiveIndex}`;
      const sourceSemantics = sourcePrimitive.listSemantics().sort().join(",");
      const outputSemantics = outputPrimitive.listSemantics().sort().join(",");

      if (sourceSemantics !== outputSemantics)
        errors.push(`${where} 속성 ${sourceSemantics} → ${outputSemantics}`);
      if (sourcePrimitive.getMode() !== outputPrimitive.getMode()) errors.push(`${where} mode`);

      const vertexCounts = [sourcePrimitive, outputPrimitive].map((primitive) =>
        primitive.getAttribute("POSITION").getCount()
      );
      const indexCounts = [sourcePrimitive, outputPrimitive].map(
        (primitive) => primitive.getIndices()?.getCount() ?? 0
      );
      if (vertexCounts[0] !== vertexCounts[1])
        errors.push(`${where} 정점 수 ${vertexCounts.join(" → ")}`);
      if (indexCounts[0] !== indexCounts[1])
        errors.push(`${where} 인덱스 수 ${indexCounts.join(" → ")}`);

      const materialIndexes = [
        sourceMaterials.indexOf(sourcePrimitive.getMaterial()),
        outputMaterials.indexOf(outputPrimitive.getMaterial()),
      ];
      if (materialIndexes[0] !== materialIndexes[1])
        errors.push(`${where} 재질 ${materialIndexes.join(" → ")}`);
    });
  });
}

function describeMaterial(material) {
  const slots = [
    "getBaseColorTexture",
    "getNormalTexture",
    "getMetallicRoughnessTexture",
    "getOcclusionTexture",
    "getEmissiveTexture",
  ].filter((key) => material[key]());

  return `${material.getName()}|${material.getAlphaMode()}|${slots.join(",")}`;
}

function compareMaterials(source, output, errors) {
  const before = source.getRoot().listMaterials().map(describeMaterial);
  const after = output.getRoot().listMaterials().map(describeMaterial);

  if (before.join("\n") !== after.join("\n")) errors.push(`재질·텍스처 슬롯 ${before} → ${after}`);
}

function compareSkins(source, output, errors) {
  const sourceSkins = source.getRoot().listSkins();
  const outputSkins = output.getRoot().listSkins();

  if (sourceSkins.length !== outputSkins.length) {
    errors.push(`skin 수 ${sourceSkins.length} → ${outputSkins.length}`);
    return;
  }

  sourceSkins.forEach((sourceSkin, skinIndex) => {
    const outputSkin = outputSkins[skinIndex];
    const before = sourceSkin.listJoints().map((joint) => joint.getName());
    const after = outputSkin.listJoints().map((joint) => joint.getName());

    if (before.join(",") !== after.join(",")) {
      errors.push(`skin ${skinIndex} 관절 순서 다름`);
      return;
    }

    const beforeArray = sourceSkin.getInverseBindMatrices()?.getArray() ?? [];
    const afterArray = outputSkin.getInverseBindMatrices()?.getArray() ?? [];
    const difference = maxAbsDifference(beforeArray, afterArray);
    if (beforeArray.length !== afterArray.length || difference > MATRIX_TOLERANCE) {
      errors.push(`skin ${skinIndex} inverseBindMatrices 차이 ${difference}`);
    }
  });
}

function readAccessorValues(accessor) {
  const values = [];
  const element = [];

  for (let i = 0; i < accessor.getCount(); i++) values.push(...accessor.getElement(i, element));

  return values;
}

function compareAnimations(source, output, errors, animationErrors) {
  const sourceAnimations = source.getRoot().listAnimations();
  const outputAnimations = output.getRoot().listAnimations();

  if (sourceAnimations.length !== outputAnimations.length) {
    errors.push(`애니메이션 수 ${sourceAnimations.length} → ${outputAnimations.length}`);
    return;
  }

  sourceAnimations.forEach((sourceAnimation, animationIndex) => {
    const outputAnimation = outputAnimations[animationIndex];
    const sourceChannels = sourceAnimation.listChannels();
    const outputChannels = outputAnimation.listChannels();
    const label = `애니메이션 ${sourceAnimation.getName()}`;

    if (sourceAnimation.getName() !== outputAnimation.getName()) errors.push(`${label} 이름 다름`);
    if (sourceChannels.length !== outputChannels.length) {
      errors.push(`${label} 채널 수 ${sourceChannels.length} → ${outputChannels.length}`);
      return;
    }

    sourceChannels.forEach((sourceChannel, channelIndex) => {
      const outputChannel = outputChannels[channelIndex];
      const targetPath = sourceChannel.getTargetPath();
      const where = `${label} ${sourceChannel.getTargetNode()?.getName()}.${targetPath}`;

      if (
        sourceChannel.getTargetNode()?.getName() !== outputChannel.getTargetNode()?.getName() ||
        targetPath !== outputChannel.getTargetPath()
      ) {
        errors.push(`${where} 채널 대상 다름`);
        return;
      }

      const sourceSampler = sourceChannel.getSampler();
      const outputSampler = outputChannel.getSampler();
      const inputs = [sourceSampler, outputSampler].map((sampler) =>
        readAccessorValues(sampler.getInput())
      );
      const outputs = [sourceSampler, outputSampler].map((sampler) =>
        readAccessorValues(sampler.getOutput())
      );

      if (inputs[0].length !== inputs[1].length) {
        errors.push(`${where} 키프레임 수 ${inputs[0].length} → ${inputs[1].length}`);
        return;
      }
      if (sourceSampler.getInterpolation() !== outputSampler.getInterpolation())
        errors.push(`${where} 보간 다름`);

      const inputDifference = maxAbsDifference(inputs[0], inputs[1]);
      if (inputDifference > TRS_TOLERANCE)
        errors.push(`${where} 키프레임 시각 차이 ${inputDifference}`);

      const valueDifference =
        outputs[0].length !== outputs[1].length
          ? Infinity
          : targetPath === "rotation"
            ? maxQuaternionDifference(outputs[0], outputs[1])
            : maxAbsDifference(outputs[0], outputs[1]);
      animationErrors[targetPath] = Math.max(animationErrors[targetPath] ?? 0, valueDifference);
      if (valueDifference > ANIMATION_TOLERANCE[targetPath]) {
        errors.push(
          `${where} 값 차이 ${valueDifference} (허용 ${ANIMATION_TOLERANCE[targetPath]})`
        );
      }
    });
  });
}

function compareDocuments(source, output, mode) {
  const errors = [];
  const animationErrors = {};

  compareNodes(source, output, mode, errors);
  compareMeshes(source, output, errors);
  compareMaterials(source, output, errors);
  compareSkins(source, output, errors);
  compareAnimations(source, output, errors, animationErrors);

  return { errors, animationErrors };
}

async function validate(bytes) {
  const report = await validator.validateBytes(new Uint8Array(bytes), { maxIssues: 50 });
  const errors = report.issues.messages
    .filter((message) => message.severity === 0)
    .map((message) => `Validator ${message.code} ${message.pointer ?? ""}`);

  return { errors, warningCount: report.issues.numWarnings };
}

function countVertices(document) {
  return document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
    .reduce((sum, primitive) => sum + (primitive.getAttribute("POSITION")?.getCount() ?? 0), 0);
}

async function optimizeModel(io, relativePath) {
  const sourcePath = path.join(SOURCE_DIR, relativePath);
  const outputPath = path.join(OUTPUT_DIR, relativePath);
  const sourceBytes = fs.readFileSync(sourcePath);
  const mode = findRule(GEOMETRY_RULES, relativePath)?.mode ?? "quantized";
  const document = await io.readBinary(sourceBytes);
  const result = {
    file: relativePath,
    mode,
    before: sourceBytes.byteLength,
    after: null,
    vertices: countVertices(document),
    texturesBefore: describeTextures(document),
    texturesAfter: [],
    status: "실패",
    errors: [],
    warnings: 0,
    animationErrors: {},
  };

  if (document.getRoot().listSkins().length > 0 && mode === "quantized") {
    result.errors.push("skin이 있는 모델은 GEOMETRY_RULES에서 float-position이어야 함");
    return result;
  }

  await compressTextures(document, relativePath);
  await compressGeometry(document, mode);
  const outputBytes = await io.writeBinary(document);

  if (outputBytes.byteLength >= sourceBytes.byteLength) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.copyFileSync(sourcePath, outputPath);
    return {
      ...result,
      after: sourceBytes.byteLength,
      texturesAfter: result.texturesBefore,
      status: `원본 복사(압축 ${outputBytes.byteLength}B)`,
    };
  }

  const outputDocument = await io.readBinary(outputBytes);
  const comparison = compareDocuments(await io.readBinary(sourceBytes), outputDocument, mode);
  const validation = await validate(outputBytes);
  const errors = [...comparison.errors, ...validation.errors];
  const checkedResult = {
    ...result,
    after: outputBytes.byteLength,
    texturesAfter: describeTextures(outputDocument),
    warnings: validation.warningCount,
    animationErrors: comparison.animationErrors,
    errors,
  };

  if (errors.length > 0) return checkedResult;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, outputBytes);

  return { ...checkedResult, status: "압축" };
}

function formatKilobytes(bytes) {
  return bytes === null ? "-" : (bytes / 1024).toFixed(1);
}

function printReport(results) {
  console.log(
    "| 파일 | 형상 설정 | 전(kB) | 후(kB) | 변화 | 정점 | 텍스처 전 → 후 | Validator 경고 | 결과 |"
  );
  console.log("| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | --- |");

  for (const result of results) {
    const change =
      result.after === null
        ? "-"
        : `${(((result.after - result.before) / result.before) * 100).toFixed(1)}%`;
    const textures = `${result.texturesBefore.join(", ") || "-"} → ${result.texturesAfter.join(", ") || "-"}`;
    console.log(
      `| ${result.file} | ${result.mode} | ${formatKilobytes(result.before)} | ${formatKilobytes(result.after)} | ${change} | ${result.vertices} | ${textures} | ${result.warnings} | ${result.status} |`
    );
  }

  const before = results.reduce((sum, result) => sum + result.before, 0);
  const after = results.reduce((sum, result) => sum + (result.after ?? result.before), 0);
  console.log(`\n합계 ${formatKilobytes(before)}kB → ${formatKilobytes(after)}kB`);

  const animated = results.filter((result) => Object.keys(result.animationErrors).length > 0);
  for (const result of animated) {
    console.log(`애니메이션 최대 오차 ${result.file}: ${JSON.stringify(result.animationErrors)}`);
  }
}

function checkFileLists() {
  const sources = new Set(listGlbFiles(SOURCE_DIR));
  const outputs = new Set(listGlbFiles(OUTPUT_DIR));
  const missingOutputs = [...sources].filter((file) => !outputs.has(file));
  const missingSources = [...outputs].filter((file) => !sources.has(file));

  return [
    ...missingOutputs.map((file) => `public/models에 없음: ${file}`),
    ...missingSources.map((file) => `assets-src/models에 원본 없음: ${file}`),
  ];
}

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  const targets =
    args.length > 0 ? args.map((arg) => arg.split("\\").join("/")) : listGlbFiles(SOURCE_DIR);
  const missingTargets = targets.filter((file) => !fs.existsSync(path.join(SOURCE_DIR, file)));
  if (missingTargets.length > 0) {
    console.error(`assets-src/models에 없는 경로: ${missingTargets.join(", ")}`);
    process.exitCode = 1;
    return;
  }

  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

  const results = [];
  for (const target of targets) {
    try {
      results.push(await optimizeModel(io, target));
    } catch (error) {
      results.push({
        file: target,
        mode: "-",
        before: fs.statSync(path.join(SOURCE_DIR, target)).size,
        after: null,
        vertices: 0,
        texturesBefore: [],
        texturesAfter: [],
        status: "실패",
        errors: [String(error?.stack ?? error)],
        warnings: 0,
        animationErrors: {},
      });
    }
  }

  printReport(results);

  const failures = results.filter((result) => result.status === "실패");
  for (const failure of failures) {
    console.error(`\n실패 ${failure.file} (쓰지 않음)\n  ${failure.errors.join("\n  ")}`);
  }

  const listErrors = checkFileLists();
  for (const error of listErrors) console.error(`파일 목록 불일치: ${error}`);

  if (failures.length > 0 || listErrors.length > 0) process.exitCode = 1;
}

await main();
