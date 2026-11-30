export interface EventBoothOption {
  id: string;
  name: string;
  dimensions: string;
  description: string;
  price: string;
  rawPrice: number;
}

export interface EventPolicySection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  linkText?: string;
  linkUrl?: string;
}

export interface Event {
  id: string;
  slug?: string;
  title: string;
  organizer?: string;
  date: string;
  location: string;
  venueAddress?: string;
  image: string;
  galleryImages?: string[];
  spotsLeft: number;
  totalSpots: number;
  tag: string;
  category: string;
  description: string;
  cost: string;
  attendance: string;
  highlight: string;
  ticketLink?: string;
  hours?: string;
  hostContact?: string;
  isPast?: boolean;
  keyDates?: { label: string; value: string }[];
  boothOptions?: EventBoothOption[];
  policies?: EventPolicySection[];
  applicationMode?: 'standard' | 'neom-union-station';
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
}

export interface VendorCategory {
  id: string;
  name: string;
  description: string;
  image: string;
}

export type PageType = 'home' | 'events' | 'vendor-info' | 'vendors' | 'contact' | 'event-detail' | 'terms-of-service' | 'privacy-policy' | 'refund-policy' | 'sponsorship-deck' | 'about' | 'faq' | 'payment';

export interface ContactSubmission {
  name: string;
  email: string;
  phone: string;
  eventInterest: string;
  message: string;
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  businessName?: string;
}
