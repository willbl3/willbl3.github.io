import './leaflet/leaflet.js';

const L = window.L;
const $ = id => document.getElementById(id);
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = '/assets/leaflet/leaflet.css';
document.head.append(css);

const palette = {
  P1D1:'#e8e8e8', P2D1:'#b8a6ce', P3D1:'#9060ad',
  P1D2:'#a2d5cd', P2D2:'#7aafba', P3D2:'#626b9f',
  P1D3:'#42a98d', P2D3:'#357f88', P3D3:'#32466e'
};
const speciesColors = {
  'Quercus virginiana':'#276c57', 'Lagerstroemia indica':'#9254a5',
  'Ulmus crassifolia':'#3275aa', 'NA':'#777777'
};
const money = n => new Intl.NumberFormat('en-US', {
  style:'currency', currency:'USD', maximumFractionDigits:0
}).format(n);
const datasets = new Map();
let map, layer, bands, campus, serial = 0;

async function data(filename) {
  if (!datasets.has(filename)) {
    const response = await fetch('/assets/data/' + filename);
    if (!response.ok) throw Error('Could not load ' + filename);
    datasets.set(filename, await response.json());
  }
  return datasets.get(filename);
}
function init() {
  map = L.map('map', {scrollWheelZoom:false, preferCanvas:true});
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution:'Tiles © Esri, USGS, NOAA and the GIS user community', maxZoom:19
  }).addTo(map).on('tileerror', () => {
    $('tiles').textContent = 'Some Esri basemap tiles could not load. The study data is still available.';
  });
  L.control.scale().addTo(map);
  $('reset').onclick = fit;
  $('overlay').onchange = overlay;
  $('year').onchange = () => display('lagos');
}
function fit() {
  if (layer) map.fitBounds(layer.getBounds(), {padding:[20,20], maxZoom:18, animate:false});
}
function overlay() {
  if (!bands) return;
  if ($('overlay').checked) {
    bands.addTo(map);
    campus.bringToFront();
  } else bands.remove();
}
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function popup(title, ...lines) {
  const el = document.createElement('div');
  el.append(node('b', title), ...lines.map(line => node('div', line)));
  return el;
}
function table(columns, rows) {
  const table = document.createElement('table');
  const header = table.createTHead().insertRow();
  for (const name of columns) header.append(node('th', name));
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
  $('data').replaceChildren(table);
  $('data').scrollTo(0, 0);
}
function housing(grid, distances) {
  layer = L.geoJSON(grid, {
    style: f => ({color:'#263d44',weight:.7,fillColor:palette[f.properties.bi_class],fillOpacity:.78}),
    onEachFeature({properties:p}, shape) {
      shape.bindPopup(popup('Grid ' + p.grid_id, p.homes.toLocaleString() + ' homes',
        'Median appraisal: ' + money(p.median_val), 'Mean appraisal: ' + money(p.mean_val),
        'Median campus distance: ' + p.median_dist.toFixed(2) + ' miles',
        'Source class: ' + p.price_level + ' / ' + p.distance_level));
      shape.on({
        mouseover: () => shape.setStyle({weight:2,fillOpacity:.95}),
        mouseout: () => layer.resetStyle(shape)
      });
    }
  });
  bands = L.geoJSON(distances, {
    style:{color:'#8c4e12',weight:2,dashArray:'6 5',fill:false},
    onEachFeature: (f,l) => l.bindPopup(popup('Campus distance band',f.properties.band,
      'Straight-line distance from the campus reference.'))
  });
  campus = L.circleMarker([30.618118359027,-96.336268475898], {
    radius:7,color:'#17231b',weight:2,fillColor:'#f9dd61',fillOpacity:1
  }).bindPopup(popup('Texas A&M campus reference','400 Bizzell St','Source: housing final report.'));
  $('info').textContent = '2025 appraisals · 86 cells · 46,430 homes in the export. The statistical report includes 46,450 homes. The 20-record difference remains unresolved.';
  const key = document.createElement('div');
  key.className = 'legend-grid';
  for (let d = 3; d >= 1; d--) {
    key.append(node('span', ['Near','Mid','Far'][d-1]));
    for (let p = 1; p <= 3; p++) {
      const square = document.createElement('i');
      square.style.background = palette['P'+p+'D'+d];
      key.append(square);
    }
  }
  for (const text of ['', 'Low', 'Mid', 'High']) key.append(node('span', text));
  const copy = node('div', 'Median appraisal → · Median campus distance ↑. Observed class ranges are $124,347–$291,229 / $291,419–$403,109 / $404,735–$944,534 and 1.10–6.92 / 7.19–10.81 / 10.94–23.20 miles. These are observed ranges, not exact thresholds. Gold marks campus. Dashed lines show separate 0–2, 2–5 and 5+ mile bands.');
  copy.className = 'legend-copy';
  $('legend').append(key,copy);
  table(['Cell','Homes','Median','Mean','Median miles','Appraisal class','Distance class'],
    grid.features.map(({properties:p}) => [p.grid_id,p.homes,money(p.median_val),
      money(p.mean_val),p.median_dist.toFixed(2),p.price_level,p.distance_level]));
}
function trees(points) {
  layer = L.featureGroup(points.map(t => L.circleMarker([t.lat,t.lng], {
    radius:5,color:'#fff',weight:1,fillColor:speciesColors[t.species] || '#c37a29',fillOpacity:.9
  }).bindPopup(popup('Tree ' + t.id,t.species,'Trunk diameter (DBH): ' + t.dbh + ' cm',
    'Quadrat: '+t.quadrat,'Latitude: '+t.lat.toFixed(6),'Longitude: '+t.lng.toFixed(6)))));
  $('info').textContent = '306 tree observations. Select a point to inspect its species, trunk diameter, quadrat and coordinates.';
  const key = document.createElement('div');
  key.className = 'map-key';
  for (const name of [...Object.keys(speciesColors),'Other recorded species']) {
    const label = node('span', name === 'NA' ? 'Species not recorded' : name);
    label.style.setProperty('--swatch',speciesColors[name] || '#c37a29');
    key.append(label);
  }
  $('legend').append(key);
  table(['Tree','Species','DBH (cm)','Quadrat','Latitude','Longitude'],
    points.map(t => [t.id,t.species,t.dbh,t.quadrat,t.lat,t.lng]));
}
function lagos(footprints) {
  const year = $('year').value;
  const area = y => footprints[y].features[0].properties.area_sqkm.toLocaleString('en-US');
  layer = L.geoJSON(footprints[year], {
    style:{color:year==='2000'?'#702b19':'#143e77',weight:1.5,
      fillColor:year==='2000'?'#e19b32':'#4caec8',fillOpacity:.55},
    onEachFeature: (f,l) => l.bindPopup(popup('Lagos · '+year, 'Mapped area: '+area(year)+' km²',
      'Source: Pair 1 physical urban footprints. Observation labels span multiple years.'))
  });
  $('info').textContent = 'Lagos · '+year+' · '+area(year)+' km² of mapped city area.';
  $('legend').textContent = 'Source: Pair 1 physical footprints. The reported areas come from the source. Coordinates are rounded to six decimals for display. Changes may include classification differences and formerly separate settlements joining the city.';
  table(['Observation','Mapped area (km²)'], ['2000','2024'].map(y => [y,area(y)]));
}

export async function display(id) {
  const request = ++serial;
  if (!map) init();
  for (const item of [layer,bands,campus]) item?.remove();
  layer = bands = campus = null;
  $('bands').hidden = id !== 'housing';
  $('period').hidden = id !== 'lagos';
  $('legend').replaceChildren();
  $('data').replaceChildren();
  $('tiles').textContent = '';
  $('info').textContent = 'Loading study…';
  const args = id === 'housing' ? await Promise.all([data('housing.geojson'),data('bands.geojson')])
    : [await data(id+'.json')];
  if (request !== serial) return;
  ({housing,trees,lagos})[id](...args);
  map.invalidateSize({pan:false});
  fit();
  layer.addTo(map);
  campus?.addTo(map);
  overlay();
}
