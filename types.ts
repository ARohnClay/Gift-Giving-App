export type GiftStatus = 'IDEA' | 'PURCHASED' | 'GIVEN';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface GiftEvent {
  id: string;
  userId: string;
  name: string;
  date: string; // ISO Date string
  isComplete: boolean;
  completedAt?: string;
}

export interface Recipient {
  id: string;
  eventId: string;
  name: string;
  relationship?: string;
}

export interface Gift {
  id: string;
  recipientId: string;
  name: string;
  price?: number;
  link?: string;
  status: GiftStatus;
}

// Helper types for the flattened view
export interface FlattenedGift extends Gift {
  recipientName: string;
  eventName: string;
  eventDate: string;
  eventId: string;
}