import React, { useState, useEffect } from 'react';
import { GiftEvent, Recipient, Gift, GiftStatus } from '../types';
import * as storage from '../services/storage';
import { Button, Input, Modal, StatusBadge } from './UI';
import { ArrowLeft, UserPlus, Trash2, CheckCircle, ExternalLink, Plus, X, ArrowRightLeft } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface EventDetailProps {
  eventId: string;
  onBack: () => void;
  onSelectPerson: (name: string) => void;
}

export const EventDetail: React.FC<EventDetailProps> = ({ eventId, onBack, onSelectPerson }) => {
  const [event, setEvent] = useState<GiftEvent | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [gifts, setGifts] = useState<Record<string, Gift[]>>({}); // Map recipientId -> Gifts[]
  
  // Modals
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [existingPeople, setExistingPeople] = useState<string[]>([]);
  
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const [activeRecipientId, setActiveRecipientId] = useState<string | null>(null);
  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftPrice, setNewGiftPrice] = useState('');
  const [newGiftStatus, setNewGiftStatus] = useState<GiftStatus>('IDEA');

  // Complete Event Logic
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [availableEvents, setAvailableEvents] = useState<GiftEvent[]>([]);
  const [ideaCount, setIdeaCount] = useState(0);
  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [isCreatingNewEvent, setIsCreatingNewEvent] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDate, setNewEventDate] = useState('');

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const loadData = () => {
    // Load Event
    const currentUser = storage.getCurrentUser();
    if (!currentUser) return;
    
    const allEvents = storage.getEvents(currentUser.id);
    const foundEvent = allEvents.find(e => e.id === eventId);
    setEvent(foundEvent || null);

    // Load Available Events for transfer (future events, excluding current)
    setAvailableEvents(allEvents.filter(e => e.id !== eventId && !e.isComplete));

    // Load Recipients
    const recs = storage.getRecipientsByEvent(eventId);
    setRecipients(recs);

    // Load Gifts for all recipients
    const giftsMap: Record<string, Gift[]> = {};
    let count = 0;
    recs.forEach(r => {
      const g = storage.getGiftsByRecipient(r.id);
      giftsMap[r.id] = g;
      count += g.filter(item => item.status === 'IDEA').length;
    });
    setGifts(giftsMap);
    setIdeaCount(count);

    // Load existing people names for dropdown
    const names = storage.getUniqueRecipientNames(currentUser.id);
    setExistingPeople(names);
  };

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;

    const newPerson: Recipient = {
      id: uuidv4(),
      eventId,
      name: newPersonName.trim(),
    };

    storage.createRecipient(newPerson);
    setNewPersonName('');
    setIsPersonModalOpen(false);
    loadData();
  };

  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGiftName.trim() || !activeRecipientId) return;

    const newGift: Gift = {
      id: uuidv4(),
      recipientId: activeRecipientId,
      name: newGiftName.trim(),
      price: newGiftPrice ? parseFloat(newGiftPrice) : undefined,
      status: newGiftStatus,
    };

    storage.createGift(newGift);
    setNewGiftName('');
    setNewGiftPrice('');
    setNewGiftStatus('IDEA');
    setIsGiftModalOpen(false);
    loadData();
  };

  const handleUpdateStatus = (gift: Gift, newStatus: GiftStatus) => {
    storage.updateGift({ ...gift, status: newStatus });
    loadData();
  };

  const handleDeleteGift = (giftId: string) => {
    if(confirm('Are you sure you want to remove this gift?')) {
        storage.deleteGift(giftId);
        loadData();
    }
  };

  const handleDeleteRecipient = (recipientId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if(confirm('Delete this person and all their gifts?')) {
          storage.deleteRecipient(recipientId);
          loadData();
      }
  }

  const handleInitiateCompletion = () => {
      if (ideaCount > 0) {
          setIsCompleteModalOpen(true);
          // Pre-select first available or 'new'
          if (availableEvents.length > 0) {
              setTransferTargetId(availableEvents[0].id);
          } else {
              setTransferTargetId('new');
              setIsCreatingNewEvent(true);
          }
      } else {
          if(confirm('Mark this event as complete? This will archive purchased and given gifts.')) {
              storage.markEventComplete(eventId);
              loadData();
          }
      }
  }

  const handleCompleteWithTransfer = () => {
      const currentUser = storage.getCurrentUser();
      if (!currentUser) return;

      let targetId = transferTargetId;

      // Create new event if requested
      if (isCreatingNewEvent) {
          if (!newEventName || !newEventDate) return;
          const newEvent: GiftEvent = {
              id: uuidv4(),
              userId: currentUser.id,
              name: newEventName,
              date: newEventDate,
              isComplete: false,
          };
          storage.createEvent(newEvent);
          targetId = newEvent.id;
      }

      // If user selected "Don't Move" (which we might model as empty string or specific ID), skip
      // But UI enforces selection or "new". If availableEvents is empty and user doesn't create new, we need a way to say "Skip".
      // Let's assume if they are in this modal they want to move, or we add a "Don't Move" option.
      
      if (targetId && targetId !== 'none') {
         storage.moveIdeasToEvent(eventId, targetId);
      }

      storage.markEventComplete(eventId);
      setIsCompleteModalOpen(false);
      loadData();
  };

  const openAddGiftModal = (recipientId: string) => {
      setActiveRecipientId(recipientId);
      setNewGiftStatus('IDEA');
      setNewGiftName('');
      setNewGiftPrice('');
      setIsGiftModalOpen(true);
  }

  if (!event) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      {/* Navigation & Header */}
      <div className="flex flex-col gap-4">
        <button onClick={onBack} className="flex items-center text-slate-500 hover:text-pink-600 w-fit font-medium">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Events
        </button>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-3xl font-black text-slate-900 mb-1 tracking-tight">{event.name}</h1>
            <p className="text-slate-500 font-medium">{new Date(event.date).toLocaleDateString(undefined, { dateStyle: 'full' })}</p>
          </div>
          <div className="flex gap-3 mt-4 sm:mt-0">
            {!event.isComplete && (
               <Button variant="secondary" onClick={handleInitiateCompletion}>
                 <CheckCircle className="w-4 h-4 mr-2" />
                 Mark Complete
               </Button>
            )}
            <Button onClick={() => setIsPersonModalOpen(true)} disabled={event.isComplete}>
              <UserPlus className="w-4 h-4 mr-2" />
              Add Person
            </Button>
          </div>
        </div>
      </div>

      {/* Recipients Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {recipients.map(person => {
          const personGifts = gifts[person.id] || [];
          
          // Calculations
          const ideaTotal = personGifts
            .filter(g => g.status === 'IDEA')
            .reduce((sum, g) => sum + (g.price || 0), 0);
            
          const purchasedTotal = personGifts
            .filter(g => g.status === 'PURCHASED')
            .reduce((sum, g) => sum + (g.price || 0), 0);
            
          const givenTotal = personGifts
            .filter(g => g.status === 'GIVEN')
            .reduce((sum, g) => sum + (g.price || 0), 0);
            
          const totalSpent = ideaTotal + purchasedTotal + givenTotal;
          
          return (
          <div key={person.id} className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-sky-50">
              <div className="flex-1">
                  <h3 
                    onClick={() => onSelectPerson(person.name)}
                    className="font-bold text-slate-900 text-lg hover:text-pink-600 cursor-pointer inline-flex items-center gap-1 transition-colors"
                    title="View Person History"
                  >
                    {person.name} <ExternalLink className="w-3 h-3 opacity-50" />
                  </h3>
                  
                  {/* Totals Display */}
                  <div className="mt-2 text-xs space-y-1 bg-white/50 p-2 rounded-md border border-sky-100">
                      <div className="flex justify-between text-slate-500">
                          <span>Idea:</span>
                          <span className="font-medium">${ideaTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sky-600">
                          <span>Purchased:</span>
                          <span className="font-bold">${purchasedTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-pink-600">
                          <span>Given:</span>
                          <span className="font-bold">${givenTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-900 border-t border-slate-200 pt-1 mt-1">
                          <span className="font-bold">Total:</span>
                          <span className="font-black">${totalSpent.toFixed(2)}</span>
                      </div>
                  </div>
              </div>
              <button 
                type="button"
                onClick={(e) => handleDeleteRecipient(person.id, e)} 
                className="text-slate-400 hover:text-black disabled:opacity-30 transition-colors ml-2 p-1 rounded hover:bg-slate-100"
                disabled={event.isComplete}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4 flex-1 space-y-3">
              {personGifts.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-sm italic font-medium">No gift ideas yet.</div>
              ) : (
                  personGifts.map(gift => (
                    <div key={gift.id} className="group flex items-start justify-between p-2 rounded-lg hover:bg-sky-50 border border-transparent hover:border-sky-100 transition-colors">
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="font-bold text-slate-800 text-sm truncate">{gift.name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          {gift.price && <span className="text-xs font-semibold text-slate-500">${gift.price.toFixed(2)}</span>}
                          {gift.link && (
                              <a href={gift.link} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-500 hover:text-pink-500 hover:underline flex items-center font-medium">
                                  Link <ExternalLink className="w-3 h-3 ml-0.5" />
                              </a>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                         <div className="relative group/badge">
                             <StatusBadge status={gift.status} interactive={!event.isComplete} />
                             {/* Simple dropdown for status change on hover if not complete */}
                             {!event.isComplete && (
                                 <div className="absolute right-0 top-full mt-1 hidden group-hover/badge:flex flex-col bg-white shadow-lg rounded-lg border border-slate-100 z-10 w-32 py-1">
                                     {(['IDEA', 'PURCHASED', 'GIVEN'] as GiftStatus[]).map(s => (
                                         <button 
                                            key={s} 
                                            onClick={() => handleUpdateStatus(gift, s)}
                                            className="text-left px-3 py-1.5 text-xs hover:bg-sky-50 text-slate-700 font-medium"
                                         >
                                             {s.charAt(0) + s.slice(1).toLowerCase()}
                                         </button>
                                     ))}
                                 </div>
                             )}
                         </div>
                         {!event.isComplete && (
                             <button onClick={() => handleDeleteGift(gift.id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                 <X className="w-3 h-3" />
                             </button>
                         )}
                      </div>
                    </div>
                  ))
              )}
            </div>

            <div className="p-4 border-t border-slate-100 mt-auto">
               <Button 
                variant="ghost" 
                size="sm" 
                className="w-full border border-dashed border-slate-300 text-slate-500 hover:border-pink-300 hover:text-pink-600 hover:bg-pink-50"
                onClick={() => openAddGiftModal(person.id)}
                disabled={event.isComplete}
               >
                 <Plus className="w-3 h-3 mr-1" /> Add Gift
               </Button>
            </div>
          </div>
          );
        })}
        
        {/* Empty state for recipients */}
        {recipients.length === 0 && (
             <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl bg-white">
                 <UserPlus className="w-10 h-10 mb-2 opacity-50" />
                 <p className="font-medium">No one on the list yet.</p>
                 <Button variant="ghost" className="mt-2 text-pink-600 hover:text-pink-700" onClick={() => setIsPersonModalOpen(true)}>Add your first recipient</Button>
             </div>
        )}
      </div>

      {/* Add Person Modal */}
      <Modal isOpen={isPersonModalOpen} onClose={() => setIsPersonModalOpen(false)} title="Add Person">
        <form onSubmit={handleAddPerson} className="space-y-4">
          <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">Select Existing Person</label>
              <select 
                  className="block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2 mb-2"
                  onChange={(e) => setNewPersonName(e.target.value)}
                  value={existingPeople.includes(newPersonName) ? newPersonName : ''}
              >
                  <option value="">Select Person</option>
                  {existingPeople.map(name => (
                      <option key={name} value={name}>{name}</option>
                  ))}
              </select>
          </div>

          <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                  <span className="bg-white px-2 text-sm text-slate-500">or create new</span>
              </div>
          </div>

          <Input 
            label="Person Name" 
            placeholder="e.g., Mom, Bestie"
            value={newPersonName}
            onChange={(e) => setNewPersonName(e.target.value)}
            required
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsPersonModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Person</Button>
          </div>
        </form>
      </Modal>

      {/* Add Gift Modal */}
      <Modal isOpen={isGiftModalOpen} onClose={() => setIsGiftModalOpen(false)} title="Add Gift">
        <form onSubmit={handleAddGift} className="space-y-4">
          <Input 
            label="Gift Name" 
            placeholder="e.g., Wool Scarf"
            value={newGiftName}
            onChange={(e) => setNewGiftName(e.target.value)}
            autoFocus
            required
          />
           <Input 
            label="Price Estimate (Optional)" 
            type="number"
            step="0.01"
            placeholder="0.00"
            value={newGiftPrice}
            onChange={(e) => setNewGiftPrice(e.target.value)}
          />
          
          <div className="w-full">
            <label className="block text-xs font-bold text-slate-900 mb-1">Status</label>
            <select
                value={newGiftStatus}
                onChange={e => setNewGiftStatus(e.target.value as GiftStatus)}
                className="block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2"
            >
                <option value="IDEA">Idea</option>
                <option value="PURCHASED">Purchased</option>
                <option value="GIVEN">Given</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsGiftModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Gift</Button>
          </div>
        </form>
      </Modal>

      {/* Completion & Transfer Modal */}
      <Modal isOpen={isCompleteModalOpen} onClose={() => setIsCompleteModalOpen(false)} title="Complete Event">
          <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex gap-3">
                  <ArrowRightLeft className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-900">
                      You have <strong>{ideaCount} unpurchased idea{ideaCount !== 1 ? 's' : ''}</strong> in this event. 
                      Would you like to move them to another event before completing?
                  </div>
              </div>

              <div>
                  <label className="block text-xs font-bold text-slate-900 mb-2">Move Ideas To:</label>
                  <div className="space-y-2">
                      <label className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-slate-50">
                          <input 
                              type="radio" 
                              name="transferTarget" 
                              value="new" 
                              checked={isCreatingNewEvent} 
                              onChange={() => { setIsCreatingNewEvent(true); setTransferTargetId('new'); }}
                              className="text-pink-600 focus:ring-pink-500"
                          />
                          <span className="font-bold text-slate-700">Create New Event</span>
                      </label>

                      {availableEvents.map(e => (
                          <label key={e.id} className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-slate-50">
                              <input 
                                  type="radio" 
                                  name="transferTarget" 
                                  value={e.id} 
                                  checked={!isCreatingNewEvent && transferTargetId === e.id} 
                                  onChange={() => { setIsCreatingNewEvent(false); setTransferTargetId(e.id); }}
                                  className="text-pink-600 focus:ring-pink-500"
                              />
                              <div className="flex-1">
                                  <span className="block font-bold text-slate-700">{e.name}</span>
                                  <span className="block text-xs text-slate-500">{new Date(e.date).toLocaleDateString()}</span>
                              </div>
                          </label>
                      ))}

                      <label className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-slate-50">
                          <input 
                              type="radio" 
                              name="transferTarget" 
                              value="none" 
                              checked={!isCreatingNewEvent && transferTargetId === 'none'} 
                              onChange={() => { setIsCreatingNewEvent(false); setTransferTargetId('none'); }}
                              className="text-pink-600 focus:ring-pink-500"
                          />
                          <span className="font-bold text-slate-700">Don't move ideas (Leave in history)</span>
                      </label>
                  </div>
              </div>

              {isCreatingNewEvent && (
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3 animate-in fade-in slide-in-from-top-2">
                      <Input 
                        label="New Event Name" 
                        placeholder="e.g. Birthday 2025" 
                        value={newEventName}
                        onChange={e => setNewEventName(e.target.value)}
                        required
                      />
                      <Input 
                        label="Date" 
                        type="date"
                        value={newEventDate}
                        onChange={e => setNewEventDate(e.target.value)}
                        required
                      />
                  </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <Button variant="ghost" onClick={() => setIsCompleteModalOpen(false)}>Cancel</Button>
                  <Button onClick={handleCompleteWithTransfer}>Confirm & Complete</Button>
              </div>
          </div>
      </Modal>
    </div>
  );
};