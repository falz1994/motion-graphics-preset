import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, access, rm } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const preset = join(root, 'preset/motion-graphics')

test('el prompt se inyecta y conserva las reglas generales sin identidad privada', async () => {
  const mod = await import(pathToFileURL(join(preset, 'video-prompt.js')))
  let section
  mod.apply({ systemPrompt: { section: value => { section = value } } })
  assert.equal(section.name, 'preset:motion-graphics')
  assert.match(section.text, /preview/i)
  assert.match(section.text, /beat/i)
  assert.doesNotMatch(section.text, /\/home\//i)
})

test('el instalador copia el preset y evita sobrescribir', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'motion-preset-test-'))
  try {
    const run = () => spawnSync('bash', [join(root, 'scripts/install-dsh.sh')], { env: { ...process.env, DSH_PRESETS_DIR: dir }, encoding: 'utf8' })
    assert.equal(run().status, 0)
    for (const file of ['preset.yml', 'agent.cordis.yml', 'inherit-composition.js', 'video-prompt.js']) await access(join(dir, 'motion-graphics', file))
    assert.equal(run().status, 1)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('el adaptador carga el standard del runtime cuando DSH está disponible', async t => {
  if (spawnSync('which', ['dsh']).status !== 0 && !process.env.DSH_RUNTIME_ROOT) return t.skip('DSH no está instalado')
  const mod = await import(pathToFileURL(join(preset, 'inherit-composition.js')))
  let rows
  const ctx = {
    baseUrl: pathToFileURL(preset + '/').href,
    extend: () => ({ plugin: (_group, config) => { rows = config; return Promise.resolve() } }),
  }
  const dispose = await mod.apply(ctx, { path: 'runtime:standard', patches: [] })
  assert.ok(Array.isArray(rows) && rows.length > 0)
  assert.equal(typeof dispose, 'function')
  dispose()
})
