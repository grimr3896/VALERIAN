import { Event } from '../types';

export interface EventPricingBreakdown {
  cardBadgeFee: string;
  cardStandardFee: string;
  standard: string;
  standardLabel: string;
  standardNote: string;
  doubleBooth?: string;
  doubleBoothLabel?: string;
  doubleBoothNote?: string;
  corner: string;
  cornerLabel: string;
  cornerNote: string;
  thirdTier: string;
  thirdTierLabel: string;
  thirdTierNote: string;
}

export interface EventTimetable {
  timezone: string;
  setupWindow: string;
  doorsOpen: string;
  closesAt: string;
}

/**
 * Determines the accurate local US timezone abbreviation (EST, CST, MST, PST)
 * for the location where an event is set.
 */
export function getLocationTimezone(location: string): string {
  const loc = location.toLowerCase();

  // 1. Prioritize explicit ", ST" US state codes (e.g., ", MA 01604", ", FL", ", CA")
  const stateMatch = loc.match(/,\s*(nv|ca|wa|or|co|nm|id|ut|az|il|tx|la|tn|wi|mn|mo|fl|ga|nc|sc|va|md|dc|nj|ny|ct|ma|nh|oh|mi|in)\b/);
  if (stateMatch) {
    const st = stateMatch[1];
    if (st === 'nv' || st === 'ca' || st === 'wa' || st === 'or') return 'PST';
    if (st === 'co' || st === 'nm' || st === 'id' || st === 'ut' || st === 'az') return 'MST';
    if (st === 'il' || st === 'tx' || st === 'la' || st === 'tn' || st === 'wi' || st === 'mn' || st === 'mo') return 'CST';
    return 'EST';
  }

  // 2. Fallback to region/city/state name matching when no ", ST" code is present
  if (
    /las vegas|anaheim|tulare|san francisco|reno|wenatchee|portland/.test(loc) ||
    (/\bwashington\b/.test(loc) && !loc.includes('washington, dc') && !loc.includes('washington square'))
  ) {
    return 'PST';
  }

  if (/denver|thornton|albuquerque|caldwell|boise|salt lake|colorado|new mexico|idaho|utah|arizona/.test(loc)) {
    return 'MST';
  }

  if (/chicago|austin|waxahachie|new orleans|nashville|clarksville|madison|dallas|houston|illinois|texas|louisiana|tennessee|wisconsin|minnesota|missouri/.test(loc)) {
    return 'CST';
  }

  // Eastern Time (FL, GA, NC, SC, VA, MD, DC, NJ, NY, CT, MA, NH, OH, MI, IN)
  return 'EST';
}

/**
 * Formats the event's operating hours with its local timezone, avoiding duplicate timezone tags.
 */
export function getLocationHoursLabel(event: Event): string {
  const rawHours = (event.hours || '9:00 AM – 6:00 PM Daily').trim();
  const tz = getLocationTimezone(event.location);
  if (/\b(EST|EDT|CST|CDT|MST|MDT|PST|PDT|ET|CT|MT|PT)\b/i.test(rawHours)) {
    return rawHours;
  }
  return `${rawHours} (${tz})`;
}

function shiftHourString(hourStr: string, deltaHours: number): string {
  const m = hourStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return hourStr.trim();
  let hours = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  const period = m[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  let totalMins = hours * 60 + mins + deltaHours * 60;
  totalMins = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);

  const newHours24 = Math.floor(totalMins / 60);
  const newMins = totalMins % 60;
  const newPeriod = newHours24 >= 12 ? 'PM' : 'AM';
  const newHours12 = newHours24 % 12 === 0 ? 12 : newHours24 % 12;
  const paddedMins = newMins.toString().padStart(2, '0');
  return `${newHours12}:${paddedMins} ${newPeriod}`;
}

/**
 * Derives an accurate load-in/setup, doors open, and closing timetable
 * matched to the event's hours and location timezone.
 */
export function getLocationTimetable(event: Event): EventTimetable {
  const timezone = getLocationTimezone(event.location);
  const rawHours = event.hours || '9:00 AM – 6:00 PM Daily';
  const rangeMatch = rawHours.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s*[–-]\s*(\d{1,2}:\d{2}\s*(?:AM|PM))/i);

  if (rangeMatch) {
    const openTime = rangeMatch[1].toUpperCase();
    const closeTime = rangeMatch[2].toUpperCase();
    const setupStart = shiftHourString(openTime, -2.5);
    const setupEnd = shiftHourString(openTime, -0.5);
    return {
      timezone,
      setupWindow: `${setupStart} – ${setupEnd} ${timezone}`,
      doorsOpen: `${openTime} ${timezone}`,
      closesAt: `${closeTime} ${timezone}`,
    };
  }

  return {
    timezone,
    setupWindow: `7:00 AM – 8:30 AM ${timezone}`,
    doorsOpen: `9:00 AM ${timezone}`,
    closesAt: `6:00 PM ${timezone}`,
  };
}

/**
 * Distinguishes outdoor/food/craft/holiday/heritage festivals & faires
 * from B2B conventions, trade shows, and industry conferences.
 */
export function isFoodOrFestivalEvent(event: Event): boolean {
  const combined = `${event.category} ${event.title}`.toLowerCase();
  return /food|festival|fest\b|faire|market|christmas|holiday|art |arts|craft|vintage|antiques|blossom|horror|music|creator/.test(
    combined
  );
}

/**
 * Computes location- and event-fitted booth pricing tiers.
 * Strictly preserves ev-86 (Holiday Kickoff Food & Vendor Festival 2026) exact Microsoft Form rates.
 */
export function getEventPricingBreakdown(event: Event): EventPricingBreakdown {
  if (event.id === 'ev-86') {
    return {
      cardBadgeFee: '$125–$215 / day',
      cardStandardFee: '$125 / day',
      standard: '$125/day',
      standardLabel: "Standard Booth (10'×10')",
      standardNote: 'Includes 1 table, 2 chairs, 110V power & 2-car parking',
      doubleBooth: '$150/day',
      doubleBoothLabel: "Double Booth (10'×20')",
      doubleBoothNote: 'Expanded inline frontage for larger displays & setups',
      corner: '$175/day',
      cornerLabel: 'Premium Corner',
      cornerNote: "10'×20' Corner/Main St. with high-visibility dual-aisle access",
      thirdTier: '$215/day',
      thirdTierLabel: 'Food Truck Space',
      thirdTierNote: 'Dedicated 30A/50A electric & greywater access',
    };
  }

  if (event.id === 'ev-87') {
    return {
      cardBadgeFee: '$250–$450 / Booth',
      cardStandardFee: '$250 / booth',
      standard: '$250',
      standardLabel: "Standard Booth (6' × 4.5')",
      standardNote: 'Fits a standard 6 ft table (BYO table, chairs, signage & floor-length cloth)',
      corner: '$450',
      cornerLabel: "Double Spot (12' × 4.5')",
      cornerNote: 'Two side-by-side spaces inside the stained-glass Grand Hall',
      thirdTier: 'Bright Overhead',
      thirdTierLabel: 'Lighting & Utilities',
      thirdTierNote: 'Bright Grand Hall lighting included; electricity is not guaranteed',
    };
  }

  const rawCost = event.cost || '$350 - $700 / Booth';
  const numbers = (rawCost.match(/[\d,]+/g) || [])
    .map((n) => parseInt(n.replace(/,/g, ''), 10))
    .filter((n) => !Number.isNaN(n));

  const minCost = numbers[0] ?? 350;
  const maxCost = numbers[1] ?? Math.round(minCost * 2);
  const rawMid = Math.round((minCost + maxCost) / 2);
  const midCost = minCost >= 1000 ? Math.round(rawMid / 50) * 50 : Math.round(rawMid / 25) * 25;

  const isWeekendUnit = /weekend/i.test(rawCost);
  const isSpaceUnit = /space/i.test(rawCost);
  const unitSuffix = isWeekendUnit ? '/ weekend' : isSpaceUnit ? '/ space' : '/ booth';
  const festivalStyle = isFoodOrFestivalEvent(event);

  return {
    cardBadgeFee: rawCost,
    cardStandardFee: `$${minCost.toLocaleString()} ${unitSuffix}`,
    standard: `$${minCost.toLocaleString()}`,
    standardLabel: "Standard 10'×10' Booth",
    standardNote: festivalStyle
      ? 'Includes 10×10 space, 1 table, 2 chairs, 110V power & parking'
      : 'Standard 10×10 inline exhibitor booth with pipe/drape, 110V drop & badge allocation',
    corner: `$${midCost.toLocaleString()}`,
    cornerLabel: 'Premium Corner Space',
    cornerNote: festivalStyle
      ? "Double aisle exposure, 10'×20' corner canopy footprint"
      : "High-visibility 10'×20' corner pavilion with dual-aisle frontage",
    thirdTier: `$${maxCost.toLocaleString()}`,
    thirdTierLabel: festivalStyle ? 'Food Truck / Mobile Rig' : "20'×20' Island / Pavilion",
    thirdTierNote: festivalStyle
      ? 'Dedicated 30A/50A electric, high-traffic lane & greywater access'
      : 'Anchor island expo footprint with 20A power & priority drayage credentials',
  };
}
