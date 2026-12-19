import { defineConfig } from '@playwright/test'
import config from './playwright.config'

export default defineConfig({
  ...config,
  testDir: './tests/tabletop',
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173/tabletop.html',
    reuseExistingServer: true,
  },
  use: { ...config.use, baseURL: 'http://127.0.0.1:5173' },
})
