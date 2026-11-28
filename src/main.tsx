import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Root } from './app/Root'
import './styles/global.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

const requestedMode = new URLSearchParams(window.location.search).get('mode')
const mode = requestedMode === 'fixture' || requestedMode === 'real' ? requestedMode : 'auto'
createRoot(root).render(<StrictMode><Root mode={mode} /></StrictMode>)
