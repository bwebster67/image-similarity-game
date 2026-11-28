import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { stageFixtures, auditBuild, readLocalPointer } from './scripts/staticAssets.ts'

export default defineConfig(({ command }) => ({
  // Dev serves the installed local data. Builds stage an explicit allowlist;
  // an ordinary fixture build must never copy ignored local data by accident.
  publicDir: command === 'build' ? false : 'public',
  plugins: [react(), {
    name: 'matchbox-static-allowlist',
    closeBundle() {
      if (command !== 'build') return
      stageFixtures(resolve('.'), resolve('dist'))
      if (process.env.MATCHBOX_LOCAL_BUILD !== '1') { auditBuild(resolve('.'), resolve('dist'), 'fixture'); return }
      const pointer = readLocalPointer(resolve('public/generated/local.json'))
      const source = resolve('public/generated', pointer.bundleId)
      const python = process.env.MATCHBOX_PYTHON ?? resolve(process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python')
      execFileSync(python, ['-m', 'matchbox_data', 'validate', '--bundle', source], { stdio: 'inherit' })
      if (!existsSync(source)) throw new Error('Local bundle is unavailable.')
      const destination = resolve('dist/generated')
      mkdirSync(destination, { recursive: true })
      cpSync(source, join(destination, pointer.bundleId), { recursive: true })
      writeFileSync(join(destination, 'local.json'), JSON.stringify(pointer, null, 2) + '\n')
      auditBuild(resolve('.'), resolve('dist'), 'local')
    },
  }],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/testSetup.ts'],
  },
}))
