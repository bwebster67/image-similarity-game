import type { StoragePort } from '../../src/data/progressRepository'

export class TestStorage implements StoragePort {
  readonly values = new Map<string, string>()
  blocked = false
  quota = false
  dropWrites = false
  getItem(key: string) {
    if (this.blocked) throw new Error('Storage access denied')
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (this.blocked || this.quota) throw new Error('Storage write failed')
    if (!this.dropWrites) this.values.set(key, value)
  }
  removeItem(key: string) {
    if (this.blocked) throw new Error('Storage access denied')
    this.values.delete(key)
  }
}
