import { YAML } from 'bun'
import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { scripts } from '../package.json'

test('tracked project files have no shared service or hosting references', () => {
  const files = execFileSync('git', ['ls-files', '-z'], {
    encoding: 'utf8',
  }).split('\0')
  const forbidden = [
    /\b(vault|openbao)\b|\b(VAULT|BAO)_|@pkgs\//i,
    /\/personal\b|\bpersonal\s+(infra|workstation|commands)\b/i,
    /@neondatabase\/serverless|\bRAILWAY_/i,
    /chrisvouga|crvouga|moviefinder\.app\b|ghcr\.io/i,
    /fly\.toml|flyctl|fly\.(dev|io)|\b(FLY|CLOUDFLARE)_|api\.cloudflare\.com/i,
  ]
  const violations = files.filter((file) => {
    if (!file || file === 'tests/independence.test.ts') return false
    const content = readFileSync(file, 'utf8')
    return forbidden.some(
      (pattern) => pattern.test(file) || pattern.test(content),
    )
  })
  expect(violations).toEqual([])
})

test('CI only installs and checks, with read-only repository access', () => {
  const dir = '.github/workflows'
  expect(readdirSync(dir).filter((file) => /\.ya?ml$/.test(file))).toEqual([
    'ci.yml',
  ])
  const source = readFileSync(`${dir}/ci.yml`, 'utf8')
  const ci = YAML.parse(source) as {
    permissions: unknown
    jobs: {
      check: { permissions?: unknown; steps: { run?: string; uses?: string }[] }
    }
  }
  expect(ci.permissions).toEqual({ contents: 'read' })
  expect(Object.keys(ci.jobs)).toEqual(['check'])
  expect(ci.jobs.check.permissions).toBeUndefined()
  expect(source).not.toMatch(/\bsecrets\b|id-token|deploy|migrat/i)
  expect(ci.jobs.check.steps.map((step) => step.run ?? step.uses)).toEqual([
    expect.stringMatching(/^actions\/checkout@/),
    expect.stringMatching(/^oven-sh\/setup-bun@/),
    'bun install --frozen-lockfile',
    'bun run check',
  ])
})

test('schema changes require the explicit migration task', () => {
  const { migrate, ...otherScripts } = scripts
  expect(migrate).toBe('bun scripts/migrate.ts')
  expect(JSON.stringify(otherScripts)).not.toMatch(/migrat|deploy/i)
  expect(readFileSync('Dockerfile', 'utf8')).not.toMatch(/migrat|deploy/i)
})
