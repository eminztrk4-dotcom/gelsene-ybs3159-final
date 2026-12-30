export const channelNames = {
  organic:'Uygulama içi gösterim (ücretsiz)',
  home:'Ana sayfada öne çıkarma',
  discover:'Keşfet sayfasında gösterim',
  push:'Uygulama bildirimi',
  instagram:'Instagram tanıtımı',
  campus:'Kampüs içi tanıtım',
  sms:'SMS bildirimi',
  email:'E-posta tanıtımı',
} as const;
export type Channel = keyof typeof channelNames;
export const campaignChannels = Object.keys(channelNames) as Channel[];
export type EngagementType = 'save' | 'interest' | 'follow' | 'join_request' | 'campaign_open' | 'contact_request' | 'event_view' | 'event_click' | 'attendance_confirmed' | 'cancelled' | 'spam';
export type EngagementStatus = 'valid' | 'cancelled' | 'rejected' | 'spam';
export type PartnerType = 'university' | 'business' | 'community';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'reopened' | 'escalated' | 'waiting_user' | 'waiting_partner' | 'technical' | 'closed';
export type UserSegment = 'Şampiyon' | 'Sadık' | 'Potansiyel sadık' | 'Uyumak üzere' | 'Pasif';

export interface User {
  contact?: { email: string; phone: string };
  location?: { province: string; district: string };
  id: number;
  label: string;
  registeredAt: string;
  channel: Channel;
  verified: string;
  consents: { sms?: boolean; push: boolean; email: boolean };
  consentHistory?: {channel:'push'|'email'|'sms'; at:string; status:'granted'|'denied'|'withdrawn'}[];
  engagementIds: string[];
  lastMeaningful: string | null;
  meaningfulDays: Set<string>;
  qualified: number;
}
export interface Listing {
  id: string; code: string; title: string; category: string; eventCategory?: string | null; ownerId: string; owner: string;
  createdAt: string; eventAt?: string; location?: string; description?: string; status: 'published' | 'draft' | 'cancelled'; fee: number;
}
export interface Engagement {
  id: string; userId: number; listingId: string; type: EngagementType;
  status: EngagementStatus; channel: Channel; at: string;
}
export interface Partner { id: string; type: PartnerType; name: string }
export interface Campaign { id: string; title: string; partner: Partner; channel: Channel; start: string; budget: number; status: string; rfmSegment?: number }
export interface CampaignEvent { id: string; campaignId: string; userId: number; type: string; channel: Channel; at: string }
export type EventPromotionGoal = 'Görüntülenme' | 'Etkinlik ilgisi' | 'Katılım bildirimi';
export type EventPromotionChannel = 'Ana sayfada öne çıkarma' | 'Keşfet sayfasında öne çıkarma' | 'Push bildirimi' | 'Kişiselleştirilmiş öneriler';
export interface EventPromotion {
  id:string; listingId:string; eventType:'city'|'community'; goal:EventPromotionGoal;
  audience:string; channel:EventPromotionChannel; start:string; end:string;
  status:'Taslak'|'Durduruldu'; createdAt:string;
}
export interface RfmDraft {
  id:string; partnerId:string|null; segmentId:string; segmentName:string; audienceCount:number;
  goal:string; approach:string; message:string; successMetric:string; createdAt:string; status:'Taslak';
}
export interface TicketHistory { at:string; state:TicketStatus; author?:string; action?:string; note?:string; solution?:string }
export interface SupportFile { id:string; name:string; size:number; type:string }
export interface Ticket {
  subject?:string; meta?:Record<string,string>; files?:SupportFile[]; requestId?:string; version?:number;
  firstDue?:string; solutionDue?:string; rating?:number;
  description?: string;
  image?: string;
  replies?: {text:string; at:string; author:string}[];
  id: string; userId: number; listingId: string | null; category: string; priority: string;
  status: TicketStatus; createdAt: string; resolvedAt: string | null; assignee: string; history: TicketHistory[];
}
export interface CampaignCost { campaignId: string; amount: number; at: string; type: string }
export interface Interaction { id: string; partner: Partner; type: string; channel: Channel; at: string }
export interface Task { id: string; title: string; role: string; due: string; status: string }
export interface DateRange { from: string; to: string }
export interface FilterState extends DateRange { channel: 'all' | Channel }
export interface MetricPoint { label: string; value: number }
export interface QualityCheck { id: string; name: string; passed: boolean; detail: string }

export const MEANINGFUL_TYPES = new Set<EngagementType>(['save','interest','follow','join_request','campaign_open','contact_request']);
export const QUALIFIED_TYPES = new Set<EngagementType>(['interest','join_request','contact_request']);
