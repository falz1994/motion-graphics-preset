#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const matrixPath = process.argv[2]
const contractPath = process.argv[3]
if (!matrixPath) {
  console.error('Usage: node validate-coverage-matrix.mjs <coverage-matrix.json> [change-contract.json]')
  process.exit(2)
}

const load = async (path) => JSON.parse(await readFile(resolve(path), 'utf8'))
let matrix
let contract
try {
  matrix = await load(matrixPath)
  if (contractPath) contract = await load(contractPath)
} catch (error) {
  console.error(`INVALID JSON: ${error.message}`)
  process.exit(1)
}

const errors = []
const text = (value) => typeof value === 'string' && value.trim().length > 0
if (matrix.version !== 1) errors.push('version must be 1')

const requirements = Array.isArray(matrix.contractRequirements) ? matrix.contractRequirements : []
const scenes = Array.isArray(matrix.scenes) ? matrix.scenes : []
const entries = Array.isArray(matrix.entries) ? matrix.entries : []
if (!requirements.length || new Set(requirements).size !== requirements.length) errors.push('contractRequirements must be a non-empty unique list')
if (!scenes.length || new Set(scenes).size !== scenes.length) errors.push('scenes must be a non-empty unique list')
if (!entries.length) errors.push('entries must not be empty')

if (contract) {
  const contractIds = (contract.requirements || []).map((item) => item.id)
  const missing = contractIds.filter((id) => !requirements.includes(id))
  const unknown = requirements.filter((id) => !contractIds.includes(id))
  if (missing.length) errors.push(`matrix omits contract requirements: ${missing.join(', ')}`)
  if (unknown.length) errors.push(`matrix names requirements absent from contract: ${unknown.join(', ')}`)
}

const coveredRequirements = new Set()
const coveredScenes = new Set()
const pairs = new Set()
for (const [index, entry] of entries.entries()) {
  const label = `entries[${index}]`
  if (!requirements.includes(entry?.requirementId)) errors.push(`${label}.requirementId is not declared`)
  if (!scenes.includes(entry?.sceneId)) errors.push(`${label}.sceneId is not declared`)
  if (!text(entry?.observable)) errors.push(`${label}.observable is required`)
  if (!['planned', 'passed', 'blocked'].includes(entry?.status)) errors.push(`${label}.status is invalid`)
  if (!['script-reviewer', 'visual-reviewer', 'technical-reviewer', 'final-judge'].includes(entry?.reviewerRole)) errors.push(`${label}.reviewerRole is invalid`)
  if (!Array.isArray(entry?.evidence)) errors.push(`${label}.evidence must be an array`)
  if (entry?.status === 'passed' && (!entry.evidence?.length || entry.evidence.some((item) => !text(item)))) errors.push(`${label} passed without evidence`)
  const pair = `${entry?.requirementId}::${entry?.sceneId}`
  if (pairs.has(pair)) errors.push(`duplicate requirement/scene pair: ${pair}`)
  pairs.add(pair)
  coveredRequirements.add(entry?.requirementId)
  coveredScenes.add(entry?.sceneId)
}

for (const id of requirements) if (!coveredRequirements.has(id)) errors.push(`requirement has no scene coverage: ${id}`)
for (const id of scenes) if (!coveredScenes.has(id)) errors.push(`scene has no requirement coverage: ${id}`)

if (errors.length) {
  console.error(`INVALID COVERAGE MATRIX (${errors.length})`)
  errors.forEach((error) => console.error(`- ${error}`))
  process.exit(1)
}

console.log(`VALID COVERAGE MATRIX: ${requirements.length} requirement(s), ${scenes.length} scene(s), ${entries.length} mapping(s)`)
