import { createHash } from 'node:crypto'
import { cpSync, lstatSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function json(path: string): unknown { return JSON.parse(readFileSync(path, 'utf8')) }
function sha(path: string): string { return createHash('sha256').update(readFileSync(path)).digest('hex') }

export function listFiles(root: string): string[] {
  const paths: string[] = []
  function visit(relative: string) {
    for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
      const path = relative ? `${relative}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) throw new Error(`Symlink is not allowed in a release: ${path}`)
      if (entry.isDirectory()) visit(path)
      else if (entry.isFile()) paths.push(path)
      else throw new Error(`Unsupported release file: ${path}`)
    }
  }
  visit('')
  return paths.sort()
}

export function fixtureFiles(project: string): Map<string, string> {
  const manifest = json(join(project, 'tests/fixtures/provenance.json'))
  if (!object(manifest) || manifest.rights !== 'project-authored-fixture' || !Array.isArray(manifest.files)) throw new Error('Missing fixture authorship/allowlist.')
  const files = new Map<string, string>()
  for (const entry of manifest.files) {
    if (!object(entry) || typeof entry.path !== 'string' || typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error('Invalid fixture provenance entry.')
    if (!entry.path.startsWith('public/demo/')) continue
    if (!/^public\/demo\/(?:assets\/)?[a-z0-9-]+\.(?:json|svg)$/.test(entry.path) || files.has(entry.path.slice('public/'.length))) throw new Error('Unsafe/duplicate fixture allowlist path.')
    if (lstatSync(join(project, entry.path)).isSymbolicLink() || sha(join(project, entry.path)) !== entry.sha256) throw new Error(`Fixture checksum mismatch: ${entry.path}`)
    files.set(entry.path.slice('public/'.length), entry.sha256)
  }
  if (!files.size) throw new Error('Empty fixture allowlist.')
  return files
}

export function stageFixtures(project: string, destination: string): void {
  for (const path of fixtureFiles(project).keys()) {
    const target = join(destination, path)
    mkdirSync(dirname(target), { recursive: true })
    cpSync(join(project, 'public', path), target)
  }
}

export function readLocalPointer(path: string): { schemaVersion: 1; bundleId: string } {
  const value = json(path)
  if (!object(value) || value.schemaVersion !== 1 || typeof value.bundleId !== 'string' || !/^bundle-[a-f0-9]{64}$/.test(value.bundleId) || Object.keys(value).length !== 2) throw new Error('Invalid local library reference; run npm run stage:local.')
  return { schemaVersion: 1, bundleId: value.bundleId }
}

export function auditBuild(project: string, output: string, profile: 'fixture' | 'local') {
  const allowed = new Map<string, string | null>([['index.html', null]])
  for (const [path, hash] of fixtureFiles(project)) allowed.set(path, hash)
  const html = readFileSync(join(output, 'index.html'), 'utf8')
  let applicationAssets = 0
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const path = match[1]
    if (!path || !/^\/assets\/[a-zA-Z0-9_-]+\.(?:js|css)$/.test(path)) throw new Error('Unexpected entry-page resource.')
    allowed.set(path.slice(1), null)
    applicationAssets += 1
  }
  if (applicationAssets < 2) throw new Error('Application JS/CSS is missing.')
  let bundleId: string | null = null
  if (profile === 'local') {
    bundleId = readLocalPointer(join(output, 'generated/local.json')).bundleId
    const base = `generated/${bundleId}/`
    const manifest = json(join(output, base, 'manifest.json'))
    if (!object(manifest) || manifest.bundleId !== bundleId || !Array.isArray(manifest.files)) throw new Error('Invalid local bundle manifest.')
    allowed.set('generated/local.json', null)
    allowed.set(`${base}manifest.json`, null)
    for (const file of manifest.files) {
      if (!object(file) || typeof file.path !== 'string' || typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256) ||
          !/^(?:(?:index|catalog|provenance)\.json|(?:puzzles|explanations)\/puzzle-[a-f0-9]{64}\.json|assets\/[a-f0-9]{64}\.webp)$/.test(file.path)) throw new Error('Unexpected local bundle artifact.')
      const path = `${base}${file.path}`
      if (allowed.has(path)) throw new Error('Duplicate local bundle file.')
      allowed.set(path, file.sha256)
    }
  }
  const actual = listFiles(resolve(output))
  if (actual.length !== allowed.size || actual.some((path) => !allowed.has(path))) throw new Error('Release contains unexpected or missing files; raw/private/unapproved artifacts are not allowed.')
  const files = actual.map((path) => {
    const full = join(output, path)
    const hash = sha(full)
    const expected = allowed.get(path)
    if (expected && hash !== expected) throw new Error(`Release checksum mismatch: ${path}`)
    return { path, sha256: hash, bytes: lstatSync(full).size }
  })
  return { schemaVersion: 1, profile, publicReleaseApproved: false, bundleId,
    fileCount: files.length, totalBytes: files.reduce((total, file) => total + file.bytes, 0),
    artifactSha256: createHash('sha256').update(JSON.stringify(files)).digest('hex'), files }
}
