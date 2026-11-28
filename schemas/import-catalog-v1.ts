/** Offline-only import contract. The browser puzzle repository never loads this catalog. */
export interface MetricConfiguration {
  readonly operation: 'dot'
  readonly normalization: 'none'
  readonly quantization: { readonly version: 'signed-half-away-q1000-v1'; readonly scale: 1000; readonly rule: 'half-away-from-zero' }
}
export interface ImageSettings {
  readonly maxEdge: number
  readonly quality: number
  readonly maxPixels: number
  readonly maxSourceBytes: number
}
export interface EmbeddingProfile {
  readonly schemaVersion: 1
  readonly profileId: string
  readonly profileVersion: string
  readonly sourceVersion: string
  readonly expectedSha256: string
  readonly idColumn: string
  readonly dimensions: number
  readonly dimensionColumns: readonly string[]
  readonly expectedRows: number
  readonly coordinatePolicy: 'signed' | 'nonnegative'
  readonly metricConfig: MetricConfiguration
  readonly imageSettings: ImageSettings
}
export interface ImportArtifactRights {
  readonly rightsId: string
  readonly status: 'approved' | 'local-only' | 'unknown' | 'rejected'
  readonly license: string
  readonly allowLocalUse: boolean
  readonly allowRedistribution: boolean
  readonly allowDerivatives: boolean
  readonly source: string
  readonly attribution: string
  readonly evidence: string
  readonly reviewer: string
  readonly reviewDate: string
}
export interface ImportRights {
  readonly schemaVersion: 1
  readonly ownerPublicReleaseApproved: boolean
  readonly images: ImportArtifactRights
  readonly embedding: ImportArtifactRights
  readonly mapping: ImportArtifactRights
  readonly dimensionLabels: ImportArtifactRights
  readonly derivedWeights: ImportArtifactRights
}
export interface ImageReview {
  readonly schemaVersion: 1
  readonly reviewer: string
  readonly reviewDate: string
  readonly decisions: readonly { readonly conceptId: string; readonly sourceSha256: string; readonly status: 'approved' | 'excluded'; readonly reason: string }[]
}
export interface ImportAsset {
  readonly conceptId: string
  readonly label: string
  readonly sourceFile: string
  readonly imagePath: string
  readonly width: number
  readonly height: number
  readonly sourceWidth: number
  readonly sourceHeight: number
  readonly sourceSha256: string
  readonly sha256: string
  readonly sourceBytes: number
  readonly bytes: number
  readonly exifTransposed: boolean
  readonly iccConverted: boolean
  readonly rightsId: string
  readonly reviewStatus: 'approved' | 'excluded' | 'unreviewed'
  readonly reviewReason: string
  readonly eligible: boolean
}
export interface ImportCatalog {
  readonly schemaVersion: 1
  readonly catalogId: string
  readonly datasetVersion: string
  readonly importerVersion: string
  readonly releaseProfile: 'local'
  readonly publicReleaseApproved: false
  readonly embedding: {
    readonly profileId: string; readonly profileVersion: string; readonly sourceVersion: string
    readonly sourceSha256: string; readonly profileSha256: string; readonly mappingSha256: string
    readonly dimensions: number; readonly dimensionColumns: readonly string[]; readonly conceptIds: readonly string[]
    readonly vectorsPath: 'vectors.npy'; readonly vectorsSha256: string
    readonly coordinatePolicy: 'signed' | 'nonnegative'; readonly negativeCoordinates: number
    readonly metricConfig: MetricConfiguration
  }
  readonly provenancePath: 'provenance.json'
  readonly provenanceSha256: string
  readonly imageSettings: ImageSettings
  readonly rights: ImportRights
  readonly assets: readonly ImportAsset[]
  readonly rejections: readonly { readonly conceptId: string; readonly sourceFile: string; readonly sourceSha256: string; readonly reason: string }[]
  readonly counts: {
    readonly concepts: number; readonly images: number; readonly decoded: number; readonly eligible: number
    readonly unreviewed: number; readonly excluded: number; readonly duplicateConcepts: number
  }
}
export interface ImportProvenance {
  readonly schemaVersion: 1
  readonly importerVersion: string
  readonly tools: { readonly python: string; readonly numpy: string; readonly Pillow: string; readonly webp: string }
  readonly embeddingSource: { readonly filename: string; readonly sha256: string }
  readonly profile: EmbeddingProfile
  readonly profileSha256: string
  readonly mapping: readonly (readonly [string, string])[]
  readonly mappingSha256: string
  readonly imageInventorySha256: string
  readonly imageSources: readonly { readonly conceptId: string; readonly path: string; readonly sha256: string; readonly bytes: number }[]
  readonly rights: ImportRights
  readonly review: ImageReview
  readonly changes: readonly string[]
}
