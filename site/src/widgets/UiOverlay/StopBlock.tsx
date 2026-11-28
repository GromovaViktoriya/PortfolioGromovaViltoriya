import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useRide } from '../../shared/ride/rideStore';
import { STOPS, type StopId } from '../../world/route';
import { truckScreenBox, viewportW } from '../RoadStage/geometry';
import css from './StopBlock.module.scss';

const truckVars = (stop: StopId): CSSProperties => {
  const b = truckScreenBox(STOPS.find((s) => s.id === stop)!.truckX, viewportW(), window.innerHeight, stop === 'contact' ? 'lying' : 'none');
  return { '--truck-top': `${b.top}px`, '--truck-left': `${b.left}px`, '--truck-right': `${b.right}px` } as CSSProperties;
};

interface Props { stop: StopId; hidden?: boolean; className?: string; children: ReactNode }

/**
 * A stop's text: visible only while the truck stands at that stop (inert otherwise), with the truck box
 * in CSS vars so the content can stay above it. `[data-appear]` children fade/slide in with a stagger (`--i`).
 */
export const StopBlock = ({ stop, hidden = false, className = '', children }: Props) => {
  const active = useRide().stop === stop && !hidden;
  const [vars, setVars] = useState(() => truckVars(stop));
  useEffect(() => {
    const onResize = () => setVars(truckVars(stop));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [stop]);

  return (
    <div className={`${css.block} ${className}`} data-stop={stop} data-active={active ? '' : undefined} inert={!active} style={vars}>
      {children}
    </div>
  );
};
