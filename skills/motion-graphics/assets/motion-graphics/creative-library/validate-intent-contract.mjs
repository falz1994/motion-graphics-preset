#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const INTENT_ACTIONS = Object.freeze([
  'research',
  'brief',
  'script',
  'storyboard',
  'visual-direction',
  'pilot',
  'composition',
  'render',
  'audio',
  'publish',
  'delegation',
  'scaffold',
])

const ACTION_SET = new Set(INTENT_ACTIONS)
const text = (value) => typeof value === 'string' && value.trim().length > 0
const textArray = (value, allowEmpty = true) => Array.isArray(value)
  && (allowEmpty || value.length > 0)
  && value.every(text)

export function validateIntentContract(contract, { requireConfirmed = false } = {}) {
  const errors = []
  if (!contract || typeof contract !== 'object' || Array.isArray(contract)) return ['contract must be an object']
  if (contract.schemaVersion !== 1) errors.push('schemaVersion must be 1')
  if (!Number.isInteger(contract.contractVersion) || contract.contractVersion < 1) {
    errors.push('contractVersion must be a positive integer')
  }
  if (!['draft', 'awaiting-confirmation', 'confirmed'].includes(contract.status)) {
    errors.push('status must be draft, awaiting-confirmation or confirmed')
  }
  if (requireConfirmed && contract.status !== 'confirmed') errors.push('material work requires status confirmed')

  for (const field of ['literal', 'objective', 'deliverableNow', 'audience', 'duration', 'format', 'visualDirection']) {
    if (!text(contract.request?.[field])) errors.push(`request.${field} must be non-empty text`)
  }

  const allowed = contract.scope?.allowedActions
  const forbidden = contract.scope?.forbiddenActions
  for (const [name, values] of [['allowedActions', allowed], ['forbiddenActions', forbidden]]) {
    if (!Array.isArray(values)) {
      errors.push(`scope.${name} must be an array`)
      continue
    }
    if (new Set(values).size !== values.length) errors.push(`scope.${name} cannot contain duplicates`)
    values.forEach((action) => {
      if (!ACTION_SET.has(action)) errors.push(`scope.${name} contains unknown action: ${String(action)}`)
    })
  }
  if (Array.isArray(allowed) && Array.isArray(forbidden)) {
    const overlap = allowed.filter((action) => forbidden.includes(action))
    if (overlap.length) errors.push(`allowedActions and forbiddenActions overlap: ${overlap.join(', ')}`)
    const declared = new Set([...allowed, ...forbidden])
    const missing = INTENT_ACTIONS.filter((action) => !declared.has(action))
    if (missing.length) errors.push(`every action must be explicitly allowed or forbidden; missing: ${missing.join(', ')}`)
  }

  if (!textArray(contract.scope?.allowedPaths)) errors.push('scope.allowedPaths must be an array of relative paths')
  for (const path of contract.scope?.allowedPaths || []) {
    if (path.startsWith('/') || path.includes('..') || path.includes('*') || path.includes('\\')) {
      errors.push(`allowed path must be relative, normalized and non-glob: ${path}`)
    }
  }
  if (!textArray(contract.scope?.nonGoals)) errors.push('scope.nonGoals must be an array of non-empty text')
  if (!textArray(contract.scope?.acceptanceCriteria, false)) {
    errors.push('scope.acceptanceCriteria must contain at least one criterion')
  }
  const materialFileActions = (allowed || []).filter((action) =>
    ['research', 'brief', 'script', 'storyboard', 'visual-direction', 'pilot', 'composition', 'render', 'audio', 'publish', 'scaffold'].includes(action),
  )
  if (materialFileActions.length && (contract.scope?.allowedPaths || []).length === 0) {
    errors.push('allowedPaths must be non-empty when file-producing actions are allowed')
  }

  const clarification = contract.clarification || {}
  for (const field of ['materialAmbiguities', 'questionsAsked', 'answers']) {
    if (!textArray(clarification[field])) errors.push(`clarification.${field} must be an array of non-empty text`)
  }
  if ((clarification.questionsAsked || []).length > 3) errors.push('clarification.questionsAsked cannot exceed three questions')
  if ((clarification.answers || []).length > (clarification.questionsAsked || []).length) {
    errors.push('clarification.answers cannot outnumber questionsAsked')
  }

  const confirmation = contract.confirmation || {}
  if (!['none', 'explicit-request', 'clarified'].includes(confirmation.mode)) errors.push('confirmation.mode is invalid')
  if (typeof confirmation.evidence !== 'string') errors.push('confirmation.evidence must be text')
  if (confirmation.confirmedAt !== null && !text(confirmation.confirmedAt)) errors.push('confirmation.confirmedAt must be text or null')
  if (contract.status === 'confirmed') {
    if (!['explicit-request', 'clarified'].includes(confirmation.mode)) errors.push('confirmed contract requires explicit-request or clarified confirmation')
    if (!text(confirmation.evidence)) errors.push('confirmed contract requires literal user evidence')
    if (!text(confirmation.confirmedAt)) errors.push('confirmed contract requires confirmedAt')
    if ((clarification.materialAmbiguities || []).length > 0 && confirmation.mode !== 'clarified') {
      errors.push('material ambiguities require clarified confirmation')
    }
    if (confirmation.mode === 'clarified' && (clarification.answers || []).length !== (clarification.questionsAsked || []).length) {
      errors.push('clarified confirmation requires one answer per question')
    }
  } else {
    if (confirmation.mode !== 'none') errors.push('unconfirmed contract must use confirmation.mode none')
    if (confirmation.confirmedAt !== null) errors.push('unconfirmed contract must use confirmedAt null')
  }

  const change = contract.changeControl || {}
  if (!textArray(change.reconfirmOn, false)) errors.push('changeControl.reconfirmOn must name at least one trigger')
  if (typeof change.reason !== 'string') errors.push('changeControl.reason must be text')
  if (contract.contractVersion === 1) {
    if (change.supersedes !== null) errors.push('contractVersion 1 must use changeControl.supersedes null')
  } else {
    if (change.supersedes !== contract.contractVersion - 1) {
      errors.push('a revised contract must supersede the immediately previous version')
    }
    if (!text(change.reason)) errors.push('a revised contract requires a changeControl.reason')
  }

  return errors
}

async function main() {
  const contractPath = process.argv[2]
  const requireConfirmed = process.argv.includes('--require-confirmed')
  if (!contractPath || contractPath.startsWith('--')) {
    console.error('Usage: node validate-intent-contract.mjs <intent-contract.json> [--require-confirmed]')
    process.exit(2)
  }
  let contract
  try {
    contract = JSON.parse(await readFile(resolve(contractPath), 'utf8'))
  } catch (error) {
    console.error(`INVALID JSON: ${error.message}`)
    process.exit(1)
  }
  const errors = validateIntentContract(contract, { requireConfirmed })
  if (errors.length) {
    console.error(`INVALID INTENT CONTRACT (${errors.length})`)
    errors.forEach((error) => console.error(`- ${error}`))
    process.exit(1)
  }
  console.log(`VALID INTENT CONTRACT v${contract.contractVersion}: ${contract.request.deliverableNow} (${contract.status})`)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main()
