export function normalizeSearchText(value) {
  return String(value || '').trim().toLowerCase();
}

export function osmPlaceType(tags = {}) {
  return tags.shop
    || tags.amenity
    || tags.healthcare
    || tags.tourism
    || tags.office
    || tags.craft
    || tags.leisure
    || tags.public_transport
    || 'place';
}

export function osmPlaceCategory(tags = {}) {
  const shop = tags.shop;
  const amenity = tags.amenity;
  const tourism = tags.tourism;
  const office = tags.office;
  const craft = tags.craft;
  const leisure = tags.leisure;

  if (['restaurant', 'cafe', 'fast_food', 'food_court', 'ice_cream'].includes(amenity)) return 'Food';
  if (['bar', 'pub', 'nightclub'].includes(amenity)) return 'Nightlife';
  if (['hotel', 'guest_house', 'hostel', 'motel'].includes(tourism)) return 'Hotels & Travel';
  if (['attraction', 'museum', 'gallery', 'theatre', 'cinema', 'arts_centre'].includes(tourism) || ['theatre', 'cinema', 'arts_centre'].includes(amenity)) return 'Arts & Entertainment';
  if (['hospital', 'clinic', 'pharmacy', 'dentist', 'doctors'].includes(amenity) || tags.healthcare) return 'Health & Medical';
  if (['school', 'college', 'university', 'library', 'kindergarten'].includes(amenity)) return 'Education';
  if (['bank', 'atm', 'bureau_de_change'].includes(amenity) || ['financial', 'accountant', 'insurance'].includes(office)) return 'Financial Services';
  if (['real_estate', 'estate_agent'].includes(office)) return 'Real Estate';
  if (['police', 'fire_station', 'courthouse', 'townhall', 'post_office', 'embassy'].includes(amenity)) return 'Public Services & Government';
  if (['veterinary'].includes(amenity) || ['pet', 'pet_grooming'].includes(shop)) return 'Pets';
  if (['car', 'car_repair', 'car_parts', 'tyres', 'fuel'].includes(shop) || ['fuel', 'car_wash', 'charging_station'].includes(amenity)) return 'Automotive';
  if (shop === 'bicycle') return 'Bicycles';
  if (['hairdresser', 'beauty', 'cosmetics', 'massage', 'tattoo'].includes(shop)) return 'Beauty & Spas';
  if (['plumber', 'electrician', 'carpenter', 'painter', 'roofer'].includes(craft)) return 'Home Services';
  if (['fitness_centre', 'sports_centre', 'park', 'swimming_pool', 'pitch'].includes(leisure)) return 'Active Life';
  if (['event_management', 'photographer'].includes(office) || ['photographer'].includes(craft)) return 'Event Planning & Services';
  if (office || ['printer', 'tailor', 'electronics_repair'].includes(craft)) return 'Professional Services';
  if (shop) return 'Shopping';
  if (tags.public_transport) return 'Hotels & Travel';
  return 'Local Services';
}

export function matchesPlaceFilters(place, query, category) {
  const term = normalizeSearchText(query);
  const categoryMatches = category === 'All' || place.category === category;
  const queryMatches = !term || [
    place.name,
    place.type,
    place.category,
    place.address,
    place.source,
  ].filter(Boolean).some(value => normalizeSearchText(value).includes(term));

  return categoryMatches && queryMatches;
}
