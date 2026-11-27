import { useRef, useState } from 'react';
import { RoadStage } from './widgets/RoadStage/RoadStage';
import { QuickView } from './widgets/QuickView/QuickView';
import { LocaleProvider } from './shared/i18n/LocaleProvider';
import { ViewModeProvider, useViewMode } from './app/ViewModeProvider';
import { Header } from './widgets/Header/Header';
import { UiOverlay } from './widgets/UiOverlay/UiOverlay';
import { ProjectPresentation } from './widgets/ProjectPresentation/ProjectPresentation';
import { JourneyScrollbar } from './widgets/JourneyScrollbar/JourneyScrollbar';

const Ride = () => {
  // which project presentation is open (the poster that opened it gets focus back on close)
  const [presentation, setPresentation] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  return (
    <>
      <Header variant="ride" />
      <RoadStage
        onOpenPoster={(i, el) => {
          opener.current = el;
          setPresentation(i);
        }}
      />
      <UiOverlay />
      <JourneyScrollbar />
      <ProjectPresentation index={presentation} onChange={setPresentation} onClose={() => setPresentation(null)} returnFocusTo={opener} />
    </>
  );
};

const Shell = () => {
  const { mode } = useViewMode();
  return mode === 'ride' ? <Ride /> : <QuickView />;
};

export default function App() {
  return (
    <LocaleProvider>
      <ViewModeProvider>
        <Shell />
      </ViewModeProvider>
    </LocaleProvider>
  );
}
