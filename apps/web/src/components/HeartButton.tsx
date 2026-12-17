import { HeartIcon } from './Icons';

interface HeartButtonProps {
  active: boolean;
  onToggle: () => void;
  className?: string;
  size?: number;
}

export function HeartButton({
  active,
  onToggle,
  className = '',
  size = 18,
}: HeartButtonProps) {
  return (
    <button
      type="button"
      className={`heart-button ${active ? 'is-active' : ''} ${className}`}
      onClick={onToggle}
      aria-label={active ? 'Убрать из избранного' : 'Добавить в избранное'}
      aria-pressed={active}
    >
      <HeartIcon filled={active} width={size} height={size} />
    </button>
  );
}
