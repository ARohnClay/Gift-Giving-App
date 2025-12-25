import React, { useState, useEffect } from 'react';
import { GiftEvent, User, Recipient } from '../types';
import * as storage from '../services/storage';
import { Button, Input, Modal } from './UI';
import { Plus, Calendar, ChevronRight, Gift, CheckCircle2, Trash2, X, User as UserIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface DashboardProps {
  user: User;
  onSelectEvent: (eventId: string) => void;
}

interface EventStats {
  idea: number;
  purchased: number;
  given: number;
  total: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onSelectEvent }) => {
  const [events, setEvents] = useState<GiftEvent[]>([]);
  const [stats, setStats] = useState<Record<string, EventStats>>({});
  
  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  
  // People Selection State
  const [existingPeople, setExistingPeople] = useState<string[]>([]);
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [manualPersonName, setManualPersonName] = useState('');

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const loadEvents = () => {
    const loadedEvents = storage.getEvents(user.id);
    setEvents(loadedEvents);
    calculateStats(loadedEvents);
    
    // Load existing people history
    const people = storage.getUniqueRecipientNames(user.id);
    setExistingPeople(people);
  };

  const calculateStats = (currentEvents: GiftEvent[]) => {
    const newStats: Record<string, EventStats> = {};
    
    currentEvents.forEach(event => {
      const recipients = storage.getRecipientsByEvent(event.id);
      let idea = 0;
      let purchased = 0;
      let given = 0;

      recipients.forEach(recipient => {
        const gifts = storage.getGiftsByRecipient(recipient.id);
        gifts.forEach(gift => {
          const price = gift.price || 0;
          if (gift.status === 'IDEA') idea += price;
          else if (gift.status === 'PURCHASED') purchased += price;
          else if (gift.status === 'GIVEN') given += price;
        });
      });

      newStats[event.id] = {
        idea,
        purchased,
        given,
        total: idea + purchased + given
      };
    });

    setStats(newStats);
  };

  const openCreateModal = () => {
      setNewEventName('');
      setNewEventDate('');
      setSelectedPeople([]);
      setManualPersonName('');
      setIsModalOpen(true);
  }

  const handleAddManualPerson = () => {
      if (manualPersonName.trim() && !selectedPeople.includes(manualPersonName.trim())) {
          setSelectedPeople([...selectedPeople, manualPersonName.trim()]);
          setManualPersonName('');
      }
  }
  
  const handleSelectExistingPerson = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const name = e.target.value;
      if (name && !selectedPeople.includes(name)) {
          setSelectedPeople([...selectedPeople, name]);
      }
      e.target.value = ''; // Reset select
  }

  const removeSelectedPerson = (name: string) => {
      setSelectedPeople(selectedPeople.filter(p => p !== name));
  }

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName || !newEventDate) return;

    // 1. Create Event
    const newEvent: GiftEvent = {
      id: uuidv4(),
      userId: user.id,
      name: newEventName,
      date: newEventDate,
      isComplete: false,
    };
    storage.createEvent(newEvent);

    // 2. Add Selected People
    selectedPeople.forEach(name => {
        const recipient: Recipient = {
            id: uuidv4(),
            eventId: newEvent.id,
            name: name
        };
        storage.createRecipient(recipient);
    });

    setIsModalOpen(false);
    loadEvents();
  };

  const handleDeleteEvent = (eventId: string, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent navigation
      if (confirm('Are you sure you want to delete this event? This will delete all gifts and people associated with it permanently.')) {
          storage.deleteEvent(eventId);
          loadEvents();
      }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Your Events</h1>
          <p className="text-slate-500 font-medium">Manage your gift giving occasions</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
      </div>

      {/* Events List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => {
          const eventStats = stats[event.id] || { idea: 0, purchased: 0, given: 0, total: 0 };
          
          return (
          <div 
            key={event.id}
            onClick={() => onSelectEvent(event.id)}
            className={`group relative bg-white rounded-xl shadow-sm border border-slate-200 p-5 cursor-pointer transition-all hover:shadow-md hover:border-pink-300 flex flex-col justify-between ${event.isComplete ? 'opacity-75 bg-slate-50' : ''}`}
          >
            <div>
              <div className="flex justify-between items-start mb-3">
                <div className={`p-2 rounded-lg ${event.isComplete ? 'bg-slate-100 text-slate-400' : 'bg-pink-50 text-pink-500'}`}>
                  {event.isComplete ? <CheckCircle2 className="w-6 h-6" /> : <Gift className="w-6 h-6" />}
                </div>
                <div className="flex items-center gap-2">
                    {event.isComplete && (
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-bold bg-slate-100 text-slate-600">
                        Completed
                      </span>
                    )}
                    <button 
                        onClick={(e) => handleDeleteEvent(event.id, e)}
                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        title="Delete Event"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
              </div>
              
              <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-pink-600 transition-colors">
                {event.name}
              </h3>
              
              <div className="flex items-center text-slate-500 text-sm mb-4 font-medium">
                <Calendar className="w-4 h-4 mr-2 text-sky-400" />
                {new Date(event.date).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="mt-2 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Idea</span>
                <span className="font-medium text-sm text-slate-600">${eventStats.idea.toFixed(0)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-sky-600 font-bold uppercase tracking-wider">Purchased</span>
                <span className="font-bold text-sm text-sky-700">${eventStats.purchased.toFixed(0)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-pink-600 font-bold uppercase tracking-wider">Given</span>
                <span className="font-bold text-sm text-pink-700">${eventStats.given.toFixed(0)}</span>
              </div>
            </div>
            
            {/* View Details Link */}
            <div className="flex items-center text-slate-400 text-xs font-bold mt-4 group-hover:text-pink-500 transition-colors">
              View Details
              <ChevronRight className="w-3 h-3 ml-1 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        )})}

        {events.length === 0 && (
          <div className="col-span-full py-12 text-center bg-white rounded-xl border-2 border-dashed border-slate-200">
            <Gift className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No events yet</h3>
            <p className="text-slate-500 mb-4">Create your first event to start tracking gifts!</p>
            <Button variant="secondary" onClick={openCreateModal}>Create Event</Button>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Event">
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <Input 
            label="Event Name" 
            placeholder="e.g., Christmas 2024"
            value={newEventName}
            onChange={(e) => setNewEventName(e.target.value)}
            autoFocus
            required
          />
          <Input 
            label="Date" 
            type="date"
            value={newEventDate}
            onChange={(e) => setNewEventDate(e.target.value)}
            required
          />
          
          <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-900 mb-2">Add People (Optional)</label>
              
              <div className="flex gap-2 mb-2">
                  <div className="relative flex-1">
                      <select 
                        className="block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2 bg-slate-50"
                        onChange={handleSelectExistingPerson}
                        defaultValue=""
                      >
                          <option value="" disabled>Select from History...</option>
                          {existingPeople.map(name => (
                              <option key={name} value={name}>{name}</option>
                          ))}
                      </select>
                  </div>
                  <div className="flex-1 flex gap-2">
                      <input 
                          type="text" 
                          placeholder="Or type new name..."
                          className="block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2"
                          value={manualPersonName}
                          onChange={e => setManualPersonName(e.target.value)}
                          onKeyDown={e => { if(e.key === 'Enter') { e.preventDefault(); handleAddManualPerson(); }}}
                      />
                      <Button type="button" variant="secondary" size="sm" onClick={handleAddManualPerson} disabled={!manualPersonName.trim()}>Add</Button>
                  </div>
              </div>

              {selectedPeople.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 bg-white p-3 rounded-lg border border-slate-200">
                      {selectedPeople.map(person => (
                          <span key={person} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-pink-100 text-pink-700">
                              <UserIcon className="w-3 h-3 mr-1" />
                              {person}
                              <button 
                                type="button"
                                onClick={() => removeSelectedPerson(person)}
                                className="ml-1.5 text-pink-400 hover:text-pink-900 focus:outline-none"
                              >
                                  <X className="w-3 h-3" />
                              </button>
                          </span>
                      ))}
                  </div>
              )}
              {selectedPeople.length === 0 && (
                  <p className="text-xs text-slate-400 italic">No people selected yet.</p>
              )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};