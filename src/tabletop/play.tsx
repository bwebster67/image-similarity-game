import { createRoot } from 'react-dom/client'
import { ThreeRounds } from './ThreeRounds'

const root = document.getElementById('root')
if (!root) throw new Error('Missing game root')
createRoot(root).render(<ThreeRounds />)
