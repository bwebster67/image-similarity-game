import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { auditBuild, stageFixtures, readLocalPointer } from '../../scripts/staticAssets'

const directories: string[] = []
afterEach(() => {
  for (const directory of directories.splice(0)) {
    if (dirname(realpathSync(directory)) !== realpathSync(tmpdir()) || !basename(directory).startsWith('matchbox-release-')) throw new Error('Unsafe temporary cleanup target')
    rmSync(directory, { recursive: true, force: true })
  }
})
function setup() {
  const project = mkdtempSync(join(tmpdir(), 'matchbox-release-')); directories.push(project)
  mkdirSync(join(project, 'tests/fixtures'), { recursive: true }); mkdirSync(join(project, 'public/demo'), { recursive: true })
  const content = '{"selfAuthored":true}\n'
  writeFileSync(join(project, 'public/demo/example.json'), content)
  writeFileSync(join(project, 'public/demo/private.csv'), 'must not enter build')
  writeFileSync(join(project, 'tests/fixtures/provenance.json'), JSON.stringify({ rights: 'project-authored-fixture', files: [
    { path: 'public/demo/example.json', sha256: createHash('sha256').update(content).digest('hex') },
  ] }))
  const output = join(project, 'dist'); mkdirSync(join(output, 'assets'), { recursive: true })
  writeFileSync(join(output, 'index.html'), '<script src="/assets/app.js"></script><link href="/assets/app.css">')
  writeFileSync(join(output, 'assets/app.js'), '/* self-authored */'); writeFileSync(join(output, 'assets/app.css'), 'body{}')
  return { project, output }
}

test('fixture staging copies only authored checksummed files and yields a reproducible release fingerprint', () => {
  const { project, output } = setup(); stageFixtures(project, output)
  const report = auditBuild(project, output, 'fixture')
  expect(report.files.map((file) => file.path)).not.toContain('demo/private.csv')
  expect(report.fileCount).toBe(4)
  expect(auditBuild(project, output, 'fixture').artifactSha256).toBe(report.artifactSha256)
  expect(report.publicReleaseApproved).toBe(false)
})

test('a modified source fixture cannot be silently approved by the build', () => {
  const { project, output } = setup()
  writeFileSync(join(project, 'public/demo/example.json'), '{"unexpected":"change"}')
  expect(() => stageFixtures(project, output)).toThrow('checksum')
})

test('duplicate fixture allowlist entries are rejected', () => {
  const { project, output } = setup()
  const content = readFileSync(join(project, 'public/demo/example.json'))
  const entry = { path: 'public/demo/example.json', sha256: createHash('sha256').update(content).digest('hex') }
  writeFileSync(join(project, 'tests/fixtures/provenance.json'), JSON.stringify({ rights: 'project-authored-fixture', files: [entry, entry] }))
  expect(() => stageFixtures(project, output)).toThrow('duplicate')
})

test('raw data and unknown files fail the final build audit even when staging was valid', () => {
  const { project, output } = setup(); stageFixtures(project, output)
  writeFileSync(join(output, 'weights.npy'), 'private matrix')
  expect(() => auditBuild(project, output, 'fixture')).toThrow('unexpected')
})

test('modified staged assets, missing local data and unsafe local references are rejected', () => {
  const { project, output } = setup(); stageFixtures(project, output)
  writeFileSync(join(output, 'demo/example.json'), 'corrupted')
  expect(() => auditBuild(project, output, 'fixture')).toThrow('checksum')
  expect(() => auditBuild(project, output, 'local')).toThrow()
  const pointer = join(project, 'pointer.json'); writeFileSync(pointer, JSON.stringify({ schemaVersion: 1, bundleId: '../private' }))
  expect(() => readLocalPointer(pointer)).toThrow('Invalid')
})
