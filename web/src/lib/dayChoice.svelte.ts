/**
 * The day chosen with the day toggle (components/PickerDay.svelte), shared by
 * the Spot, station and KPI pages during the visit: today when the site opens,
 * never stored (a new visit starts on today).
 */
import type { SpotDay } from './spot';

class DayChoice {
  value = $state<SpotDay>('today');
}

export const dayChoice = new DayChoice();
