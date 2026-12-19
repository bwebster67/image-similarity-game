import { createRoot } from 'react-dom/client'
import { Tabletop } from './Tabletop'

const root = document.getElementById('root')
if (!root) throw new Error('Missing tabletop root')
createRoot(root).render(<Tabletop />)
