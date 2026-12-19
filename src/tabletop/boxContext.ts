import { createContext } from 'react'
import type { createPlayingBox } from './studio/playingBox'

export type PlayingBox = Awaited<ReturnType<typeof createPlayingBox>>
export const BoxContext = createContext<PlayingBox | null>(null)
