/** Areas where Binny knows the city's pickup calendar (automatic reminders). */
export interface Area {
  id: string;
  name: string;
  region: string;
  services: string;
  calendar: string;
}

export const AREAS: Area[] = [
  {
    id: 'cranbrook',
    name: 'Cranbrook',
    region: 'British Columbia',
    services: 'Garbage & recycling',
    calendar: '2026–2027',
  },
];
