import { User, GiftEvent, Recipient, Gift } from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * SIMULATED CLOUD STORAGE
 * In a real production environment, this would be replaced by Firebase Firestore
 * or a similar cloud database SDK.
 */

const STORAGE_KEYS = {
  USER: 'gift_tracker_user',
  EVENTS: 'gift_tracker_events',
  RECIPIENTS: 'gift_tracker_recipients',
  GIFTS: 'gift_tracker_gifts',
};

// --- Auth ---

export const loginMock = async (): Promise<User> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockUser: User = {
        id: 'user_123',
        name: 'Demo User',
        email: 'demo@example.com',
        avatar: 'https://picsum.photos/100/100',
      };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(mockUser));
      resolve(mockUser);
    }, 800);
  });
};

export const logoutMock = async (): Promise<void> => {
  localStorage.removeItem(STORAGE_KEYS.USER);
};

export const getCurrentUser = (): User | null => {
  const u = localStorage.getItem(STORAGE_KEYS.USER);
  return u ? JSON.parse(u) : null;
};

// --- Data ---

const getFromStorage = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const saveToStorage = <T>(key: string, data: T[]) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Events
export const getEvents = (userId: string): GiftEvent[] => {
  const events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
  return events.filter(e => e.userId === userId).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const createEvent = (event: GiftEvent): void => {
  const events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
  saveToStorage(STORAGE_KEYS.EVENTS, [...events, event]);
};

export const updateEvent = (event: GiftEvent): void => {
  const events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
  const index = events.findIndex(e => e.id === event.id);
  if (index !== -1) {
    events[index] = event;
    saveToStorage(STORAGE_KEYS.EVENTS, events);
  }
};

export const deleteEvent = (eventId: string): void => {
  let events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
  events = events.filter(e => e.id !== eventId);
  saveToStorage(STORAGE_KEYS.EVENTS, events);
  
  // Cascade delete
  const recipients = getRecipientsByEvent(eventId);
  recipients.forEach(r => deleteRecipient(r.id));
};

// Cleanup old completed events (older than 30 days)
export const cleanupOldEvents = (userId: string): void => {
    let events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
    const now = new Date().getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    
    const activeEvents: GiftEvent[] = [];
    
    events.forEach(e => {
        if (e.userId !== userId) {
            activeEvents.push(e); // Keep other users' events
            return;
        }

        if (e.isComplete && e.completedAt) {
            const completedTime = new Date(e.completedAt).getTime();
            if (now - completedTime > thirtyDaysMs) {
                // Determine it is old, delete recipients/gifts for it
                // We don't call deleteEvent loop here to avoid reading/writing storage in a loop
                // We just won't add it to activeEvents, and we handle cascade manually below
                const recipients = getRecipientsByEvent(e.id);
                recipients.forEach(r => deleteRecipient(r.id));
                return; // Skip adding to activeEvents (delete it)
            }
        }
        activeEvents.push(e);
    });
    
    if (activeEvents.length !== events.length) {
        saveToStorage(STORAGE_KEYS.EVENTS, activeEvents);
    }
};

// Recipients
export const getRecipientsByEvent = (eventId: string): Recipient[] => {
  const recipients = getFromStorage<Recipient>(STORAGE_KEYS.RECIPIENTS);
  return recipients.filter(r => r.eventId === eventId);
};

// Get unique names of people previously added by this user
export const getUniqueRecipientNames = (userId: string): string[] => {
  const events = getEvents(userId);
  const eventIds = events.map(e => e.id);
  const allRecipients = getFromStorage<Recipient>(STORAGE_KEYS.RECIPIENTS);
  
  // Filter recipients belonging to the user's events
  const userRecipients = allRecipients.filter(r => eventIds.includes(r.eventId));
  
  // Extract unique names
  const names = new Set(userRecipients.map(r => r.name));
  return Array.from(names).sort();
};

export const createRecipient = (recipient: Recipient): void => {
  const recipients = getFromStorage<Recipient>(STORAGE_KEYS.RECIPIENTS);
  saveToStorage(STORAGE_KEYS.RECIPIENTS, [...recipients, recipient]);
};

export const deleteRecipient = (recipientId: string): void => {
  let recipients = getFromStorage<Recipient>(STORAGE_KEYS.RECIPIENTS);
  recipients = recipients.filter(r => r.id !== recipientId);
  saveToStorage(STORAGE_KEYS.RECIPIENTS, recipients);

  // Cascade delete gifts
  let gifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  gifts = gifts.filter(g => g.recipientId !== recipientId);
  saveToStorage(STORAGE_KEYS.GIFTS, gifts);
};

// Gifts
export const getGiftsByRecipient = (recipientId: string): Gift[] => {
  const gifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  return gifts.filter(g => g.recipientId === recipientId);
};

export const getAllGiftsForUser = (userId: string): Gift[] => {
  // This is expensive in a real DB without joins, but fine for local storage demo
  const events = getEvents(userId).map(e => e.id);
  const allRecipients = getFromStorage<Recipient>(STORAGE_KEYS.RECIPIENTS);
  const userRecipientIds = allRecipients.filter(r => events.includes(r.eventId)).map(r => r.id);
  const allGifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  return allGifts.filter(g => userRecipientIds.includes(g.recipientId));
};

export const createGift = (gift: Gift): void => {
  const gifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  saveToStorage(STORAGE_KEYS.GIFTS, [...gifts, gift]);
};

export const updateGift = (gift: Gift): void => {
  const gifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  const index = gifts.findIndex(g => g.id === gift.id);
  if (index !== -1) {
    gifts[index] = gift;
    saveToStorage(STORAGE_KEYS.GIFTS, gifts);
  }
};

export const deleteGift = (giftId: string): void => {
  let gifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
  gifts = gifts.filter(g => g.id !== giftId);
  saveToStorage(STORAGE_KEYS.GIFTS, gifts);
};

// Utility to mark event complete
export const markEventComplete = (eventId: string): void => {
    // 1. Update event
    const events = getFromStorage<GiftEvent>(STORAGE_KEYS.EVENTS);
    const evt = events.find(e => e.id === eventId);
    if(evt) {
        evt.isComplete = true;
        evt.completedAt = new Date().toISOString();
        saveToStorage(STORAGE_KEYS.EVENTS, events);
    }

    // 2. Mark PURCHASED gifts as GIVEN. Leave IDEA gifts alone (they may have been moved or just left).
    const recipients = getRecipientsByEvent(eventId);
    const recipientIds = recipients.map(r => r.id);
    const allGifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
    
    let giftsChanged = false;
    const updatedGifts = allGifts.map(g => {
        if (recipientIds.includes(g.recipientId) && g.status === 'PURCHASED') {
            giftsChanged = true;
            return { ...g, status: 'GIVEN' as const };
        }
        return g;
    });

    if (giftsChanged) {
        saveToStorage(STORAGE_KEYS.GIFTS, updatedGifts);
    }
}

// Move ideas from one event to another, mapping recipients by name
export const moveIdeasToEvent = (sourceEventId: string, targetEventId: string): void => {
    const sourceRecipients = getRecipientsByEvent(sourceEventId);
    let targetRecipients = getRecipientsByEvent(targetEventId);
    const allGifts = getFromStorage<Gift>(STORAGE_KEYS.GIFTS);
    let giftsChanged = false;

    // 1. Identify ideas to move
    // We map giftID -> newRecipientID
    const giftUpdates: Record<string, string> = {}; 

    sourceRecipients.forEach(sourceRec => {
        const sourceGifts = allGifts.filter(g => g.recipientId === sourceRec.id && g.status === 'IDEA');
        
        if (sourceGifts.length > 0) {
            // Find matching person in target event
            let targetRec = targetRecipients.find(r => r.name.toLowerCase() === sourceRec.name.toLowerCase());
            
            // Create if not exists
            if (!targetRec) {
                targetRec = {
                    id: uuidv4(),
                    eventId: targetEventId,
                    name: sourceRec.name,
                };
                createRecipient(targetRec);
                targetRecipients = [...targetRecipients, targetRec]; // Update local list
            }

            // Map gifts to new recipient
            sourceGifts.forEach(g => {
                giftUpdates[g.id] = targetRec!.id;
            });
        }
    });

    // 2. Update gifts
    const updatedGifts = allGifts.map(g => {
        if (giftUpdates[g.id]) {
            giftsChanged = true;
            return { ...g, recipientId: giftUpdates[g.id] };
        }
        return g;
    });

    if (giftsChanged) {
        saveToStorage(STORAGE_KEYS.GIFTS, updatedGifts);
    }
}