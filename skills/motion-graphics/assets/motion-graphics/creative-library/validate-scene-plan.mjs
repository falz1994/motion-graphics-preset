#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const planPath = process.argv[2];
if (!planPath) {
  console.error('Usage: node validate-scene-plan.mjs <scene-plan.json>');
  process.exit(2);
}

let plan;
try {
  plan = JSON.parse(await readFile(resolve(planPath), 'utf8'));
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`);
  process.exit(1);
}

const errors = [];
const requiredText = ['id', 'message', 'protagonist', 'visualVerb', 'payoff'];
for (const field of requiredText) {
  if (typeof plan[field] !== 'string' || plan[field].trim() === '') {
    errors.push(`${field} must be non-empty text`);
  }
}

if (!Array.isArray(plan.primitives) || plan.primitives.length < 3 || plan.primitives.length > 5) {
  errors.push('primitives must contain 3 to 5 entries');
} else {
  const names = new Set();
  plan.primitives.forEach((primitive, index) => {
    if (!primitive?.name || !primitive?.meaning) {
      errors.push(`primitives[${index}] requires name and meaning`);
    }
    if (names.has(primitive?.name)) errors.push(`primitive name is duplicated: ${primitive.name}`);
    names.add(primitive?.name);
  });
}

let previousEnd = 0;
for (const phaseName of ['build', 'demonstrate', 'resolve']) {
  const phase = plan.phases?.[phaseName];
  if (!phase || !Number.isFinite(phase.at) || !Number.isFinite(phase.duration) || phase.duration <= 0 || !phase.action) {
    errors.push(`phases.${phaseName} requires at, positive duration and action`);
    continue;
  }
  if (phase.at < previousEnd) errors.push(`phases.${phaseName} overlaps or precedes the previous phase`);
  previousEnd = phase.at + phase.duration;
}

if (!plan.world?.metaphor || !plan.world?.continuityAnchor) {
  errors.push('world requires metaphor and continuityAnchor');
}

if (!plan.camera?.mode || !Array.isArray(plan.camera?.poses) || plan.camera.poses.length === 0) {
  errors.push('camera requires mode and at least one pose');
} else {
  let previousAt = -1;
  plan.camera.poses.forEach((pose, index) => {
    if (!Number.isFinite(pose.at) || pose.at < previousAt) errors.push(`camera.poses[${index}].at must be ordered`);
    if (!pose.target || !pose.reason) errors.push(`camera.poses[${index}] requires target and narrative reason`);
    for (const key of ['x', 'y', 'width', 'height']) {
      if (!Number.isFinite(pose.box?.[key])) errors.push(`camera.poses[${index}].box.${key} must be numeric`);
    }
    if (pose.box?.width <= 0 || pose.box?.height <= 0) errors.push(`camera.poses[${index}] box must have positive dimensions`);
    previousAt = pose.at;
  });
}

if (plan.captions?.independent !== true || !plan.captions?.track) {
  errors.push('captions must declare an independent named track');
}

if (plan.registry?.searched !== true || !plan.registry?.reason) {
  errors.push('registry search and selection reason must be recorded');
}

for (const [index, asset] of (plan.assets || []).entries()) {
  for (const field of ['localPath', 'meaning', 'source', 'license']) {
    if (!asset?.[field]) errors.push(`assets[${index}].${field} is required`);
  }
}

if (errors.length) {
  console.error(`INVALID SCENE PLAN (${errors.length})`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`VALID SCENE PLAN: ${plan.id} (${previousEnd.toFixed(2)}s, ${plan.camera.poses.length} camera pose(s))`);
