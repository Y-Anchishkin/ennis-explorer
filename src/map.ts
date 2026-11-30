// The map: OpenStreetMap tiles shown with Leaflet (both are free and open source).
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import history from './content/history.json';
import developments from './content/developments.json';
import safetyData from './content/safety.json';
import servicesData from './content/services.json';
import type { Development, Poi, SafetyContent, ServicesContent, Story } from './types';
import { esc } from './text';
import { load, save } from './storage';

const safety = safetyData as SafetyContent;
const services = servicesData as ServicesContent;

export const ENNIS_CENTRE: L.LatLngTuple = [52.8443, -8.9826];

export type LayerId = 'history' | 'changes' | 'help' | 'notes' | 'pharmacy' | 'aed' | 'shops';

export const LAYERS: { id: LayerId; icon: string; label: string; labelUk: string; color: string }[] = [
  { id: 'history', icon: '🏛️', label: 'History', labelUk: 'Історія', color: '#2b6cb0' },
  { id: 'changes', icon: '🏗️', label: 'Changes', labelUk: 'Зміни', color: '#c05621' },
  { id: 'help', icon: '🆘', label: 'Help', labelUk: 'Допомога', color: '#c53030' },
  { id: 'notes', icon: '⚠️', label: 'Good to know', labelUk: 'Варто знати', color: '#b7791f' },
  { id: 'pharmacy', icon: '💊', label: 'Pharmacy', labelUk: 'Аптеки', color: '#2f855a' },
  { id: 'aed', icon: '❤️', label: 'Defibrillator', labelUk: 'Дефібрилятор', color: '#9b2c2c' },
  { id: 'shops', icon: '🛒', label: 'Shops', labelUk: 'Магазини', color: '#553c9a' },
];

const DEFAULT_ON: LayerId[] = ['history', 'help'];

// Pop-ups open below the layer buttons, so the buttons never cover a pop-up (or its ✕)
const POPUP: L.PopupOptions = { autoPanPaddingTopLeft: [12, 64], autoPanPaddingBottomRight: [12, 24] };

let map: L.Map | undefined;
let meMarker: L.CircleMarker | undefined;
const groups = new Map<LayerId, L.LayerGroup>();
const markersById = new Map<string, L.Marker>();
let enabled = new Set<LayerId>(load<LayerId[]>('layers', DEFAULT_ON));

function pinIcon(layer: LayerId, approx = false): L.DivIcon {
  const l = LAYERS.find((x) => x.id === layer)!;
  return L.divIcon({
    className: '',
    html: `<div class="pin${approx ? ' pin-approx' : ''}" style="--pin:${l.color}"><span>${l.icon}</span></div>`,
    // The visible pin is 40 px. The icon box is 48 px, so the tap area is bigger (B1).
    iconSize: [48, 48],
    iconAnchor: [24, 42],
    popupAnchor: [0, -34],
  });
}

function storyPopup(s: Story, kind: string, extra = ''): HTMLElement {
  const div = document.createElement('div');
  div.className = 'popup';
  div.innerHTML = `
    <strong>${esc(s.title)}</strong>
    ${s.titleUk ? `<div class="uk-hint" lang="uk">${esc(s.titleUk)}</div>` : ''}
    ${extra}
    ${s.approx ? '<div class="small">📍 The pin shows the area, not the exact building.</div>' : ''}
    <button type="button" class="btn btn-small" data-open="${kind}" data-id="${esc(s.id)}">Read more ›</button>`;
  return div;
}

function poiPopup(p: Poi, what: string): string {
  return `<div class="popup"><strong>${esc(p.name)}</strong><div class="small">${esc(what)}${
    p.street ? ' · ' + esc(p.street) : ''
  }</div><a class="small" target="_blank" rel="noopener" href="https://www.openstreetmap.org/directions?to=${p.lat}%2C${p.lon}">Directions ↗</a></div>`;
}

function addStory(layer: LayerId, s: Story, kind: string, extra = '') {
  if (s.lat === undefined || s.lon === undefined) return;
  const m = L.marker([s.lat, s.lon], { icon: pinIcon(layer, s.approx), title: s.title, alt: s.title });
  m.bindPopup(storyPopup(s, kind, extra), POPUP);
  groups.get(layer)!.addLayer(m);
  markersById.set(`${kind}:${s.id}`, m);
}

function addPois(layer: LayerId, list: Poi[], what: string) {
  for (const p of list) {
    const m = L.marker([p.lat, p.lon], { icon: pinIcon(layer), title: p.name, alt: p.name });
    m.bindPopup(poiPopup(p, what), POPUP);
    groups.get(layer)!.addLayer(m);
  }
}

export function initMap(el: HTMLElement): void {
  if (map) return;
  map = L.map(el, { zoomControl: true, attributionControl: true }).setView(ENNIS_CENTRE, 16);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  }).addTo(map);

  for (const l of LAYERS) groups.set(l.id, L.layerGroup());

  for (const s of history as Story[]) addStory('history', s, 'history');
  for (const d of developments as Development[]) {
    addStory('changes', d, 'dev', `<div class="small">${esc(d.when)}</div>`);
  }
  for (const h of safety.helpPlaces) {
    addStory('help', h, 'help', `<div class="small">${esc(h.address)}${h.phone ? `</div><div><a class="tel" href="tel:${h.phone.replace(/\s/g, '')}">📞 ${esc(h.phone)}</a>` : ''}</div>`);
  }
  for (const n of safety.notes) addStory('notes', n, 'note', `<div class="small">${esc(n.date)}</div>`);
  addPois('pharmacy', services.pharmacies, 'Pharmacy');
  addPois('aed', services.defibrillators, 'Public defibrillator — in an emergency call 112 first');
  addPois('shops', services.shops, 'Shop');
  addPois('help', services.transport, 'Buses and trains');

  for (const id of enabled) groups.get(id)?.addTo(map);
  // The "Read more" button in pop-ups is handled by the one click handler in main.ts.
  // (A second listener here opened the story twice: bug B5.)
}

export function isLayerOn(id: LayerId): boolean {
  return enabled.has(id);
}

export function setLayer(id: LayerId, on: boolean): void {
  if (on) enabled.add(id);
  else enabled.delete(id);
  save('layers', [...enabled]);
  if (!map) return;
  const g = groups.get(id)!;
  if (on) g.addTo(map);
  else g.remove();
}

export function refreshSize(): void {
  map?.invalidateSize();
}

/** Show one pin on the map and open its popup. */
export function focusOn(kind: string, id: string, layer: LayerId): void {
  if (!map) return;
  if (!enabled.has(layer)) setLayer(layer, true);
  const m = markersById.get(`${kind}:${id}`);
  if (!m) return;
  map.setView(m.getLatLng(), 17);
  setTimeout(() => m.openPopup(), 250);
}

export type LocateResult = 'ok' | 'far' | 'denied' | 'unsupported';

/** Show the person's position as a blue dot. */
export function locateMe(): Promise<LocateResult> {
  return new Promise((resolve) => {
    if (!map || !('geolocation' in navigator)) return resolve('unsupported');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll: L.LatLngTuple = [pos.coords.latitude, pos.coords.longitude];
        meMarker?.remove();
        meMarker = L.circleMarker(ll, { radius: 10, color: '#fff', weight: 3, fillColor: '#3182ce', fillOpacity: 1 })
          .addTo(map!)
          .bindPopup('You are here');
        const far = map!.distance(ll, ENNIS_CENTRE) > 15000;
        if (far) {
          resolve('far');
        } else {
          map!.setView(ll, 17);
          resolve('ok');
        }
      },
      () => resolve('denied'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

export function backToCentre(): void {
  map?.setView(ENNIS_CENTRE, 16);
}
