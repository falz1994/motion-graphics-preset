#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const argv = process.argv.slice(2);
const contractArg = argv[0];
const flag = (name) => {
  const index = argv.indexOf(name);
  return index === -1 ? null : argv[index + 1] || null;
};

if (!contractArg) {
  console.error('Usage: node verify-change-target.mjs <change-contract.json> [--workspace <path>] [--write <result.json>]');
  process.exit(2);
}

const exists = async (path) => access(path, constants.F_OK).then(() => true).catch(() => false);
const within = (root, candidate) => {
  const delta = relative(root, candidate);
  return delta === '' || (!delta.startsWith(`..${sep}`) && delta !== '..' && !isAbsolute(delta));
};
const toWorkspacePath = (root, path) => relative(root, path).split(sep).join('/');
const patternToRegExp = (pattern) => {
  const escaped = pattern.replace(/[|\\{}()[\]^$+?.]/g, '\\$&');
  return new RegExp(`^${escaped.replace(/\*\*/g, '§§').replace(/\*/g, '[^/]*').replace(/§§/g, '.*')}$`);
};

let contract;
try {
  contract = JSON.parse(await readFile(resolve(contractArg), 'utf8'));
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`);
  process.exit(1);
}

const resolution = contract.targetResolution;
const errors = [];
if (!resolution || typeof resolution !== 'object') {
  errors.push('targetResolution is required; run validate-change-contract first');
}

const workspaceArg = flag('--workspace');
const workspace = resolve(workspaceArg || resolution?.workspace || '.');
const selectedRaw = resolution?.selectedPath;
const selected = typeof selectedRaw === 'string' && !isAbsolute(selectedRaw)
  ? resolve(workspace, selectedRaw)
  : null;

if (!await exists(workspace)) errors.push(`workspace does not exist: ${workspace}`);
if (!selected) errors.push('targetResolution.selectedPath must be a non-absolute path relative to its workspace');
if (selected && !within(workspace, selected)) errors.push('targetResolution.selectedPath escapes the workspace');
if (selected && !await exists(selected)) errors.push(`resolved target does not exist: ${selected}`);

const markerResults = [];
for (const marker of resolution?.markers || []) {
  if (typeof marker !== 'string' || !marker.trim() || marker.includes('..') || isAbsolute(marker)) {
    errors.push(`invalid target marker: ${String(marker)}`);
    continue;
  }
  const markerPath = resolve(selected || workspace, marker);
  const present = await exists(markerPath);
  markerResults.push({ marker, present });
  if (!present) errors.push(`target marker is missing: ${marker}`);
}

const requiredPatterns = [];
for (const path of resolution?.requiredChangePaths || []) {
  if (typeof path !== 'string' || !path.trim() || path.includes('..') || isAbsolute(path)) {
    errors.push(`invalid required change path: ${String(path)}`);
    continue;
  }
  const selectedRelative = selected ? toWorkspacePath(workspace, selected) : '';
  requiredPatterns.push((selectedRelative && selectedRelative !== '.' ? `${selectedRelative}/` : '') + path.replace(/^\.\//, ''));
}
if (requiredPatterns.length === 0) errors.push('targetResolution.requiredChangePaths must contain at least one safe project-relative path');

async function gitLines(args) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', workspace, ...args], { maxBuffer: 1024 * 1024 });
    return stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  } catch (error) {
    // Some sandboxed Node runtimes report EPERM after a successful child
    // process. stdout is still trustworthy when the command returned it.
    if (error?.code === 'EPERM' && typeof error.stdout === 'string') {
      return error.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    }
    return null;
  }
}

const baseline = resolution?.baseline;
const trackedFromBaseline = baseline && baseline !== 'filesystem-before'
  ? await gitLines(['diff', '--name-only', `${baseline}...HEAD`])
  : [];
const unstaged = await gitLines(['diff', '--name-only']);
const staged = await gitLines(['diff', '--cached', '--name-only']);
const porcelain = await gitLines(['status', '--porcelain']);
const changedFiles = [...new Set([
  ...(trackedFromBaseline || []),
  ...(unstaged || []),
  ...(staged || []),
  ...(porcelain || []).map((line) => line.slice(3).trim()).filter(Boolean),
])].sort();

if (changedFiles.length === 0) {
  errors.push(`no changed files found from baseline ${JSON.stringify(baseline || '')}`);
}

const matches = changedFiles.filter((file) => requiredPatterns.some((pattern) => patternToRegExp(pattern).test(file)));
if (matches.length === 0) {
  errors.push(`no changed file matches the composition target (${requiredPatterns.join(', ')})`);
}

const result = {
  ok: errors.length === 0,
  checkedAt: new Date().toISOString(),
  workspace,
  target: selected,
  kind: resolution?.kind || null,
  baseline: baseline || null,
  markers: markerResults,
  requiredChangePaths: requiredPatterns,
  changedFiles,
  matchedTargetChanges: matches,
  errors,
};

const outputArg = flag('--write');
if (outputArg) {
  const outputPath = resolve(workspace, outputArg);
  if (!within(workspace, outputPath)) {
    console.error('Refusing to write result outside workspace');
    process.exit(1);
  }
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
}

if (!result.ok) {
  console.error(`TARGET VERIFICATION FAILED (${errors.length})`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`TARGET VERIFIED: ${toWorkspacePath(workspace, selected)} (${matches.length} required composition change(s))`);
