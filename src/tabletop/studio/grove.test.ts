import { expect, test, vi } from 'vitest'
import { Group, Texture } from 'three'
import { buildGrove } from './grove'

// Exercise the real scene graph without needing a GPU or canvas textures.
vi.mock('./paper', () => ({
  stock: () => new Texture(),
  softMask: () => new Texture(),
}))

test('skipping during the flight seats all three matches exactly like an instant reveal', () => {
  const pivot = new Group()
  const render = buildGrove(pivot, [0, 611, 1000])
  const transforms = () => {
    pivot.updateMatrixWorld()
    const matrices: number[][] = []
    pivot.traverse(node => {
      if (node instanceof Group) matrices.push(node.matrixWorld.toArray())
    })
    return matrices
  }
  render(0, 1, 0)
  const settled = transforms()
  render(0, .52, 0)
  expect(transforms()).not.toEqual(settled)
  render(0, 1, 0)
  expect(transforms()).toEqual(settled)
})
