import { TRACK_MODULES_PART_1 } from './catalogPart1';
import { TRACK_MODULES_PART_2 } from './catalogPart2';
import type { TrackModule } from './types';

export const TRACK_MODULES: readonly TrackModule[] = [
  ...TRACK_MODULES_PART_1,
  ...TRACK_MODULES_PART_2,
];

export * from './types';
export * from './storage';
