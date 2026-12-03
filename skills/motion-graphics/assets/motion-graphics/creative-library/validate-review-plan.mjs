#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const roleTools = new Map([
  ['script-reviewer', 'hf_script_reviewer'],
  ['visual-reviewer', 'hf_visual_reviewer'],
  ['technical-reviewer', 'hf_technical_reviewer'],
  ['final-judge', 'hf_final_judge'],
  ['adversarial-judge', 'hf_adversarial_judge'],
])
const inheritedRoute = 'session-selected'

export function validateReviewPlan(plan, { stage = null, requireApproved = false } = {}) {
  const errors = []

  if (stage && !['pre-edit', 'close'].includes(stage)) errors.push('stage must be pre-edit or close')
  if (requireApproved && stage !== 'close') errors.push('--require-approved requires --stage close')

  if (plan.version !== 4) errors.push('version must be 4')
  if (!['planned', 'completed'].includes(plan.phase)) errors.push('phase must be planned or completed')
  if (stage === 'pre-edit' && plan.phase !== 'planned') errors.push('pre-edit stage requires phase planned')
  if (stage === 'close' && plan.phase !== 'completed') errors.push('close stage requires phase completed')

  const taskClasses = new Set(['consulta', 'investigacion', 'diagnostico', 'microcambio', 'cambio-acotado', 'produccion', 'juicio-explicito'])
  if (!taskClasses.has(plan.taskClass)) errors.push('taskClass is invalid')

  for (const name of ['affectedScenes', 'affectedFiles']) {
    if (!Number.isInteger(plan.scope?.[name]) || plan.scope[name] < 0) errors.push(`scope.${name} must be a non-negative integer`)
  }
  for (const name of ['touchesRootTimeline', 'changesTiming', 'changesCamera', 'changesRender', 'reconstructsComposition', 'continuationOfOpenRequest']) {
    if (typeof plan.scope?.[name] !== 'boolean') errors.push(`scope.${name} must be boolean`)
  }

  const productionByScope = Boolean(
    plan.scope?.affectedScenes >= 3 ||
    plan.scope?.touchesRootTimeline ||
    plan.scope?.changesTiming ||
    plan.scope?.changesCamera ||
    plan.scope?.changesRender ||
    plan.scope?.reconstructsComposition
  )
  const boundedByScope = Boolean(
    productionByScope ||
    plan.scope?.affectedScenes >= 2 ||
    plan.scope?.affectedFiles >= 2
  )
  if (plan.taskClass === 'microcambio' && boundedByScope) {
    errors.push('microcambio cannot affect multiple scenes/files or production-level scope')
  }
  if (plan.taskClass === 'cambio-acotado' && productionByScope) {
    errors.push('production-level scope requires taskClass produccion')
  }
  if (productionByScope && !['produccion', 'juicio-explicito'].includes(plan.taskClass)) {
    errors.push('scope requires produccion')
  }

  for (const name of ['script', 'facts', 'visual', 'motion', 'technical']) {
    if (typeof plan.dimensions?.[name] !== 'boolean') errors.push(`dimensions.${name} must be boolean`)
  }

  if (!['preserve', 'transform'].includes(plan.visualMode)) errors.push('visualMode must be preserve or transform')
  if (!['main', 'hf_producer', 'hf_scene_transformer'].includes(plan.producer?.kind)) errors.push('producer.kind must be main, hf_producer or hf_scene_transformer')
  if (plan.producer?.kind !== 'main' && (plan.producer?.provider !== inheritedRoute || plan.producer?.model !== inheritedRoute)) {
    errors.push('delegated producer must inherit the session-selected route')
  }
  if (plan.producer?.kind === 'main' && (plan.producer?.provider !== 'session-main' || plan.producer?.model !== 'session-main')) {
    errors.push('main producer route must be session-main/session-main')
  }
  if (!['pending', 'completed', 'failed'].includes(plan.producer?.status)) errors.push('producer.status is invalid')
  if (!Array.isArray(plan.producer?.evidence)) errors.push('producer.evidence must be an array')
  if (plan.phase === 'planned' && plan.producer?.status !== 'pending') errors.push('planned review requires pending producer')
  if (plan.phase === 'completed') {
    if (plan.producer?.status !== 'completed') errors.push('completed review requires completed producer')
    if (!Array.isArray(plan.producer?.evidence) || plan.producer.evidence.length < 2) {
      errors.push('completed producer requires material diff and test evidence')
    }
  }
  if (plan.producer?.kind !== 'main' && plan.phase === 'completed' && (!Array.isArray(plan.producer.invocationIds) || plan.producer.invocationIds.length === 0)) {
    errors.push('completed delegated production requires producer.invocationIds')
  }

  const direction = plan.creativeDirection || {}
  if (!['none', 'hf_art_director'].includes(direction.kind)) errors.push('creativeDirection.kind is invalid')
  if (direction.kind === 'hf_art_director' && (direction.provider !== inheritedRoute || direction.model !== inheritedRoute)) errors.push('art director must inherit the session-selected route')
  if (direction.kind === 'none' && (direction.provider !== 'none' || direction.model !== 'none')) errors.push('empty creative direction must use none/none')
  if (!['not-required', 'pending', 'completed', 'failed'].includes(direction.status)) errors.push('creativeDirection.status is invalid')
  if (!Array.isArray(direction.evidence)) errors.push('creativeDirection.evidence must be an array')
  if (plan.visualMode === 'preserve' && (direction.kind !== 'none' || direction.status !== 'not-required')) errors.push('preserve mode must not activate an art director')
  if (plan.visualMode === 'transform') {
    if (direction.kind !== 'hf_art_director') errors.push('transform mode requires hf_art_director')
    if (plan.producer?.kind !== 'hf_scene_transformer') errors.push('transform mode requires hf_scene_transformer')
    if (!requiredTransformEvidence(plan)) errors.push('transform mode requires transform-map evidence')
    if (plan.phase === 'planned' && !['pending', 'completed'].includes(direction.status)) errors.push('planned transform requires pending or completed art director')
    if (plan.phase === 'planned' && direction.status === 'completed' && (!direction.invocationId || direction.evidence.length < 2)) {
      errors.push('completed art direction before fan-out requires invocationId, spec and pilot evidence')
    }
    if (plan.phase === 'completed') {
      if (direction.status !== 'completed' || !direction.invocationId) errors.push('completed transform requires art director invocationId')
      if (!Array.isArray(direction.evidence) || direction.evidence.length < 2) errors.push('completed art direction requires spec and pilot evidence')
    }
  }

  const required = Array.isArray(plan.requiredRoles) ? plan.requiredRoles : []
  if (new Set(required).size !== required.length) errors.push('requiredRoles must be unique')
  for (const role of required) if (!roleTools.has(role)) errors.push(`unknown required role: ${role}`)

  const complex = ['cambio-acotado', 'produccion', 'juicio-explicito'].includes(plan.taskClass)
  if (plan.taskClass === 'produccion' && !['hf_producer', 'hf_scene_transformer'].includes(plan.producer?.kind)) {
    errors.push('produccion requires a delegated producer')
  }
  if (complex) {
    for (const role of ['technical-reviewer', 'final-judge']) {
      if (!required.includes(role)) errors.push(`${plan.taskClass} requires ${role}`)
    }
  }
  if ((plan.dimensions?.script || plan.dimensions?.facts) && complex && !required.includes('script-reviewer')) {
    errors.push('script or facts changes require script-reviewer')
  }
  if ((plan.dimensions?.visual || plan.dimensions?.motion) && complex && !required.includes('visual-reviewer')) {
    errors.push('visual or motion changes require visual-reviewer')
  }
  if ((plan.scope?.changesTiming || plan.scope?.touchesRootTimeline) && (!plan.dimensions?.motion || !plan.dimensions?.technical)) {
    errors.push('timeline or timing changes require motion and technical dimensions')
  }
  if (plan.taskClass === 'juicio-explicito' && !required.includes('adversarial-judge')) {
    errors.push('juicio-explicito requires adversarial-judge')
  }

  const executions = Array.isArray(plan.executions) ? plan.executions : []
  const byRole = new Map()
  for (const execution of executions) {
    if (!roleTools.has(execution.role)) {
      errors.push(`unknown execution role: ${String(execution.role)}`)
      continue
    }
    if (typeof execution.tool !== 'string' || !execution.tool.trim()) errors.push(`${execution.role} must specify a tool`)
    if (!execution.provider || !execution.model) errors.push(`${execution.role} must specify a provider and model`)
    if (execution.independentContext !== true) errors.push(`${execution.role} must use an independent context`)
    if (byRole.has(execution.role)) errors.push(`duplicate execution role: ${execution.role}`)
    byRole.set(execution.role, execution)
  }
  for (const role of required) if (!byRole.has(role)) errors.push(`missing execution for ${role}`)

  if (plan.phase === 'completed') {
    const invocationIds = []
    for (const role of required) {
      const execution = byRole.get(role)
      if (!execution) continue
      if (execution.status !== 'completed') errors.push(`${role} must be completed`)
      if (!execution.invocationId) errors.push(`${role} requires invocationId`)
      else invocationIds.push(execution.invocationId)
      if (!['APROBADO', 'CORREGIR', 'BLOQUEADO', 'INCONCLUSO'].includes(execution.verdict)) errors.push(`${role} requires a final verdict`)
      if (!Array.isArray(execution.evidence) || execution.evidence.length === 0) errors.push(`${role} requires evidence`)
    }
    if (new Set(invocationIds).size !== invocationIds.length) errors.push('review invocationId values must be unique')
    if (!['APROBADO', 'CORREGIR', 'BLOQUEADO'].includes(plan.finalDecision?.verdict)) errors.push('completed plan requires final decision')
    if (!plan.finalDecision?.judgeInvocationId) errors.push('completed plan requires finalDecision.judgeInvocationId')
    const finalJudge = byRole.get('final-judge')
    if (finalJudge?.invocationId && plan.finalDecision?.judgeInvocationId !== finalJudge.invocationId) {
      errors.push('finalDecision.judgeInvocationId must match final-judge invocationId')
    }
    const reviewerVerdicts = required.map((role) => byRole.get(role)?.verdict)
    if (plan.finalDecision?.verdict === 'APROBADO' && reviewerVerdicts.some((verdict) => verdict !== 'APROBADO')) {
      errors.push('final decision cannot be APROBADO unless every required role approved')
    }
  }

  if (requireApproved && plan.finalDecision?.verdict !== 'APROBADO') {
    errors.push('successful delivery requires finalDecision APROBADO')
  }

  const round = plan.finalDecision?.round
  if (!Number.isInteger(round) || round < 0 || round > 2) errors.push('finalDecision.round must be an integer from 0 to 2')
  return errors
}

function requiredTransformEvidence(plan) {
  const evidence = [
    ...(Array.isArray(plan.creativeDirection?.evidence) ? plan.creativeDirection.evidence : []),
    ...(Array.isArray(plan.producer?.evidence) ? plan.producer.evidence : []),
  ]
  return evidence.some((item) => typeof item === 'string' && /transform-map\.json/.test(item))
}

async function main() {
  const args = process.argv.slice(2)
  const file = resolve(args[0] || 'editorial/quality/review-plan.json')
  const stageIndex = args.indexOf('--stage')
  const stage = stageIndex === -1 ? null : args[stageIndex + 1]
  const requireApproved = args.includes('--require-approved')
  const plan = JSON.parse(await readFile(file, 'utf8'))
  const errors = validateReviewPlan(plan, { stage, requireApproved })

  if (errors.length) {
    console.error(`INVALID REVIEW PLAN: ${errors.join('; ')}`)
    process.exitCode = 1
    return
  }

  const required = Array.isArray(plan.requiredRoles) ? plan.requiredRoles : []
  console.log(`VALID REVIEW PLAN: ${plan.taskClass}; phase=${plan.phase}; stage=${stage || 'base'}; roles=${required.join(',') || 'none'}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
