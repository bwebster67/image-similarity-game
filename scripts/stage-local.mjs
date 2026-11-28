import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const source = resolve(process.argv[2] ?? 'data/work/bundles/wrangled-review-final-v1')
const python = process.env.MATCHBOX_PYTHON ?? resolve(process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python')
function validate(path) { execFileSync(python, ['-m', 'matchbox_data', 'validate', '--bundle', path], { stdio: 'inherit' }) }
validate(source)
const index = JSON.parse(readFileSync(join(source, 'index.json'), 'utf8'))
if (typeof index.bundleId !== 'string' || !/^bundle-[a-f0-9]{64}$/.test(index.bundleId)) throw new Error('Invalid bundle identity')
const generated = resolve('public/generated')
const destination = join(generated, index.bundleId)
mkdirSync(generated, { recursive: true })
if (!existsSync(destination)) cpSync(source, destination, { recursive: true, force: false, errorOnExist: true })
validate(destination)
if (JSON.parse(readFileSync(join(destination, 'index.json'), 'utf8')).bundleId !== index.bundleId) throw new Error('Staged bundle identity does not match its directory')
const pointer = { schemaVersion: 1, bundleId: index.bundleId }
const temporary = join(generated, `.local-${randomUUID()}.json`)
writeFileSync(temporary, JSON.stringify(pointer, null, 2) + '\n')
renameSync(temporary, join(generated, 'local.json'))
process.stdout.write('Real-photo puzzles staged. Open the app normally, or use ?mode=real.\n')
