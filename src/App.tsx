import { Scene } from './components/Scene'
import { TopBar } from './components/TopBar'
import { ControlPanel } from './components/ControlPanel'
import { Hud } from './components/Hud'
import { ImportManager } from './components/ImportManager'
import { EmptyState, LoadingOverlay, ErrorToast } from './components/StatusOverlays'

function App() {
  return (
    <ImportManager>
      <div className="relative h-full w-full overflow-hidden">
        <Scene />
        <TopBar />
        <ControlPanel />
        <Hud />
        <EmptyState />
        <LoadingOverlay />
        <ErrorToast />
      </div>
    </ImportManager>
  )
}

export default App
