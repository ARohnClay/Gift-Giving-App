import React, { useState, useMemo } from 'react';
import { User, FlattenedGift, GiftStatus } from '../types';
import * as storage from '../services/storage';
import { StatusBadge, Input } from './UI';
import { Search, ArrowUpDown, Filter, ExternalLink } from 'lucide-react';

interface GlobalGiftListProps {
  user: User;
  onSelectEvent: (eventId: string) => void;
  onSelectPerson: (personName: string) => void;
}

type SortKey = 'name' | 'recipientName' | 'eventName' | 'status';

export const GlobalGiftList: React.FC<GlobalGiftListProps> = ({ user, onSelectEvent, onSelectPerson }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('recipientName');
  const [statusFilter, setStatusFilter] = useState<GiftStatus | 'ALL'>('ALL');

  // Load and Flatten Data
  const gifts: FlattenedGift[] = useMemo(() => {
    const rawEvents = storage.getEvents(user.id);
    const rawRecipients = storage.getRecipientsByEvent; // Function ref
    const rawGifts = storage.getGiftsByRecipient; // Function ref

    let all: FlattenedGift[] = [];

    rawEvents.forEach(evt => {
      const recipients = rawRecipients(evt.id);
      recipients.forEach(rec => {
        const recipientGifts = rawGifts(rec.id);
        recipientGifts.forEach(g => {
          all.push({
            ...g,
            recipientName: rec.name,
            eventName: evt.name,
            eventDate: evt.date,
            eventId: evt.id,
          });
        });
      });
    });

    return all;
  }, [user.id]);

  // Filter and Sort
  const processedGifts = useMemo(() => {
    let result = [...gifts];

    // Filter by Search
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(g => 
        g.name.toLowerCase().includes(lower) || 
        g.recipientName.toLowerCase().includes(lower) ||
        g.eventName.toLowerCase().includes(lower)
      );
    }

    // Filter by Status
    if (statusFilter !== 'ALL') {
      result = result.filter(g => g.status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      const valA = (a[sortKey] || '').toString().toLowerCase();
      const valB = (b[sortKey] || '').toString().toLowerCase();
      return valA.localeCompare(valB);
    });

    return result;
  }, [gifts, searchTerm, sortKey, statusFilter]);

  const headers: { label: string; key: SortKey }[] = [
    { label: 'Recipient', key: 'recipientName' },
    { label: 'Gift', key: 'name' },
    { label: 'Event', key: 'eventName' },
  ];

  return (
    <div className="space-y-6">
       <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">All Gifts</h1>
          <p className="text-slate-500 -mt-2 font-medium">Search and manage gifts across all your events.</p>
          
          <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
             <div className="relative flex-1">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
               <input 
                 type="text"
                 placeholder="Search gifts, people, or events..."
                 className="pl-9 w-full rounded-lg border-slate-300 focus:ring-pink-500 focus:border-pink-500 sm:text-sm py-2"
                 value={searchTerm}
                 onChange={e => setSearchTerm(e.target.value)}
               />
             </div>
             <div className="flex items-center gap-2">
               <Filter className="w-4 h-4 text-slate-400" />
               <select 
                 className="rounded-lg border-slate-300 focus:ring-pink-500 focus:border-pink-500 text-sm py-2 pl-3 pr-8 font-medium"
                 value={statusFilter}
                 onChange={e => setStatusFilter(e.target.value as any)}
               >
                 <option value="ALL">All Statuses</option>
                 <option value="IDEA">Idea</option>
                 <option value="PURCHASED">Purchased</option>
                 <option value="GIVEN">Given</option>
               </select>
             </div>
          </div>
       </div>

       <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
         <div className="overflow-x-auto">
           <table className="min-w-full divide-y divide-slate-200">
             <thead className="bg-sky-50">
               <tr>
                 {headers.map(h => (
                   <th 
                     key={h.key}
                     onClick={() => setSortKey(h.key)}
                     className="px-2 py-2 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-sky-100 hover:text-pink-600 transition-colors"
                   >
                     <div className="flex items-center gap-1">
                       {h.label}
                       <ArrowUpDown className="w-3 h-3" />
                     </div>
                   </th>
                 ))}
                 <th className="px-2 py-2 text-right text-[10px] font-bold text-slate-500 uppercase tracking-wider">Price</th>
               </tr>
             </thead>
             <tbody className="bg-white divide-y divide-slate-200">
               {processedGifts.map((gift) => (
                 <tr key={gift.id} className="hover:bg-sky-50 transition-colors">
                   {/* Recipient */}
                   <td className="px-2 py-2 whitespace-nowrap text-xs font-medium">
                     <button 
                        onClick={() => onSelectPerson(gift.recipientName)}
                        className="text-slate-600 hover:text-pink-600 hover:underline flex items-center gap-1 group"
                     >
                       {gift.recipientName}
                       <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                     </button>
                   </td>

                   {/* Gift & Status */}
                   <td className="px-2 py-2 whitespace-nowrap">
                     <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-2">
                             <span className="text-xs font-bold text-slate-900">{gift.name}</span>
                             {gift.link && (
                               <a href={gift.link} target="_blank" rel="noreferrer" className="text-[10px] text-sky-500 hover:text-pink-500 hover:underline font-normal">Link</a>
                             )}
                        </div>
                        <StatusBadge status={gift.status} />
                     </div>
                   </td>
                   
                   {/* Event */}
                   <td className="px-2 py-2 whitespace-nowrap text-xs text-slate-600">
                      <button 
                        onClick={() => onSelectEvent(gift.eventId)}
                        className="text-left hover:text-pink-600 hover:underline group"
                      >
                        <div className="font-medium flex items-center gap-1">
                            {gift.eventName}
                            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="text-[10px] text-slate-400 no-underline">{new Date(gift.eventDate).toLocaleDateString()}</div>
                      </button>
                   </td>

                   {/* Price */}
                   <td className="px-2 py-2 whitespace-nowrap text-xs text-slate-600 text-right font-medium">
                     {gift.price ? `$${gift.price.toFixed(2)}` : '-'}
                   </td>
                 </tr>
               ))}
               
               {processedGifts.length === 0 && (
                 <tr>
                   <td colSpan={5} className="px-4 py-8 text-center text-slate-500 font-medium text-xs">
                     No gifts found matching your filters.
                   </td>
                 </tr>
               )}
             </tbody>
           </table>
         </div>
       </div>
    </div>
  );
};