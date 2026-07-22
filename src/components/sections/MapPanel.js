import { useEffect, useMemo, useRef, useState } from 'react';
import { FiCrosshair, FiMapPin, FiNavigation, FiRefreshCw, FiSearch } from 'react-icons/fi';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { t } from '../../i18n';
import { useApp } from '../../context/AppContext';
import {
  matchesPlaceFilters,
  normalizeSearchText,
  osmPlaceCategory,
  osmPlaceType,
} from '../../utils/placeFilters';
import { hashRoute, publicUrl } from '../../utils/publicUrl';
import styles from './MapPanel.module.css';

const overpassEndpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
];
const nominatimEndpoint = 'https://nominatim.openstreetmap.org/search';
const lahoreCenter = [31.5204, 74.3587];
const maxPublicPlaces = 180;
const placesRequestTimeout = 12000;
const locationSearchTimeout = 9000;
const gpsWatchdogTimeout = 15000;
const fallbackCoords = {
  'al-kareem': [31.5102, 74.3441],
  'style-hub': [31.5167, 74.3519],
  'ali-plumbing': [31.4826, 74.3239],
  'spark-electric': [31.5018, 74.3242],
  'cafe-zouk': [31.5155, 74.3527],
  'bright-tutors': [31.4697, 74.4083],
};

const placesCache = new Map();

function businessCoords(business, index) {
  if (Array.isArray(business.coordinates)) return business.coordinates;
  if (Array.isArray(business.coords)) return business.coords;
  if (fallbackCoords[business.id]) return fallbackCoords[business.id];
  return [lahoreCenter[0] + (index - 2) * 0.012, lahoreCenter[1] + (index % 3 - 1) * 0.014];
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));
}

function normalizedRadius(radius) {
  return Math.min(Math.max(Math.round(Number(radius || 1) * 1000), 100), 25000);
}

function distanceMeters([lat1, lng1], [lat2, lng2]) {
  const earthRadius = 6371000;
  const toRadians = value => value * Math.PI / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function gpsNeedsSecureContext() {
  const host = window.location.hostname;
  const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(host);
  return !window.isSecureContext && !isLocalHost;
}

function placesWithinRadius(places, center, radius) {
  const meters = normalizedRadius(radius);
  return places.filter(place => distanceMeters(center, place.coordinates) <= meters);
}

function overpassQuery([lat, lng], radius) {
  const meters = normalizedRadius(radius);
  const filters = [
    'shop',
    'amenity',
    'healthcare',
    'tourism',
    'office',
    'craft',
    'leisure',
    'public_transport',
  ];
  const selectors = filters.flatMap(key => [
    `node(around:${meters},${lat},${lng})["name"]["${key}"]`,
    `way(around:${meters},${lat},${lng})["name"]["${key}"]`,
    `relation(around:${meters},${lat},${lng})["name"]["${key}"]`,
  ]);

  return `[out:json][timeout:12];(${selectors.join(';')};);out center ${maxPublicPlaces};`;
}

function normalizePlaces(elements = []) {
  const seen = new Set();
  return elements.reduce((places, element) => {
    const lat = element.lat || element.center?.lat;
    const lng = element.lon || element.center?.lon;
    const tags = element.tags || {};
    const name = tags.name;
    if (!lat || !lng || !name) return places;

    const key = `${name}-${Math.round(lat * 10000)}-${Math.round(lng * 10000)}`;
    if (seen.has(key)) return places;
    seen.add(key);
    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
    const area = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:quarter'] || '';
    const city = tags['addr:city'] || tags['addr:town'] || tags['addr:village'] || 'Lahore';
    const address = [
      street,
      area,
      city,
    ].filter(Boolean).join(', ');
    const phone = tags.phone || tags['contact:phone'] || tags.mobile || tags['contact:mobile'] || '';
    const website = tags.website || tags['contact:website'] || tags.url || '';
    const hours = tags.opening_hours || '';

    places.push({
      id: `${element.type}-${element.id}`,
      osmType: element.type,
      osmId: element.id,
      name,
      type: osmPlaceType(tags).replace(/_/g, ' '),
      category: osmPlaceCategory(tags),
      source: 'OpenStreetMap',
      coordinates: [lat, lng],
      address: address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      area,
      city,
      phone,
      website,
      hours,
      open: true,
      rating: 'N/A',
      reviews: 0,
      verified: false,
      trust: 70,
      description: `${name} is an OpenStreetMap place listing in the ${osmPlaceCategory(tags)} category. Details come from open map data and may need owner verification on Jaiza.`,
      image: publicUrl('/assets/images/service-placeholder.svg'),
    });
    return places;
  }, []).slice(0, maxPublicPlaces);
}

function placesCacheKey([lat, lng], radius) {
  return `${lat.toFixed(3)}:${lng.toFixed(3)}:${normalizedRadius(radius)}`;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => reject(new Error('Places request timed out')), ms);
    }),
  ]);
}

function firstResolved(promises) {
  return new Promise((resolve, reject) => {
    let rejected = 0;
    promises.forEach(promise => {
      promise.then(resolve).catch(error => {
        rejected += 1;
        if (rejected === promises.length) reject(error);
      });
    });
  });
}

function fetchOpenPlaces(center, radius, signal) {
  const query = overpassQuery(center, radius);

  return firstResolved(overpassEndpoints.map(endpoint => withTimeout(
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal,
    }).then(response => {
      if (!response.ok) throw new Error('Places request failed');
      return response.json();
    }).then(data => normalizePlaces(data.elements))
  , placesRequestTimeout)));
}

function fetchMapPlaces(center, radius, signal) {
  const cacheKey = placesCacheKey(center, radius);
  if (placesCache.has(cacheKey)) return Promise.resolve(placesCache.get(cacheKey));

  return fetchOpenPlaces(center, radius, signal).then(places => {
    const filteredPlaces = placesWithinRadius(places, center, radius).map(place => ({
      ...place,
      distance: Number((distanceMeters(center, place.coordinates) / 1000).toFixed(1)),
    }));
    if (!filteredPlaces.length) throw new Error('No OpenStreetMap places found');
    const result = {
      places: filteredPlaces,
      provider: 'OpenStreetMap',
    };
    placesCache.set(cacheKey, result);
    return result;
  });
}

export default function MapPanel({
  businesses,
  radius,
  onRadiusChange,
  activeCategory = 'All',
  searchQuery = '',
  onPlacesChange,
}) {
  const { language, showToast } = useApp();
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const hasFittedRef = useRef(false);
  const businessMarkersRef = useRef([]);
  const publicMarkersRef = useRef([]);
  const radiusRef = useRef(null);
  const userMarkerRef = useRef(null);
  const gpsRequestRef = useRef(0);
  const activeGpsCleanupRef = useRef(null);
  const [customRadius, setCustomRadius] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('GPS not active');
  const [gpsBusy, setGpsBusy] = useState(false);
  const [placesStatus, setPlacesStatus] = useState('Nearby places ready');
  const [placesCenter, setPlacesCenter] = useState(lahoreCenter);
  const [placesRefreshKey, setPlacesRefreshKey] = useState(0);
  const [userPosition, setUserPosition] = useState(lahoreCenter);
  const [openPlaces, setOpenPlaces] = useState([]);

  const mappedBusinesses = useMemo(() => businesses.map((business, index) => ({
    ...business,
    coordinates: businessCoords(business, index),
  })), [businesses]);
  const visibleBusinesses = useMemo(() => {
    const term = normalizeSearchText(searchQuery);
    return mappedBusinesses.filter((business) => {
      const matchesRadius = distanceMeters(userPosition, business.coordinates) <= normalizedRadius(radius);
      const matchesCategory = activeCategory === 'All' || business.category === activeCategory;
      const matchesQuery = !term || [
        business.name,
        business.urdu,
        business.type,
        business.category,
        business.area,
        business.address,
      ].filter(Boolean).some(value => normalizeSearchText(value).includes(term));

      return matchesRadius && matchesCategory && matchesQuery;
    });
  }, [activeCategory, mappedBusinesses, radius, searchQuery, userPosition]);
  const filteredOpenPlaces = useMemo(
    () => openPlaces.filter(place => matchesPlaceFilters(place, searchQuery, activeCategory)),
    [activeCategory, openPlaces, searchQuery],
  );

  useEffect(() => {
    if (!openPlaces.length) return;
    onPlacesChange?.(openPlaces);
  }, [onPlacesChange, openPlaces]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver;
    let resizeHandler;
    let viewportHandler;
    const mapNode = mapElement.current;

    if (!mapNode || mapRef.current) return undefined;

    try {
      const map = L.map(mapNode, {
        zoomControl: false,
        scrollWheelZoom: true,
      }).setView(userPosition, 13);

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      radiusRef.current = L.circle(userPosition, {
        radius: normalizedRadius(radius),
        color: '#ff4f00',
        fillColor: '#ff4f00',
        fillOpacity: 0.08,
        weight: 2,
      }).addTo(map);

      userMarkerRef.current = L.marker(userPosition, {
        icon: L.divIcon({
          className: styles.userPin,
          html: '<span></span>',
          iconSize: [24, 24],
        }),
      }).addTo(map).bindPopup(t(language, 'yourLocation'));

      mapRef.current = map;
      setMapReady(true);
      setMapError('');
      setPlacesStatus('Showing nearby shops and services');

      const refreshMapSize = () => {
        if (!cancelled) map.invalidateSize({ animate: false });
      };
      window.setTimeout(refreshMapSize, 50);
      window.setTimeout(refreshMapSize, 350);

      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(refreshMapSize);
        resizeObserver.observe(mapNode);
      } else {
        resizeHandler = refreshMapSize;
        window.addEventListener('resize', resizeHandler);
      }
      viewportHandler = () => {
        window.setTimeout(refreshMapSize, 120);
        window.setTimeout(refreshMapSize, 420);
      };
      window.addEventListener('resize', viewportHandler);
      window.addEventListener('orientationchange', viewportHandler);
    } catch (error) {
      setMapError('Leaflet map could not initialize. Reload the page and try again.');
      setPlacesStatus('Map unavailable');
    }

    return () => {
      cancelled = true;
      gpsRequestRef.current += 1;
      activeGpsCleanupRef.current?.();
      if (resizeObserver) resizeObserver.disconnect();
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      if (viewportHandler) {
        window.removeEventListener('resize', viewportHandler);
        window.removeEventListener('orientationchange', viewportHandler);
      }
      businessMarkersRef.current.forEach(marker => marker.remove());
      publicMarkersRef.current.forEach(marker => marker.remove());
      radiusRef.current?.remove();
      userMarkerRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  // The Leaflet instance is created once; live center/radius changes are handled by the effects below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    publicMarkersRef.current.forEach(marker => marker.remove());
    publicMarkersRef.current = filteredOpenPlaces.map(place => L.marker(place.coordinates, {
      icon: L.divIcon({
        className: styles.publicPin,
        html: '<span></span>',
        iconSize: [18, 18],
      }),
    }).addTo(mapRef.current).bindPopup(`
      <strong>${escapeHtml(place.name)}</strong><br/>
      ${escapeHtml(place.type)}<br/>
      <small>${escapeHtml(place.category)} from ${escapeHtml(place.source || 'OpenStreetMap')}</small><br/>
      <a href="${hashRoute(`/business/${escapeHtml(place.id)}`)}">View profile</a>
    `));
  }, [filteredOpenPlaces, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const cacheKey = placesCacheKey(placesCenter, radius);
      if (!placesCache.has(cacheKey)) {
        publicMarkersRef.current.forEach(marker => marker.remove());
        publicMarkersRef.current = [];
        setOpenPlaces([]);
        setPlacesStatus('Loading live OpenStreetMap places...');
      } else {
        setPlacesStatus('Loading cached nearby places...');
      }

      fetchMapPlaces(placesCenter, radius, controller.signal)
        .then(({ places, provider }) => {
          if (!places.length) {
            setPlacesStatus(`No ${provider} places found in selected radius`);
            return;
          }
          setOpenPlaces(places);
          setPlacesStatus(`${places.length} places loaded from ${provider}`);
        })
        .catch(error => {
          if (error.name === 'AbortError') return;
          publicMarkersRef.current.forEach(marker => marker.remove());
          publicMarkersRef.current = [];
          setOpenPlaces([]);
          setPlacesStatus('No OpenStreetMap places loaded in selected radius');
        });
    }, 80);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [mapReady, placesCenter, placesRefreshKey, radius]);

  useEffect(() => {
    if (!openPlaces.length) return;
    const visibleCount = filteredOpenPlaces.length;
    setPlacesStatus(`${visibleCount} of ${openPlaces.length} OpenStreetMap places match filters`);
  }, [filteredOpenPlaces.length, openPlaces.length]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    businessMarkersRef.current.forEach(marker => marker.remove());
    businessMarkersRef.current = visibleBusinesses.map((business, index) => L.marker(business.coordinates, {
      icon: L.divIcon({
        className: styles.businessPin,
        html: `<strong>${index + 1}</strong>`,
        iconSize: [34, 34],
      }),
    }).addTo(mapRef.current).bindPopup(`
      <strong>${escapeHtml(language === 'ur' ? business.urdu : business.name)}</strong><br/>
      ${escapeHtml(business.category || business.type)}<br/>
      ${escapeHtml(business.rating || 0)} rating - ${escapeHtml(business.distance || 0)} km away<br/>
      <a href="${hashRoute(`/business/${escapeHtml(business.id)}`)}">View profile</a>
    `));

    if (!hasFittedRef.current && visibleBusinesses.length) {
      const bounds = L.latLngBounds([userPosition, ...visibleBusinesses.map(business => business.coordinates)]);
      if (bounds.isValid()) mapRef.current.fitBounds(bounds.pad(0.2), { maxZoom: 14 });
      hasFittedRef.current = true;
    }
  }, [mapReady, visibleBusinesses, language, userPosition]);

  useEffect(() => {
    if (!mapReady || !radiusRef.current || !userMarkerRef.current) return;
    radiusRef.current.setLatLng(userPosition);
    radiusRef.current.setRadius(normalizedRadius(radius));
    userMarkerRef.current.setLatLng(userPosition);
  }, [mapReady, radius, userPosition]);

  const handleCustomChange = (event) => {
    const value = event.target.value;
    if (/^[0-9]*\.?[0-9]*$/.test(value)) setCustomRadius(value);
  };

  const applyCustom = () => {
    const parsed = Number(customRadius);
    if (parsed > 0) {
      onRadiusChange(parsed);
      showToast(`Search radius changed to ${parsed} km.`, 'success');
    } else {
      showToast('Enter a valid radius before applying.', 'error');
    }
  };

  const applyGpsPosition = (position, requestId = gpsRequestRef.current) => {
    if (requestId !== gpsRequestRef.current) return;
    const next = [position.coords.latitude, position.coords.longitude];
    setUserPosition(next);
    setPlacesCenter(next);
    setPlacesRefreshKey(key => key + 1);
    radiusRef.current?.setLatLng(next);
    userMarkerRef.current?.setLatLng(next);
    mapRef.current?.setView(next, 16, { animate: true });
    mapRef.current?.invalidateSize({ animate: false });
    setGpsStatus(`GPS active - accuracy ${Math.round(position.coords.accuracy)}m`);
    showToast('GPS location updated successfully.', 'success');
    setGpsBusy(false);
  };

  const gpsErrorText = (error) => {
    if (error?.code === 1) return 'GPS permission denied. Allow location access in your browser.';
    if (error?.code === 2) return 'GPS location unavailable. Try again or search your area.';
    if (error?.code === 3) return 'GPS timed out. Try again or search your area.';
    return 'GPS could not get your location.';
  };

  const requestGpsPosition = (options, fallbackOptions, requestId) => {
    let watchdog;
    let watchId;
    let fallbackStarted = false;

    const clearGpsHandles = () => {
      if (watchdog) window.clearTimeout(watchdog);
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
      watchdog = undefined;
      watchId = undefined;
    };

    const clearGpsRequest = () => {
      clearGpsHandles();
      if (activeGpsCleanupRef.current === clearGpsRequest) activeGpsCleanupRef.current = null;
    };

    activeGpsCleanupRef.current?.();
    activeGpsCleanupRef.current = clearGpsRequest;

    const failGps = (error) => {
      if (requestId !== gpsRequestRef.current) return;
      clearGpsRequest();
      setGpsStatus(gpsErrorText(error));
      showToast(gpsErrorText(error), 'error');
      setGpsBusy(false);
    };

    const startWatchdog = (allowFallback) => {
      if (watchdog) window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => {
        if (requestId !== gpsRequestRef.current) return;
        if (allowFallback && fallbackOptions && !fallbackStarted) {
          fallbackStarted = true;
          setGpsStatus('Trying lower-accuracy GPS...');
          startRequest(fallbackOptions, false);
          return;
        }

        clearGpsRequest();
        gpsRequestRef.current += 1;
        setGpsStatus('GPS did not respond. Check browser location permission, then try again.');
        showToast('GPS did not respond. Check browser location permission, then try again.', 'error');
        setGpsBusy(false);
      }, gpsWatchdogTimeout);
    };

    const startRequest = (requestOptions, allowFallback) => {
      clearGpsHandles();
      activeGpsCleanupRef.current = clearGpsRequest;
      startWatchdog(allowFallback);

      try {
        watchId = navigator.geolocation.watchPosition(
          (position) => {
            clearGpsRequest();
            applyGpsPosition(position, requestId);
          },
          (error) => {
            clearGpsRequest();
            if (allowFallback && fallbackOptions && error.code !== 1 && !fallbackStarted) {
              fallbackStarted = true;
              setGpsStatus('Trying lower-accuracy GPS...');
              startRequest(fallbackOptions, false);
              return;
            }

            failGps(error);
          },
          requestOptions,
        );
      } catch (error) {
        clearGpsRequest();
        failGps(error);
      }
    };

    startRequest(options, true);
  };

  const locateUser = () => {
    if (!mapReady) {
      setGpsStatus('Map is still loading. Try GPS again in a moment.');
      showToast('Map is still loading. Try GPS again in a moment.', 'error');
      return;
    }

    if (gpsNeedsSecureContext()) {
      setGpsStatus('GPS needs HTTPS or http://127.0.0.1:3012.');
      showToast('GPS needs HTTPS or localhost to work.', 'error');
      return;
    }

    if (!navigator.geolocation) {
      setGpsStatus('GPS is not supported by this browser.');
      showToast('GPS is not supported by this browser.', 'error');
      return;
    }

    const requestId = gpsRequestRef.current + 1;
    gpsRequestRef.current = requestId;
    setGpsBusy(true);
    setGpsStatus('Locating...');

    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'geolocation' })
        .then((permission) => {
          if (requestId !== gpsRequestRef.current) return;
          if (permission.state === 'denied') {
            setGpsStatus('GPS permission is blocked. Enable location permission for this site.');
            showToast('GPS permission is blocked. Enable location permission for this site.', 'error');
            setGpsBusy(false);
            return;
          }

          setGpsStatus(permission.state === 'prompt'
            ? 'Allow the browser location prompt to use GPS.'
            : 'Reading your device location...');
          requestGpsPosition(
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
            requestId,
          );
        })
        .catch(() => requestGpsPosition(
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
          { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
          requestId,
        ));
      return;
    }

    requestGpsPosition(
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
      requestId,
    );
  };

  const recenter = () => {
    mapRef.current?.setView(userPosition, 13);
    mapRef.current?.invalidateSize({ animate: false });
    showToast('Map recentered successfully.', 'success');
  };

  const refreshMap = () => {
    const center = mapRef.current?.getCenter();
    const nextCenter = center ? [center.lat, center.lng] : userPosition;
    setPlacesStatus('Refreshing nearby shops and services...');
    setUserPosition(nextCenter);
    setPlacesCenter(nextCenter);
    setPlacesRefreshKey(key => key + 1);
    mapRef.current?.invalidateSize({ animate: false });
    showToast('Refreshing nearby places.', 'success');
  };

  const searchLocation = (event) => {
    event.preventDefault();
    const query = locationQuery.trim();
    if (!query) {
      showToast('Enter a location before searching.', 'error');
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), locationSearchTimeout);
    setGpsStatus('Searching location...');
    fetch(`${nominatimEndpoint}?format=json&limit=1&q=${encodeURIComponent(query)}`, {
      signal: controller.signal,
    })
      .then(response => {
        if (!response.ok) throw new Error('Location search failed');
        return response.json();
      })
      .then(([result]) => {
        if (!result) {
          setGpsStatus('Location not found.');
          showToast('Location not found.', 'error');
          return;
        }

        const next = [Number(result.lat), Number(result.lon)];
        setUserPosition(next);
        setPlacesCenter(next);
        mapRef.current?.setView(next, 15);
        setGpsStatus(`Showing ${result.display_name.split(',').slice(0, 2).join(', ')}`);
        showToast('Location found and map updated.', 'success');
      })
      .catch((error) => {
        setGpsStatus(error.name === 'AbortError'
          ? 'Location search timed out. Try a nearby area name.'
          : 'Location search failed. Try again.');
        showToast(error.name === 'AbortError'
          ? 'Location search timed out. Try a nearby area name.'
          : 'Location search failed. Try again.', 'error');
      })
      .finally(() => window.clearTimeout(timeout));
  };

  return (
    <section className={styles.map} aria-label="OpenStreetMap place discovery map">
      <div className={styles.mapControls}>
        <div className={styles.controlHeader}>
          <FiMapPin />
          <div>
            <strong>Open Map</strong>
            <small>{gpsStatus}</small>
            <small>{placesStatus}</small>
            <small>Open-data mode active</small>
          </div>
        </div>

        <form className={styles.locationSearch} onSubmit={searchLocation}>
          <input
            value={locationQuery}
            onChange={event => setLocationQuery(event.target.value)}
            placeholder="Search city, area, or address"
            aria-label="Search city, area, or address"
          />
          <button type="submit" aria-label="Search location"><FiSearch /></button>
        </form>

        <div className={styles.radiusControls}>
          <strong>{t(language, 'searchRadius')}</strong>
          <div className={styles.radiusButtons}>
            {[1, 5, 10].map((r) => (
              <button key={r} type="button" className={radius === r ? styles.active : ''} onClick={() => {
                setCustomRadius('');
                onRadiusChange(r);
                showToast(`Search radius changed to ${r} km.`, 'success');
              }}>
                {r}km
              </button>
            ))}
          </div>

          <div className={styles.customRadius}>
            <input
              type="number"
              min="0.1"
              step="0.1"
              placeholder={t(language, 'custom')}
              aria-label={t(language, 'custom')}
              value={customRadius}
              onChange={handleCustomChange}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyCustom();
                }
              }}
            />
            <button type="button" className={styles.setButton} onClick={applyCustom}>
              {t(language, 'set')}
            </button>
          </div>
        </div>

        <div className={styles.gpsControls}>
          <button type="button" onClick={locateUser} disabled={gpsBusy}><FiCrosshair /> {gpsBusy ? 'Locating...' : 'Use GPS'}</button>
          <button type="button" onClick={recenter}><FiNavigation /> Recenter</button>
          <button type="button" onClick={refreshMap}><FiRefreshCw /> Refresh places</button>
        </div>
      </div>

      {!mapReady && !mapError && <div className={styles.mapLoading}>Loading open map...</div>}
      {mapError && <div className={styles.mapError}>{mapError}</div>}
      <div ref={mapElement} className={styles.mapCanvas} />

      <div className={styles.legend}>
        <span><i className={styles.orange} />{t(language, 'yourLocation')}</span>
        <span><i className={styles.green} />Jaiza verified business</span>
        <span><i className={styles.blue} />Open map place</span>
      </div>
    </section>
  );
}
