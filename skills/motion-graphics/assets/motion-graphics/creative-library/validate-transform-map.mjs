#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const text = (value) => typeof value === 'string' && value.trim().length > 0
const functions = new Set(['reveal', 'reframe', 'hierarchy', 'connect', 'emphasize'])

export function validateTransformMap(map, { stage = 'plan' } = {}) {
  const errors = []
  if (!['plan', 'fanout', 'close'].includes(stage)) errors.push('stage must be plan, fanout or close')
  if (map.version !== 1) errors.push('version must be 1')
  if (map.mode !== 'transform') errors.push('mode must be transform')
  if (!text(map.request)) errors.push('request is required')
  if (!Array.isArray(map.baselineEvidence) || map.baselineEvidence.length < 3 || map.baselineEvidence.some((item) => !text(item))) errors.push('baselineEvidence requires at least three paths')
  if (map.sharedFoundation?.owner !== 'hf_art_director') errors.push('sharedFoundation.owner must be hf_art_director')
  if (map.sharedFoundation?.spec !== 'editorial/VISUAL-TRANSFORM-SPEC.md') errors.push('sharedFoundation.spec must use the canonical path')
  const sharedFiles = Array.isArray(map.sharedFoundation?.files) ? map.sharedFoundation.files : []
  if (!sharedFiles.length || sharedFiles.some((item) => !text(item)) || new Set(sharedFiles).size !== sharedFiles.length) errors.push('sharedFoundation.files must be unique non-empty paths')

  const pilot = map.pilot || {}
  if (pilot.owner !== 'hf_art_director') errors.push('pilot.owner must be hf_art_director')
  if (!Array.isArray(pilot.sceneIds) || pilot.sceneIds.length < 1 || pilot.sceneIds.length > 2 || new Set(pilot.sceneIds).size !== pilot.sceneIds.length) errors.push('pilot.sceneIds must contain one or two unique scenes')
  if (pilot.reviewer !== 'hf_visual_reviewer') errors.push('pilot.reviewer must be hf_visual_reviewer')
  if (!['planned', 'passed', 'blocked'].includes(pilot.status)) errors.push('pilot.status is invalid')
  if (!['PENDIENTE', 'APROBADO', 'CORREGIR', 'BLOQUEADO', 'INCONCLUSO'].includes(pilot.verdict)) errors.push('pilot.verdict is invalid')
  if (!Array.isArray(pilot.beforeEvidence) || pilot.beforeEvidence.length < 1) errors.push('pilot.beforeEvidence is required')
  if (!Array.isArray(pilot.afterEvidence) || pilot.afterEvidence.length < 3) errors.push('pilot.afterEvidence requires establishment, transformation and payoff')
  if (pilot.status === 'passed' && pilot.verdict !== 'APROBADO') errors.push('passed pilot requires APROBADO')
  if (pilot.status !== 'passed' && pilot.verdict === 'APROBADO') errors.push('APROBADO pilot must have status passed')
  if (['fanout', 'close'].includes(stage) && (pilot.status !== 'passed' || pilot.verdict !== 'APROBADO')) errors.push(`${stage} requires an approved pilot`)

  const seenScenes = new Set(pilot.sceneIds || [])
  const seenFiles = new Set(sharedFiles)
  if (!Array.isArray(map.waves) || map.waves.length === 0) {
    errors.push('waves must contain at least one wave')
  } else {
    for (const [waveIndex, wave] of map.waves.entries()) {
      if (!text(wave?.id)) errors.push(`waves[${waveIndex}].id is required`)
      if (!['planned', 'running', 'completed', 'blocked'].includes(wave?.status)) errors.push(`waves[${waveIndex}].status is invalid`)
      if (!Array.isArray(wave?.scenes) || wave.scenes.length < 1 || wave.scenes.length > 4) {
        errors.push(`waves[${waveIndex}].scenes must contain one to four scenes`)
        continue
      }
      for (const [sceneIndex, scene] of wave.scenes.entries()) {
        const label = `waves[${waveIndex}].scenes[${sceneIndex}]`
        if (!text(scene?.sceneId)) errors.push(`${label}.sceneId is required`)
        else if (seenScenes.has(scene.sceneId)) errors.push(`scene owner is duplicated: ${scene.sceneId}`)
        else seenScenes.add(scene.sceneId)
        if (scene?.owner !== 'hf_scene_transformer') errors.push(`${label}.owner must be hf_scene_transformer`)
        if (!text(scene?.visualMetaphor)) errors.push(`${label}.visualMetaphor is required`)
        if (!text(scene?.cameraPurpose)) errors.push(`${label}.cameraPurpose is required`)
        if (!Array.isArray(scene?.motionFunctions) || scene.motionFunctions.length < 1 || scene.motionFunctions.some((item) => !functions.has(item))) errors.push(`${label}.motionFunctions must name narrative functions`)
        if (!Array.isArray(scene?.files) || scene.files.length < 1) errors.push(`${label}.files is required`)
        for (const file of scene?.files || []) {
          if (!text(file)) errors.push(`${label}.files contains an empty path`)
          else if (seenFiles.has(file)) errors.push(`file owner is duplicated: ${file}`)
          else seenFiles.add(file)
        }
        for (const phase of ['establishment', 'transformation', 'payoff']) if (!text(scene?.samples?.[phase])) errors.push(`${label}.samples.${phase} is required`)
      }
    }
  }

  if (map.limits?.maxCorrectionRounds !== 2) errors.push('limits.maxCorrectionRounds must be 2')
  if (!Number.isInteger(map.limits?.maxParallelScenes) || map.limits.maxParallelScenes < 1 || map.limits.maxParallelScenes > 4) errors.push('limits.maxParallelScenes must be 1 through 4')
  if (map.limits?.requirePilotApproval !== true) errors.push('limits.requirePilotApproval must be true')
  if (map.limits?.sceneAgentsMayEditSharedFoundation !== false) errors.push('sceneAgentsMayEditSharedFoundation must be false')
  if (stage === 'close' && map.waves?.some((wave) => wave.status !== 'completed')) errors.push('close requires every wave completed')
  return errors
}

async function main() {
  const args = process.argv.slice(2)
  const file = resolve(args[0] || 'editorial/quality/transform-map.json')
  const stageIndex = args.indexOf('--stage')
  const stage = stageIndex === -1 ? 'plan' : args[stageIndex + 1]
  const map = JSON.parse(await readFile(file, 'utf8'))
  const errors = validateTransformMap(map, { stage })
  if (errors.length) {
    console.error(`INVALID TRANSFORM MAP: ${errors.join('; ')}`)
    process.exitCode = 1
    return
  }
  console.log(`VALID TRANSFORM MAP: stage=${stage}; waves=${map.waves.length}; pilot=${map.pilot.status}/${map.pilot.verdict}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
