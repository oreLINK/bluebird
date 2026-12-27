/**
 * The day chosen in the date menu (components/PickerDay.svelte): days after
 * today, 0 … 6. Shared by the Spot, station and KPI pages during the visit:
 * today when the site opens, never stored (a new visit starts on today).
 */
import type { SpotDay } from './spot';

class DayChoice {
  value = $state<SpotDay>(0);
}

export const dayChoice = new DayChoice();
