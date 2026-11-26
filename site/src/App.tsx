import { RoadStage } from './widgets/RoadStage/RoadStage';
import { QuickView } from './widgets/QuickView/QuickView';
import { LocaleProvider } from './shared/i18n/LocaleProvider';
import { ViewModeProvider, useViewMode } from './app/ViewModeProvider';

const Shell = () => {
  const { mode } = useViewMode();
  return mode === 'ride' ? <RoadStage /> : <QuickView />;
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
