import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@renderer/app.tsx'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@renderer/styles/tokens.css'
import '@renderer/styles/base.css'
import '@renderer/styles/components.css'
import '@renderer/styles/shell.css'
import '@renderer/styles/goal.css'
import '@renderer/styles/goal-aside.css'
import '@renderer/styles/home.css'
import '@renderer/styles/settings.css'
import '@renderer/styles/login.css'
import '@renderer/styles/wiki.css'
import '@renderer/styles/search.css'
import '@renderer/styles/wallet.css'
import '@renderer/styles/minis.css'
import '@renderer/styles/materials.css'
import '@renderer/styles/crafting.css'
import '@renderer/styles/legendary-armory.css'
import '@renderer/styles/mastery-points.css'
import '@renderer/styles/legendary-trinkets.css'
import '@renderer/styles/bank.css'
import '@renderer/styles/achievements.css'
import '@renderer/styles/dragon-response-missions.css'
import '@renderer/styles/characters.css'
import '@renderer/styles/event-timers.css'
import '@renderer/styles/killproof.css'
import '@renderer/styles/combat-logs.css'
import '@renderer/styles/useful-links.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element #root not found')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)
