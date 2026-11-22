import type { HTMLAttributes } from 'react';

type ProgramPointsSlotProps = HTMLAttributes<HTMLSpanElement> & {
  points?: number;
};

export function ProgramPointsSlot({ points, className = '', ...props }: ProgramPointsSlotProps) {
  return (
    <span
      aria-hidden="true"
      hidden
      className={`hidden ${className}`.trim()}
      data-program-points={points ?? ''}
      {...props}
    >
      {typeof points === 'number' ? `+${points} poin` : '+XX poin'}
    </span>
  );
}
