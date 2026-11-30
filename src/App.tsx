import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { PageType, Event } from './types';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import EventCard from './components/EventCard';
import EventDetailPage from './components/EventDetailPage';
import VendorsPage from './components/VendorsPage';
import TermsPage from './components/TermsPage';
import PrivacyPage from './components/PrivacyPage';
import SponsorshipPage from './components/SponsorshipPage';
import AboutPage from './components/AboutPage';
import FAQPage from './components/FAQPage';
import RefundPolicyPage from './components/RefundPolicyPage';
import VendorPaymentPage from './components/VendorPaymentPage';
import Accordion from './components/Accordion';
import ContactForm from './components/ContactForm';
// @ts-ignore
import foodTruckFestivalImg from './assets/images/food_truck_vendor_festival.jpg';
import { EVENTS_DATA, VENDOR_CATEGORIES, FAQS_DATA, FOUNDER_DATA } from './data';
import { 
  parseInitialUrlState, 
  updateBrowserUrl, 
  getEventSlug, 
  findEventInList 
} from './utils/urlRouter';
import { 
  isEventPast, 
  sortUpcomingEvents, 
  sortPastEvents, 
  groupAndSortEvents 
} from './utils/eventDateUtils';
import {
  Sparkles,
  ArrowRight,
  Mail,
  DollarSign,
  Users,
  ShieldCheck,
  Award,
  Flame,
  ArrowUpRight,
  MapPin,
  Calendar,
  X,
  FileText,
  AlertCircle,
  Search
} from 'lucide-react';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageType>(() => parseInitialUrlState(EVENTS_DATA).page);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(() => parseInitialUrlState(EVENTS_DATA).selectedEventId);
  const [selectedEventForApplication, setSelectedEventForApplication] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<string>(() => parseInitialUrlState(EVENTS_DATA).activeFilter || 'All');
  const [timeFilter, setTimeFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [searchQuery, setSearchQuery] = useState<string>(() => parseInitialUrlState(EVENTS_DATA).searchQuery || '');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem('valerian-theme');
        if (saved === 'dark' || saved === 'light') return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('valerian-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);
  
  // Custom Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info'>('success');

  const triggerToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // URL state synchronization on mount & browser back/forward buttons
  useEffect(() => {
    const handleUrlStateChange = () => {
      const parsed = parseInitialUrlState(EVENTS_DATA);
      setCurrentPage(parsed.page);
      setSelectedEventId(parsed.selectedEventId);
      if (parsed.searchQuery) {
        setSearchQuery(parsed.searchQuery);
      }
      if (parsed.activeFilter) {
        setActiveFilter(parsed.activeFilter);
      }
    };

    // Parse initial URL on load
    handleUrlStateChange();

    window.addEventListener('popstate', handleUrlStateChange);
    window.addEventListener('hashchange', handleUrlStateChange);

    return () => {
      window.removeEventListener('popstate', handleUrlStateChange);
      window.removeEventListener('hashchange', handleUrlStateChange);
    };
  }, []);

  const handleViewDetails = (eventId: string) => {
    setSelectedEventId(eventId);
    setCurrentPage('event-detail');
    updateBrowserUrl('event-detail', eventId, EVENTS_DATA);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageChange = (page: PageType) => {
    setCurrentPage(page);
    if (page !== 'contact' && page !== 'vendors') {
      setSelectedEventForApplication('');
    }
    if (page !== 'event-detail' && page !== 'payment') {
      setSelectedEventId(null);
    }
    updateBrowserUrl(page, null, EVENTS_DATA, false, page === 'events' ? searchQuery : undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePayAlreadyApplied = (event: Event) => {
    setSelectedEventId(event.id);
    setCurrentPage('payment');
    updateBrowserUrl('payment', event.id, EVENTS_DATA);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyForEvent = (eventName: string) => {
    const normalized = eventName.toLowerCase();
    if (normalized.includes('union station holiday market')) {
      const unionEvent = EVENTS_DATA.find((e) => e.applicationMode === 'neom-union-station') || EVENTS_DATA.find((e) => e.id === 'ev-86');
      if (unionEvent) {
        setSelectedEventId(unionEvent.id);
        setCurrentPage('event-detail');
        updateBrowserUrl('event-detail', unionEvent.id, EVENTS_DATA);
        setTimeout(() => {
          const el = document.getElementById('union-station-application') || document.getElementById('union-station-application-success');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
        return;
      }
    }

    setSelectedEventForApplication(eventName);
    setCurrentPage('vendors');
    updateBrowserUrl('vendors', null, EVENTS_DATA);
    triggerToast(`Applying for ${eventName}. Form pre-filled below.`, 'info');
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    updateBrowserUrl(currentPage, selectedEventId, EVENTS_DATA, true, query);
  };

  // Filtered Events with multi-criteria search and chronological sorting
  const rawFilteredEvents = EVENTS_DATA.filter((event) => {
    // 1. Time filter (dynamic evaluation based on event date & isPast)
    const isPast = isEventPast(event);
    const matchesTime = timeFilter === 'upcoming' ? !isPast : isPast;
    if (!matchesTime) return false;

    // 2. City filter
    const matchesCity = activeFilter === 'All' || event.tag === activeFilter;
    if (!matchesCity) return false;

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const slug = getEventSlug(event);
      const matchesTitle = event.title.toLowerCase().includes(q);
      const matchesLocation = event.location.toLowerCase().includes(q);
      const matchesCategory = event.category.toLowerCase().includes(q);
      const matchesDescription = event.description.toLowerCase().includes(q);
      const matchesSlug = slug.includes(q);
      const matchesId = event.id.toLowerCase().includes(q);
      const matchesTickets = event.ticketLink ? event.ticketLink.toLowerCase().includes(q) : false;

      return (
        matchesTitle || 
        matchesLocation || 
        matchesCategory || 
        matchesDescription || 
        matchesSlug || 
        matchesId || 
        matchesTickets
      );
    }

    return true;
  });

  // Sort upcoming chronologically (soonest first) and past reverse-chronologically (most recent first)
  const filteredEvents = timeFilter === 'upcoming'
    ? sortUpcomingEvents(rawFilteredEvents)
    : sortPastEvents(rawFilteredEvents);

  // Top soonest upcoming events for the homepage showcase
  const soonComingEvents = useMemo(() => {
    return sortUpcomingEvents(EVENTS_DATA.filter(e => !isEventPast(e))).slice(0, 3);
  }, []);

  // Derive dynamic list of cities that have events for the current time filter
  const cityFilterList = useMemo(() => {
    const counts: Record<string, number> = {};
    EVENTS_DATA.forEach(e => {
      const isTarget = timeFilter === 'upcoming' ? !isEventPast(e) : isEventPast(e);
      if (isTarget && e.tag) {
        counts[e.tag] = (counts[e.tag] || 0) + 1;
      }
    });
    // Sort by count descending, then alphabetically
    const sortedCities = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
    return ['All', ...sortedCities];
  }, [timeFilter]);

  // Dynamic Filter Counts
  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: EVENTS_DATA.filter(e => timeFilter === 'upcoming' ? !isEventPast(e) : isEventPast(e)).length,
    };
    EVENTS_DATA.forEach(e => {
      const isTarget = timeFilter === 'upcoming' ? !isEventPast(e) : isEventPast(e);
      if (isTarget && e.tag) {
        counts[e.tag] = (counts[e.tag] || 0) + 1;
      }
    });
    return counts;
  }, [timeFilter]);

  // Reset activeFilter if selected city has no events in the current time filter
  useEffect(() => {
    if (activeFilter !== 'All' && (!filterCounts[activeFilter] || filterCounts[activeFilter] === 0)) {
      setActiveFilter('All');
    }
  }, [timeFilter, filterCounts, activeFilter]);

  return (
    <div className="min-h-screen bg-cream dark:bg-[#0B1411] text-charcoal dark:text-[#F4EFE6] flex flex-col font-sans selection:bg-gold selection:text-forest transition-colors duration-300">
      
      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-bounce" id="toast-notification">
          <div className={`p-4 rounded-xl border flex items-center space-x-3.5 shadow-2xl backdrop-blur-md ${
            toastType === 'success'
              ? 'bg-white/95 dark:bg-[#131F1B]/95 border-forest/30 dark:border-gold/35 text-forest dark:text-cream shadow-md'
              : 'bg-white/95 dark:bg-[#131F1B]/95 border-gold/30 text-gold shadow-md'
          }`}>
            {toastType === 'success' ? (
              <ShieldCheck className="h-5 w-5 shrink-0 text-forest dark:text-gold" />
            ) : (
              <Sparkles className="h-5 w-5 shrink-0 text-gold" />
            )}
            <p className="text-xs md:text-sm font-medium text-charcoal dark:text-cream">{toastMessage}</p>
            <button
              onClick={() => setToastMessage(null)}
              className="text-charcoal/40 dark:text-cream/40 hover:text-charcoal dark:hover:text-cream transition-colors ml-auto cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <Navbar currentPage={currentPage} onPageChange={handlePageChange} theme={theme} onToggleTheme={toggleTheme} />

      {/* Main Page Routing */}
      <main className="flex-grow">
        
        {/* ==================================== */}
        {/* HOME PAGE                            */}
        {/* ==================================== */}
        {currentPage === 'home' && (
          <div className="fade-in space-y-24 pb-24">
            
            {/* Elegant Atmospheric Hero section */}
            <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden py-16 px-4" id="home-hero">
              {/* Background cover with deep ambient overlay */}
              <div className="absolute inset-0 z-0">
                <img
                  src="https://i.pinimg.com/1200x/8d/a5/1b/8da51baa564a3dac87c03aca5d1af9f7.jpg"
                  alt="Atmospheric night market"
                  className="w-full h-full object-cover opacity-85 transition-opacity duration-300"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cream/55 via-charcoal/25 to-charcoal/30 dark:from-[#0B1411] dark:via-[#0B1411]/45 dark:to-[#0B1411]/40"></div>
              </div>

              {/* Hero content */}
              <div className="relative z-10 max-w-4xl mx-auto text-center space-y-8">
                <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/85 dark:bg-[#0D1915]/85 border border-gold/40 text-forest dark:text-gold backdrop-blur-xs shadow-sm">
                  <Sparkles className="h-4 w-4 text-gold" />
                  <span className="text-[11px] md:text-xs font-bold tracking-widest uppercase font-mono">
                    Debut Season 2026 – 5 Cities | Apply by May 15, 2026
                  </span>
                </div>
                
                <h1 className="font-['Times_New_Roman'] text-[52px] md:text-[68px] font-bold italic text-left text-[#f2eaea] leading-tight tracking-tight border-double border-0 drop-shadow-md">
                  Where Flavor Meets <br />
                  <span className="italic font-light text-[#e8e5db]">Festival</span>
                </h1>

                <p className="text-cream/95 text-sm md:text-base font-light max-w-2xl text-left drop-shadow-xs leading-relaxed">
                  Curating America's top trade shows, major industry expos, creator conventions, and artisanal festivals in Las Vegas, New York, Orlando, Atlanta, Anaheim, Chicago, and across the nation. Transparent exhibitor registration, verified booth infrastructure, and comprehensive attendee guides.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-start gap-4 pt-2">
                  <button
                    onClick={() => {
                      setCurrentPage('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    id="hero-view-events-btn"
                    className="w-full sm:w-auto px-8 py-4 rounded-xl bg-forest hover:bg-forest/95 text-cream font-sans text-xs font-bold tracking-widest uppercase shadow-lg shadow-forest/10 transition-all duration-300 cursor-pointer border border-gold/30"
                  >
                    VIEW 2026 EVENTS
                  </button>
                  <button
                    onClick={() => {
                      setCurrentPage('vendors');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    id="hero-apply-btn"
                    className="w-full sm:w-auto px-8 py-4 rounded-xl border border-white/40 bg-white/20 hover:bg-white/35 text-cream font-sans text-xs font-bold tracking-widest uppercase transition-all duration-300 cursor-pointer backdrop-blur-xs"
                  >
                    APPLY AS VENDOR
                  </button>
                </div>
              </div>

              {/* Decorative side margins indicators */}
              <div className="absolute bottom-6 left-6 right-6 hidden md:flex items-center justify-between text-[10px] text-forest/80 dark:text-cream/75 font-mono tracking-widest uppercase">
                <span>[ 5 MAJOR METROS · 100% SALES KEPT ]</span>
                <span>FLAT BOOTH FEE · COI VERIFICATION INCLUDED</span>
              </div>
            </section>

            {/* Soon Coming Events Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12" id="curated-experiences">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans">Upcoming Lineup</span>
                  <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold text-forest dark:text-cream">Soon Coming Events & Expos</h2>
                  <p className="text-charcoal/65 dark:text-cream/65 text-sm font-light max-w-xl">
                    Discover upcoming trade shows, major industry conventions, and premier cultural festivals opening soon across the country.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCurrentPage('events');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center space-x-2 text-sm font-bold text-forest dark:text-gold hover:text-gold transition-colors duration-200 uppercase tracking-wider cursor-pointer"
                >
                  <span>Browse All Events</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Grid of soon coming event cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {soonComingEvents.map((evt) => (
                  <div 
                    key={evt.id}
                    onClick={() => handleViewDetails(evt.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleViewDetails(evt.id);
                      }
                    }}
                    className="group rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/20 overflow-hidden hover:border-gold hover:shadow-lg transition-all duration-300 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-gold/50 flex flex-col h-full"
                    id={`soon-card-${evt.id}`}
                  >
                    <div className="h-52 overflow-hidden relative bg-neutral-100 dark:bg-[#0D1713] shrink-0">
                      <img
                        src={evt.image}
                        alt={evt.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/60 via-charcoal/15 to-transparent"></div>
                      <div className="absolute top-3.5 left-3.5">
                        <span className="px-3 py-1 text-[10px] font-bold tracking-widest uppercase rounded-full bg-gold text-forest shadow-sm">
                          {evt.category}
                        </span>
                      </div>
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between text-white text-xs">
                        <div className="flex items-center space-x-1.5 font-bold">
                          <Calendar className="h-3.5 w-3.5 text-gold shrink-0" />
                          <span>{evt.date}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-white/90 text-[11px]">
                          <MapPin className="h-3 w-3 text-gold shrink-0" />
                          <span className="truncate max-w-[130px]">{evt.location}</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-gold tracking-widest uppercase font-sans block">
                          {evt.tag} • {evt.location}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-forest dark:text-cream group-hover:text-gold transition-colors line-clamp-2">
                          {evt.title}
                        </h3>
                        <p className="text-xs text-charcoal/70 dark:text-cream/75 font-light leading-relaxed line-clamp-3">
                          {evt.highlight || evt.description}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-gold/15 flex items-center justify-between text-xs font-bold text-forest dark:text-gold group-hover:text-gold transition-colors">
                        <span className="text-[11px] font-mono text-forest/70 dark:text-cream/70">{evt.cost}</span>
                        <div className="flex items-center space-x-1">
                          <span>Explore Event Details</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Festival Atmosphere & Marketplace Showcase */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" id="festival-atmosphere-showcase">
              <div className="rounded-3xl bg-white dark:bg-[#131F1B] border border-gold/25 overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] bg-neutral-100 dark:bg-[#0D1713] overflow-hidden">
                  <img
                    src={foodTruckFestivalImg}
                    alt="Outdoor food truck rally and artisan vendor marketplace crowd"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/35 via-transparent to-transparent"></div>
                  <div className="absolute bottom-4 left-4">
                    <span className="px-3.5 py-1.5 text-[10px] font-mono font-bold tracking-widest uppercase rounded-full bg-forest/90 text-gold border border-gold/30 backdrop-blur-xs">
                      Live Marketplace Atmosphere
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center space-y-5 bg-cream/30 dark:bg-[#16241F]">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans block">
                      Food Trucks & Vendor Festivals
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cream leading-tight">
                      High-Traffic Outdoor Rallies & Artisan Markets
                    </h2>
                    <p className="text-xs sm:text-sm text-charcoal/75 dark:text-cream/75 font-light leading-relaxed">
                      From bustling waterfront food truck lineups to curated maker pavilions, our outdoor and indoor showcases unite thousands of enthusiastic attendees with independent culinary rigs and retail merchants.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0D1713] border border-gold/20">
                      <span className="block font-serif font-bold text-forest dark:text-gold text-lg">15K–50K+</span>
                      <span className="text-[11px] text-charcoal/65 dark:text-cream/65 font-light">Weekend Foot Traffic</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0D1713] border border-gold/20">
                      <span className="block font-serif font-bold text-forest dark:text-gold text-lg">0% Cut</span>
                      <span className="text-[11px] text-charcoal/65 dark:text-cream/65 font-light">Keep All Vendor Sales</span>
                    </div>
                  </div>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      onClick={() => {
                        setCurrentPage('events');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-5 py-3 rounded-xl bg-forest dark:bg-gold hover:bg-forest/95 dark:hover:bg-gold/90 text-cream dark:text-forest font-sans text-xs font-bold tracking-widest uppercase transition-all cursor-pointer inline-flex items-center space-x-2"
                    >
                      <span>Explore Lineup</span>
                      <ArrowRight className="h-3.5 w-3.5 text-gold dark:text-forest" />
                    </button>
                    <button
                      onClick={() => {
                        setCurrentPage('vendors');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-5 py-3 rounded-xl border border-gold/40 bg-white dark:bg-[#0D1713] hover:bg-gold/10 dark:hover:bg-gold/15 text-forest dark:text-gold font-sans text-xs font-bold tracking-widest uppercase transition-all cursor-pointer"
                    >
                      Book A Space
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Homepage Vendor Recruitment CTA Banner */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fade-in" id="home-vendor-cta">
              <div className="relative overflow-hidden rounded-3xl bg-forest border border-gold/30 px-8 py-10 md:py-12 md:px-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-xl">
                {/* Visual background accents */}
                <div className="absolute inset-0 opacity-15 pointer-events-none">
                  <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-gold/20 blur-3xl"></div>
                  <div className="absolute -bottom-10 -left-10 w-64 h-64 rounded-full bg-cream/10 blur-3xl"></div>
                </div>
                
                <div className="relative z-10 space-y-4 text-left max-w-2xl">
                  <span className="px-3 py-1.5 text-[9px] font-mono font-bold tracking-widest uppercase rounded-full bg-gold/15 text-gold border border-gold/30 inline-block">
                    Exhibitor Benefits & Transparency
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-cream tracking-tight leading-tight uppercase">
                    100% Sales Kept. <br className="hidden sm:inline" />
                    <span className="text-gold">Turnkey Infrastructure</span> & Guaranteed Foot Traffic
                  </h2>
                  <p className="text-cream/85 text-xs sm:text-sm font-light leading-relaxed max-w-xl">
                    We strictly ban retail revenue splits—you keep 100% of what you earn. Every vendor booth includes commercial canopy setup, 110V/15A electric feed, 2 free parking passes, on-site waste disposal, and $5M general liability umbrella coverage.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-[11px] text-cream/80 font-mono">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-gold">✓</span>
                      <span>0% Sales Commission</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-gold">✓</span>
                      <span>Free 2-Car Parking</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-gold">✓</span>
                      <span>100% Refund Policy</span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 shrink-0 w-full lg:w-auto flex flex-col sm:flex-row lg:flex-col gap-3">
                  <button
                    onClick={() => {
                      setCurrentPage('vendors');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full px-6 py-3.5 rounded-xl bg-gold hover:bg-gold/90 text-forest font-sans text-xs font-bold tracking-widest uppercase shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center space-x-2"
                  >
                    <span>APPLY AS VENDOR</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* Bottom Call to Action */}
            <section className="max-w-5xl mx-auto px-4 sm:px-6">
              <div className="relative p-8 md:p-12 rounded-2xl bg-forest border border-gold/30 overflow-hidden shadow-xl text-center space-y-6">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <Flame className="h-32 w-32 text-gold" />
                </div>
                <h2 className="font-serif text-3xl md:text-4xl text-cream font-bold">Ready to exhibit your culinary brand?</h2>
                <p className="text-xs md:text-sm text-cream/80 max-w-xl mx-auto leading-relaxed font-light">
                  Spaces are curated and assigned on a rolling evaluation schedule. Submit your concept for the 2026 debut tour today.
                </p>
                <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-2">
                  <button
                    onClick={() => {
                      setCurrentPage('vendors');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    id="cta-apply-btn"
                    className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gold hover:bg-gold/95 text-forest font-sans text-xs font-bold tracking-widest uppercase transition-colors shadow-lg cursor-pointer"
                  >
                    APPLY AS VENDOR
                  </button>
                </div>
              </div>
            </section>

          </div>
        )}

        {/* ==================================== */}
        {/* EVENTS PAGE                          */}
        {/* ==================================== */}
        {currentPage === 'events' && (
          <div className="fade-in space-y-16 pb-24">
            
            {/* Header / Hero */}
            <section className="relative py-20 px-4 text-center border-b border-gold/15 bg-white dark:bg-[#101C18] overflow-hidden" id="events-hero">
              <div className="absolute inset-0 z-0">
                <img
                  src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80"
                  alt="Food Festival"
                  className="w-full h-full object-cover opacity-5 filter brightness-95"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="relative z-10 max-w-2xl mx-auto space-y-4">
                <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans block">
                  {timeFilter === 'upcoming' ? 'Active Lineup' : 'Exhibition History'}
                </span>
                <h1 className="font-serif text-4xl sm:text-5xl font-bold text-forest dark:text-cream">
                  {timeFilter === 'upcoming' ? 'Upcoming Events & Festivals' : 'Past Exhibition Archive'}
                </h1>
                <p className="text-charcoal/75 dark:text-cream/75 text-xs md:text-sm font-light max-w-lg mx-auto leading-relaxed">
                  {timeFilter === 'upcoming'
                    ? 'Filter by city to browse available booth spaces, event statistics, and upcoming weekend schedules. Apply immediately to guarantee spot reservation.'
                    : 'Browse our complete history of past exhibitions. Review attendee statistics and previous events held in major metropolitan hubs.'}
                </p>
              </div>
            </section>

            {/* Event List with Search & City Filter Chips */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="flex flex-col gap-6 pb-6 border-b border-gold/15">
                {/* Search Bar for Events & Direct URL Search */}
                <div className="relative max-w-xl w-full" id="event-search-container">
                  <div className="relative flex items-center">
                    <Search className="absolute left-4 h-4 w-4 text-gold shrink-0 pointer-events-none" />
                    <input
                      type="text"
                      id="event-search-input"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Search events by name, city, concept (e.g. 'Union Station', 'Worcester', 'Miami')..."
                      className="w-full pl-11 pr-10 py-3 rounded-xl border border-gold/30 bg-white dark:bg-[#131F1B] text-xs text-charcoal dark:text-cream placeholder-charcoal/40 dark:placeholder-cream/35 focus:outline-none focus:ring-2 focus:ring-gold/50 shadow-sm"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => handleSearchChange('')}
                        className="absolute right-3 p-1 rounded-full text-charcoal/40 dark:text-cream/40 hover:text-charcoal dark:hover:text-cream hover:bg-neutral-100 dark:hover:bg-white/10"
                        title="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {searchQuery && (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-charcoal/60 dark:text-cream/60 px-1 font-mono">
                      <span>Matching "{searchQuery}"</span>
                      <button
                        onClick={() => handleSearchChange('')}
                        className="text-gold font-bold hover:underline"
                      >
                        Clear search
                      </button>
                    </div>
                  )}
                </div>

                {/* Time range selector (Upcoming vs Past) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="inline-flex p-1 bg-cream/70 dark:bg-[#131F1B] rounded-xl border border-gold/20 shadow-sm" id="time-filters">
                    <button
                      onClick={() => { setTimeFilter('upcoming'); setActiveFilter('All'); }}
                      id="time-filter-upcoming"
                      className={`px-4.5 py-2 rounded-lg font-sans text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        timeFilter === 'upcoming'
                          ? 'bg-forest dark:bg-gold text-cream dark:text-forest shadow-sm'
                          : 'text-charcoal/60 dark:text-cream/65 hover:text-charcoal dark:hover:text-cream'
                      }`}
                    >
                      Upcoming Lineup ({EVENTS_DATA.filter(e => !isEventPast(e)).length})
                    </button>
                    <button
                      onClick={() => { setTimeFilter('past'); setActiveFilter('All'); }}
                      id="time-filter-past"
                      className={`px-4.5 py-2 rounded-lg font-sans text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        timeFilter === 'past'
                          ? 'bg-forest dark:bg-gold text-cream dark:text-forest shadow-sm'
                          : 'text-charcoal/60 dark:text-cream/65 hover:text-charcoal dark:hover:text-cream'
                      }`}
                    >
                      Past Showcase ({EVENTS_DATA.filter(e => isEventPast(e)).length})
                    </button>
                  </div>

                  <div className="text-xs text-charcoal/40 dark:text-cream/45 font-mono tracking-wider">
                    SHOWING {filteredEvents.length} OF {EVENTS_DATA.filter(e => timeFilter === 'upcoming' ? !isEventPast(e) : isEventPast(e)).length} {timeFilter === 'upcoming' ? 'ACTIVE' : 'PAST'} EXHIBITIONS
                  </div>
                </div>

                {/* City Filters */}
                <div className="flex flex-wrap gap-2" id="city-filters">
                  {cityFilterList.map((city) => {
                    const isActive = activeFilter === city;
                    const count = filterCounts[city] ?? 0;
                    if (city !== 'All' && count === 0) return null;
                    return (
                      <button
                        key={city}
                        onClick={() => setActiveFilter(city)}
                        id={`filter-chip-${city.replace(/\s+/g, '-').toLowerCase()}`}
                        className={`px-4.5 py-2 rounded-full font-sans text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                          isActive
                            ? 'bg-forest dark:bg-gold text-cream dark:text-forest shadow-sm'
                            : 'bg-white dark:bg-[#131F1B] border border-gold/30 text-charcoal/80 dark:text-cream/80 hover:text-forest dark:hover:text-gold hover:border-gold'
                        }`}
                      >
                        {city} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Event Cards Grid */}
              {filteredEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" id="events-grid">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onApply={handleApplyForEvent}
                      onViewDetails={handleViewDetails}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-16 text-center border border-dashed border-gold/30 rounded-2xl space-y-4 bg-white/50 dark:bg-[#131F1B]/60">
                  <p className="text-charcoal/50 dark:text-cream/60 text-sm">No scheduled events match the selected criteria.</p>
                  <button
                    onClick={() => setActiveFilter('All')}
                    className="px-4 py-2 bg-forest dark:bg-gold text-cream dark:text-forest rounded-xl hover:bg-forest/90 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Reset Filter
                  </button>
                </div>
              )}
            </section>

            {/* Partnership Enquiries Section */}
            <section className="max-w-5xl mx-auto px-4 sm:px-6">
              <div className="p-8 md:p-12 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/25 flex flex-col md:flex-row items-center justify-between gap-8 shadow-sm">
                <div className="space-y-2 max-w-lg">
                  <h3 className="font-serif text-xl font-bold text-forest dark:text-cream">Don't miss your chance to exhibit at our next premium event</h3>
                  <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                    Partner with Valerian Events and gain direct access to over 12,000+ local culinary enthusiasts per weekend.
                  </p>
                </div>
                <div className="shrink-0 w-full md:w-auto">
                  <button
                    onClick={() => {
                      setCurrentPage('contact');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full md:w-auto px-8 py-3.5 rounded-xl bg-forest dark:bg-gold hover:bg-forest/95 dark:hover:bg-gold/90 text-cream dark:text-forest font-sans text-xs font-bold tracking-widest uppercase transition-all cursor-pointer"
                  >
                    BECOME A VENDOR
                  </button>
                </div>
              </div>
            </section>

          </div>
        )}

        {/* ==================================== */}
        {/* VENDOR INFORMATION PAGE              */}
        {/* ==================================== */}
        {currentPage === 'vendor-info' && (
          <div className="fade-in space-y-24 pb-24">
            
            {/* Header / Hero */}
            <section className="relative py-20 px-4 text-center bg-white dark:bg-[#101C18] border-b border-gold/15" id="vendor-info-hero">
              <div className="absolute inset-0 z-0">
                <img
                  src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80"
                  alt="Maker working"
                  className="w-full h-full object-cover opacity-5 filter brightness-95"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="relative z-10 max-w-2xl mx-auto space-y-4">
                <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans block">Exhibitor Hub</span>
                <h1 className="font-serif text-4xl sm:text-5xl font-bold text-forest dark:text-cream">Vendor Information</h1>
                <p className="text-charcoal/75 dark:text-cream/75 text-xs md:text-sm font-light max-w-lg mx-auto leading-relaxed">
                  Everything you need to know about exhibit inclusions, spatial layouts, eligibility, and booking timelines to maximize your sales success.
                </p>
              </div>
            </section>

            {/* Inclusions & Application In-depth Cards */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8" id="inclusions-section">
              
              {/* Left Column: What's Included */}
              <div className="p-8 md:p-10 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/20 space-y-6 shadow-sm">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-widest font-sans">The Booth Package</span>
                  <h3 className="font-serif text-xl font-bold text-forest dark:text-cream">What's Included With Every Spot</h3>
                  <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                    Unlike typical local markets, we provide high-capacity utility infrastructures to support professional culinary setups safely.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Item 1 */}
                  <div className="p-4 rounded-xl bg-cream/40 dark:bg-[#0D1713] border border-gold/15 space-y-2">
                    <span className="block font-serif font-bold text-sm text-forest dark:text-gold">20A Dedicated Power</span>
                    <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                      Heavy-duty, low-fluctuation direct current access for high-temp grills, coolers, or display canopies.
                    </p>
                  </div>
                  {/* Item 2 */}
                  <div className="p-4 rounded-xl bg-cream/40 dark:bg-[#0D1713] border border-gold/15 space-y-2">
                    <span className="block font-serif font-bold text-sm text-forest dark:text-gold">Social Media Spotlight</span>
                    <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                      Custom graphic profile and tag promotions reaching our combined 40k+ verified foodie fans.
                    </p>
                  </div>
                  {/* Item 3 */}
                  <div className="p-4 rounded-xl bg-cream/40 dark:bg-[#0D1713] border border-gold/15 space-y-2">
                    <span className="block font-serif font-bold text-sm text-forest dark:text-gold">Professional Lighting</span>
                    <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                      Overhead festoon and bistro wire string arrays integrated into our master metal support truss designs.
                    </p>
                  </div>
                  {/* Item 4 */}
                  <div className="p-4 rounded-xl bg-cream/40 dark:bg-[#0D1713] border border-gold/15 space-y-2">
                    <span className="block font-serif font-bold text-sm text-forest dark:text-gold">Security & Waste Mgmt</span>
                    <p className="text-xs text-charcoal/70 dark:text-cream/70 font-light leading-relaxed">
                      Overnight patrols, dedicated food-waste compactors, greywater ports, and grease bins.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: How to Apply & Download Kit */}
              <div className="p-8 md:p-10 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/20 flex flex-col justify-between space-y-8 shadow-sm">
                <div className="space-y-4">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-widest font-sans">Evaluations Desk</span>
                  <h3 className="font-serif text-xl font-bold text-forest dark:text-cream">How We Curate & Select</h3>
                  <p className="text-sm text-charcoal/70 dark:text-cream/75 font-light leading-relaxed">
                    We select brands based on quality of presentation, menu uniqueness, fire safety standards, and historical performance. We try to avoid vendor duplication to ensure high foot traffic conversion and great sales results for every accepted merchant.
                  </p>
                  
                  <div className="p-4 rounded-xl bg-gold/10 border border-gold/20 flex items-start space-x-3 text-xs text-charcoal/80 dark:text-cream/85">
                    <AlertCircle className="h-5 w-5 text-gold shrink-0 mt-0.5" />
                    <p className="leading-relaxed font-light">
                      Accepted applicants receive a custom blueprints floorplan and load-in timing windows inside their exhibitor packet.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-gold/10 space-y-4">
                  <p className="text-xs text-charcoal/40 dark:text-cream/50 font-light">Ready to lock in your placement, review guidelines, or speak with our planning concierge?</p>
                  <button
                    onClick={() => {
                      setCurrentPage('contact');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3.5 rounded-xl bg-forest dark:bg-gold hover:bg-forest/95 dark:hover:bg-gold/90 text-cream dark:text-forest font-sans text-xs font-bold tracking-widest uppercase transition-colors shadow-sm cursor-pointer flex items-center justify-center"
                  >
                    <span>CONTACT CONCIERGE</span>
                  </button>
                </div>
              </div>
            </section>

            {/* A 3-Step Journey to Success section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12" id="journey-roadmap">
              <div className="text-center space-y-3 max-w-2xl mx-auto">
                <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans">Simple Timeline</span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-forest dark:text-cream">A 3-Step Journey to Success</h2>
                <p className="text-charcoal/65 dark:text-cream/65 text-xs md:text-sm font-light">
                  From initial profile registration to selling under the bistro lights—our concierge is with you.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                {/* Connector line for desktop */}
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-gold/10 via-gold/30 to-gold/10 z-0 hidden md:block -translate-y-6"></div>

                {/* Step 1 */}
                <div className="relative z-10 p-6 rounded-xl bg-white dark:bg-[#131F1B] border border-gold/15 space-y-4 text-center shadow-sm">
                  <span className="block font-serif text-4xl font-black text-forest/15 dark:text-gold/25 leading-none">01</span>
                  <h3 className="font-serif font-bold text-forest dark:text-cream text-md">Initial Contact</h3>
                  <p className="text-xs text-charcoal/70 dark:text-cream/70 leading-relaxed font-light">
                    Submit your menu/brand details through our simple digital concierge contact form below or via email.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="relative z-10 p-6 rounded-xl bg-white dark:bg-[#131F1B] border border-gold/30 space-y-4 text-center shadow-md">
                  <span className="block font-serif text-4xl font-black text-gold/30 leading-none">02</span>
                  <h3 className="font-serif font-bold text-forest dark:text-cream text-md">Receive Options</h3>
                  <p className="text-xs text-charcoal/70 dark:text-cream/70 leading-relaxed font-light">
                    Our team reviews menu synergy and suggests custom event dates, pricing schemes, and layouts.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="relative z-10 p-6 rounded-xl bg-white dark:bg-[#131F1B] border border-gold/15 space-y-4 text-center shadow-sm">
                  <span className="block font-serif text-4xl font-black text-forest/15 dark:text-gold/25 leading-none">03</span>
                  <h3 className="font-serif font-bold text-forest dark:text-cream text-md">Confirm & Secure</h3>
                  <p className="text-xs text-charcoal/70 dark:text-cream/70 leading-relaxed font-light">
                    Settle your flat-rate booth dues, submit COI permits, and access your custom assigned load-in gates.
                  </p>
                </div>
              </div>
            </section>

            {/* Diverse Heritage categories showcase */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12" id="heritage-pillars">
              <div className="space-y-2">
                <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans">Accepted Categories</span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-forest dark:text-cream">Our Diverse Heritage</h2>
                <p className="text-charcoal/65 dark:text-cream/65 text-sm font-light max-w-xl">
                  We welcome passion-driven entrepreneurs across key core categories to maintain balanced festival dynamics.
                </p>
              </div>

              {/* Showcase Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                {VENDOR_CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    id={`category-card-${cat.id}`}
                    className="group relative h-72 rounded-xl overflow-hidden border border-gold/20 hover:border-gold hover:shadow-md transition-all duration-300 flex flex-col justify-end p-5"
                  >
                    <div className="absolute inset-0 z-0 bg-charcoal">
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover opacity-50 transition-transform duration-500 group-hover:scale-103"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-transparent"></div>
                    </div>
                    
                    <div className="relative z-10 space-y-2 text-left">
                      <h3 className="font-serif font-bold text-sm text-cream group-hover:text-gold transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-[10px] text-cream/70 leading-relaxed font-light line-clamp-3">
                        {cat.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Frequently Asked Questions (Accordion) */}
            <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12" id="faq-section">
              <div className="text-center space-y-3">
                <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans">Merchant Q&A</span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-forest dark:text-cream">Frequently Asked Questions</h2>
                <p className="text-charcoal/65 dark:text-cream/65 text-xs md:text-sm font-light">
                  Got technical inquiries? Let our common exhibitor guidelines clarify insurance, schedules, and power codes.
                </p>
              </div>

              {/* FAQ Accordion component */}
              <Accordion items={FAQS_DATA} />
            </section>

            {/* Bottom Inquiries CTA */}
            <section className="max-w-4xl mx-auto px-4 sm:px-6">
              <div className="p-8 md:p-10 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/20 space-y-6 text-center shadow-sm">
                <span className="text-[10px] font-bold text-gold uppercase tracking-widest font-sans">Rolling Curation</span>
                <h3 className="font-serif text-2xl md:text-3xl font-bold text-forest dark:text-cream">Spaces are limited and go fast. Apply today.</h3>
                <p className="text-xs text-charcoal/70 dark:text-cream/70 max-w-md mx-auto leading-relaxed font-light">
                  Avoid placement duplication. Secure your city-specific weekend reservation by speaking directly with our lead office.
                </p>
                <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-2">
                  <a
                    href="mailto:alex@valerianevents.com"
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-gold text-forest dark:text-gold hover:bg-neutral-50 dark:hover:bg-white/5 text-xs font-bold tracking-widest uppercase transition-colors flex items-center justify-center space-x-2"
                  >
                    <Mail className="h-4 w-4 text-gold" />
                    <span>EMAIL INQUIRY</span>
                  </a>
                </div>
              </div>
            </section>

          </div>
        )}

        {/* ==================================== */}
        {/* VENDORS RECRUITMENT PAGE             */}
        {/* ==================================== */}
        {currentPage === 'vendors' && (
          <VendorsPage 
            onBack={() => {
              setCurrentPage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPageChange={(page) => {
              setCurrentPage(page as any);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            prefilledEventName={selectedEventForApplication}
          />
        )}

        {/* ==================================== */}
        {/* CONTACT PAGE                         */}
        {/* ==================================== */}
        {currentPage === 'contact' && (
          <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
            
            {/* Header */}
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <span className="text-xs font-bold text-gold uppercase tracking-widest font-sans block">Direct Concierge</span>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold text-forest dark:text-cream">Get In Touch</h1>
              <p className="text-charcoal/65 dark:text-cream/65 text-xs md:text-sm font-light leading-relaxed">
                Whether you have food safety queries, wish to co-exhibit, or require bespoke corporate options, we are ready to assist.
              </p>
            </div>

            {/* Split layout: left info card, right contact form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start" id="contact-split-layout">
              
              {/* Left Column: Organizer Card */}
              <div className="lg:col-span-5 space-y-8">
                
                {/* Main Organizer Profile card */}
                <div className="p-8 rounded-2xl bg-white dark:bg-[#131F1B] border border-gold/20 space-y-6 relative overflow-hidden shadow-sm">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Award className="h-32 w-32 text-gold" />
                  </div>

                  <div className="flex items-center space-x-5">
                    <img
                      src={FOUNDER_DATA.avatar}
                      alt={FOUNDER_DATA.name}
                      className="h-16 w-16 rounded-xl object-cover border border-gold/20"
                      referrerPolicy="no-referrer"
                    />
                    <div className="text-left">
                      <h3 className="font-serif font-bold text-forest dark:text-cream text-lg leading-snug">{FOUNDER_DATA.name}</h3>
                      <p className="text-xs text-gold font-bold font-sans uppercase tracking-wider">{FOUNDER_DATA.title}</p>
                    </div>
                  </div>

                  <p className="text-xs md:text-sm text-charcoal/70 dark:text-cream/75 font-light leading-relaxed text-left">
                    {FOUNDER_DATA.bio}
                  </p>

                  <div className="pt-4 border-t border-gold/10 space-y-3.5 text-xs text-charcoal/80 dark:text-cream/85 text-left">
                    <div className="flex items-center space-x-3">
                      <Mail className="h-4.5 w-4.5 text-gold shrink-0" />
                      <a href={`mailto:${FOUNDER_DATA.email}`} className="hover:text-gold transition-colors font-medium">
                        {FOUNDER_DATA.email}
                      </a>
                    </div>
                  </div>

                  {/* Commitment */}
                  <p className="text-[10px] text-charcoal/40 dark:text-cream/45 italic font-light text-left">
                    * {FOUNDER_DATA.commitment}
                  </p>
                </div>

                {/* Secondary Help notice */}
                <div className="p-6 rounded-2xl bg-gold/10 border border-gold/25 space-y-3 text-left">
                  <h4 className="font-serif font-bold text-sm text-forest dark:text-gold uppercase tracking-wider">Prefer to reach us directly?</h4>
                  <p className="text-xs text-charcoal/70 dark:text-cream/75 leading-relaxed font-light">
                    For corporate sponsorships, food truck associations, or media passes, connect directly via email at <a href="mailto:alex@valerianevents.com" className="text-forest dark:text-gold hover:text-gold font-bold underline">alex@valerianevents.com</a>.
                  </p>
                </div>

              </div>

              {/* Right Column: Contact form */}
              <div className="lg:col-span-7">
                <ContactForm
                  prefilledEventName={selectedEventForApplication}
                  onSuccess={() => {
                    triggerToast("Your application has been securely transmitted!", "success");
                  }}
                />
              </div>

            </div>

          </div>
        )}

        {/* ==================================== */}
        {/* EVENT DETAIL PAGE                     */}
        {/* ==================================== */}
        {currentPage === 'event-detail' && (() => {
          const matchedEvent = EVENTS_DATA.find(e => e.id === selectedEventId);
          if (!matchedEvent) return null;
          return (
            <EventDetailPage
              event={matchedEvent}
              onApply={handleApplyForEvent}
              onBack={() => handlePageChange('events')}
              onPayAlreadyApplied={handlePayAlreadyApplied}
            />
          );
        })()}

        {/* ==================================== */}
        {/* VENDOR CARD PAYMENT PAGE             */}
        {/* ==================================== */}
        {currentPage === 'payment' && (() => {
          const matchedEvent = EVENTS_DATA.find(e => e.id === selectedEventId) || EVENTS_DATA[0];
          return (
            <VendorPaymentPage
              event={matchedEvent}
              onBack={() => {
                if (selectedEventId) {
                  setSelectedEventId(selectedEventId);
                  setCurrentPage('event-detail');
                  updateBrowserUrl('event-detail', selectedEventId, EVENTS_DATA);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  handlePageChange('events');
                }
              }}
              onSuccessReturn={() => handlePageChange('events')}
            />
          );
        })()}

        {/* ==================================== */}
        {/* FAQ PAGE                             */}
        {/* ==================================== */}
        {currentPage === 'faq' && (
          <FAQPage
            onBack={() => handlePageChange('home')}
            onApply={() => {
              setSelectedEventForApplication('General Vendor Inquiry');
              handlePageChange('contact');
            }}
          />
        )}

        {/* ==================================== */}
        {/* REFUND & CANCELLATION POLICY PAGE    */}
        {/* ==================================== */}
        {currentPage === 'refund-policy' && (
          <RefundPolicyPage
            onBack={() => handlePageChange('home')}
            onContact={() => handlePageChange('contact')}
          />
        )}

        {/* ==================================== */}
        {/* TERMS OF SERVICE PAGE                */}
        {/* ==================================== */}
        {currentPage === 'terms-of-service' && (
          <TermsPage
            onBack={() => handlePageChange('home')}
          />
        )}

        {/* ==================================== */}
        {/* PRIVACY POLICY PAGE                  */}
        {/* ==================================== */}
        {currentPage === 'privacy-policy' && (
          <PrivacyPage
            onBack={() => handlePageChange('home')}
          />
        )}

        {/* ==================================== */}
        {/* ABOUT US PAGE                        */}
        {/* ==================================== */}
        {currentPage === 'about' && (
          <AboutPage
            onBack={() => handlePageChange('home')}
            onContact={() => handlePageChange('contact')}
            onNavigateToSponsorship={() => handlePageChange('sponsorship-deck')}
          />
        )}

        {/* ==================================== */}
        {/* SPONSORSHIP DECK PAGE                */}
        {/* ==================================== */}
        {currentPage === 'sponsorship-deck' && (
          <SponsorshipPage
            onBack={() => handlePageChange('home')}
            onApplyForSponsorship={(tierName) => {
              setSelectedEventForApplication(`Sponsorship: ${tierName}`);
              handlePageChange('contact');
            }}
          />
        )}

      </main>

      {/* Footer */}
      <Footer onPageChange={handlePageChange} />

    </div>
  );
}
