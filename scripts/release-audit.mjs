import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { auditBuild, readLocalPointer } from './staticAssets.ts'
const profile = process.argv[2] ?? 'fixture'
if (!['fixture', 'local'].includes(profile)) throw new Error('Use fixture or local; public release requires separate owner approval.')
const output = resolve(process.argv[3] ?? 'dist')
if (profile === 'local') {
  const pointer = readLocalPointer(join(output, 'generated/local.json'))
  const python = process.env.MATCHBOX_PYTHON ?? resolve(process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python')
  const validation = execFileSync(python, ['-m', 'matchbox_data', 'validate', '--bundle', join(output, 'generated', pointer.bundleId)], { encoding: 'utf8' })
  process.stderr.write(validation)
}
process.stdout.write(JSON.stringify(auditBuild(resolve('.'), output, profile), null, 2) + '\n')
