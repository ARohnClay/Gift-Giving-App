import React, { useState, useMemo, useEffect } from 'react';
import { User, Gift, GiftEvent, Recipient } from '../types';
import * as storage from '../services/storage';
import { StatusBadge, Button, Modal, Input } from './UI';
import { Search, User as UserIcon, ChevronDown, ChevronUp, Gift as GiftIcon, Calendar, UserPlus, ExternalLink } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface PeopleListProps {
  user: User;
  onSelectEvent: (eventId: string) => void;
  initialPersonName?: string | null;
}

interface PersonSummary {
  name: string;
  totalIdea: number;
  totalSpent: number; // Purchased + Given
  grandTotal: number;
  events: {
    eventId: string;
    eventName: string;
    eventDate: string;
    gifts: Gift[];
  }[];
}

export const PeopleList: React.FC<PeopleListProps> = ({ user, onSelectEvent, initialPersonName }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPerson, setExpandedPerson] = useState<string | null>(null);
  
  // Add Person Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [availableEvents, setAvailableEvents] = useState<GiftEvent[]>([]);

  // Effect to handle deep linking to a person
  useEffect(() => {
    if (initialPersonName) {
      setSearchTerm(initialPersonName);
      setExpandedPerson(initialPersonName);
    }
  }, [initialPersonName]);

  const peopleData: PersonSummary[] = useMemo(() => {
    const events = storage.getEvents(user.id);
    const data: Record<string, PersonSummary> = {};

    events.forEach(evt => {
      const recipients = storage.getRecipientsByEvent(evt.id);
      recipients.forEach(rec => {
        const name = rec.name;
        if (!data[name]) {
          data[name] = { name, totalIdea: 0, totalSpent: 0, grandTotal: 0, events: [] };
        }

        const gifts = storage.getGiftsByRecipient(rec.id);
        
        // Calculate totals for this chunk
        const chunkIdea = gifts
            .filter(g => g.status === 'IDEA')
            .reduce((sum, g) => sum + (g.price || 0), 0);
            
        const chunkSpent = gifts
            .filter(g => g.status === 'PURCHASED' || g.status === 'GIVEN')
            .reduce((sum, g) => sum + (g.price || 0), 0);

        data[name].totalIdea += chunkIdea;
        data[name].totalSpent += chunkSpent;
        data[name].grandTotal += (chunkIdea + chunkSpent);

        data[name].events.push({
            eventId: evt.id,
            eventName: evt.name,
            eventDate: evt.date,
            gifts
        });
      });
    });

    return Object.values(data).sort((a, b) => a.name.localeCompare(b.name));
  }, [user.id, isAddModalOpen]); // Re-calc when modal closes (data update)

  const filteredPeople = peopleData.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleExpand = (name: string) => {
      setExpandedPerson(expandedPerson === name ? null : name);
  };

  const openAddModal = () => {
    const events = storage.getEvents(user.id);
    setAvailableEvents(events);
    // Default to first event if available
    if (events.length > 0) setSelectedEventId(events[0].id);
    setNewPersonName('');
    setIsAddModalOpen(true);
  };

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim() || !selectedEventId) return;

    const newPerson: Recipient = {
      id: uuidv4(),
      eventId: selectedEventId,
      name: newPersonName.trim(),
    };

    storage.createRecipient(newPerson);
    setIsAddModalOpen(false);
    
    // Auto expand the new person
    setSearchTerm(newPersonName.trim());
    setExpandedPerson(newPersonName.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">People Directory</h1>
          <p className="text-slate-500 font-medium">View gift history grouped by person.</p>
        </div>
        <Button onClick={openAddModal}>
          <UserPlus className="w-4 h-4 mr-2" />
          Add Person
        </Button>
      </div>
      
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
        <input 
          type="text"
          placeholder="Search for a person..."
          className="pl-9 w-full rounded-lg border-slate-300 focus:ring-pink-500 focus:border-pink-500 sm:text-sm py-2 shadow-sm"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {filteredPeople.map(person => (
            <div key={person.name} className={`bg-white rounded-xl shadow-sm border transition-all ${expandedPerson === person.name ? 'border-pink-200 ring-1 ring-pink-100' : 'border-slate-200'}`}>
                <div 
                    onClick={() => toggleExpand(person.name)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-sky-50 transition-colors rounded-xl"
                >
                    <div className="flex items-center gap-3">
                        <div className="bg-pink-100 p-2 rounded-full text-pink-600">
                            <UserIcon className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-slate-900">{person.name}</h3>
                            <p className="text-xs text-slate-500 font-medium">{person.events.length} event{person.events.length !== 1 ? 's' : ''}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="hidden sm:block text-right">
                            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total Value</div>
                            <div className="font-bold text-slate-900">${person.grandTotal.toFixed(2)}</div>
                        </div>
                        {expandedPerson === person.name ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                    </div>
                </div>

                {expandedPerson === person.name && (
                    <div className="bg-slate-50 border-t border-slate-100 p-4 sm:p-6 space-y-6 rounded-b-xl">
                         {/* Totals Breakdown */}
                         <div className="grid grid-cols-3 gap-4 mb-6">
                             <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                 <div className="text-xs text-slate-500 font-bold uppercase">Idea Total</div>
                                 <div className="text-lg font-bold text-slate-700">${person.totalIdea.toFixed(2)}</div>
                             </div>
                             <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                 <div className="text-xs text-pink-600 font-bold uppercase">Purchased + Given</div>
                                 <div className="text-lg font-bold text-pink-600">${person.totalSpent.toFixed(2)}</div>
                             </div>
                             <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                 <div className="text-xs text-slate-900 font-bold uppercase">Grand Total</div>
                                 <div className="text-lg font-bold text-slate-900">${person.grandTotal.toFixed(2)}</div>
                             </div>
                         </div>

                         {/* Events List */}
                         <div className="space-y-4">
                            <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                <Calendar className="w-4 h-4" /> Event History
                            </h4>
                            {person.events.map(event => (
                                <div key={event.eventId} className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                                    <div 
                                      className="px-4 py-2 bg-sky-100 border-b border-sky-200 flex justify-between items-center cursor-pointer hover:bg-sky-200 transition-colors"
                                      onClick={() => onSelectEvent(event.eventId)}
                                      title="Go to Event Page"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sky-900 text-sm">{event.eventName}</span>
                                            <ExternalLink className="w-3 h-3 text-sky-600" />
                                        </div>
                                        <span className="text-xs text-sky-700 font-medium">{new Date(event.eventDate).toLocaleDateString()}</span>
                                    </div>
                                    <div className="p-3">
                                        {event.gifts.length === 0 ? (
                                            <p className="text-sm text-slate-400 italic">No gifts listed.</p>
                                        ) : (
                                            <ul className="space-y-2">
                                                {event.gifts.map(gift => (
                                                    <li key={gift.id} className="flex justify-between items-center text-sm">
                                                        <div className="flex items-center gap-2">
                                                            <GiftIcon className="w-3 h-3 text-slate-400" />
                                                            <span className="text-slate-700 font-medium">{gift.name}</span>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <StatusBadge status={gift.status} />
                                                            <span className="w-16 text-right font-medium text-slate-600">
                                                                {gift.price ? `$${gift.price.toFixed(2)}` : '-'}
                                                            </span>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            ))}
                         </div>
                    </div>
                )}
            </div>
        ))}

        {filteredPeople.length === 0 && (
             <div className="py-12 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-200">
                 <UserIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                 <p className="font-medium">No people found matching "{searchTerm}".</p>
                 {availableEvents.length === 0 && (
                   <p className="text-sm mt-2 text-slate-400">Create events to start adding people.</p>
                 )}
             </div>
        )}
      </div>

      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add Person to Event">
        <form onSubmit={handleAddPerson} className="space-y-4">
          <p className="text-sm text-slate-500">People must be associated with an event initially.</p>
          
          <Input 
            label="Name" 
            placeholder="e.g., Mom, Bestie"
            value={newPersonName}
            onChange={(e) => setNewPersonName(e.target.value)}
            autoFocus
            required
          />

          <div className="w-full">
            <label className="block text-xs font-bold text-slate-900 mb-1">Select Event</label>
            <select
                value={selectedEventId}
                onChange={e => setSelectedEventId(e.target.value)}
                className="block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2"
                required
            >
                <option value="" disabled>-- Select an Event --</option>
                {availableEvents.map(evt => (
                    <option key={evt.id} value={evt.id}>{evt.name} ({new Date(evt.date).toLocaleDateString()})</option>
                ))}
            </select>
            {availableEvents.length === 0 && (
               <p className="text-xs text-red-500 mt-1">You need to create an event first.</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={availableEvents.length === 0}>Add Person</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};