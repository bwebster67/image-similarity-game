import { readFileSync } from 'node:fs'
import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import type { EmbeddingProfile, ImageReview, ImportCatalog, ImportProvenance, ImportRights } from '../../schemas/import-catalog-v1'

// These schemas and Python-produced self-authored examples are read only in tests.
// No local catalog or embedding enters the application dependency graph.
const schema = (name: string): object => JSON.parse(readFileSync(`pipeline/matchbox_data/schemas/${name}-v1.schema.json`, 'utf8'))
const examples: unknown = JSON.parse(readFileSync('tests/fixtures/import-contract-v1.json', 'utf8'))
const ajv = new Ajv2020({ allErrors: true, strict: true })
const catalog = ajv.compile<ImportCatalog>(schema('import-catalog'))
const provenance = ajv.compile<ImportProvenance>(schema('import-provenance'))
const profile = ajv.compile<EmbeddingProfile>(schema('embedding-profile'))
const rights = ajv.compile<ImportRights>(schema('import-rights'))
const review = ajv.compile<ImageReview>(schema('image-review'))

describe('offline catalog cross-language contracts', () => {
  it('accepts the Python importer example under the shared schemas and TS types', () => {
    expect(typeof examples === 'object' && examples !== null && 'catalog' in examples && 'provenance' in examples).toBe(true)
    if (typeof examples !== 'object' || examples === null || !('catalog' in examples) || !('provenance' in examples)) throw new Error('Missing contract examples')
    const value = examples.catalog
    const evidence = examples.provenance
    expect(catalog(value), JSON.stringify(catalog.errors)).toBe(true)
    expect(provenance(evidence), JSON.stringify(provenance.errors)).toBe(true)
    if (!catalog(value) || !provenance(evidence)) throw new Error('Invalid examples')
    expect(profile(evidence.profile)).toBe(true)
    expect(rights(value.rights)).toBe(true)
    expect(review(evidence.review)).toBe(true)
    expect(value.embedding.dimensions).toBe(2)
    expect(value.embedding.negativeCoordinates).toBe(1)
    expect(value.embedding.metricConfig).toEqual(evidence.profile.metricConfig)
    expect(value.counts.eligible).toBe(1)
    expect(value.publicReleaseApproved).toBe(false)
  })

  it('rejects unsafe paths, unsupported versions and missing rights', () => {
    if (typeof examples !== 'object' || examples === null || !('catalog' in examples)) throw new Error('Missing example')
    const value = examples.catalog
    if (!catalog(value)) throw new Error('Invalid example')
    expect(catalog({ ...value, schemaVersion: 99 })).toBe(false)
    expect(catalog({ ...value, provenancePath: '../private.json' })).toBe(false)
    expect(catalog({ ...value, rights: {} })).toBe(false)
    expect(profile({ dimensions: 49 })).toBe(false)
  })
})
