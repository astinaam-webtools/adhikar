export interface Law {
  id: string;
  act_name: string;
  section: string;
  title_bn: string;
  content_bn: string;
  keywords: string;
  category?: 'arrest' | 'remand' | 'constitutional' | 'cyber' | 'general';
  rights_takeaways?: string[];
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  is_primary: boolean;
}

export interface IncidentLog {
  id: string;
  timestamp: string; // ISO 8601 string
  note: string;
  location_lat: number | null;
  location_lng: number | null;
  badge_number?: string | null;
  officer_name?: string | null;
  location_name?: string | null;
  image_uri?: string | null;
  audio_uri?: string | null;
}

export interface FAQ {
  id: string;
  question_bn: string;
  answer_bn: string;
  category: 'arrest' | 'search' | 'remand' | 'rights' | 'general';
  related_sections: string;
}

export type RootTabParamList = {
  LegalCorpus: undefined;
  Assistant: undefined;
  EmergencySOS: undefined;
  IncidentLogger: undefined;
  Contacts: undefined;
  FAQ: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  LawDetail: { law: Law };
};
