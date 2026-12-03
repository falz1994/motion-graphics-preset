#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const file = process.argv[2]
if (!file) {
  console.error('Usage: node validate-temporal-audit.mjs <temporal-audit.json>')
  process.exit(2)
}

let audit
try {
  audit = JSON.parse(await readFile(resolve(file), 'utf8'))
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`)
  process.exit(1)
}

const errors = []
const text = (value) => typeof value === 'string' && value.trim().length > 0
if (audit.version !== 1) errors.push('version must be 1')
const delivery = audit.delivery || {}
for (const field of ['duration', 'width', 'height', 'fps', 'maxStaticHoldSeconds']) {
  if (!Number.isFinite(delivery[field]) || delivery[field] <= 0) errors.push(`delivery.${field} must be positive`)
}
if (!Number.isFinite(delivery.minimumInkCoveragePct) || delivery.minimumInkCoveragePct < 0 || delivery.minimumInkCoveragePct > 100) {
  errors.push('delivery.minimumInkCoveragePct must be between 0 and 100')
}

const scenes = Array.isArray(audit.scenes) ? audit.scenes : []
if (!scenes.length) errors.push('scenes must not be empty')
const sceneIds = new Set()
for (const [sceneIndex, scene] of scenes.entries()) {
  const label = `scenes[${sceneIndex}]`
  if (!text(scene?.id)) errors.push(`${label}.id is required`)
  if (sceneIds.has(scene?.id)) errors.push(`duplicate scene id: ${scene?.id}`)
  sceneIds.add(scene?.id)
  if (!Number.isFinite(scene?.start) || !Number.isFinite(scene?.end) || scene.start < 0 || scene.end <= scene.start) errors.push(`${label} requires ordered start/end`)
  if (Number.isFinite(delivery.duration) && scene?.end > delivery.duration) errors.push(`${label}.end exceeds delivery duration`)

  const requiredPhases = new Set(['establishment', 'transformation', 'payoff'])
  if (!scene?.isFinal) requiredPhases.add('handoff')
  const seenPhases = new Set()
  const samples = Array.isArray(scene?.samples) ? scene.samples : []
  for (const [sampleIndex, sample] of samples.entries()) {
    const sampleLabel = `${label}.samples[${sampleIndex}]`
    if (!['establishment', 'transformation', 'payoff', 'handoff'].includes(sample?.phase)) errors.push(`${sampleLabel}.phase is invalid`)
    seenPhases.add(sample?.phase)
    if (!Number.isFinite(sample?.at) || sample.at < scene.start || sample.at > scene.end) errors.push(`${sampleLabel}.at must fall inside the scene`)
    if (!text(sample?.evidence) || !text(sample?.meaningfulChange)) errors.push(`${sampleLabel} requires evidence and meaningfulChange`)
    if (!Number.isFinite(sample?.inkCoveragePct) || sample.inkCoveragePct < 0 || sample.inkCoveragePct > 100) errors.push(`${sampleLabel}.inkCoveragePct must be between 0 and 100`)
    if (sample?.inkCoveragePct < delivery.minimumInkCoveragePct) {
      if (sample?.intentionalLowDensity !== true || !text(sample?.lowDensityReason)) errors.push(`${sampleLabel} is below minimum ink coverage without an intentional reason`)
    }
    if (sample?.primarySubjectVisible !== true) errors.push(`${sampleLabel} has no visible primary subject`)
    if (sample?.captionOverlap !== false) errors.push(`${sampleLabel} reports caption overlap`)
    if (!Number.isInteger(sample?.safeZoneViolations) || sample.safeZoneViolations !== 0) errors.push(`${sampleLabel} reports safe-zone violations`)
  }
  for (const phase of requiredPhases) if (!seenPhases.has(phase)) errors.push(`${label} is missing ${phase} evidence`)

  if (!Array.isArray(scene?.cameraArrivals)) errors.push(`${label}.cameraArrivals must be an array`)
  for (const [arrivalIndex, arrival] of (scene.cameraArrivals || []).entries()) {
    if (!Number.isFinite(arrival?.at) || arrival.at < scene.start || arrival.at > scene.end || !text(arrival?.target) || !text(arrival?.evidence)) {
      errors.push(`${label}.cameraArrivals[${arrivalIndex}] is incomplete`)
    }
  }
  if (!Array.isArray(scene?.staticIntervals)) errors.push(`${label}.staticIntervals must be an array`)
  for (const [intervalIndex, interval] of (scene.staticIntervals || []).entries()) {
    const duration = interval?.end - interval?.start
    if (!Number.isFinite(duration) || duration <= 0) errors.push(`${label}.staticIntervals[${intervalIndex}] requires ordered start/end`)
    if (duration > delivery.maxStaticHoldSeconds && (interval?.approved !== true || !text(interval?.reason))) {
      errors.push(`${label}.staticIntervals[${intervalIndex}] exceeds maxStaticHoldSeconds without approval and reason`)
    }
  }
}

if (errors.length) {
  console.error(`INVALID TEMPORAL AUDIT (${errors.length})`)
  errors.forEach((error) => console.error(`- ${error}`))
  process.exit(1)
}

console.log(`VALID TEMPORAL AUDIT: ${scenes.length} scene(s), ${delivery.duration}s, minInk=${delivery.minimumInkCoveragePct}%`)
