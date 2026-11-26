import { RoadStage } from './widgets/RoadStage/RoadStage';
import { QuickView } from './widgets/QuickView/QuickView';
import { LocaleProvider } from './shared/i18n/LocaleProvider';
import { ViewModeProvider, useViewMode } from './app/ViewModeProvider';
import { Header } from './widgets/Header/Header';
import { UiOverlay } from './widgets/UiOverlay/UiOverlay';

const Shell = () => {
  const { mode } = useViewMode();
  return mode === 'ride' ? (
    <>
      <Header variant="ride" />
      <RoadStage />
      <UiOverlay />
    </>
  ) : (
    <QuickView />
  );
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
