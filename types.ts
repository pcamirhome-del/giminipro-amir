export enum AppMode {
  NOTEBOOK = 'notebook',
  LIVE = 'live',
  CHAT = 'chat',
  STUDIO = 'studio',
  ADMIN = 'admin'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: string[]; // base64
  timestamp: number;
  grounding?: {
    search?: { title: string; url: string }[];
    maps?: { title: string; url: string }[];
  };
}

export interface PodcastScriptLine {
  speaker: string;
  text: string;
}

export interface VisualIdea {
  title: string;
  description: string;
  imageUrl?: string;
  isLoadingImage?: boolean;
}

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  isOnline: boolean;
  lastSeen: number;
}

export interface UserUpload {
  id: string;
  userId: string;
  fileUrl: string;
  fileName: string;
  type: 'image' | 'video';
  timestamp: number;
}