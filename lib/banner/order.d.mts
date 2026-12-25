export function moveBanner(
  rows: Array<{ id: string; sort_order: number }>, id: string, direction: 'up' | 'down',
): Array<{ id: string; sort_order: number }> | null;
