#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const planPath = process.argv[2];
if (!planPath) {
  console.error('Usage: node validate-quality-plan.mjs <quality-plan.json>');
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
const text = (value) => typeof value === 'string' && value.trim().length > 0;
for (const field of ['title', 'audience', 'format']) {
  if (!text(plan.project?.[field])) errors.push(`project.${field} must be non-empty text`);
}

const routing = plan.routing || {};
if (!['native', 'reference-matched'].includes(routing.styleMatching)) errors.push('routing.styleMatching must be native or reference-matched');
if (!['standard', 'intensive'].includes(routing.motionQA)) errors.push('routing.motionQA must be standard or intensive');
if (!['not-needed', 'considered', 'selected'].includes(routing.manimGX)) errors.push('routing.manimGX must state the ManimGX decision');
if (!text(routing.reason)) errors.push('routing.reason must explain the selected routes');

if (!text(plan.style?.source) || !Array.isArray(plan.style?.signatureFeatures) || plan.style.signatureFeatures.length === 0) {
  errors.push('style requires a source and one or more signatureFeatures');
} else {
  plan.style.signatureFeatures.forEach((feature, index) => {
    for (const field of ['name', 'rule']) if (!text(feature?.[field])) errors.push(`style.signatureFeatures[${index}].${field} is required`);
    if (!Array.isArray(feature?.beatIds) || feature.beatIds.length === 0 || feature.beatIds.some((id) => !text(id))) errors.push(`style.signatureFeatures[${index}].beatIds must identify one or more beats`);
  });
}

const beatIds = new Set();
if (!Array.isArray(plan.beats) || plan.beats.length === 0) {
  errors.push('beats must contain at least one beat');
} else {
  plan.beats.forEach((beat, index) => {
    for (const field of ['id', 'role', 'buys', 'visualProof', 'handoff']) if (!text(beat?.[field])) errors.push(`beats[${index}].${field} is required`);
    if (beatIds.has(beat?.id)) errors.push(`beat id is duplicated: ${beat.id}`);
    beatIds.add(beat?.id);
  });
}

for (const feature of plan.style?.signatureFeatures || []) {
  for (const beatId of feature.beatIds || []) if (!beatIds.has(beatId)) errors.push(`signature feature ${feature.name || 'unknown'} references missing beat ${beatId}`);
}

const pilot = plan.pilot || {};
if (!Array.isArray(pilot.sceneIds) || pilot.sceneIds.length < 1 || pilot.sceneIds.length > 2) {
  errors.push('pilot.sceneIds must name one or two pilot scenes');
} else {
  for (const sceneId of pilot.sceneIds) if (!beatIds.has(sceneId)) errors.push(`pilot references missing beat ${sceneId}`);
}
if (!beatIds.has(pilot.hardestBeatId)) errors.push('pilot.hardestBeatId must reference an existing beat');
if (!pilot.sceneIds?.includes(pilot.hardestBeatId)) errors.push('pilot must include the hardest beat');
if (typeof pilot.reviewer !== 'string' || !pilot.reviewer.trim()) errors.push('pilot.reviewer is required');
if (typeof pilot.model !== 'string' || !pilot.model.trim()) errors.push('pilot.model is required');
if (!['planned', 'passed', 'blocked'].includes(pilot.status)) errors.push('pilot.status must be planned, passed or blocked');
if (!['PENDIENTE', 'APROBADO', 'CORREGIR', 'BLOQUEADO', 'INCONCLUSO'].includes(pilot.verdict)) errors.push('pilot.verdict is invalid');

const requiredPilotPhases = new Set(['establishment', 'transformation', 'payoff']);
const seenPilotPhases = new Set();
if (!Array.isArray(pilot.samples) || pilot.samples.length < 3) {
  errors.push('pilot.samples must include establishment, transformation and payoff');
} else {
  pilot.samples.forEach((sample, index) => {
    if (!pilot.sceneIds?.includes(sample?.sceneId)) errors.push(`pilot.samples[${index}] references a non-pilot scene`);
    if (!['establishment', 'transformation', 'payoff', 'handoff'].includes(sample?.phase)) errors.push(`pilot.samples[${index}].phase is invalid`);
    if (!Number.isFinite(sample?.at) || sample.at < 0) errors.push(`pilot.samples[${index}].at must be non-negative`);
    if (!text(sample?.evidence)) errors.push(`pilot.samples[${index}].evidence is required`);
    seenPilotPhases.add(sample?.phase);
  });
  for (const phase of requiredPilotPhases) if (!seenPilotPhases.has(phase)) errors.push(`pilot is missing ${phase}`);
}
if (pilot.status === 'passed' && (pilot.verdict !== 'APROBADO' || !Array.isArray(pilot.approvalEvidence) || pilot.approvalEvidence.length === 0)) {
  errors.push('a passed pilot requires APROBADO and approvalEvidence');
}
if (pilot.status !== 'passed' && pilot.verdict === 'APROBADO') errors.push('pilot cannot be APROBADO unless status is passed');

for (const field of ['style', 'factCheck', 'credits', 'evaluation']) if (!text(plan.ledgers?.[field])) errors.push(`ledgers.${field} must name its project artifact`);

const expectedGates = new Set(['Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5']);
const seenGates = new Set();
if (!Array.isArray(plan.gates)) {
  errors.push('gates must list Q0 through Q5');
} else {
  plan.gates.forEach((gate, index) => {
    if (!expectedGates.has(gate?.id)) errors.push(`gates[${index}].id must be Q0 through Q5`);
    if (seenGates.has(gate?.id)) errors.push(`gate is duplicated: ${gate.id}`);
    seenGates.add(gate?.id);
    if (!['planned', 'passed', 'blocked'].includes(gate?.status)) errors.push(`gates[${index}].status must be planned, passed or blocked`);
    if (!text(gate?.evidence)) errors.push(`gates[${index}].evidence is required`);
  });
  for (const id of expectedGates) if (!seenGates.has(id)) errors.push(`missing required gate ${id}`);
}

if (errors.length) {
  console.error(`INVALID QUALITY PLAN (${errors.length})`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`VALID QUALITY PLAN: ${plan.project.title} (${plan.beats.length} beat(s); pilot=${pilot.status}/${pilot.model}; ${routing.styleMatching}/${routing.motionQA}/${routing.manimGX})`);
