import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit'], { stdio: 'inherit' })
execFileSync(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'build'], {
  stdio: 'inherit', env: { ...process.env, MATCHBOX_LOCAL_BUILD: '1' },
})
