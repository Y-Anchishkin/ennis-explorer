// The shapes of the content files in src/content.
// TypeScript checks that the JSON files match these shapes when you build.

export interface Source {
  title: string;
  url: string;
}

/** A story or place that can open in the detail sheet. */
export interface Story {
  id: string;
  title: string;
  titleUk?: string;
  easy: string;
  more?: string;
  visit?: string;
  lat?: number;
  lon?: number;
  /** true = the pin shows the area, not the exact building */
  approx?: boolean;
  sources: Source[];
}

export type DevStatus = 'done' | 'in-progress' | 'planned' | 'cancelled';

export interface Development extends Story {
  status: DevStatus;
  when: string;
}

export interface HelpPlace extends Story {
  kind: 'police' | 'hospital' | 'info';
  address: string;
  phone?: string;
  hours?: string;
}

export interface NoPinHelp extends Story {
  phone?: string;
}

export interface SafetyNote extends Story {
  date: string;
}

export interface SafetyContent {
  emergency: { numbers: string[]; easy: string; sources: Source[] };
  helpPlaces: HelpPlace[];
  noPinHelp: NoPinHelp[];
  notes: SafetyNote[];
  aboutNotes: string;
  crimeContext: { easy: string; sources: Source[] };
  tips: string[];
}

export interface Poi {
  name: string;
  street?: string;
  lat: number;
  lon: number;
}

export interface ServicesContent {
  checked: string;
  source: Source;
  pharmacies: Poi[];
  defibrillators: Poi[];
  shops: Poi[];
  transport: Poi[];
}

export interface Guide {
  id: string;
  icon: string;
  title: string;
  titleUk: string;
  points: string[];
  sources: Source[];
}

export interface Word {
  en: string;
  forms?: string[];
  simple: string;
  uk: string;
  example?: string;
}

export interface Phrase {
  en: string;
  uk: string;
}

export interface WordsContent {
  glossary: Word[];
  phrases: Phrase[];
}
