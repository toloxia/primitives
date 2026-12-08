import type { CalendarDate } from '@primitives/interfaces/date/dateMath';

export interface CalendarParts {
  root: HTMLElement;
  grid: HTMLElement;
  label: HTMLElement;
  month: CalendarDate;
}
