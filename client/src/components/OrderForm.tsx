import React, { useState } from 'react';
import { Send, Loader2, AlertCircle } from 'lucide-react';

interface OrderFormProps {
  onSubmit: (data: { customer_name: string; customer_email: string; notes: string }) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  totalPrice: number;
}

export default function OrderForm({ onSubmit, isSubmitting, error, totalPrice }: OrderFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = 'Full name is required';
    }

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({ customer_name: name, customer_email: email, notes });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Full Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Smith"
          className={`input-field ${validationErrors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
          disabled={isSubmitting}
        />
        {validationErrors.name && (
          <p className="mt-1 text-xs text-red-500">{validationErrors.name}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Email Address <span className="text-red-500">*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@example.com"
          className={`input-field ${validationErrors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
          disabled={isSubmitting}
        />
        {validationErrors.email && (
          <p className="mt-1 text-xs text-red-500">{validationErrors.email}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Notes <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Special instructions, color preferences, finish requirements..."
          rows={3}
          className="input-field resize-none"
          disabled={isSubmitting}
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full btn-primary justify-center py-3 text-base"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Submitting Order...</span>
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            <span>Place Order — ${totalPrice.toFixed(2)}</span>
          </>
        )}
      </button>

      <p className="text-xs text-center text-gray-400">
        By placing an order, you agree to our terms of service. We'll contact you within 24 hours.
      </p>
    </form>
  );
}
