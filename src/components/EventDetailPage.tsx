import React, { useState } from 'react';
import { Event } from '../types';
import UnionStationApplicationForm from './UnionStationApplicationForm';
import { 
  Calendar, 
  MapPin, 
  Sparkles, 
  ArrowLeft, 
  Ticket, 
  CheckCircle2, 
  ChevronRight, 
  ShieldCheck, 
  Share2, 
  Check, 
  ExternalLink,
  Clock,
  CreditCard,
  AlertTriangle,
  FileText,
  Lightbulb,
  Truck,
  Shield,
  ArrowDown
} from 'lucide-react';
import { getEventShareUrl } from '../utils/urlRouter';

interface EventDetailPageProps {
  event: Event;
  onApply: (eventName: string) => void;
  onBack: () => void;
  onPayAlreadyApplied?: (event: Event) => void;
}

export default function EventDetailPage({ event, onApply, onBack, onPayAlreadyApplied }: EventDetailPageProps) {
  const [copied, setCopied] = useState(false);
  const isSoldOut = event.spotsLeft === 0;
  const isAlmostFull = event.spotsLeft > 0 && event.spotsLeft <= 15;
  const spotsSecured = event.totalSpots - event.spotsLeft;
  const percentFull = Math.round((spotsSecured / event.totalSpots) * 100);

  const isNightMarket = event.id === 'ev-32';
  const isUnionStationMarket = event.applicationMode === 'neom-union-station';
  const shareUrl = getEventShareUrl(event);

  const getCityPricing = (cityTag: string) => {
    switch (cityTag) {
      case 'Las Vegas': return { standard: '$300', corner: '$500', foodTruck: '$450' };
      case 'Miami': return { standard: '$300', corner: '$600', foodTruck: '$550' };
      case 'Los Angeles': return { standard: '$300', corner: '$600', foodTruck: '$550' };
      case 'Austin': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Houston': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Atlanta': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Raleigh': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Dallas': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Salt Lake City': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'Tampa': return { standard: '$300', corner: '$550', foodTruck: '$500' };
      case 'New York City': return { standard: '$300', corner: '$650', foodTruck: '$600' };
      default: return { standard: '$300', corner: '$500', foodTruck: '$450' };
    }
  };

  const pricing = getCityPricing(event.tag);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = shareUrl;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy link', err);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: `Check out ${event.title} on Valerian Events!`,
          url: shareUrl,
        });
      } catch (err) {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const scrollToApplicationForm = () => {
    const el = document.getElementById('union-station-application') || document.getElementById('union-station-application-success');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getPolicyIcon = (policyId: string) => {
    switch (policyId) {
      case 'setup': return Truck;
      case 'lighting': return Lightbulb;
      case 'aesthetic': return Sparkles;
      case 'tax-id': return FileText;
      case 'cancellation': return AlertTriangle;
      case 'indemnification': return Shield;
      default: return CheckCircle2;
    }
  };

  const surfaceCard = isNightMarket
    ? 'bg-white/5 border border-gold/25 text-cream'
    : 'bg-white dark:bg-[#131F1B] border border-gold/20 text-charcoal dark:text-cream';

  const nestedCard = isNightMarket
    ? 'bg-white/5 border border-gold/20'
    : 'bg-cream/40 dark:bg-[#0D1713] border border-gold/20';

  const headingColor = isNightMarket
    ? 'text-gold'
    : 'text-forest dark:text-cream';

  const bodyTextColor = isNightMarket
    ? 'text-cream/85'
    : 'text-charcoal/80 dark:text-cream/80';

  const mutedTextColor = isNightMarket
    ? 'text-cream/65'
    : 'text-charcoal/65 dark:text-cream/65';

  return (
    <div 
      className={`fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 transition-all duration-500 relative ${
        isNightMarket 
          ? 'bg-gradient-to-b from-[#091512] to-[#12221C] rounded-3xl p-6 sm:p-8 md:p-10 border border-gold/20 text-cream my-8 shadow-2xl' 
          : ''
      }`} 
      id={`event-detail-${event.id}`}
    >
      {/* Navigation Breadcrumb & Back button & Share */}
      <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
              isNightMarket
                ? 'border-gold/40 bg-gold/5 hover:bg-gold/15 text-cream hover:text-gold'
                : 'border-gold/30 bg-white dark:bg-[#131F1B] hover:bg-forest/5 dark:hover:bg-white/5 text-forest dark:text-cream font-semibold'
            }`}
            id="event-detail-back-btn"
          >
            <ArrowLeft className="h-4 w-4 text-gold" />
            <span>Back to All Events</span>
          </button>

          <button
            onClick={handleNativeShare}
            id="event-detail-share-btn"
            className={`inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer text-xs font-semibold ${
              isNightMarket
                ? 'border-gold/30 bg-gold/10 hover:bg-gold/20 text-gold'
                : 'border-gold/30 bg-white dark:bg-[#131F1B] hover:bg-gold/10 dark:hover:bg-gold/15 text-forest dark:text-gold'
            }`}
            title="Share this event page link"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" />
                <span className="text-emerald-500 font-bold">Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-gold" />
                <span className="hidden sm:inline">Share Event URL</span>
              </>
            )}
          </button>
        </div>

        <div className={`hidden sm:flex items-center space-x-2 text-xs font-mono tracking-wider ${isNightMarket ? 'text-cream/50' : 'text-charcoal/50 dark:text-cream/50'}`}>
          <span className="hover:text-forest dark:hover:text-gold transition-colors cursor-pointer" onClick={onBack}>EVENTS</span>
          <ChevronRight className="h-3.5 w-3.5 text-gold/65" />
          <span className={`font-medium uppercase truncate max-w-xs ${isNightMarket ? 'text-gold' : 'text-forest dark:text-gold'}`}>{event.title}</span>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        {/* Left column - main image and info (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Main Visual Banner */}
          <div className={`relative rounded-2xl overflow-hidden shadow-xl aspect-video max-h-[480px] transition-all duration-300 ${
            isNightMarket 
              ? 'border-2 border-gold/40 shadow-[0_0_25px_rgba(212,175,55,0.15)] bg-forest/30' 
              : 'border border-gold/20 bg-neutral-100 dark:bg-[#0D1713]'
          }`}>
            <img
              src={event.image}
              alt={event.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent"></div>

            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap gap-3 items-end justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3.5 py-1.5 text-[10px] font-bold tracking-widest uppercase rounded-full bg-gold text-forest shadow-md border border-white/20">
                    {event.category} • {event.tag}
                  </span>
                  {event.organizer && (
                    <span className="px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-forest/90 text-cream border border-gold/40 backdrop-blur-xs">
                      {event.organizer}
                    </span>
                  )}
                </div>
                <h1 className="mt-2.5 font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-white drop-shadow-md leading-none">
                  {event.title}
                </h1>
                {event.venueAddress && (
                  <p className="mt-2 text-xs sm:text-sm text-cream/90 font-medium drop-shadow-xs">
                    {event.venueAddress}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Union Station Holiday Market Rolling Deadline Banner */}
          {isUnionStationMarket && (
            <div className="p-5 rounded-2xl bg-forest text-cream border border-gold/40 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-gold block">
                  Applications Open Through November 10 • Remaining Spots Are Limited
                </span>
                <p className="text-xs sm:text-sm text-cream/90 font-light leading-relaxed">
                  Applications are reviewed on a rolling basis, with a final deadline of Tuesday, November 10, 2026. Payment is due upon acceptance.
                </p>
              </div>
              <button
                onClick={scrollToApplicationForm}
                className="shrink-0 px-5 py-3 rounded-xl bg-gold hover:bg-gold/90 text-forest font-sans text-xs font-bold tracking-wider uppercase transition-all cursor-pointer inline-flex items-center justify-center space-x-2"
              >
                <span>Apply Below</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Quick Specifications Deck (3 Key Metrics) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`p-4 rounded-2xl shadow-sm space-y-1 ${surfaceCard}`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-gold font-sans">Date</span>
              <div className="flex items-center space-x-1.5">
                <Calendar className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>{event.date}</span>
              </div>
            </div>

            <div className={`p-4 rounded-2xl shadow-sm space-y-1 ${surfaceCard}`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-gold font-sans">Event Hours</span>
              <div className="flex items-center space-x-1.5">
                <Clock className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>{event.hours || '11 AM – 8 PM'}</span>
              </div>
            </div>

            <div className={`p-4 rounded-2xl shadow-sm space-y-1 ${surfaceCard}`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-gold font-sans">Venue Location</span>
              <div className="flex items-center space-x-1.5">
                <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>{event.venueAddress || event.location}</span>
              </div>
            </div>
          </div>

          {/* About description */}
          <div className={`p-6 sm:p-8 rounded-2xl shadow-sm space-y-4 ${surfaceCard}`}>
            <h2 className={`font-serif text-xl font-bold border-b pb-3 ${isNightMarket ? 'text-gold border-gold/20' : 'text-forest dark:text-cream border-gold/15'}`}>
              {isUnionStationMarket ? 'Union Station Holiday Market — Vendor Overview' : 'Festival Curation Profile & Concept'}
            </h2>
            <p className={`text-sm leading-relaxed font-light whitespace-pre-line ${bodyTextColor}`}>
              {event.description}
            </p>
          </div>

          {/* 3-Photo Landmark & Market Gallery (when available) */}
          {event.galleryImages && event.galleryImages.length > 0 && (
            <div className={`p-6 sm:p-8 rounded-2xl shadow-sm space-y-4 ${surfaceCard}`}>
              <div className="border-b border-gold/15 pb-3">
                <span className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider block">
                  Historic Landmark & Showcase Atmosphere
                </span>
                <h3 className={`font-serif text-xl font-bold ${headingColor}`}>
                  Inside Worcester Union Station
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {event.galleryImages.map((imgSrc, idx) => {
                  const captions = [
                    'Stained-Glass Grand Hall',
                    'Historic Beaux-Arts Twin Towers',
                    '125 Makers & Holiday Booths'
                  ];
                  return (
                    <div key={idx} className="group rounded-xl overflow-hidden border border-gold/20 bg-neutral-100 dark:bg-[#0D1713]">
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={imgSrc}
                          alt={captions[idx] || `${event.title} photo ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="px-3 py-2 text-[11px] font-medium text-forest dark:text-cream/85 bg-cream/40 dark:bg-[#0D1713]">
                        {captions[idx] || event.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Applications & Key Dates (for Union Station / events with structured keyDates) */}
          {event.keyDates && event.keyDates.length > 0 && (
            <div className={`p-6 sm:p-8 rounded-2xl shadow-sm space-y-5 ${surfaceCard}`}>
              <div className="border-b border-gold/15 pb-3">
                <span className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider block">
                  2026 Schedule & Milestones
                </span>
                <h3 className={`font-serif text-xl font-bold ${headingColor}`}>
                  Applications & Key Dates
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                {event.keyDates.map((item, idx) => (
                  <div key={idx} className={`p-4 rounded-xl ${nestedCard} flex flex-col justify-between space-y-1`}>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gold">
                      {item.label}
                    </span>
                    <span className={`text-sm font-semibold ${headingColor}`}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Booth Fee Structure Breakdown */}
          {event.boothOptions && event.boothOptions.length > 0 ? (
            <div className={`p-6 sm:p-8 rounded-2xl space-y-5 shadow-sm ${surfaceCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider block">
                    Booth Pricing & Space Dimensions
                  </span>
                  <h3 className={`font-serif text-xl font-bold uppercase ${headingColor}`}>
                    Fees, Space & Payment
                  </h3>
                </div>
                <span className="text-xs font-mono px-3 py-1 bg-forest/5 dark:bg-gold/15 text-forest dark:text-gold font-bold rounded-full border border-gold/25">
                  Payment Due Upon Acceptance
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {event.boothOptions.map((booth) => (
                  <div key={booth.id} className={`p-5 rounded-xl ${nestedCard} space-y-2 tabular-nums`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-lg font-bold text-forest dark:text-cream">
                        {booth.name}
                      </span>
                      <span className="text-2xl font-serif font-bold text-forest dark:text-gold">
                        {booth.price}
                      </span>
                    </div>
                    <div className="text-xs font-mono font-bold text-gold">
                      Dimensions: {booth.dimensions}
                    </div>
                    <p className={`text-xs ${mutedTextColor}`}>
                      {booth.description}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-forest/5 dark:bg-gold/10 border border-gold/25 text-xs leading-relaxed text-charcoal/80 dark:text-cream/85 space-y-2">
                <p>
                  Upon acceptance you will be sent an email with your reservation and a link to our payment page. Our preferred method of payment is through the Payment Page on our website. Payment is due upon acceptance.
                </p>
                {onPayAlreadyApplied && !event.isPast && (
                  <button
                    type="button"
                    onClick={() => onPayAlreadyApplied(event)}
                    className="inline-flex items-center space-x-1.5 font-bold text-forest dark:text-gold hover:underline cursor-pointer"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Already accepted? Proceed to Vendor Payment Page →</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className={`p-8 rounded-2xl space-y-5 shadow-sm ${surfaceCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider block">Transparent Pricing</span>
                  <h3 className={`font-serif text-xl font-bold uppercase ${headingColor}`}>Booth Fee Breakdown for {event.tag}</h3>
                </div>
                <span className="text-xs font-mono px-3 py-1 bg-forest/5 dark:bg-gold/15 text-forest dark:text-gold font-bold rounded-full border border-gold/20">
                  100% Sales Kept (0% Cut)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                <div className={`p-4 rounded-xl ${nestedCard} space-y-2`}>
                  <span className={`text-[10px] font-mono font-bold uppercase block ${mutedTextColor}`}>Standard 10'×10' Booth</span>
                  <span className={`text-2xl font-serif font-bold ${headingColor}`}>{pricing.standard}</span>
                  <span className={`text-[10px] block ${mutedTextColor}`}>Includes 1 table, 2 chairs, 110V power & 2-car parking</span>
                </div>

                <div className={`p-4 rounded-xl ${nestedCard} space-y-2`}>
                  <span className={`text-[10px] font-mono font-bold uppercase block ${mutedTextColor}`}>Premium Corner Space</span>
                  <span className={`text-2xl font-serif font-bold ${headingColor}`}>{pricing.corner}</span>
                  <span className={`text-[10px] block ${mutedTextColor}`}>Double aisle exposure, 10'×20' canopy footprint</span>
                </div>

                <div className={`p-4 rounded-xl ${nestedCard} space-y-2`}>
                  <span className={`text-[10px] font-mono font-bold uppercase block ${mutedTextColor}`}>Food Truck / Mobile Rig</span>
                  <span className={`text-2xl font-serif font-bold ${headingColor}`}>{pricing.foodTruck}</span>
                  <span className={`text-[10px] block ${mutedTextColor}`}>Dedicated 30A/50A electric & greywater access</span>
                </div>
              </div>
            </div>
          )}

          {/* Event Policies & Guidelines (for Union Station) OR Standard Vendor Inclusions */}
          {event.policies && event.policies.length > 0 ? (
            <div className={`p-6 sm:p-8 rounded-2xl shadow-sm space-y-6 ${surfaceCard}`}>
              <div className="border-b border-gold/15 pb-3">
                <span className="text-[10px] font-mono text-gold font-bold uppercase tracking-wider block">
                  Vendor Operations & Compliance
                </span>
                <h3 className={`font-serif text-xl font-bold ${headingColor}`}>
                  Market Policies & Exhibitor Guidelines
                </h3>
              </div>

              <div className="space-y-4">
                {event.policies.map((policy) => {
                  const Icon = getPolicyIcon(policy.id);
                  return (
                    <div key={policy.id} className={`p-5 rounded-xl ${nestedCard} space-y-2.5`}>
                      <div className="flex items-center space-x-2.5">
                        <Icon className="h-4.5 w-4.5 text-gold shrink-0" />
                        <h4 className={`font-serif text-base font-bold ${headingColor}`}>
                          {policy.title}
                        </h4>
                      </div>
                      {policy.paragraphs.map((p, idx) => (
                        <p key={idx} className={`text-xs sm:text-sm font-light leading-relaxed ${bodyTextColor}`}>
                          {p}
                        </p>
                      ))}
                      {policy.bullets && policy.bullets.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {policy.bullets.map((b, bIdx) => (
                            <li key={bIdx} className={`flex items-start space-x-2 text-xs sm:text-sm font-light ${bodyTextColor}`}>
                              <CheckCircle2 className="h-3.5 w-3.5 text-gold shrink-0 mt-1" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {policy.linkUrl && policy.linkText && (
                        <div className="pt-1">
                          <a
                            href={policy.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-1.5 text-xs font-bold text-forest dark:text-gold hover:underline"
                          >
                            <span>{policy.linkText}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className={`p-8 border rounded-2xl shadow-sm space-y-5 ${
              isNightMarket
                ? 'bg-white/5 border-gold/25 text-cream'
                : 'bg-gradient-to-br from-white to-cream/30 dark:from-[#131F1B] dark:to-[#0E1815] border-gold/25'
            }`}>
              <div className="flex items-center space-x-3">
                <Sparkles className="h-5 w-5 text-gold" />
                <h3 className={`font-serif text-lg font-bold uppercase tracking-wider ${headingColor}`}>
                  What's Included With Every Vendor Space
                </h3>
              </div>
              
              <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 text-xs ${bodyTextColor}`}>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>Heavy-Duty Canopy & Table Setup:</strong> Commercial 10x10 canopy, 6-foot draped table, and 2 chairs.</span>
                </div>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>Electricity Hookup:</strong> 110V/15A standard electric outlet with dedicated circuit breaker protection.</span>
                </div>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>Free Parking:</strong> Guaranteed complimentary parking passes for up to 2 merchant vehicles/trailers.</span>
                </div>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>$5M General Liability Co-Insurance:</strong> Event umbrella insurance included; COI verification assistance.</span>
                </div>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>Waste & Overnight Security:</strong> On-site grease disposal, greywater dumps, and 24-hour guarded security.</span>
                </div>
                <div className="flex items-start space-x-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span><strong>Marketing Promotion:</strong> Direct inclusion in pre-event foodie newsletters (12k+ list) & social reels.</span>
                </div>
              </div>
            </div>
          )}

          {/* Embedded Dedicated Application Form for Union Station Holiday Market */}
          {isUnionStationMarket && (
            <UnionStationApplicationForm eventTitle={event.title} />
          )}
        </div>

        {/* Right column - Side panel (4 cols) */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
          {/* Capacity and application ticket container */}
          <div className={`p-6 border-2 rounded-2xl shadow-md space-y-6 ${
            isNightMarket
              ? 'bg-[#101F1A] border-gold/40 text-cream'
              : 'bg-white dark:bg-[#131F1B] border-gold/30 text-charcoal dark:text-cream'
          }`}>
            <div className="space-y-1">
              <span className={`block text-[10px] font-bold tracking-wider uppercase font-sans ${mutedTextColor}`}>Space Availability</span>
              <div>
                {event.isPast ? (
                  <span className="inline-flex items-center px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-neutral-200 dark:bg-white/10 text-neutral-700 dark:text-cream/70 border border-neutral-300 dark:border-white/15">
                    Concluded
                  </span>
                ) : isSoldOut ? (
                  <span className="inline-flex items-center px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800">
                    Fully Booked
                  </span>
                ) : isAlmostFull ? (
                  <span className="inline-flex items-center px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 animate-pulse font-bold">
                    Only {event.spotsLeft} Spots Left
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 font-bold">
                    {event.spotsLeft} Openings Available
                  </span>
                )}
              </div>
            </div>

            {/* Booking progress */}
            <div className="space-y-2 tabular-nums">
              <div className="flex justify-between text-xs font-semibold">
                <span className={mutedTextColor}>Booth Allocation</span>
                <span className={`font-bold ${headingColor}`}>{spotsSecured} / {event.totalSpots} Secured ({percentFull}%)</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-neutral-100 dark:bg-white/10 border border-gold/15">
                <div
                  className="h-full transition-all duration-700 rounded-full bg-forest dark:bg-gold"
                  style={{ width: `${percentFull}%` }}
                ></div>
              </div>
            </div>

            {/* Setup & Logistics Times */}
            <div className={`p-4 rounded-xl ${nestedCard} text-xs space-y-2 tabular-nums`}>
              <span className="font-bold text-forest dark:text-gold uppercase tracking-wider text-[10px] block">Event Timetable</span>
              {isUnionStationMarket ? (
                <>
                  <div className="flex justify-between gap-2">
                    <span className={mutedTextColor}>Vendors Ready By:</span>
                    <span className={`font-semibold ${headingColor}`}>9:30 AM</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className={mutedTextColor}>Doors Open:</span>
                    <span className={`font-semibold ${headingColor}`}>10:00 AM</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className={mutedTextColor}>Market Closes:</span>
                    <span className={`font-semibold ${headingColor}`}>5:00 PM</span>
                  </div>
                  <div className="flex justify-between gap-2 pt-1 border-t border-gold/15">
                    <span className={mutedTextColor}>Final Deadline:</span>
                    <span className="font-semibold text-gold">Nov 10, 2026</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className={mutedTextColor}>Vendor Setup:</span>
                    <span className={`font-semibold ${headingColor}`}>7:00 AM – 10:30 AM</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedTextColor}>Doors Open:</span>
                    <span className={`font-semibold ${headingColor}`}>11:00 AM</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedTextColor}>Festival Closes:</span>
                    <span className={`font-semibold ${headingColor}`}>8:00 PM</span>
                  </div>
                </>
              )}
            </div>

            {/* Guarantee or Policy Box */}
            {isUnionStationMarket ? (
              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-gold/30 text-xs space-y-1.5">
                <div className="flex items-center space-x-2 text-forest dark:text-gold font-bold text-[11px] uppercase">
                  <AlertTriangle className="h-4 w-4 text-gold shrink-0" />
                  <span>Acceptance & Cancellation</span>
                </div>
                <p className="text-[11px] text-charcoal/75 dark:text-cream/75 font-light leading-relaxed">
                  Payment is due upon acceptance. Credits and refunds are not offered for the Union Station Holiday Market, and spaces may not be sold or traded.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-forest/5 dark:bg-white/5 border border-gold/20 text-xs space-y-1.5">
                <div className="flex items-center space-x-2 text-forest dark:text-gold font-bold text-[11px] uppercase">
                  <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
                  <span>100% Refund Guarantee</span>
                </div>
                <p className={`text-[11px] font-light leading-relaxed ${mutedTextColor}`}>
                  Full 100% refund issued immediately if your space application is not approved or confirmed within 14 days.
                </p>
              </div>
            )}

            {/* Primary Action Button */}
            <button
              onClick={() => isUnionStationMarket ? scrollToApplicationForm() : onApply(event.title)}
              id={`event-detail-action-btn-${event.id}`}
              disabled={isSoldOut || event.isPast}
              className={`w-full py-4 px-4 rounded-xl font-sans text-xs font-bold tracking-widest uppercase shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                event.isPast || isSoldOut
                  ? 'bg-neutral-100 dark:bg-white/10 border border-neutral-200 dark:border-white/15 text-neutral-400 cursor-not-allowed'
                  : 'bg-forest dark:bg-gold text-cream dark:text-forest hover:bg-forest/95 dark:hover:bg-gold/90'
              }`}
            >
              <Ticket className={`h-4 w-4 shrink-0 ${event.isPast || isSoldOut ? 'text-neutral-400' : 'text-gold dark:text-forest'}`} />
              <span>
                {event.isPast
                  ? 'Exhibition Concluded'
                  : isSoldOut
                  ? 'Join Vendor Waitlist'
                  : isUnionStationMarket
                  ? 'Apply Below — Union Station'
                  : `Apply for ${event.title}`}
              </span>
            </button>

            {/* PAY (already applied) Button */}
            {!event.isPast && (
              <button
                onClick={() => onPayAlreadyApplied?.(event)}
                id={`event-detail-pay-applied-btn-${event.id}`}
                className="w-full py-3.5 px-4 rounded-xl font-sans text-xs font-bold tracking-wider uppercase border-2 border-forest dark:border-gold bg-amber-50 dark:bg-gold/15 hover:bg-amber-100/80 dark:hover:bg-gold/25 text-forest dark:text-gold shadow-sm hover:shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer group"
              >
                <CreditCard className="h-4 w-4 text-forest dark:text-gold shrink-0 group-hover:scale-110 transition-transform" />
                <span>PAY (already applied)</span>
              </button>
            )}

            {/* Eventbrite Ticket Button if available */}
            {event.ticketLink && !event.isPast && (
              <a
                href={event.ticketLink}
                target="_blank"
                rel="noopener noreferrer"
                id={`event-detail-eventbrite-btn-${event.id}`}
                className="w-full py-3.5 px-4 rounded-xl font-sans text-xs font-bold tracking-wider uppercase border border-gold/40 bg-gold/10 hover:bg-gold/20 text-forest dark:text-gold transition-all flex items-center justify-center space-x-2 cursor-pointer text-center"
              >
                <Ticket className="h-4 w-4 text-gold shrink-0" />
                <span>Reserve Free Tickets (Eventbrite)</span>
                <ExternalLink className="h-3.5 w-3.5 text-gold shrink-0 ml-1" />
              </a>
            )}
          </div>

          {/* Quick Support Deck */}
          <div className="p-6 bg-forest rounded-2xl border border-gold/30 text-cream space-y-3">
            <h4 className="font-serif text-sm font-bold tracking-wider text-gold uppercase">Direct Event & Vendor Inquiries</h4>
            <p className="text-xs text-cream/80 font-light leading-relaxed">
              Have questions about booth sizing, setup logistics, or permits? Our team responds within 24 business hours.
            </p>
            <div className="pt-2 border-t border-white/10 text-xs text-cream/80 space-y-1.5 font-mono">
              <div>Management: <a href="mailto:info@valerianevents.com" className="text-gold hover:underline">info@valerianevents.com</a></div>
              {event.hostContact && (
                <div>Host: <a href={`mailto:${event.hostContact}`} className="text-gold hover:underline">{event.hostContact}</a></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
