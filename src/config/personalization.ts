/**
 * Central Personalisation Configuration for Stage 6.
 * Edit the values below to customise the recipient, sender, heartfelt letter,
 * photo memories, and final New Year greeting — no other files need changes!
 */

export interface MemoryPhoto {
  id: string;
  title: string;
  date: string;
  caption: string;
  /**
   * Paste any personal image URL (e.g. "/photos/memory-1.jpg" or "https://...").
   * When left empty, a bespoke midnight keepsake illustration renders automatically.
   */
  imageUrl: string;
  /** Fallback keepsake illustration theme used when imageUrl is empty */
  artTheme: 'starlight' | 'lanterns' | 'moonrise' | 'spark';
}

export interface PersonalizationConfig {
  recipientName: string;
  senderName: string;
  giftPromptEyebrow: string;
  giftPromptButton: string;
  letterSalutation: string;
  letterBody: string;
  letterClosing: string;
  finalLeadLine: string;
  finalGreeting: string;
  photos: readonly MemoryPhoto[];
}

export const PERSONALIZATION_CONFIG: PersonalizationConfig = {
  recipientName: 'Someone Special',
  senderName: 'With Love',
  giftPromptEyebrow: 'A LITTLE SURPRISE FOR YOU',
  giftPromptButton: 'OPEN YOUR GIFT',
  letterSalutation: 'To Someone Special',
  letterBody:
    'Another year, another beautiful collection of memories. May this year bring happiness, unforgettable moments and countless reasons to smile.',
  letterClosing: 'Always wishing you magic,',
  finalLeadLine: "Here's to another year of beautiful memories.",
  finalGreeting: 'HAPPY NEW YEAR 2027',
  photos: [
    {
      id: 'memory-1',
      title: 'Under the Midnight Sky',
      date: 'January',
      caption: 'Quiet moments beneath a thousand shimmering stars that felt like time stood still.',
      imageUrl: '',
      artTheme: 'starlight',
    },
    {
      id: 'memory-2',
      title: 'Golden Lantern Glow',
      date: 'May',
      caption: 'Warm light drifting over the water, laughter echoing long after sunset.',
      imageUrl: '',
      artTheme: 'lanterns',
    },
    {
      id: 'memory-3',
      title: 'Moonrise by the Shore',
      date: 'September',
      caption: 'Silver waves, soft breezes, and dreams mapped out for the year ahead.',
      imageUrl: '',
      artTheme: 'moonrise',
    },
    {
      id: 'memory-4',
      title: 'First Spark of 2027',
      date: 'December',
      caption: 'Every bright beginning starts with hope, gratitude, and the people we treasure.',
      imageUrl: '',
      artTheme: 'spark',
    },
  ],
} as const;
