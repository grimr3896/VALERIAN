import React, { useState, useEffect, useRef } from 'react';
import { Send, CheckCircle2, RefreshCw, CalendarDays } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { EVENTS_DATA } from '../data';
import { sortUpcomingEvents, sortPastEvents } from '../utils/eventDateUtils';

// Initialize EmailJS immediately so it is configured before any send call
emailjs.init('dUpRmObSvyywLE_u_');

interface ContactFormProps {
  prefilledEventName?: string;
  onSuccess?: () => void;
}

export default function ContactForm({ prefilledEventName, onSuccess }: ContactFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    business: '',
    email: '',
    phone: '',
    event: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Handle prefilling if an event was selected
  useEffect(() => {
    if (prefilledEventName) {
      const match = EVENTS_DATA.find(
        (e) =>
          e.title.toLowerCase() === prefilledEventName.toLowerCase() ||
          e.id.toLowerCase() === prefilledEventName.toLowerCase() ||
          prefilledEventName.toLowerCase().includes(e.title.toLowerCase()) ||
          e.title.toLowerCase().includes(prefilledEventName.toLowerCase())
      );
      if (match) {
        setFormData((prev) => ({ ...prev, event: `${match.title} (${match.date} • ${match.location})` }));
      } else {
        setFormData((prev) => ({ ...prev, event: prefilledEventName }));
      }
    }
  }, [prefilledEventName]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (!formData.name || !formData.email || !formData.message) {
      setError('Please fill in all required fields (Full Name, Email Address, and Message).');
      return;
    }

    setLoading(true);

    const templateParams = {
      from_name: formData.name,
      business_name: formData.business,
      from_email: formData.email,
      phone: formData.phone,
      event: formData.event,
      message: formData.message
    };

    try {
      await emailjs.send(
        'service_a6hnip8',
        'template_uwd0or8',
        templateParams,
        'dUpRmObSvyywLE_u_'
      );
      setLoading(false);
      setSubmitted(true);
      if (onSuccess) {
        onSuccess();
      }
      // Clear the form
      setFormData({
        name: '',
        business: '',
        email: '',
        phone: '',
        event: '',
        message: '',
      });
    } catch (error) {
      setLoading(false);
      console.error('EmailJS error:', error);
      setError('Something went wrong. Please email us at alex@valerianevents.com');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      business: '',
      email: '',
      phone: '',
      event: prefilledEventName ? formData.event : '',
      message: '',
    });
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="p-8 md:p-12 text-center bg-white dark:bg-[#131F1B] border border-gold/30 rounded-2xl space-y-6 fade-in shadow-xl shadow-forest/5" id="contact-success-panel">
        <div className="inline-flex p-4 bg-forest/10 dark:bg-gold/15 text-forest dark:text-gold rounded-full border border-forest/20 dark:border-gold/30 shadow-[0_0_20px_rgba(27,77,62,0.1)]">
          <CheckCircle2 className="h-10 w-10 text-gold" />
        </div>
        <div className="space-y-2">
          <h3 className="font-serif text-2xl font-bold tracking-tight text-forest dark:text-cream">Inquiry Received</h3>
          <p className="text-charcoal/80 dark:text-cream/80 text-sm max-w-md mx-auto leading-relaxed font-light">
            Thank you! We'll be in touch within 24 hours.
          </p>
        </div>
        <div className="p-5 rounded-xl bg-cream dark:bg-white/5 border border-gold/20 max-w-sm mx-auto text-xs text-charcoal/80 dark:text-cream/80 space-y-2">
          <span className="block font-bold text-forest dark:text-gold tracking-wider uppercase text-[10px]">Next Steps</span>
          <p className="font-light leading-relaxed">
            Our team will personally review your profile and respond to your email within 24 hours.
          </p>
        </div>
        <button
          onClick={resetForm}
          className="px-6 py-3 rounded-full border border-gold/30 bg-transparent text-forest dark:text-cream hover:bg-neutral-50 dark:hover:bg-white/5 text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer"
        >
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 md:p-10 bg-white dark:bg-[#131F1B] border border-gold/20 rounded-2xl shadow-xl shadow-forest/5 space-y-6" id="contact-form-panel">
      <div>
        <h3 className="font-serif text-xl font-bold tracking-wide text-forest dark:text-cream">Vendor Application Concierge</h3>
        <p className="text-xs text-charcoal/65 dark:text-cream/65 mt-1 font-light">Complete the secure portal form below to receive priority placement evaluation.</p>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-5" id="concierge-contact-form">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-red-700 dark:text-red-200 font-semibold leading-relaxed">
            {error}
          </div>
        )}

        {/* Name Input */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Sophia Vance"
            className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/45 dark:placeholder-cream/35 text-sm outline-none transition-all duration-200"
          />
        </div>

        {/* Business Name Input */}
        <div className="space-y-1.5">
          <label htmlFor="business" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
            Business Name
          </label>
          <input
            type="text"
            id="business"
            name="business"
            value={formData.business}
            onChange={handleChange}
            placeholder="e.g. Vance Culinary Brands"
            className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/45 dark:placeholder-cream/35 text-sm outline-none transition-all duration-200"
          />
        </div>

        {/* Email & Phone grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. sophia@brand.com"
              className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/45 dark:placeholder-cream/35 text-sm outline-none transition-all duration-200"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phone" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. (123) 456-7890"
              className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/45 dark:placeholder-cream/35 text-sm outline-none transition-all duration-200"
            />
          </div>
        </div>

        {/* Event Dropdown with all events */}
        <div className="space-y-1.5">
          <label htmlFor="event" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
            Which event are you interested in?
          </label>
          <div className="relative">
            <select
              id="event"
              name="event"
              value={formData.event}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream text-sm outline-none appearance-none transition-all duration-200"
            >
              <option value="" className="text-charcoal/45">Select an event or general inquiry...</option>
              <optgroup label="Upcoming Events & Festivals (2026–2027)">
                {sortUpcomingEvents(EVENTS_DATA.filter(evt => !evt.isPast)).map((evt) => (
                  <option key={evt.id} value={`${evt.title} (${evt.date} • ${evt.location})`}>
                    {evt.title} — {evt.date} ({evt.tag || evt.location})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Past Exhibitions (Concluded)">
                {sortPastEvents(EVENTS_DATA.filter(evt => evt.isPast)).map((evt) => (
                  <option key={evt.id} value={`${evt.title} (${evt.date} • ${evt.location})`}>
                    [Concluded] {evt.title} — {evt.date} ({evt.tag || evt.location})
                  </option>
                ))}
              </optgroup>
              <option value="Multi-City Tour / General Inquiries">Multi-City Tour / General Inquiries</option>
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gold">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Message Textarea */}
        <div className="space-y-1.5">
          <label htmlFor="message" className="block text-[10px] font-bold tracking-widest uppercase text-forest/80 dark:text-gold">
            Message / Tell us about your business <span className="text-red-500">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            required
            rows={4}
            value={formData.message}
            onChange={handleChange}
            placeholder="Describe your culinary offerings, setup requirements, social handles, or what makes your heritage brand unique..."
            className="w-full px-4 py-3 rounded-xl bg-cream/30 dark:bg-[#0D1713] border border-gold/20 focus:border-forest/50 dark:focus:border-gold focus:bg-white dark:focus:bg-[#111E19] text-charcoal dark:text-cream placeholder-charcoal/45 dark:placeholder-cream/35 text-sm outline-none resize-none transition-all duration-200"
          ></textarea>
        </div>

        {/* Submit Button - Pill-shaped */}
        <button
          type="submit"
          id="contact-submit-btn"
          disabled={loading}
          className="w-full py-4 rounded-full bg-forest hover:bg-forest/95 dark:bg-gold dark:hover:bg-gold/90 text-cream dark:text-forest font-sans text-xs font-bold tracking-widest uppercase transition-all duration-300 shadow-md shadow-forest/10 flex items-center justify-center space-x-2 cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>TRANSMITTING INQUIRY...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>SUBMIT APPLICATION</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
