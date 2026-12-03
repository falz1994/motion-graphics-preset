#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node validate-narrative-map.mjs <narrative-map.json>');
  process.exit(2);
}

let map;
try {
  map = JSON.parse(await readFile(resolve(path), 'utf8'));
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`);
  process.exit(1);
}

const errors = [];
const text = (value) => typeof value === 'string' && value.trim().length > 0;
const array = (value, minimum = 0) => Array.isArray(value) && value.length >= minimum && value.every(text);

if (!array(map.audience?.startingKnowledge, 1)) errors.push('audience.startingKnowledge needs at least one item');
if (!text(map.audience?.learningGoal)) errors.push('audience.learningGoal is required');
if (!text(map.thesis)) errors.push('thesis is required');
if (!['verbatim-split', 'condensed', 'independent', 'no-narration'].includes(map.captionNarrationRelation)) errors.push('captionNarrationRelation is invalid');
if (!['pending', 'passed', 'needs-rewrite'].includes(map.coldRead?.status)) errors.push('coldRead.status is invalid');
if (typeof map.coldRead?.notes !== 'string') errors.push('coldRead.notes must be text');

const sceneIds = new Set();
const scenes = Array.isArray(map.scenes) ? map.scenes : [];
if (scenes.length === 0) errors.push('scenes must contain at least one scene');
for (const [index, scene] of scenes.entries()) {
  if (!text(scene?.id)) errors.push(`scenes[${index}].id is required`);
  if (sceneIds.has(scene?.id)) errors.push(`scene id is duplicated: ${scene.id}`);
  sceneIds.add(scene?.id);
  if (typeof scene?.hasNarration !== 'boolean') errors.push(`scenes[${index}].hasNarration must be boolean`);
  for (const field of ['viewerKnows', 'introduces', 'subjectAnchors']) {
    if (!array(scene?.[field])) errors.push(`scenes[${index}].${field} must be an array of text`);
  }
  if (scene?.hasNarration && (!Array.isArray(scene.subjectAnchors) || scene.subjectAnchors.length === 0)) {
    errors.push(`narrated scene ${scene.id || index} needs at least one explicit subject anchor`);
  }
  for (const field of ['newIdea', 'handoff']) if (!text(scene?.[field])) errors.push(`scenes[${index}].${field} is required`);
}

const termIds = new Set();
const terms = Array.isArray(map.terms) ? map.terms : [];
for (const [index, term] of terms.entries()) {
  if (!/^[a-z][a-z0-9-]*$/.test(term?.id || '')) errors.push(`terms[${index}].id must be lowercase kebab-case`);
  if (termIds.has(term?.id)) errors.push(`term id is duplicated: ${term.id}`);
  termIds.add(term?.id);
  for (const field of ['label', 'firstScene', 'definition']) if (!text(term?.[field])) errors.push(`terms[${index}].${field} is required`);
  if (!array(term?.shortForms)) errors.push(`terms[${index}].shortForms must be an array of text`);
  if (!sceneIds.has(term?.firstScene)) errors.push(`term ${term?.id || index} references unknown firstScene ${term?.firstScene}`);
}

const introduced = new Set();
for (const scene of scenes) {
  for (const term of scene.viewerKnows || []) {
    if (!termIds.has(term)) errors.push(`scene ${scene.id} references unknown term ${term}`);
    if (!introduced.has(term)) errors.push(`scene ${scene.id} assumes ${term} before it is introduced`);
  }
  for (const term of scene.introduces || []) {
    if (!termIds.has(term)) errors.push(`scene ${scene.id} introduces unknown term ${term}`);
    const declared = terms.find((candidate) => candidate.id === term);
    if (declared && declared.firstScene !== scene.id) errors.push(`term ${term} must first appear in ${declared.firstScene}, not ${scene.id}`);
    introduced.add(term);
  }
}
for (const term of terms) {
  const declaration = scenes.find((scene) => scene.id === term.firstScene);
  if (!declaration?.introduces?.includes(term.id)) {
    errors.push(`term ${term.id} must be listed in introduces for its firstScene ${term.firstScene}`);
  }
}

if (errors.length) {
  console.error(`INVALID NARRATIVE MAP (${errors.length})`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`VALID NARRATIVE MAP: ${scenes.length} scene(s), ${terms.length} term(s), captions=${map.captionNarrationRelation}, coldRead=${map.coldRead.status}`);
