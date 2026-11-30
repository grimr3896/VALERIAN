import { Event, PageType } from '../types';

/**
 * Generates a clean URL slug from a title string
 */
export function generateEventSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Returns the effective slug for an event
 */
export function getEventSlug(event: Event): string {
  if (event.slug && event.slug.trim()) {
    return event.slug.trim();
  }
  return generateEventSlug(event.title);
}

/**
 * Finds an event from a list by slug, ID, ticket URL ID, or fuzzy name
 */
export function findEventInList(query: string, events: Event[]): Event | undefined {
  if (!query || !query.trim()) return undefined;

  const normalized = query.trim().toLowerCase();
  const slugified = generateEventSlug(query);
  const cleanId = normalized.replace(/[^a-z0-9_-]/g, '');

  // 1. Direct ID match (e.g. "ev-33", "ev-07", "ev-32")
  const idMatch = events.find(e => e.id.toLowerCase() === normalized || e.id.toLowerCase() === cleanId);
  if (idMatch) return idMatch;

  // 2. Direct slug match
  const slugMatch = events.find(e => {
    const eSlug = getEventSlug(e);
    return eSlug === normalized || eSlug === slugified;
  });
  if (slugMatch) return slugMatch;

  // 3. Ticket link / Eventbrite ticket ID match (e.g. "1997926883090", "1992705609119")
  const ticketMatch = events.find(e => {
    if (!e.ticketLink) return false;
    return e.ticketLink.toLowerCase().includes(normalized);
  });
  if (ticketMatch) return ticketMatch;

  // 4. Starts with / contains slug segment match
  const subSlugMatch = events.find(e => {
    const eSlug = getEventSlug(e);
    return (
      eSlug.startsWith(slugified) ||
      slugified.startsWith(eSlug) ||
      eSlug.includes(slugified) ||
      slugified.includes(eSlug)
    );
  });
  if (subSlugMatch) return subSlugMatch;

  // 5. Title substring or exact match
  const titleMatch = events.find(e => {
    const eTitle = e.title.toLowerCase();
    return eTitle.includes(normalized) || normalized.includes(eTitle);
  });
  if (titleMatch) return titleMatch;

  return undefined;
}

/**
 * Parses initial URL parameters (search query, hash, pathname) to determine initial page and event
 */
export function parseInitialUrlState(events: Event[]): {
  page: PageType;
  selectedEventId: string | null;
  searchQuery: string;
  activeFilter?: string;
} {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hash = window.location.hash ? window.location.hash.replace(/^#\/?|\/+$/g, '') : '';
    const path = window.location.pathname ? window.location.pathname.replace(/^\/+|\/+$/g, '') : '';

    // Check for page param: ?page=events, ?page=payment, ?page=vendors, etc.
    const pageParam = searchParams.get('page') as PageType | null;
    const validPages: PageType[] = [
      'home', 'events', 'vendor-info', 'vendors', 'contact', 
      'event-detail', 'terms-of-service', 
      'privacy-policy', 'sponsorship-deck', 'about', 'faq', 'refund-policy',
      'payment'
    ];

    // Check for event query parameters: ?event=... or ?id=... or ?slug=... or ?event_id=...
    const eventQuery = 
      searchParams.get('event') || 
      searchParams.get('id') || 
      searchParams.get('slug') || 
      searchParams.get('event_id') || 
      searchParams.get('e');

    // Prioritize explicit payment routes BEFORE generic event-detail matching
    if (pageParam === 'payment' || hash === 'pay' || hash === 'payment' || path === 'pay' || path === 'payment') {
      const matched = eventQuery ? findEventInList(eventQuery, events) : null;
      return {
        page: 'payment',
        selectedEventId: matched ? matched.id : (events.length > 0 ? events[0].id : null),
        searchQuery: ''
      };
    }

    // Check hash-based payment route e.g. #/payment/union-station-holiday-market or #/event/ev-86/payment
    if (hash.startsWith('payment/') || hash.startsWith('pay/') || /^events?\/[^/]+\/pay(ment)?$/i.test(hash)) {
      const hashPaymentQuery = hash.startsWith('payment/') || hash.startsWith('pay/')
        ? hash.replace(/^pay(ment)?\//, '')
        : hash.replace(/^events?\//, '').replace(/\/pay(ment)?$/i, '');
      const matched = findEventInList(hashPaymentQuery, events) || (eventQuery ? findEventInList(eventQuery, events) : null);
      return {
        page: 'payment',
        selectedEventId: matched ? matched.id : (events.length > 0 ? events[0].id : null),
        searchQuery: ''
      };
    }

    // Check path-based payment route e.g. /payment/union-station-holiday-market or /event/ev-86/payment
    if (path.startsWith('payment/') || path.startsWith('pay/') || /^events?\/[^/]+\/pay(ment)?$/i.test(path)) {
      const pathPaymentQuery = path.startsWith('payment/') || path.startsWith('pay/')
        ? path.replace(/^pay(ment)?\//, '')
        : path.replace(/^events?\//, '').replace(/\/pay(ment)?$/i, '');
      const matched = findEventInList(pathPaymentQuery, events) || (eventQuery ? findEventInList(eventQuery, events) : null);
      return {
        page: 'payment',
        selectedEventId: matched ? matched.id : (events.length > 0 ? events[0].id : null),
        searchQuery: ''
      };
    }

    if (eventQuery) {
      const matched = findEventInList(eventQuery, events);
      if (matched) {
        return {
          page: 'event-detail',
          selectedEventId: matched.id,
          searchQuery: ''
        };
      }
    }

    // Check for hash-based event route e.g. #/event/taste-shop-usa or #event/ev-07
    if (hash.startsWith('event/') || hash.startsWith('events/')) {
      const hashEventQuery = hash.replace(/^events?\//, '');
      const matched = findEventInList(hashEventQuery, events);
      if (matched) {
        return {
          page: 'event-detail',
          selectedEventId: matched.id,
          searchQuery: ''
        };
      }
    }

    // Check for path-based event route e.g. /event/taste-shop-usa
    if (path.startsWith('event/') || path.startsWith('events/')) {
      const pathEventQuery = path.replace(/^events?\//, '');
      const matched = findEventInList(pathEventQuery, events);
      if (matched) {
        return {
          page: 'event-detail',
          selectedEventId: matched.id,
          searchQuery: ''
        };
      }
    }

    // Check for general search query: ?search=... or ?q=...
    const generalSearch = searchParams.get('search') || searchParams.get('q') || searchParams.get('query');
    if (generalSearch) {
      // Check if it's an exact match for an event
      const matched = findEventInList(generalSearch, events);
      if (matched) {
        return {
          page: 'event-detail',
          selectedEventId: matched.id,
          searchQuery: generalSearch
        };
      }
      return {
        page: 'events',
        selectedEventId: null,
        searchQuery: generalSearch
      };
    }

    if (pageParam && validPages.includes(pageParam)) {
      return {
        page: pageParam,
        selectedEventId: null,
        searchQuery: ''
      };
    }

    // Check for city filter param: ?city=Las Vegas or ?tag=Las Vegas
    const cityParam = searchParams.get('city') || searchParams.get('tag');
    if (cityParam) {
      const matchedEvent = events.find(e => e.tag.toLowerCase() === cityParam.toLowerCase() || e.location.toLowerCase().includes(cityParam.toLowerCase()));
      if (matchedEvent) {
        return {
          page: 'events',
          selectedEventId: null,
          searchQuery: '',
          activeFilter: matchedEvent.tag
        };
      }
    }
  } catch (err) {
    console.error('Error parsing URL state:', err);
  }

  return {
    page: 'home',
    selectedEventId: null,
    searchQuery: ''
  };
}

/**
 * Synchronizes the current page and event state into browser URL history
 */
export function updateBrowserUrl(
  page: PageType, 
  eventId: string | null, 
  events: Event[], 
  replace: boolean = false,
  searchQuery?: string
): void {
  try {
    const rawPathname = window.location.pathname || '/';
    const basePathname = /^\/(events?|pay(ment)?)\b/i.test(rawPathname) ? '/' : rawPathname;
    let newUrl = basePathname;
    const params = new URLSearchParams();

    if (page === 'event-detail' && eventId) {
      const event = events.find(e => e.id === eventId);
      if (event) {
        const slug = getEventSlug(event);
        params.set('event', slug);
      } else {
        params.set('event', eventId);
      }
    } else if (page === 'payment') {
      params.set('page', 'payment');
      if (eventId) {
        const event = events.find(e => e.id === eventId);
        if (event) {
          params.set('event', getEventSlug(event));
        } else {
          params.set('event', eventId);
        }
      }
    } else if (page !== 'home') {
      params.set('page', page);
      if (page === 'events' && searchQuery && searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }
    } else if (searchQuery && searchQuery.trim()) {
      params.set('search', searchQuery.trim());
    }

    const queryString = params.toString();
    newUrl = queryString ? `${basePathname}?${queryString}` : basePathname;

    if (replace) {
      window.history.replaceState({ page, eventId }, '', newUrl);
    } else {
      // Don't push identical URL state repeatedly
      const currentFullUrl = `${window.location.pathname}${window.location.search}`;
      if (currentFullUrl !== newUrl) {
        window.history.pushState({ page, eventId }, '', newUrl);
      }
    }
  } catch (err) {
    console.error('Error updating browser URL:', err);
  }
}

/**
 * Generates a full shareable deep link URL for an event
 */
export function getEventShareUrl(event: Event): string {
  const slug = getEventSlug(event);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const rawPathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const pathname = /^\/(events?|pay(ment)?)\b/i.test(rawPathname) ? '/' : rawPathname;
  return `${origin}${pathname}?event=${slug}`;
}

/**
 * Generates a direct shareable payment link URL for a specific event
 */
export function getEventPaymentShareUrl(event: Event, vendorId?: string): string {
  const slug = getEventSlug(event);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const rawPathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const pathname = /^\/(events?|pay(ment)?)\b/i.test(rawPathname) ? '/' : rawPathname;
  const cleanVendorId = vendorId ? vendorId.trim().toUpperCase() : '';
  const vendorParam = cleanVendorId ? `&app=${encodeURIComponent(cleanVendorId)}` : '';
  return `${origin}${pathname}?page=payment&event=${slug}${vendorParam}`;
}
