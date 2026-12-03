#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const contractPath = process.argv[2];
if (!contractPath) {
  console.error('Usage: node validate-change-contract.mjs <change-contract.json>');
  process.exit(2);
}

let contract;
try {
  contract = JSON.parse(await readFile(resolve(contractPath), 'utf8'));
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`);
  process.exit(1);
}

const errors = [];
const text = (value) => typeof value === 'string' && value.trim().length > 0;
const textArray = (value, allowEmpty = false) => Array.isArray(value)
  && (allowEmpty || value.length > 0)
  && value.every(text);

for (const field of ['title', 'target']) {
  if (!text(contract.task?.[field])) errors.push(`task.${field} must be non-empty text`);
}
if (!['change', 'diagnosis', 'question', 'research'].includes(contract.task?.intent)) {
  errors.push('task.intent must be change, diagnosis, question or research');
}

if (!textArray(contract.scope?.allowedTargets)) errors.push('scope.allowedTargets must name at least one target');
if (!textArray(contract.scope?.nonGoals, true)) errors.push('scope.nonGoals must be an array of non-empty text');
if (!text(contract.scope?.firstMaterialAction)) errors.push('scope.firstMaterialAction must be non-empty text');

const targetResolution = contract.targetResolution || {};
for (const field of ['workspace', 'selectedPath', 'selectionReason', 'baseline']) {
  if (!text(targetResolution[field])) errors.push(`targetResolution.${field} must be non-empty text`);
}
if (!['hyperframes-composition', 'video-project', 'motion-composition', 'new-project'].includes(targetResolution.kind)) {
  errors.push('targetResolution.kind is invalid');
}
if (!textArray(targetResolution.markers)) errors.push('targetResolution.markers must name at least one project signal');
if (!textArray(targetResolution.requiredChangePaths)) errors.push('targetResolution.requiredChangePaths must name at least one composition path');
for (const field of ['selectedPath', ...(targetResolution.markers || []), ...(targetResolution.requiredChangePaths || [])]) {
  if (typeof field === 'string' && (field.includes('..') || field.startsWith('/'))) {
    errors.push(`target resolution path must stay relative to its workspace: ${field}`);
  }
}

const ids = new Set();
if (!Array.isArray(contract.requirements) || contract.requirements.length === 0) {
  errors.push('requirements must contain at least one requirement');
} else {
  contract.requirements.forEach((requirement, index) => {
    if (!/^R[1-9][0-9]*$/.test(requirement?.id || '')) errors.push(`requirements[${index}].id must match R1, R2, ...`);
    if (ids.has(requirement?.id)) errors.push(`requirement id is duplicated: ${requirement.id}`);
    ids.add(requirement?.id);
    for (const field of ['request', 'observableOutcome']) {
      if (!text(requirement?.[field])) errors.push(`requirements[${index}].${field} is required`);
    }
    if (!textArray(requirement?.targets)) errors.push(`requirements[${index}].targets must name at least one target`);
    if (!textArray(requirement?.verification)) errors.push(`requirements[${index}].verification must contain at least one check`);
    if (!['planned', 'passed', 'blocked'].includes(requirement?.status)) errors.push(`requirements[${index}].status must be planned, passed or blocked`);
    if (!textArray(requirement?.evidence, true)) errors.push(`requirements[${index}].evidence must be an array of non-empty text`);
    if (requirement?.status === 'passed' && requirement.evidence.length === 0) errors.push(`requirements[${index}] cannot pass without evidence`);
  });
}

const judgment = contract.judgment || {};
if (judgment.mode !== 'light') errors.push('judgment.mode must be light');
if (![1, 2].includes(judgment.maxCorrectionRounds)) errors.push('judgment.maxCorrectionRounds must be 1 or 2');
if (judgment.dualReview !== 'explicit-only') errors.push('judgment.dualReview must be explicit-only');
if (!['pending', 'approved', 'correct', 'blocked'].includes(judgment.verdict)) errors.push('judgment.verdict is invalid');
if (typeof judgment.notes !== 'string') errors.push('judgment.notes must be text');

if (judgment.verdict === 'approved') {
  for (const requirement of contract.requirements || []) {
    if (requirement.status !== 'passed' || requirement.evidence.length === 0) {
      errors.push(`approved verdict requires ${requirement.id || 'every requirement'} to pass with evidence`);
    }
  }
}
if (judgment.verdict === 'blocked' && !(contract.requirements || []).some((requirement) => requirement.status === 'blocked')) {
  errors.push('blocked verdict requires at least one blocked requirement');
}

if (errors.length) {
  console.error(`INVALID CHANGE CONTRACT (${errors.length})`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`VALID CHANGE CONTRACT: ${contract.task.title} (${contract.requirements.length} requirement(s); verdict=${judgment.verdict})`);
