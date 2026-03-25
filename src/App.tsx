import { useStore } from './store';
import LandingPage from './components/LandingPage';
import Scene3D from './components/Scene3D';
import TimelineControls from './components/TimelineControls';
import CommitSearch from './components/CommitSearch';
import FileLegend from './components/FileLegend';
import StatsDashboard from './components/StatsDashboard';
import FileExplorer from './components/FileExplorer';
import CinematicMode from './components/CinematicMode';
import SharePanel from './components/SharePanel';
import ContributorSpotlight from './components/ContributorSpotlight';

export default function App() {
  const phase = useStore((s) => s.phase);

  return (
    <div className="w-full h-full relative bg-bg-deep">
      {phase === 'landing' || phase === 'loading' ? (
        <LandingPage />
      ) : (
        <div className="w-full h-full relative">
          {/* 3D Canvas — full screen */}
          <Scene3D />

          {/* UI Overlays */}
          <TimelineControls />
          <CommitSearch />
          <FileLegend />

          {/* New premium features */}
          <StatsDashboard />
          <FileExplorer />
          <CinematicMode />
          <SharePanel />
          <ContributorSpotlight />
        </div>
      )}
    </div>
  );
}
