import React from 'react';
import { GiftStatus } from '../types';
import { Check, Circle, ShoppingBag, Gift, X } from 'lucide-react';

// --- BUTTON ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, variant = 'primary', size = 'md', isLoading, className = '', ...props 
}) => {
  const baseStyle = "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-pink-500 text-white hover:bg-pink-600 focus:ring-pink-500 border border-transparent shadow-sm",
    secondary: "bg-white text-slate-900 border border-slate-200 hover:bg-sky-50 focus:ring-pink-500",
    danger: "bg-black text-white hover:bg-slate-800 focus:ring-slate-500",
    ghost: "bg-transparent text-slate-600 hover:bg-sky-50 hover:text-pink-600 focus:ring-pink-500"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {isLoading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : null}
      {children}
    </button>
  );
};

// --- INPUT ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}
export const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => (
  <div className="w-full">
    {label && <label className="block text-xs font-bold text-slate-900 mb-1">{label}</label>}
    <input
      className={`block w-full rounded-md border-slate-300 shadow-sm focus:border-pink-500 focus:ring-pink-500 sm:text-sm border p-2 ${className}`}
      {...props}
    />
  </div>
);

// --- MODAL ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-slate-900 bg-opacity-75 transition-opacity" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:h-screen sm:align-middle">&#8203;</span>
        <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold leading-6 text-slate-900">{title}</h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- STATUS BADGE ---
interface StatusBadgeProps {
  status: GiftStatus;
  onClick?: () => void;
  interactive?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, onClick, interactive = false }) => {
  const config = {
    IDEA: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Circle, label: 'Idea' },
    PURCHASED: { color: 'bg-sky-100 text-sky-800 border-sky-200', icon: ShoppingBag, label: 'Purchased' },
    GIVEN: { color: 'bg-black text-white border-black', icon: Gift, label: 'Given' },
  };

  const { color, icon: Icon, label } = config[status];

  return (
    <span 
      onClick={interactive ? onClick : undefined}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${color} ${interactive ? 'cursor-pointer hover:opacity-80' : ''}`}
    >
      <Icon className="w-3 h-3 mr-1" />
      {label}
    </span>
  );
};