/** Areas where Binny knows the city's pickup calendar (automatic reminders). */
export interface Area {
  id: string;
  name: string;
  /** Province / state short form, shown as "Cranbrook, BC". */
  region: string;
  services: string;
}

export const AREAS: Area[] = [
  {
    id: 'cranbrook',
    name: 'Cranbrook',
    region: 'BC',
    services: 'Garbage & recycling',
  },
];
