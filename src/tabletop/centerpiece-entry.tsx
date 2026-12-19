import { createRoot } from 'react-dom/client'
import { Centerpiece } from './Centerpiece'

const root = document.getElementById('root')
if (!root) throw new Error('Missing centerpiece root')
createRoot(root).render(<Centerpiece />)
