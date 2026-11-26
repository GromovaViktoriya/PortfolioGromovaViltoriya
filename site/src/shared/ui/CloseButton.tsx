import css from './CloseButton.module.scss';

interface Props { label: string; onClick: () => void; className?: string }

/** 46×46 close cross with the lavender offset shadow (About, presentations). */
export const CloseButton = ({ label, onClick, className = '' }: Props) => (
  <button type="button" className={`${css.close} ${className}`} aria-label={label} onClick={onClick}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  </button>
);
