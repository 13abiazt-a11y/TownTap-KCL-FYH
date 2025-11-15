export enum View {
  HOME = 'HOME',
  MESSAGING = 'MESSAGING',
  EVENTS = 'EVENTS',
  BARTER = 'BARTER',
  REQUESTS = 'REQUESTS',
  PROFILE = 'PROFILE',
}

export enum TaskStatus {
  OPEN = 'Open',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed',
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Note: In a real app, never store plaintext passwords
  avatar: string;
  neighborhood: string;
  latitude?: number;
  longitude?: number;
  radius: number; // in meters
}

export interface Task {
  id:string;
  title: string;
  description: string;
  createdBy: User;
  assignedTo?: User;
  status: TaskStatus;
  amount: number;
  isFunded: boolean;
}

export type BarterCategory = 'Food' | 'Furniture' | 'Clothes' | 'Other';

export interface Offer {
  offeredBy: User;
  message: string;
  date: string;
}

export interface BarterItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  owner: User;
  type: 'barter' | 'giveaway';
  category?: BarterCategory;
  desiredTrade?: string;
  expiryDate?: string; // Made optional for items that don't expire
  status: 'available' | 'claimed' | 'trade_offered';
  claimedBy?: User;
  offers?: Offer[];
}

export interface Event { // Renamed from Hangout
  id: string;
  title: string;
  location: string;
  creator: User;
  participants: User[];
  eventDate: string; // Added for RSVP timer
}

export interface Message {
  id: string;
  sender: User;
  text: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  participants: User[];
  messages: Message[];
}