// Helper universel pour échapper les chaînes HTML
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
window.escapeHtml = escapeHtml;

// Modale de message personnalisée "Affinity" (remplace les alert() natifs "localhost:... indique")
const _nativeWindowAlert = typeof window.alert === 'function' ? window.alert.bind(window) : null;
const _affinityAlertQueue = [];
let _affinityAlertOpen = false;

function _renderNextAffinityAlert() {
  const modal = document.getElementById('modalAffinityAlert');
  const titleEl = document.getElementById('affinityAlertTitle');
  const msgEl = document.getElementById('affinityAlertMessage');
  const okBtn = document.getElementById('btnAffinityAlertOk');
  if (!modal || !msgEl) {
    _affinityAlertOpen = false;
    while (_affinityAlertQueue.length > 0 && _nativeWindowAlert) {
      const nextItem = _affinityAlertQueue.shift();
      _nativeWindowAlert(nextItem.message);
    }
    return;
  }
  const item = _affinityAlertQueue.shift();
  if (!item) {
    _affinityAlertOpen = false;
    modal.style.display = 'none';
    return;
  }
  _affinityAlertOpen = true;
  if (titleEl) titleEl.textContent = item.title || 'Affinity';
  msgEl.textContent = item.message;
  modal.style.display = 'flex';
  if (okBtn) setTimeout(() => okBtn.focus(), 20);
}

function showAffinityAlert(message, title = 'Affinity') {
  const text = (message === null || message === undefined) ? '' : String(message);
  if (!document.getElementById('modalAffinityAlert')) {
    if (_nativeWindowAlert) _nativeWindowAlert(text);
    return;
  }
  _affinityAlertQueue.push({ message: text, title });
  if (!_affinityAlertOpen) {
    _renderNextAffinityAlert();
  }
}

function closeAffinityAlertModal() {
  _renderNextAffinityAlert();
}

window.showAffinityAlert = showAffinityAlert;
window.closeAffinityAlertModal = closeAffinityAlertModal;
window.alert = (msg) => showAffinityAlert(msg, 'Affinity');

// Modale de confirmation personnalisée "Affinity" (remplace les confirm() natifs "localhost:... indique")
let _affinityConfirmResolver = null;
function showAffinityConfirm(message, title = 'Affinity') {
  const text = (message === null || message === undefined) ? '' : String(message);
  const modal = document.getElementById('modalAffinityConfirm');
  const titleEl = document.getElementById('affinityConfirmTitle');
  const msgEl = document.getElementById('affinityConfirmMessage');
  const okBtn = document.getElementById('btnAffinityConfirmOk');
  if (!modal || !msgEl) {
    return Promise.resolve(false);
  }
  if (_affinityConfirmResolver) {
    _affinityConfirmResolver(false);
    _affinityConfirmResolver = null;
  }
  if (titleEl) titleEl.textContent = title || 'Affinity';
  msgEl.textContent = text;
  modal.style.display = 'flex';
  if (okBtn) setTimeout(() => okBtn.focus(), 20);
  return new Promise((resolve) => {
    _affinityConfirmResolver = resolve;
  });
}

function resolveAffinityConfirm(result) {
  const modal = document.getElementById('modalAffinityConfirm');
  if (modal) modal.style.display = 'none';
  if (_affinityConfirmResolver) {
    const fn = _affinityConfirmResolver;
    _affinityConfirmResolver = null;
    fn(Boolean(result));
  }
}
window.showAffinityConfirm = showAffinityConfirm;
window.resolveAffinityConfirm = resolveAffinityConfirm;

document.addEventListener('keydown', (e) => {
  if (_affinityConfirmResolver) {
    if (e.key === 'Escape') { e.preventDefault(); resolveAffinityConfirm(false); return; }
    if (e.key === 'Enter') { e.preventDefault(); resolveAffinityConfirm(true); return; }
  }
});

document.addEventListener('keydown', (e) => {
  if (_affinityAlertOpen && (e.key === 'Escape' || e.key === 'Enter')) {
    e.preventDefault();
    closeAffinityAlertModal();
  }
});

// Helper universel pour normaliser les thématiques (fusion systématique 'Gouts' / 'Goûts')
function normalizeThematique(th) {
  if (!th) return '';
  const s = String(th).trim();
  if (s.toLowerCase() === 'gouts' || s.toLowerCase() === 'goûts') {
    return 'Goûts';
  }
  return s;
}
window.normalizeThematique = normalizeThematique;

// Référentiels canoniques uniques pour tous les regroupements (Questionnaires, Banque, Arbitrage, Matrices & Statistiques)
const AFFINITY_CLASSE_LABELS = {
  0: '0 - Non définies',
  1: '1 - Au quotidien',
  2: '2 - Personnelles',
  3: '3 - Intimes',
  4: '4 - Privées',
  5: '5 - A caractère sexuel',
  8: '8 - Identité',
  9: '9 - Interdits / Fantasmes'
};
const AFFINITY_CLASSE_LONG_LABELS = {
  0: 'Catégorie 0 - Non définies',
  1: 'Catégorie 1 - Au quotidien',
  2: 'Catégorie 2 - Personnelles',
  3: 'Catégorie 3 - Intimes',
  4: 'Catégorie 4 - Privées',
  5: 'Catégorie 5 - A caractère sexuel',
  8: 'Catégorie 8 - Identité',
  9: 'Catégorie 9 - Interdits / Fantasmes'
};
const AFFINITY_CIBLE_LABELS = {
  0: '0 - Mixte (Tous)',
  1: '1 - Hommes',
  2: '2 - Femmes'
};
const AFFINITY_TYPE_LABELS = {
  M: 'M - Multi-Axes (V-A-D-P)',
  G: 'G - Goût Unique',
  P: 'P - Sur Moi (Personnelles)',
  T: "T - Sur l'Autre (Tolérance)"
};
window.AFFINITY_CLASSE_LABELS = AFFINITY_CLASSE_LABELS;
window.AFFINITY_CLASSE_LONG_LABELS = AFFINITY_CLASSE_LONG_LABELS;
window.AFFINITY_CIBLE_LABELS = AFFINITY_CIBLE_LABELS;
window.AFFINITY_TYPE_LABELS = AFFINITY_TYPE_LABELS;

/**
 * Met à jour dynamiquement des listes <select> dépendantes (filtres en cascade).
 * Pour chaque filtre, ne conserve que les valeurs réellement présentes compte tenu
 * des autres sélections actives, et réinitialise sur 'ALL' toute sélection aval
 * devenue incompatible avec le filtre venant d'être modifié.
 */
function refreshCascadingFilters(pool, specs, changedKey = null) {
  const safePool = Array.isArray(pool) ? pool : [];
  const vals = {};
  const els = {};

  specs.forEach(sp => {
    const el = document.getElementById(sp.elId);
    els[sp.key] = el;
    vals[sp.key] = el ? (el.value || 'ALL') : 'ALL';
  });

  const itemMatchesSpec = (q, sp, v) => {
    if (!v || v === 'ALL') return true;
    if (typeof sp.match === 'function') return sp.match(q, v);
    return String(sp.getValue(q)) === String(v);
  };

  const filterPoolExcluding = (excludeSet) => {
    return safePool.filter(q => {
      for (const sp of specs) {
        if (excludeSet.has(sp.key)) continue;
        const v = vals[sp.key];
        if (!v || v === 'ALL') continue;
        if (!itemMatchesSpec(q, sp, v)) return false;
      }
      return true;
    });
  };

  // Si l'utilisateur vient de changer un filtre, réinitialiser d'abord les filtres incompatibles avec ce changement
  if (changedKey) {
    const changedSpec = specs.find(s => s.key === changedKey);
    const changedVal = vals[changedKey];
    if (changedSpec && changedVal && changedVal !== 'ALL') {
      // Si changement de thématique, remettre à zéro le sujet s'il n'appartient pas à cette thématique
      if (changedKey === 'thematique' && vals.sujet && vals.sujet !== 'ALL') {
        const hasSujetInThema = safePool.some(q =>
          itemMatchesSpec(q, changedSpec, changedVal) &&
          String(q.sujet || '').trim() === String(vals.sujet)
        );
        if (!hasSujetInThema) vals.sujet = 'ALL';
      }
      // Vérifier l'intersection globale ; si vide, relâcher les autres filtres incompatibles du plus aval au plus amont
      const allMatched = filterPoolExcluding(new Set());
      if (allMatched.length === 0) {
        const changedPool = safePool.filter(q => itemMatchesSpec(q, changedSpec, changedVal));
        if (changedPool.length > 0) {
          for (let i = specs.length - 1; i >= 0; i--) {
            const sp = specs[i];
            if (sp.key === changedKey || vals[sp.key] === 'ALL') continue;
            const stillEmpty = filterPoolExcluding(new Set()).length === 0;
            if (stillEmpty) {
              const okWithChanged = changedPool.some(q => itemMatchesSpec(q, sp, vals[sp.key]));
              if (!okWithChanged || filterPoolExcluding(new Set()).length === 0) {
                vals[sp.key] = 'ALL';
              }
            }
          }
        }
      }
    }
  }

  // Stabilisation en cascade (max 3 passes) pour les filtres à options dynamiques
  for (let pass = 0; pass < 3; pass++) {
    let anyReset = false;
    for (const sp of specs) {
      if (sp.dynamic === false || !els[sp.key]) continue;
      const exclude = new Set([sp.key]);
      if (sp.key === 'thematique') exclude.add('sujet');
      const subPool = filterPoolExcluding(exclude);
      const avail = new Set();
      subPool.forEach(q => {
        const raw = sp.getValue(q);
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
          avail.add(String(raw));
        }
      });
      if (vals[sp.key] !== 'ALL' && !avail.has(String(vals[sp.key]))) {
        vals[sp.key] = 'ALL';
        anyReset = true;
      }
    }
    if (!anyReset) break;
  }

  // Mise à jour DOM de chaque <select>
  specs.forEach(sp => {
    const el = els[sp.key];
    if (!el) return;
    const exclude = new Set([sp.key]);
    if (sp.key === 'thematique') exclude.add('sujet');
    const subPool = filterPoolExcluding(exclude);

    if (sp.dynamic === false) {
      if (typeof sp.updateStaticOptions === 'function') {
        sp.updateStaticOptions(el, subPool, vals[sp.key]);
      }
      el.value = vals[sp.key] || 'ALL';
      return;
    }

    const existingAllOpt = el.querySelector('option[value="ALL"]');
    const fallbackAll = existingAllOpt ? existingAllOpt.textContent : 'Tous';

    const mapItems = new Map();
    subPool.forEach(q => {
      const raw = sp.getValue(q);
      if (raw === undefined || raw === null || String(raw).trim() === '') return;
      const keyStr = String(raw);
      if (!mapItems.has(keyStr)) mapItems.set(keyStr, []);
      mapItems.get(keyStr).push(q);
    });

    let keys = Array.from(mapItems.keys());
    if (typeof sp.sortKeys === 'function') {
      keys = sp.sortKeys(keys, mapItems);
    } else {
      keys.sort((a, b) => a.localeCompare(b, 'fr'));
    }

    const allLabel = typeof sp.allLabel === 'function'
      ? sp.allLabel(keys.length, subPool.length)
      : (sp.allLabel || fallbackAll);

    let html = `<option value="ALL">${escapeHtml(allLabel)}</option>`;
    keys.forEach(k => {
      const label = typeof sp.getLabel === 'function' ? sp.getLabel(k, mapItems.get(k)) : k;
      html += `<option value="${escapeHtml(k)}">${escapeHtml(label)}</option>`;
    });
    el.innerHTML = html;
    el.value = (vals[sp.key] && mapItems.has(String(vals[sp.key]))) ? String(vals[sp.key]) : 'ALL';
  });

  return vals;
}
window.refreshCascadingFilters = refreshCascadingFilters;

// Helpers d'identification et d'affichage homogène des profils générés par l'IA
function isAiProfile(p) {
  if (!p) return false;
  return Boolean(
    p.is_ai ||
    String(p.code_profil || '').startsWith('AFF-IA-') ||
    p.avatar === 'IA' ||
    String(p.pseudo || '').includes('[IA]')
  );
}

function getIaBadgeHtml(p, compact = false) {
  if (!isAiProfile(p)) return '';
  const extraStyle = compact ? ' style="font-size:10px; padding:1px 6px;"' : '';
  return `<span class="role-badge ia"${extraStyle} title="Profil généré par l'Intelligence Artificielle">🤖 IA</span>`;
}

function getRoleBadgesHtml(p, { compact = false, includeAdminRoleName = false } = {}) {
  if (!p) return '';
  const role = p.role || 'guest';
  const extraStyle = compact ? ' style="font-size:10px; padding:1px 6px;"' : '';
  let roleHtml = '';
  if (role === 'admin') {
    roleHtml = `<span class="role-badge admin"${extraStyle}>${includeAdminRoleName ? '👑 Administrateur' : '👑 Admin'}</span>`;
  } else if (role === 'subscriber') {
    roleHtml = `<span class="role-badge subscriber"${extraStyle}>⭐ Abonné</span>`;
  } else {
    roleHtml = `<span class="role-badge guest"${extraStyle}>👤 Invité</span>`;
  }
  const iaHtml = getIaBadgeHtml(p, compact);
  return iaHtml ? `${roleHtml} ${iaHtml}` : roleHtml;
}

function getRoleTextSuffix(p) {
  return isAiProfile(p) ? ' • 🤖 IA' : '';
}

function syncIaBadgeEl(elId, prof) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (isAiProfile(prof)) {
    el.style.display = 'inline-flex';
    el.innerHTML = '🤖 IA';
    el.title = 'Profil généré par l\'Intelligence Artificielle';
  } else {
    el.style.display = 'none';
  }
}

// Helpers pour calcul d'âge et validation de cohérence
function calculateAgeFromBirthDate(birthDateStr) {
  if (!birthDateStr || !String(birthDateStr).trim()) return { age: null, error: null };
  const str = String(birthDateStr).trim();
  let bdate;
  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 3) {
      bdate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    }
  } else {
    const parts = str.split('-');
    if (parts.length === 3) {
      bdate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
  }
  if (!bdate || isNaN(bdate.getTime())) return { age: null, error: 'Date invalide.' };
  const today = new Date();
  if (bdate > today) return { age: null, error: '⚠️ La date de naissance ne peut pas être dans le futur.' };
  let age = today.getFullYear() - bdate.getFullYear();
  const m = today.getMonth() - bdate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < bdate.getDate())) {
    age--;
  }
  if (age < 18) return { age, error: '⚠️ Âge minimum requis : 18 ans pour s\'inscrire.' };
  if (age > 120) return { age, error: '⚠️ Date de naissance incohérente (âge > 120 ans).' };
  return { age, error: null };
}

function updateDateInputAgeFeedback(inputEl, badgeEl, feedbackEl) {
  if (!inputEl) return;
  const res = calculateAgeFromBirthDate(inputEl.value);
  if (!inputEl.value) {
    if (badgeEl) badgeEl.style.display = 'none';
    if (feedbackEl) {
      feedbackEl.style.display = 'none';
      feedbackEl.textContent = '';
    }
    return;
  }
  if (res.error) {
    if (badgeEl) badgeEl.style.display = 'none';
    if (feedbackEl) {
      feedbackEl.style.display = 'block';
      feedbackEl.textContent = res.error;
    }
  } else {
    if (badgeEl) {
      badgeEl.style.display = 'inline-block';
      badgeEl.textContent = `🎂 ${res.age} ans`;
    }
    if (feedbackEl) {
      feedbackEl.style.display = 'none';
      feedbackEl.textContent = '';
    }
  }
}

function setupBirthDateValidation() {
  const ckpBirth = document.getElementById('ckpInputBirth');
  const ckpBadge = document.getElementById('ckpAgeBadge');
  const ckpFeed = document.getElementById('ckpAgeFeedback');
  if (ckpBirth) {
    ckpBirth.addEventListener('input', () => updateDateInputAgeFeedback(ckpBirth, ckpBadge, ckpFeed));
    ckpBirth.addEventListener('change', () => updateDateInputAgeFeedback(ckpBirth, ckpBadge, ckpFeed));
  }

  const idBirth = document.getElementById('idDateNaiss');
  const idBadge = document.getElementById('modalAgeBadge');
  const idFeed = document.getElementById('modalAgeFeedback');
  if (idBirth) {
    idBirth.addEventListener('input', () => updateDateInputAgeFeedback(idBirth, idBadge, idFeed));
    idBirth.addEventListener('change', () => updateDateInputAgeFeedback(idBirth, idBadge, idFeed));
  }
}

// Référentiel des départements français
const FRENCH_DEPARTMENTS_LIST = [
  { code: "01", name: "Ain" }, { code: "02", name: "Aisne" }, { code: "03", name: "Allier" },
  { code: "04", name: "Alpes-de-Haute-Provence" }, { code: "05", name: "Hautes-Alpes" },
  { code: "06", name: "Alpes-Maritimes" }, { code: "07", name: "Ardèche" }, { code: "08", name: "Ardennes" },
  { code: "09", name: "Ariège" }, { code: "10", name: "Aube" }, { code: "11", name: "Aude" },
  { code: "12", name: "Aveyron" }, { code: "13", name: "Bouches-du-Rhône" }, { code: "14", name: "Calvados" },
  { code: "15", name: "Cantal" }, { code: "16", name: "Charente" }, { code: "17", name: "Charente-Maritime" },
  { code: "18", name: "Cher" }, { code: "19", name: "Corrèze" }, { code: "2A", name: "Corse-du-Sud" },
  { code: "2B", name: "Haute-Corse" }, { code: "21", name: "Côte-d'Or" }, { code: "22", name: "Côtes-d'Armor" },
  { code: "23", name: "Creuse" }, { code: "24", name: "Dordogne" }, { code: "25", name: "Doubs" },
  { code: "26", name: "Drôme" }, { code: "27", name: "Eure" }, { code: "28", name: "Eure-et-Loir" },
  { code: "29", name: "Finistère" }, { code: "30", name: "Gard" }, { code: "31", name: "Haute-Garonne" },
  { code: "32", name: "Gers" }, { code: "33", name: "Gironde" }, { code: "34", name: "Hérault" },
  { code: "35", name: "Ille-et-Vilaine" }, { code: "36", name: "Indre" }, { code: "37", name: "Indre-et-Loire" },
  { code: "38", name: "Isère" }, { code: "39", name: "Jura" }, { code: "40", name: "Landes" },
  { code: "41", name: "Loir-et-Cher" }, { code: "42", name: "Loire" }, { code: "43", name: "Haute-Loire" },
  { code: "44", name: "Loire-Atlantique" }, { code: "45", name: "Loiret" }, { code: "46", name: "Lot" },
  { code: "47", name: "Lot-et-Garonne" }, { code: "48", name: "Lozère" }, { code: "49", name: "Maine-et-Loire" },
  { code: "50", name: "Manche" }, { code: "51", name: "Marne" }, { code: "52", name: "Haute-Marne" },
  { code: "53", name: "Mayenne" }, { code: "54", name: "Meurthe-et-Moselle" }, { code: "55", name: "Meuse" },
  { code: "56", name: "Morbihan" }, { code: "57", name: "Moselle" }, { code: "58", name: "Nièvre" },
  { code: "59", name: "Nord" }, { code: "60", name: "Oise" }, { code: "61", name: "Orne" },
  { code: "62", name: "Pas-de-Calais" }, { code: "63", name: "Puy-de-Dôme" }, { code: "64", name: "Pyrénées-Atlantiques" },
  { code: "65", name: "Hautes-Pyrénées" }, { code: "66", name: "Pyrénées-Orientales" }, { code: "67", name: "Bas-Rhin" },
  { code: "68", name: "Haut-Rhin" }, { code: "69", name: "Rhône" }, { code: "70", name: "Haute-Saône" },
  { code: "71", name: "Saône-et-Loire" }, { code: "72", name: "Sarthe" }, { code: "73", name: "Savoie" },
  { code: "74", name: "Haute-Savoie" }, { code: "75", name: "Paris" }, { code: "76", name: "Seine-Maritime" },
  { code: "77", name: "Seine-et-Marne" }, { code: "78", name: "Yvelines" }, { code: "79", name: "Deux-Sèvres" },
  { code: "80", name: "Somme" }, { code: "81", name: "Tarn" }, { code: "82", name: "Tarn-et-Garonne" },
  { code: "83", name: "Var" }, { code: "84", name: "Vaucluse" }, { code: "85", name: "Vendée" },
  { code: "86", name: "Vienne" }, { code: "87", name: "Haute-Vienne" }, { code: "88", name: "Vosges" },
  { code: "89", name: "Yonne" }, { code: "90", name: "Territoire de Belfort" }, { code: "91", name: "Essonne" },
  { code: "92", name: "Hauts-de-Seine" }, { code: "93", name: "Seine-Saint-Denis" }, { code: "94", name: "Val-de-Marne" },
  { code: "95", name: "Val-d'Oise" }, { code: "971", name: "Guadeloupe" }, { code: "972", name: "Martinique" },
  { code: "973", name: "Guyane" }, { code: "974", name: "La Réunion" }, { code: "976", name: "Mayotte" }
];

const FRENCH_CITIES_MAP = {
  "paris": "75", "marseille": "13", "lyon": "69", "toulouse": "31", "nice": "06",
  "nantes": "44", "montpellier": "34", "strasbourg": "67", "bordeaux": "33", "lille": "59",
  "rennes": "35", "reims": "51", "toulon": "83", "saint-etienne": "42", "le havre": "76",
  "grenoble": "38", "dijon": "21", "angers": "49", "nimes": "30", "villeurbanne": "69",
  "clermont-ferrand": "63", "le mans": "72", "aix-en-provence": "13", "brest": "29", "tours": "37",
  "amiens": "80", "limoges": "87", "annecy": "74", "perpignan": "66", "boulogne-billancourt": "92",
  "metz": "57", "besancon": "25", "orleans": "45", "saint-denis": "93", "argenteuil": "95",
  "rouen": "76", "montreuil": "93", "mulhouse": "68", "caen": "14", "nancy": "54",
  "tourcoing": "59", "roubaix": "59", "nanterre": "92", "vitry-sur-seine": "94", "creteil": "94",
  "avignon": "84", "poitiers": "86", "courbevoie": "92", "versailles": "78", "colombes": "92",
  "asnieres-sur-seine": "92", "aulnay-sous-bois": "93", "saint-maur-des-fosses": "94", "rueil-malmaison": "92",
  "champigny-sur-marne": "94", "aubervilliers": "93", "antibes": "06", "la rochelle": "17", "cannes": "06",
  "calais": "62", "saint-nazaire": "44", "colmar": "68", "dunkerque": "59", "bourges": "18",
  "valence": "26", "quimper": "29", "ajaccio": "2A", "bastia": "2B", "cayenne": "973",
  "fort-de-france": "972", "saint-denis-de-la-reunion": "974", "mamoudzou": "976",
  "neuilly-sur-seine": "92", "levallois-perret": "92", "issy-les-moulineaux": "92", "antony": "92",
  "clichy": "92", "pantin": "93", "bobigny": "93", "bondy": "93", "fontenay-sous-bois": "94",
  "ivry-sur-seine": "94", "villejuif": "94", "maisons-alfort": "94", "cergy": "95", "sarcelles": "95",
  "evry": "91", "corbeil-essonnes": "91", "massy": "91", "meaux": "77", "cheles": "77", "melun": "77",
  "pau": "64", "bayonne": "64", "tarbes": "65", "montauban": "82", "albi": "81", "rodez": "12",
  "carcassonne": "11", "narbonne": "11", "beziers": "34", "sete": "34", "arles": "13",
  "hyeres": "83", "frejus": "83", "grasse": "06", "cagnes-sur-mer": "06", "gap": "05", "digne-les-bains": "04",
  "chambery": "73", "vienne": "38", "roanne": "42", "bourg-en-bresse": "01",
  "auxerre": "89", "nevers": "58", "macon": "71", "chalon-sur-saone": "71", "belfort": "90",
  "vesoul": "70", "lons-le-saunier": "39", "dole": "39", "epinal": "88", "thionville": "57",
  "bar-le-duc": "55", "verdun": "55", "charleville-mezieres": "08", "troyes": "10", "chalons-en-champagne": "51",
  "chaumont": "52", "beauvais": "60", "compiegne": "60", "creil": "60", "laon": "02", "saint-quentin": "02",
  "soissons": "02", "arras": "62", "boulogne-sur-mer": "62", "lens": "62", "douai": "59", "valenciennes": "59",
  "evreux": "27", "dieppe": "76", "cherbourg": "50", "saint-lo": "50", "alencon": "61",
  "chartres": "28", "dreux": "28", "blois": "41", "chateauroux": "36",
  "saint-brieuc": "22", "lorient": "56", "vannes": "56", "saint-malo": "35", "laval": "53",
  "cholet": "49", "la roche-sur-yon": "85", "niort": "79", "angouleme": "16", "saintes": "17",
  "chatellerault": "86", "gueret": "23", "tulle": "19", "brive-la-gaillarde": "19", "perigueux": "24",
  "bergerac": "24", "agen": "47", "villeneuve-sur-lot": "47", "mont-de-marsan": "40", "dax": "40", "auch": "32"
};

function stripAccents(str) {
  if (!str) return '';
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function checkHabiteCommuneCoherence() {
  const paysEl = document.getElementById('ckpHabitePays');
  const selDeptEl = document.getElementById('ckpHabiteRegionSelect');
  const communeEl = document.getElementById('ckpHabiteCommune');
  const feedbackEl = document.getElementById('ckpCommuneFeedback');

  if (!feedbackEl) return;

  const pays = paysEl ? paysEl.value : 'France';
  if (pays !== 'France') {
    feedbackEl.style.display = 'none';
    feedbackEl.textContent = '';
    return;
  }

  const deptVal = selDeptEl ? selDeptEl.value : '';
  const communeVal = communeEl ? communeEl.value.trim() : '';

  if (!deptVal || !communeVal) {
    feedbackEl.style.display = 'none';
    feedbackEl.textContent = '';
    return;
  }

  const deptCodeMatch = deptVal.match(/^(\d{2,3}|2A|2B)/i);
  const deptCode = deptCodeMatch ? deptCodeMatch[1].toUpperCase() : '';

  // 1. Code postal dans la commune
  const cpMatch = communeVal.match(/\b(\d{5})\b/);
  if (cpMatch) {
    const cp = cpMatch[1];
    const cpDept = (cp.startsWith('97') || cp.startsWith('98')) ? cp.substring(0, 3) : cp.substring(0, 2);
    if (cpDept.startsWith('20')) {
      if (deptCode !== '2A' && deptCode !== '2B') {
        feedbackEl.style.display = 'block';
        feedbackEl.className = 'ckp-commune-feedback warning';
        feedbackEl.textContent = `⚠️ Incohérence : le code postal ${cp} correspond à la Corse (2A/2B), or vous avez sélectionné ${deptVal}.`;
        return;
      }
    } else if (cpDept !== deptCode) {
      const targetDept = FRENCH_DEPARTMENTS_LIST.find(d => d.code === cpDept);
      const targetName = targetDept ? `${targetDept.code} - ${targetDept.name}` : cpDept;
      feedbackEl.style.display = 'block';
      feedbackEl.className = 'ckp-commune-feedback warning';
      feedbackEl.textContent = `⚠️ Incohérence : le code postal ${cp} correspond au département ${targetName}, or vous avez sélectionné ${deptVal}.`;
      return;
    }
  }

  // 2. Ville connue dans le dictionnaire
  const cleanCommune = stripAccents(communeVal);
  for (const [cityName, cityDept] of Object.entries(FRENCH_CITIES_MAP)) {
    if (cleanCommune === cityName || cleanCommune.startsWith(cityName + " ") || cleanCommune.endsWith(" " + cityName)) {
      if (cityDept !== deptCode) {
        const realDept = FRENCH_DEPARTMENTS_LIST.find(d => d.code === cityDept);
        const realName = realDept ? `${realDept.code} - ${realDept.name}` : cityDept;
        feedbackEl.style.display = 'block';
        feedbackEl.className = 'ckp-commune-feedback warning';
        feedbackEl.textContent = `⚠️ Incohérence : la commune '${communeVal}' est rattachée au département ${realName}, or vous avez sélectionné ${deptVal}.`;
        return;
      } else {
        feedbackEl.style.display = 'block';
        feedbackEl.className = 'ckp-commune-feedback success';
        feedbackEl.textContent = `✓ Commune cohérente avec le département ${deptVal}.`;
        return;
      }
    }
  }

  feedbackEl.style.display = 'block';
  feedbackEl.className = 'ckp-commune-feedback success';
  feedbackEl.textContent = `✓ Commune enregistrée pour le département ${deptVal}.`;
}

function checkProfileCompleteness() {
  const banner = document.getElementById('ckpCompletenessStatus');
  const titleEl = document.getElementById('ckpStatusTitle');
  const iconEl = document.getElementById('ckpStatusIcon');
  const btnInfo = document.getElementById('btnOpenCompletenessModal');
  const fullNameEl = document.getElementById('myProfileFullName');

  if (!banner) return;

  const pseudo = document.getElementById('ckpInputPseudo')?.value.trim();
  const sexeVal = document.getElementById('ckpSelectSexe')?.value;
  const sexe = (sexeVal === '1' || sexeVal === '2');
  const birth = document.getElementById('ckpInputBirth')?.value.trim();
  const habPays = document.getElementById('ckpHabitePays')?.value.trim();
  const habDept = (document.getElementById('ckpHabiteRegionSelect')?.value.trim() || document.getElementById('ckpHabiteRegionText')?.value.trim() || document.getElementById('ckpHabiteRegion')?.value.trim());
  const habCommune = document.getElementById('ckpHabiteCommune')?.value.trim();
  const rechercheDe = document.getElementById('ckpSelectRecherche')?.value.trim();
  const bio = document.getElementById('ckpInputBio')?.value.trim();

  // Mise à jour en direct du pseudo affiché dans l'en-tête du cockpit
  if (fullNameEl) {
    const computedName = pseudo || getActiveProfile()?.pseudo || 'Non renseigné';
    fullNameEl.textContent = computedName;
  }

  const missing = [];
  if (!pseudo) missing.push("Pseudo public");
  if (!sexe) missing.push("Sexe (Homme / Femme)");
  if (!birth) missing.push("Date de naissance");
  if (!habPays || !habDept || !habCommune) {
    const sub = [];
    if (!habPays) sub.push("Pays");
    if (!habDept) sub.push("Département");
    if (!habCommune) sub.push("Commune");
    missing.push(`Lieu de résidence (${sub.join(', ')})`);
  }
  if (!rechercheDe) missing.push("À la recherche de");
  if (!bio) missing.push("Présentation");

  const curProf = getActiveProfile();

  // Pour un Administrateur : ne répond pas aux questions, statut de supervision sans avertissement
  if (curProf && curProf.role === 'admin') {
    banner.className = 'ckp-completeness-status complete';
    banner.style.background = 'rgba(14, 165, 233, 0.12)';
    banner.style.border = '1px solid rgba(14, 165, 233, 0.3)';
    if (iconEl) iconEl.textContent = '👑';
    if (titleEl) {
      titleEl.textContent = 'Compte Administrateur (Superviseur Système)';
      titleEl.style.color = '#38bdf8';
    }
    if (btnInfo) btnInfo.style.display = 'none';
    return;
  }

  // Condition stricte pour les membres : 100% dans "+ sur vous" ET 100% dans "+ sur l'autre" (Classe 0 - Identité)
  let identityComplete = true;
  const selfPct = state.selfCompletionPct ?? 0;
  const partnerPct = state.partnerCompletionPct ?? 0;

  if (selfPct < 100 || partnerPct < 100) {
    identityComplete = false;
  }

  state.currentMissingFields = missing;
  state.currentSelfPct = selfPct;
  state.currentPartnerPct = partnerPct;

  if (missing.length === 0 && identityComplete) {
    banner.className = 'ckp-completeness-status complete';
    banner.style.background = '';
    banner.style.border = '';
    if (iconEl) iconEl.textContent = '✅';
    if (titleEl) {
      titleEl.textContent = 'Profil complété';
      titleEl.style.color = '';
    }
    if (btnInfo) btnInfo.style.display = 'none';
  } else {
    banner.className = 'ckp-completeness-status incomplete';
    banner.style.background = '';
    banner.style.border = '';
    if (iconEl) iconEl.textContent = '⚠️';
    if (titleEl) {
      titleEl.textContent = 'Profil à compléter';
      titleEl.style.color = '';
    }
    if (btnInfo) btnInfo.style.display = 'inline-flex';
  }
}

function openProfileCompletenessModal() {
  const modal = document.getElementById('modalProfileCompletenessInfo');
  const container = document.getElementById('completenessModalList');
  if (!modal || !container) return;

  const missing = state.currentMissingFields || [];
  const selfPct = state.currentSelfPct ?? 0;
  const partnerPct = state.currentPartnerPct ?? 0;

  if (missing.length === 0 && selfPct >= 100 && partnerPct >= 100) {
    container.innerHTML = `
      <div style="text-align: center; padding: 12px;">
        <span style="font-size: 32px; display: block; margin-bottom: 6px;">🎉</span>
        <strong style="color: #34d399; font-size: 1rem;">Votre profil est 100% complété !</strong>
        <p style="margin-top: 6px; font-size: 0.85rem; color: var(--text-dim);">
          Toutes les informations obligatoires et les questionnaires d'identité sont validés.
        </p>
      </div>
    `;
  } else {
    let html = '<ul style="margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 8px;">';
    if (missing.length > 0) {
      html += `<li><strong>Champs obligatoires (*) non renseignés :</strong><br><span style="color: #f87171;">${missing.join(', ')}</span></li>`;
    }
    if (selfPct < 100) {
      html += `<li><strong>Questionnaire « + sur vous » :</strong> <span style="color: #fbbf24;">${selfPct}%</span> complété (100% requis)</li>`;
    }
    if (partnerPct < 100) {
      html += `<li><strong>Questionnaire « + sur l'autre » :</strong> <span style="color: #fbbf24;">${partnerPct}%</span> complété (100% requis)</li>`;
    }
    html += '</ul>';
    container.innerHTML = html;
  }

  modal.style.display = 'flex';
}
window.openProfileCompletenessModal = openProfileCompletenessModal;

function onHabitePaysChange() {
  const paysEl = document.getElementById('ckpHabitePays');
  const selDeptEl = document.getElementById('ckpHabiteRegionSelect');
  const txtDeptEl = document.getElementById('ckpHabiteRegionText');
  const hiddenDeptEl = document.getElementById('ckpHabiteRegion');

  if (!paysEl) return;
  const isFrance = paysEl.value === 'France';

  if (selDeptEl && txtDeptEl) {
    if (isFrance) {
      selDeptEl.style.display = 'block';
      txtDeptEl.style.display = 'none';
      if (hiddenDeptEl) hiddenDeptEl.value = selDeptEl.value;
    } else {
      selDeptEl.style.display = 'none';
      txtDeptEl.style.display = 'block';
      if (hiddenDeptEl) hiddenDeptEl.value = txtDeptEl.value;
    }
  }
  checkHabiteCommuneCoherence();
  checkProfileCompleteness();
}

function setupGeographicAndCompletenessListeners() {
  const paysEl = document.getElementById('ckpHabitePays');
  const selDeptEl = document.getElementById('ckpHabiteRegionSelect');
  const txtDeptEl = document.getElementById('ckpHabiteRegionText');
  const hiddenDeptEl = document.getElementById('ckpHabiteRegion');
  const communeEl = document.getElementById('ckpHabiteCommune');

  if (paysEl) paysEl.addEventListener('change', onHabitePaysChange);

  if (selDeptEl) {
    selDeptEl.addEventListener('change', () => {
      if (hiddenDeptEl) hiddenDeptEl.value = selDeptEl.value;
      checkHabiteCommuneCoherence();
      checkProfileCompleteness();
    });
  }

  if (txtDeptEl) {
    txtDeptEl.addEventListener('input', () => {
      if (hiddenDeptEl) hiddenDeptEl.value = txtDeptEl.value;
      checkProfileCompleteness();
    });
  }

  if (communeEl) {
    communeEl.addEventListener('input', () => {
      checkHabiteCommuneCoherence();
      checkProfileCompleteness();
    });
    communeEl.addEventListener('change', () => {
      checkHabiteCommuneCoherence();
      checkProfileCompleteness();
    });
  }

  const reqIds = ['ckpInputPseudo', 'ckpSelectSexe', 'ckpInputBirth', 'ckpSelectSituationFamille', 'ckpSelectRecherche', 'ckpInputBio'];
  reqIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', checkProfileCompleteness);
      el.addEventListener('change', checkProfileCompleteness);
    }
  });
}

// ==========================================================================
// MODULE IDENTITÉ & CARACTÉRISTIQUES (CLASSE 0 : + SUR VOUS & + SUR L'AUTRE)
// ==========================================================================

async function loadIdentityAnswers(profileId) {
  if (!profileId) return;
  try {
    const res = await fetch(`${API_BASE}/api/profiles/${profileId}/identity-answers`);
    if (!res.ok) return;
    const data = await res.json();
    state.identityQuestionsSelf = data.questions_self || data.questions || [];
    state.identityQuestionsPartner = data.questions_partner || data.questions || [];
    state.identityQuestions = state.identityQuestionsSelf;
    state.identityAnswersSelf = data.self || {};
    state.identityAnswersPartner = data.partner || {};
    state.selfCompletionPct = data.self_completion_pct || 0;
    state.partnerCompletionPct = data.partner_completion_pct || 0;

    updateIdentityCompletionBadge();
  } catch (err) {
    console.error("Erreur chargement identité :", err);
  }
}

function updateIdentityCompletionBadge() {
  const badgeTopSelf = document.getElementById('ckpIdentityCompletionTop');
  const badgeTopPartner = document.getElementById('ckpPartnerCompletionTop');
  const deckBadgeSelf = document.getElementById('deckBadgeSelf');
  const deckBadgePartner = document.getElementById('deckBadgePartner');

  const sPct = state.selfCompletionPct ?? 0;
  const pPct = state.partnerCompletionPct ?? 0;

  if (badgeTopSelf) badgeTopSelf.textContent = `${sPct}%`;
  if (badgeTopPartner) badgeTopPartner.textContent = `${pPct}%`;
  if (deckBadgeSelf) deckBadgeSelf.textContent = `${sPct}%`;
  if (deckBadgePartner) deckBadgePartner.textContent = `${pPct}%`;

  // Synchronisation bannière de complétude de la fiche
  checkProfileCompleteness();
}

async function openIdentityDeck(mode = 'self', targetProfileId = null) {
  const curProf = getActiveProfile();
  const ckpVal = document.getElementById('ckpProfileId')?.value;
  const ckpId = ckpVal ? Number(ckpVal) : null;
  const profId = targetProfileId || (ckpId && !isNaN(ckpId) ? ckpId : null) || (curProf ? curProf.id : state.activeProfileId) || 1;

  const targetProf = state.profiles ? state.profiles.find(p => p.id === profId) : null;
  if (targetProf && targetProf.role === 'admin') {
    showToast("👑 En tant qu'administrateur, vous supervisez le système et ne répondez pas aux questionnaires.");
    return;
  }

  state.identityDeckMode = mode || 'self';
  const modal = document.getElementById('modalIdentityDeck');
  if (!modal) {
    console.error("modalIdentityDeck introuvable dans le DOM");
    return;
  }

  // Fermer les autres modales pour éviter les chevauchements
  closeModals();
  modal.style.display = 'flex';

  // Affichage d'un état de chargement propre si les questions ne sont pas encore prêtes
  const container = document.getElementById('identityDeckQuestionsContainer');
  if (container && (!state.identityQuestionsSelf || state.identityQuestionsSelf.length === 0)) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:var(--text-dim);">
        <div style="font-size:28px; margin-bottom:10px;">⏳</div>
        <p>Chargement des caractéristiques personnelles...</p>
      </div>
    `;
  }

  // Rechargement systématique pour avoir l'état frais du profil actif
  await loadIdentityAnswers(profId);

  switchIdentityDeckTab(state.identityDeckMode);
  if (typeof syncClioOptionUi === 'function') syncClioOptionUi();
}

function switchIdentityDeckTab(mode) {
  state.identityDeckMode = mode;
  const btnSelf = document.getElementById('btnTabIdentitySelf');
  const btnPartner = document.getElementById('btnTabIdentityPartner');
  const titleEl = document.getElementById('identityDeckTitle');
  const bannerEl = document.getElementById('deckIntroBanner');

  if (btnSelf) btnSelf.classList.toggle('active', mode === 'self');
  if (btnPartner) btnPartner.classList.toggle('active', mode === 'partner');

  if (mode === 'self') {
    if (titleEl) titleEl.innerHTML = `💎 Vos Caractéristiques Personnelles &bull; <em>+ sur moi</em>`;
    if (bannerEl) bannerEl.innerHTML = `<span>👤</span> Renseignez votre valeur exacte ou sélectionnez l'option qui vous correspond le mieux pour chaque caractéristique.`;
  } else {
    if (titleEl) titleEl.innerHTML = `💎 Critères & Tolérances chez l'Autre &bull; <em>+ sur l'autre</em>`;
    if (bannerEl) bannerEl.innerHTML = `<span>👥</span> Définissez vos tolérances chez l'autre (plage Min/Max ou options cochées). Cochez <strong>« Ouvert(e) à tout »</strong> si ce critère n'a pas d'importance pour vous.`;
  }

  renderIdentityDeckQuestions();
}

function getExpectedPartnerCible(prof) {
  const sexe = Number(prof?.sexe ?? 0);
  const orientRaw = (document.getElementById('ckpSelectOrientation')?.value ?? prof?.orientation_sexuelle ?? '').trim().toLowerCase();
  if (!sexe || !orientRaw) return 0; // 0 = toutes cibles (0, 1, 2)
  if (orientRaw.startsWith('hétéro') || orientRaw.startsWith('hetero')) {
    return sexe === 1 ? 2 : (sexe === 2 ? 1 : 0);
  }
  if (orientRaw.startsWith('homo')) {
    return sexe === 1 ? 1 : (sexe === 2 ? 2 : 0);
  }
  // Bisexuel(le), Pansexuel(le), Asexuel(le), En questionnement, Autre -> toutes cibles
  return 0;
}

function renderIdentityDeckQuestions() {
  const container = document.getElementById('identityDeckQuestionsContainer');
  const summaryEl = document.getElementById('deckFooterSummary');
  if (!container) return;

  const mode = state.identityDeckMode || 'self';
  const rawQuestions = (mode === 'self')
    ? (state.identityQuestionsSelf && state.identityQuestionsSelf.length > 0 ? state.identityQuestionsSelf : state.identityQuestions)
    : (state.identityQuestionsPartner && state.identityQuestionsPartner.length > 0 ? state.identityQuestionsPartner : state.identityQuestions);

  // Filtrage des questions "+ sur l'autre" (Type T) selon le sexe et l'orientation sexuelle du profil actif
  const activeProf = (state.profiles || []).find(p => p.id === state.activeProfileId) || null;
  const partnerTargetCible = (mode === 'partner') ? getExpectedPartnerCible(activeProf) : 0;
  const questions = (Array.isArray(rawQuestions) ? rawQuestions : []).filter(q => {
    if (mode === 'partner' && partnerTargetCible !== 0) {
      const qc = Number(q.cible ?? 0);
      if (qc !== 0 && qc !== partnerTargetCible) return false;
    }
    return true;
  });

  if (!Array.isArray(questions) || questions.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:var(--text-dim);">
        <div style="font-size:24px; margin-bottom:8px;">💎</div>
        <p>Chargement des caractéristiques d'identité en cours...</p>
      </div>
    `;
    if (summaryEl) summaryEl.textContent = '0 / 0 question renseignée';
    return;
  }

  const selfAns = state.identityAnswersSelf || {};
  const partnerAns = state.identityAnswersPartner || {};

  let answeredCount = 0;

  container.innerHTML = questions.map((q, idx) => {
    const qid = q.id;
    const isNumeric = q.kind === 'numeric';

    if (mode === 'self') {
      const a = selfAns[qid] || selfAns[String(qid)] || {};
      const hasAnswer = (a.valeur_num !== null && a.valeur_num !== undefined) || (a.valeur_text && a.valeur_text.trim().length > 0);
      if (hasAnswer) answeredCount++;

      let inputHtml = '';
      const minVal = (q.min !== undefined && q.min !== null) ? q.min : 0;
      const maxVal = (q.max !== undefined && q.max !== null) ? q.max : 100;
      const stepVal = q.step || 1;
      const unitVal = q.unit || '';
      const optsList = Array.isArray(q.options) ? q.options : [];

      if (isNumeric) {
        inputHtml = `
          <div class="id-numeric-input-group">
            <input type="number" class="id-numeric-input" id="self_q_${qid}" 
                   value="${a.valeur_num ?? ''}" min="${minVal}" max="${maxVal}" step="${stepVal}"
                   placeholder="${minVal}-${maxVal}"
                   onchange="handleSelfAnswerChange(${qid}, 'numeric')">
            <span class="id-numeric-unit">${unitVal}</span>
          </div>
        `;
      } else {
        const opts = optsList.map(opt => {
          const sel = (a.valeur_text === opt) ? 'selected' : '';
          return `<option value="${opt}" ${sel}>${opt}</option>`;
        }).join('');
        inputHtml = `
          <select class="id-select-input" id="self_q_${qid}" onchange="handleSelfAnswerChange(${qid}, 'select')">
            <option value="">-- Sélectionner une option --</option>
            ${opts}
          </select>
        `;
      }

      return `
        <div class="id-deck-card" id="card_id_q_${qid}">
          <div class="id-deck-card-header">
            <div class="id-card-title-wrap">
              <span class="id-card-badge-num">#${idx + 1}</span>
              <span class="id-card-theme-tag">${q.thematique} &bull; ${q.sujet}</span>
              <span class="badge-tag type" style="background:rgba(56,189,248,0.15); border-color:#38bdf8; color:#7dd3fc; font-size:10px;">Type P &bull; Précis</span>
              <span class="badge-tag badge-pack" style="font-size:10px; padding:2px 6px;">🎮 ${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}</span>
            </div>
            <span class="id-card-status-badge ${hasAnswer ? 'answered' : 'empty'}">
              ${hasAnswer ? '✓ Renseigné' : 'À renseigner'}
            </span>
          </div>
          <div class="id-card-question-text">${q.texte}</div>
          <div class="id-answer-self-wrap">
            ${inputHtml}
          </div>
        </div>
      `;
    } else {
      // Mode partner (Type T - Tolérance)
      const p = partnerAns[qid] || partnerAns[String(qid)] || {};
      const isIndifferent = !!p.indifferent;
      const optsAllowed = Array.isArray(p.options) ? p.options : [];
      const hasAnswer = isIndifferent || (isNumeric ? (p.min_val !== null && p.max_val !== null) : optsAllowed.length > 0);
      if (hasAnswer) answeredCount++;

      let contentHtml = '';
      const minBound = (q.min !== undefined && q.min !== null) ? q.min : 0;
      const maxBound = (q.max !== undefined && q.max !== null) ? q.max : 100;
      const stepVal = q.step || 1;
      const unitVal = q.unit || '';
      const optsList = Array.isArray(q.options) ? q.options : [];

      if (isNumeric) {
        const curMinVal = (p.min_val !== null && p.min_val !== undefined) ? p.min_val : minBound;
        const curMaxVal = (p.max_val !== null && p.max_val !== undefined) ? p.max_val : maxBound;

        contentHtml = `
          <div class="id-range-inputs-row ${isIndifferent ? 'is-disabled' : ''}" id="partner_bounds_${qid}">
            <span style="font-size:12px; font-weight:600; color:#cbd5e1;">Tolérance :</span>
            <div class="id-range-bound">
              <span style="font-size:12.5px; color:#a855f7; font-weight:700;">de</span>
              <div class="id-numeric-input-group">
                <input type="number" class="id-numeric-input" id="partner_min_${qid}"
                       value="${curMinVal}" min="${minBound}" max="${maxBound}" step="${stepVal}"
                       onchange="handlePartnerRangeChange(${qid})">
              </div>
            </div>
            <div class="id-range-bound">
              <span style="font-size:12.5px; color:#a855f7; font-weight:700;">à</span>
              <div class="id-numeric-input-group">
                <input type="number" class="id-numeric-input" id="partner_max_${qid}"
                       value="${curMaxVal}" min="${minBound}" max="${maxBound}" step="${stepVal}"
                       onchange="handlePartnerRangeChange(${qid})">
                <span class="id-numeric-unit">${unitVal}</span>
              </div>
            </div>
          </div>
        `;
      } else {
        const checkboxes = optsList.map(opt => {
          const checked = (!isIndifferent && optsAllowed.includes(opt)) ? 'checked' : '';
          return `
            <label class="id-checkbox-pill ${checked}">
              <input type="checkbox" value="${opt}" ${checked}
                     onchange="handlePartnerCheckChange(${qid}, this)">
              <span>${opt}</span>
            </label>
          `;
        }).join('');

        contentHtml = `
          <div class="id-checkboxes-grid ${isIndifferent ? 'is-disabled' : ''}" id="partner_checks_${qid}">
            ${checkboxes}
          </div>
        `;
      }

      return `
        <div class="id-deck-card" id="card_partner_q_${qid}">
          <div class="id-deck-card-header">
            <div class="id-card-title-wrap">
              <span class="id-card-badge-num">#${idx + 1}</span>
              <span class="id-card-theme-tag">${q.thematique} &bull; ${q.sujet}</span>
              <span class="badge-tag type" style="background:rgba(168,85,247,0.18); border-color:#a855f7; color:#f3e8ff; font-size:10px;">Type T &bull; Tolérance</span>
              <span class="badge-tag badge-pack" style="font-size:10px; padding:2px 6px;">🎮 ${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}</span>
            </div>
            <span class="id-card-status-badge ${hasAnswer ? 'answered' : 'empty'}">
              ${hasAnswer ? (isIndifferent ? '✓ Ouvert(e) à tout' : '✓ Tolérances définies') : 'Non défini'}
            </span>
          </div>
          <div class="id-card-question-text">${q.texte}</div>
          <div class="id-partner-wrap">
            <div class="id-indifferent-row">
              <input type="checkbox" id="indiff_${qid}" ${isIndifferent ? 'checked' : ''} 
                     onchange="handlePartnerIndifferentToggle(${qid})">
              <label for="indiff_${qid}" class="id-indifferent-label">Ouvert(e) à tout (Toutes options / valeurs tolérées)</label>
            </div>
            ${contentHtml}
          </div>
        </div>
      `;
    }
  }).join('');

  if (summaryEl) {
    const total = questions.length;
    const pct = mode === 'self' ? (state.selfCompletionPct ?? (total > 0 ? Math.round((answeredCount / total) * 100) : 0)) : (state.partnerCompletionPct ?? (total > 0 ? Math.round((answeredCount / total) * 100) : 0));
    summaryEl.innerHTML = `<strong>${answeredCount} / ${total}</strong> questions renseignées (${pct}%) dans cet onglet`;
  }
}

async function handleSelfAnswerChange(qid, kind) {
  const curProf = getActiveProfile();
  if (!curProf) return;

  let valNum = null;
  let valText = null;

  if (kind === 'numeric') {
    const inp = document.getElementById(`self_q_${qid}`);
    if (inp && inp.value !== '') {
      valNum = parseFloat(inp.value);
    }
  } else {
    const sel = document.getElementById(`self_q_${qid}`);
    if (sel && sel.value) {
      valText = sel.value;
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${curProf.id}/identity-answers/self`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_id: qid, valeur_num: valNum, valeur_text: valText })
    });
    const data = await res.json();
    if (data.ok) {
      if (!state.identityAnswersSelf) state.identityAnswersSelf = {};
      state.identityAnswersSelf[qid] = { valeur_num: valNum, valeur_text: valText };
      state.selfCompletionPct = data.self_completion_pct;
      updateIdentityCompletionBadge();

      // Mise à jour badge de la carte
      const card = document.getElementById(`card_id_q_${qid}`);
      if (card) {
        const hasAnswer = (valNum !== null) || (valText && valText.trim().length > 0);
        const badge = card.querySelector('.id-card-status-badge');
        if (badge) {
          badge.className = `id-card-status-badge ${hasAnswer ? 'answered' : 'empty'}`;
          badge.textContent = hasAnswer ? '✓ Renseigné' : 'À renseigner';
        }
      }
      const summaryEl = document.getElementById('deckIntroBanner');
      if (summaryEl && state.identityDeckMode === 'self') {
        const total = (state.identityQuestionsSelf || []).length;
        const answered = data.answered !== undefined ? data.answered : Math.round(((data.self_completion_pct || 0) / 100) * total);
        summaryEl.innerHTML = `<strong>${answered} / ${total}</strong> questions renseignées (${data.self_completion_pct}%) dans cet onglet`;
      }
      showToast('Enregistré');
    }
  } catch (err) {
    console.error('Erreur sauvegarde réponse self :', err);
  }
}

async function handlePartnerIndifferentToggle(qid) {
  const curProf = getActiveProfile();
  if (!curProf) return;

  const cb = document.getElementById(`indiff_${qid}`);
  const isIndiff = cb ? cb.checked : false;

  const q = (state.identityQuestions || []).find(item => item.id === qid);
  let minVal = null;
  let maxVal = null;
  let options = [];

  if (q && q.kind === 'numeric') {
    const minInp = document.getElementById(`partner_min_${qid}`);
    const maxInp = document.getElementById(`partner_max_${qid}`);
    minVal = minInp ? parseFloat(minInp.value) : q.min;
    maxVal = maxInp ? parseFloat(maxInp.value) : q.max;

    const boundsRow = document.getElementById(`partner_bounds_${qid}`);
    if (boundsRow) boundsRow.classList.toggle('is-disabled', isIndiff);
  } else if (q) {
    const checksContainer = document.getElementById(`partner_checks_${qid}`);
    if (checksContainer) {
      checksContainer.classList.toggle('is-disabled', isIndiff);
      const checkedBoxes = checksContainer.querySelectorAll('input[type="checkbox"]:checked');
      options = Array.from(checkedBoxes).map(b => b.value);
    }
  }

  await savePartnerAnswer(qid, minVal, maxVal, options, isIndiff);
}

async function handlePartnerRangeChange(qid) {
  const minInp = document.getElementById(`partner_min_${qid}`);
  const maxInp = document.getElementById(`partner_max_${qid}`);
  let minVal = minInp && minInp.value !== '' ? parseFloat(minInp.value) : null;
  let maxVal = maxInp && maxInp.value !== '' ? parseFloat(maxInp.value) : null;

  await savePartnerAnswer(qid, minVal, maxVal, [], false);
}

async function handlePartnerCheckChange(qid, checkboxEl) {
  if (checkboxEl && checkboxEl.parentElement) {
    checkboxEl.parentElement.classList.toggle('checked', checkboxEl.checked);
  }

  const checksContainer = document.getElementById(`partner_checks_${qid}`);
  let options = [];
  if (checksContainer) {
    const checkedBoxes = checksContainer.querySelectorAll('input[type="checkbox"]:checked');
    options = Array.from(checkedBoxes).map(b => b.value);
  }

  await savePartnerAnswer(qid, null, null, options, false);
}

async function savePartnerAnswer(qid, minVal, maxVal, options, indifferent, source = 'manuel') {
  const curProf = getActiveProfile();
  if (!curProf) return;

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${curProf.id}/identity-answers/partner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_id: qid, min_val: minVal, max_val: maxVal, options: options, indifferent: indifferent, source })
    });
    const data = await res.json();
    if (data.ok) {
      if (!state.identityAnswersPartner) state.identityAnswersPartner = {};
      state.identityAnswersPartner[qid] = { min_val: minVal, max_val: maxVal, options: options, indifferent: indifferent };
      state.partnerCompletionPct = data.partner_completion_pct;
      updateIdentityCompletionBadge();

      // Mise à jour badge de la carte
      const card = document.getElementById(`card_partner_q_${qid}`);
      if (card) {
        const hasAnswer = indifferent || (minVal !== null && maxVal !== null) || (options && options.length > 0);
        const badge = card.querySelector('.id-card-status-badge');
        if (badge) {
          badge.className = `id-card-status-badge ${hasAnswer ? 'answered' : 'empty'}`;
          badge.textContent = hasAnswer ? (indifferent ? '✓ Ouvert(e) à tout' : '✓ Tolérances définies') : 'Non défini';
        }
      }
      const summaryEl = document.getElementById('deckIntroBanner');
      if (summaryEl && state.identityDeckMode === 'partner') {
        const total = (state.identityQuestionsPartner || []).length;
        const answered = data.answered !== undefined ? data.answered : Math.round(((data.partner_completion_pct || 0) / 100) * total);
        summaryEl.innerHTML = `<strong>${answered} / ${total}</strong> questions renseignées (${data.partner_completion_pct}%) dans cet onglet`;
      }
      showToast('Tolérances enregistrées');
    }
  } catch (err) {
    console.error('Erreur sauvegarde réponse partner :', err);
  }
}

// AFFINITY - Client Web/Desktop

const API_BASE = (window.location.origin && window.location.origin.startsWith('http'))
  ? window.location.origin 
  : 'http://localhost:8765';

// Intercepteur global pour ajouter le token d'authentification à toutes les requêtes API
const originalFetch = window.fetch;
window.fetch = function(url, options = {}) {
  const token = localStorage.getItem('affinity_token');
  if (token && typeof url === 'string' && url.includes('/api/')) {
    options = options || {};
    options.headers = options.headers || {};
    if (options.headers instanceof Headers) {
      if (!options.headers.has('Authorization')) {
        options.headers.set('Authorization', `Bearer ${token}`);
      }
    } else if (Array.isArray(options.headers)) {
      options.headers.push(['Authorization', `Bearer ${token}`]);
    } else {
      if (!options.headers['Authorization']) {
        options.headers['Authorization'] = `Bearer ${token}`;
      }
    }
  }
  return originalFetch(url, options);
};

function getAuthToken() {
  return localStorage.getItem('affinity_token');
}

function setAuthToken(token) {
  if (token) localStorage.setItem('affinity_token', token);
  else localStorage.removeItem('affinity_token');
}

function removeAuthToken() {
  localStorage.removeItem('affinity_token');
}

// === GESTION DE LA DÉCONNEXION AUTOMATIQUE POUR INACTIVITÉ (PRODUCTION) ===
let _inactivityTimerId = null;
let _inactivityWatcherBound = false;
let _lastActivityResetTs = 0;
let _inactivityLogoutInProgress = false;
const _inactivityConfig = {
  minutes: 10,
  active: false,
  isProduction: false,
};

function _onUserActivityDetected() {
  if (!_inactivityConfig.active || !state.currentUser) return;
  const now = Date.now();
  // Throttle : au plus une réinitialisation toutes les 5 secondes
  if (now - _lastActivityResetTs < 5000) return;
  _lastActivityResetTs = now;
  resetInactivityTimer();
}

function initInactivityWatcher() {
  if (_inactivityWatcherBound) return;
  _inactivityWatcherBound = true;
  ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, _onUserActivityDetected, { passive: true });
  });
}

function stopInactivityWatcher() {
  if (_inactivityTimerId) {
    clearTimeout(_inactivityTimerId);
    _inactivityTimerId = null;
  }
}

function resetInactivityTimer() {
  stopInactivityWatcher();
  if (!_inactivityConfig.active || !_inactivityConfig.minutes || _inactivityConfig.minutes <= 0 || !state.currentUser) {
    return;
  }
  const delayMs = _inactivityConfig.minutes * 60 * 1000;
  _inactivityTimerId = setTimeout(() => {
    handleAutoInactivityLogout(
      `Vous avez été déconnecté automatiquement après ${_inactivityConfig.minutes} minute${_inactivityConfig.minutes > 1 ? 's' : ''} d'inactivité.`
    );
  }, delayMs);
}

function applyInactivityConfig(cfg = {}) {
  if (typeof cfg.inactivity_timeout_minutes === 'number') {
    _inactivityConfig.minutes = cfg.inactivity_timeout_minutes;
  }
  if (typeof cfg.is_production === 'boolean') {
    _inactivityConfig.isProduction = cfg.is_production;
  }
  if (typeof cfg.inactivity_timeout_active === 'boolean') {
    _inactivityConfig.active = cfg.inactivity_timeout_active;
  } else {
    _inactivityConfig.active = Boolean(_inactivityConfig.isProduction && _inactivityConfig.minutes > 0);
  }
  if (_inactivityConfig.active && state.currentUser) {
    initInactivityWatcher();
    _lastActivityResetTs = Date.now();
    resetInactivityTimer();
  } else {
    stopInactivityWatcher();
  }
}

async function handleAutoInactivityLogout(message) {
  if (_inactivityLogoutInProgress) return;
  _inactivityLogoutInProgress = true;
  try {
    stopInactivityWatcher();
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {},
      });
    } catch (e) {}
    removeAuthToken();
    state.currentUser = null;
    state.activeProfileId = null;
    state.realAdminId = null;
    if (typeof closeClioDock === 'function') closeClioDock(true);
    openAuthModal();
    const msgText = message || `Vous avez été déconnecté automatiquement après ${_inactivityConfig.minutes || 10} minutes d'inactivité.`;
    const feedback = document.getElementById('loginFeedback');
    if (feedback) {
      feedback.textContent = msgText;
      feedback.style.display = 'block';
      feedback.style.background = 'rgba(245, 158, 11, 0.15)';
      feedback.style.color = '#fbbf24';
      feedback.style.border = '1px solid rgba(245, 158, 11, 0.35)';
    }
    showToast(msgText, 'warning');
  } finally {
    _inactivityLogoutInProgress = false;
  }
}

async function authFetch(url, options = {}) {
  const token = getAuthToken();
  const headers = Object.assign({}, options.headers || {});
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(url, Object.assign({}, options, { headers }));
  if (res.status === 401 && token && !String(url).includes('/api/auth/me') && !String(url).includes('/api/auth/login')) {
    try {
      const cloned = res.clone();
      const errData = await cloned.json();
      if (errData && errData.reason === 'inactivity_timeout') {
        handleAutoInactivityLogout(errData.error);
      }
    } catch (e) {}
  }
  return res;
}

let state = {
  profiles: [],
  activeProfileId: null,
  realAdminId: null, // ID du profil administrateur connecté
  simulatedRole: null, // Mode test administrateur : null, 'subscriber', 'guest'
  simulatedProfileId: null, // ID du profil incarné lors du test
  currentUser: null,
  currentCatalog: [],
  questions: [],
  pendingQuestions: [],
  packs: [],
  answersMap: {}, // key: "qid_axis" -> value
  answersPrivacyMap: {}, // key: qid -> boolean (true si marquée Privé)
  identityDeckMode: 'self', // 'self' ou 'partner'
  identityQuestions: [],
  identityAnswersSelf: {},
  identityAnswersPartner: {},
  selfCompletionPct: 0,
  partnerCompletionPct: 0,
  stats: {},
  lastAffinityResult: null,
  questionnaireStatsOpen: false,
  activeTab: 'dashboard',
  aproposPage: 'pourquoi',
  bankView: 'active',
  adminSubTab: 'users'
};

// État et variables de l'historique d'audit des utilisateurs (Administration)
let uahSearchDebounceTimer = null;
let currentUahItems = [];

const uahState = {
  pseudo: 'all',
  category: 'all',
  actionType: 'all',
  dateFrom: '',
  dateTo: '',
  periodShortcut: 'all',
  search: '',
  page: 1,
  pageSize: 25,
  totalFiltered: 0,
  totalPages: 1
};
window.uahState = uahState;

// Initialisation au chargement du DOM
document.addEventListener('DOMContentLoaded', () => {
  initBrowserHistoryNavigation();
  initEventListeners();
  applyEnvironmentBanner();
  loadInitialData();
  startLiveClock();
});

async function applyEnvironmentBanner() {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.ai_engine_label) {
      state.configuredAiEngineLabel = data.ai_engine_label;
    }
    state.isProductionEnv = Boolean(data.is_production);
    if (typeof data.registration_enabled === 'boolean') {
      state.registrationEnabled = data.registration_enabled;
    }
    if (typeof applyProductionAuthPolicy === 'function') {
      applyProductionAuthPolicy();
    }
    const env = (data.env || 'local').toLowerCase();
    const banner = document.getElementById('envTestBanner');
    const brandTag = document.getElementById('brandEnvTag');
    const liveBadge = document.getElementById('sidebarLiveBadge');

    if (env === 'test') {
      document.body.dataset.appEnv = 'test';
      if (!document.title.startsWith('[TEST]')) {
        document.title = `[TEST] ${document.title}`;
      }
      if (banner) banner.style.display = 'block';
      if (brandTag) {
        brandTag.textContent = 'Environnement TEST • Render';
        brandTag.classList.add('env-test');
      }
      if (liveBadge) {
        liveBadge.innerHTML = '<span class="pulse-dot"></span> Instance TEST connectée';
        liveBadge.classList.add('env-test');
      }
    } else if (env === 'production' || data.is_production === true) {
      document.body.dataset.appEnv = 'production';
      if (banner) banner.style.display = 'none';
      if (brandTag) {
        brandTag.textContent = 'Production • Render';
        brandTag.classList.remove('env-test');
      }
      if (liveBadge) {
        liveBadge.innerHTML = '<span class="pulse-dot"></span> Production connectée';
        liveBadge.classList.remove('env-test');
      }
    }
  } catch (err) {
    console.warn('Impossible de vérifier /api/health :', err);
  }
}

function initEventListeners() {
  setupBirthDateValidation();
  setupGeographicAndCompletenessListeners();
  setupAuthListeners();
  // Navigation Mobile (Smartphone & Tablette)
  const btnToggleMobile = document.getElementById('btnToggleMobileMenu');
  const btnCloseMobile = document.getElementById('btnCloseMobileMenu');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebar = document.getElementById('appSidebar') || document.querySelector('.sidebar');

  function openMobileMenu() {
    sidebar?.classList.add('open');
    sidebarBackdrop?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    sidebar?.classList.remove('open');
    sidebarBackdrop?.classList.remove('active');
    document.body.style.overflow = '';
  }

  btnToggleMobile?.addEventListener('click', openMobileMenu);
  btnCloseMobile?.addEventListener('click', closeMobileMenu);
  sidebarBackdrop?.addEventListener('click', closeMobileMenu);

  // Navigation par onglets
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      switchTab(tabName);
      closeMobileMenu();
    });
  });

  // Boutons rapides du Header
  document.getElementById('btnNewProfileModal')?.addEventListener('click', () => openCreateProfileModal());
  document.getElementById('btnOpenAddProfile')?.addEventListener('click', () => openCreateProfileModal());
  document.getElementById('btnSwitchProfileQuick')?.addEventListener('click', () => switchTab('profiles'));

  // Fermeture des modales sur clic extérieur (backdrop) ou touche Escape
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        // Empêcher la fermeture de la modale d'authentification si non connecté
        if (backdrop.id === 'authModal' && !state.activeProfileId) return;
        closeModals();
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!state.activeProfileId) return;
      closeModals();
    }
  });

  // Formulaire Création Profil
  document.getElementById('formCreateProfile').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pseudo = document.getElementById('inputPseudo').value.trim();
    if (!pseudo) return;
    try {
      const res = await fetch(`${API_BASE}/api/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pseudo })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la création');
      showToast(`Profil "${pseudo}" créé avec succès !`);
      closeModals();
      await loadProfiles();
      setActiveProfile(data.id);
      openIdentityCardModal(data.id);
    } catch (err) {
      alert(err.message);
    }
  });

  // Formulaire Fiche d'Identité enrichie
  document.getElementById('formIdentityCard').addEventListener('submit', async (e) => {
    e.preventDefault();
    const profileId = document.getElementById('idProfileId').value;
    const bodyData = {
      pseudo: document.getElementById('idPseudo')?.value.trim() || undefined,
      email: document.getElementById('idEmail')?.value.trim() || '',
      sexe: parseInt(document.getElementById('idSexe')?.value, 10) || 0,
      orientation_sexuelle: document.getElementById('idOrientationSexuelle')?.value.trim() || '',
      date_naissance: document.getElementById('idDateNaiss')?.value || '',
      pays_naissance: document.getElementById('idPaysNaissance')?.value.trim() || '',
      habite_pays: document.getElementById('idHabitePays')?.value.trim() || '',
      habite_region_dept: document.getElementById('idHabiteRegion')?.value.trim() || '',
      habite_commune: document.getElementById('idHabiteCommune')?.value.trim() || '',
      ville: document.getElementById('idHabiteCommune')?.value.trim() || document.getElementById('idVille')?.value.trim() || '',
      statut: document.getElementById('idStatut')?.value.trim() || '',
      bio: document.getElementById('idBio')?.value.trim() || '',
      aime_chez_moi: document.getElementById('idAimeChezMoi')?.value.trim() || '',
      aime_pas_chez_moi: document.getElementById('idAimePasChezMoi')?.value.trim() || ''
    };

    try {
      const res = await fetch(`${API_BASE}/api/profiles/${profileId}/identity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      if (!res.ok) { const errD = await res.json().catch(() => ({})); throw new Error(errD.error || 'Erreur lors de la sauvegarde du profil'); }
      showToast('Profil mis à jour avec succès !');
      closeModals();
      await loadProfiles();
      updateActiveProfileWidget();
      updateAffinitySelectors();
      if (!isCurrentAdmin()) {
        renderSingleUserProfile();
      }
    } catch (err) {
      alert(err.message);
    }
  });

  // Formulaire Mon Profil Direct (Boutons Enregistrer en haut et en bas)
  const formDirect = document.getElementById('formDirectCockpit');
  if (formDirect) {
    formDirect.addEventListener('submit', async (e) => {
      e.preventDefault();
      const profileId = document.getElementById('ckpProfileId')?.value || state.activeProfileId;
      if (!profileId) return;

      const btnSave = document.getElementById('btnSaveDirectCockpit');
      const btnSaveTop = document.getElementById('btnSaveDirectCockpitTop');
      const feedback = document.getElementById('ckpSaveFeedback');
      if (btnSave) btnSave.disabled = true;
      if (btnSaveTop) btnSaveTop.disabled = true;

      const sitFamille = document.getElementById('ckpSelectSituationFamille')?.value.trim() || '';
      const rechercheDe = document.getElementById('ckpSelectRecherche')?.value.trim() || '';
      const orientationSexuelle = document.getElementById('ckpSelectOrientation')?.value.trim() || '';
      const habPays = document.getElementById('ckpHabitePays')?.value.trim() || 'France';
      const habDept = (document.getElementById('ckpHabiteRegionSelect')?.value.trim() || document.getElementById('ckpHabiteRegionText')?.value.trim() || document.getElementById('ckpHabiteRegion')?.value.trim() || '');
      const userEmail = (document.getElementById('ckpInputEmail')?.value || '').trim();

      const bodyData = {
        pseudo: document.getElementById('ckpInputPseudo')?.value.trim() || undefined,
        email: userEmail,
        sexe: parseInt(document.getElementById('ckpSelectSexe')?.value, 10) || 0,
        date_naissance: document.getElementById('ckpInputBirth')?.value || '',
        pays_naissance: document.getElementById('ckpInputPaysNaissance')?.value.trim() || '',
        situation_famille: sitFamille,
        statut: sitFamille,
        recherche_de: rechercheDe,
        orientation_sexuelle: orientationSexuelle,
        habite_pays: habPays,
        habite_region_dept: habDept,
        habite_commune: document.getElementById('ckpHabiteCommune')?.value.trim() || '',
        ville: document.getElementById('ckpHabiteCommune')?.value.trim() || '',
        bio: document.getElementById('ckpInputBio')?.value.trim() || '',
        aime_chez_moi: document.getElementById('ckpInputAimeChezMoi')?.value.trim() || '',
        aime_pas_chez_moi: document.getElementById('ckpInputAimePasChezMoi')?.value.trim() || ''
      };

      try {
        const res = await fetch(`${API_BASE}/api/profiles/${profileId}/identity`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyData)
        });
        if (!res.ok) { const errD = await res.json().catch(() => ({})); throw new Error(errD.error || 'Erreur lors de la sauvegarde du profil'); }
        
        showToast('✔ Mon Profil enregistré avec succès !');
        if (feedback) {
          feedback.textContent = '✔ Modifications enregistrées avec succès !';
          setTimeout(() => { feedback.textContent = ''; }, 3500);
        }
        await loadProfiles();
        await loadIdentityAnswers(profileId);
        updateActiveProfileWidget();
        updateAffinitySelectors();
        checkProfileCompleteness();
      } catch (err) {
        alert('Erreur : ' + err.message);
      } finally {
        if (btnSave) btnSave.disabled = false;
        if (btnSaveTop) btnSaveTop.disabled = false;
      }
    });
  }

  // Sélecteur de profil dans l'onglet questionnaire
  document.getElementById('qSelectProfile').addEventListener('change', (e) => {
    setActiveProfile(parseInt(e.target.value, 10));
  });

  // Filtres questionnaire (les <select> utilisent onchange="onQuestionnaireFilterChanged(...)" dans index.html)
  document.getElementById('btnResetQFilters')?.addEventListener('click', resetQuestionnaireFilters);

  // Recherche Profils
  document.getElementById('profileSearchInput').addEventListener('input', (e) => {
    renderProfilesGrid(e.target.value.toLowerCase());
  });

  // Calculateur et Demande de Match
  document.getElementById('btnComputeAffinity').addEventListener('click', handleAffinityOrMatchAction);
  document.getElementById('affProfile1').addEventListener('change', () => {
    updateAffinitySelectorsStatus();
    updateTargetProfilePreview();
  });
  document.getElementById('affProfile2').addEventListener('change', () => {
    updateAffinitySelectorsStatus();
    updateTargetProfilePreview();
  });
  document.getElementById('btnFixCards').addEventListener('click', () => switchTab('profiles'));

  // Boutons Modifier ma fiche d'identité depuis la vue profil unique
  const btnEditMyId = document.getElementById('btnEditMyIdentity');
  if (btnEditMyId) {
    btnEditMyId.addEventListener('click', () => {
      if (state.activeProfileId) openIdentityCardModal(state.activeProfileId);
    });
  }
  const btnEditMyProf = document.getElementById('btnEditMyProfile');
  if (btnEditMyProf) {
    btnEditMyProf.addEventListener('click', () => {
      if (state.activeProfileId) openIdentityCardModal(state.activeProfileId);
    });
  }

  // Onglets du gestionnaire de demandes de match (Reçues / Envoyées)
  const tabReqReceived = document.getElementById('btnTabRequestsReceived');
  const tabReqSent = document.getElementById('btnTabRequestsSent');
  if (tabReqReceived && tabReqSent) {
    tabReqReceived.addEventListener('click', () => {
      tabReqReceived.classList.add('active');
      tabReqSent.classList.remove('active');
      document.getElementById('requestsReceivedPanel')?.classList.add('active');
      document.getElementById('requestsSentPanel')?.classList.remove('active');
    });
    tabReqSent.addEventListener('click', () => {
      tabReqSent.classList.add('active');
      tabReqReceived.classList.remove('active');
      document.getElementById('requestsSentPanel')?.classList.add('active');
      document.getElementById('requestsReceivedPanel')?.classList.remove('active');
    });
  }

  // Bouton Ajouter une Question (Admin) : ouvre la modale complète
  const btnAddQ = document.getElementById('btnOpenAddQuestion');
  if (btnAddQ) {
    btnAddQ.addEventListener('click', openAddQuestionModal);
  }

  // Filtres de la banque de questions et d'arbitrage (les <select> utilisent onchange="onBankFilterChanged/onPendingFilterChanged")
  document.getElementById('btnResetBankFilters')?.addEventListener('click', resetBankFilters);
  document.getElementById('pendingSearchInput')?.addEventListener('input', () => renderPendingQuestionsTable());
  document.getElementById('btnResetPendingFilters')?.addEventListener('click', resetPendingFilters);

  // Formulaire Création & Modification Question (Admin)
  document.getElementById('formEditQuestion').addEventListener('submit', async (e) => {
    e.preventDefault();
    const qidRaw = document.getElementById('editQId').value.trim();
    const isNew = !qidRaw;
    const qid = isNew ? null : parseInt(qidRaw, 10);

    const classeVal = parseInt(document.getElementById('editQClasse').value, 10);
    const typeVal = document.getElementById('editQType').value;

    let configReponses = null;
    if (classeVal === 8 || typeVal === 'P' || typeVal === 'T') {
      const isNumeric = document.getElementById('modeReponseNumeric').checked;
      if (isNumeric) {
        configReponses = {
          mode: 'numeric',
          unit: document.getElementById('cfgNumericUnit').value.trim(),
          min: parseFloat(document.getElementById('cfgNumericMin').value) || 0,
          max: parseFloat(document.getElementById('cfgNumericMax').value) || 100,
          step: parseFloat(document.getElementById('cfgNumericStep').value) || 1,
          default_min: parseFloat(document.getElementById('cfgNumericMin').value) || 0,
          default_max: parseFloat(document.getElementById('cfgNumericMax').value) || 100
        };
      } else {
        const rawOpts = document.getElementById('cfgSelectOptions').value.split('\n');
        const optionsList = rawOpts.map(o => o.trim()).filter(o => o.length > 0);
        configReponses = {
          mode: 'select',
          options: optionsList
        };
      }
    } else if (typeVal === 'M' || typeVal === 'MULTI') {
      const scaleProfile = document.getElementById('editQScaleProfile')?.value || 'auto';
      const cibleInt = parseInt(document.getElementById('editQCible')?.value || '0', 10);
      const allowedFull = (cibleInt === 1 || cibleInt === 2) ? ['V', 'A', 'D'] : ['V', 'A', 'D', 'P'];
      const enabledAxes = allowedFull.filter(ax => document.getElementById(`chkAxis${ax}`)?.checked);
      const isDefaultAxes = enabledAxes.length === allowedFull.length || enabledAxes.length === 0;
      const relationRuleVal = (document.getElementById('editQRelationRule')?.value || '').trim();
      if (scaleProfile !== 'auto' || !isDefaultAxes || relationRuleVal) {
        configReponses = {
          scale_profile: scaleProfile,
          enabled_axes: enabledAxes.length > 0 ? enabledAxes : allowedFull
        };
        if (relationRuleVal) configReponses.relation_rule = relationRuleVal;
      }
    } else {
      const relationRuleVal = (document.getElementById('editQRelationRule')?.value || '').trim();
      if (relationRuleVal) {
        configReponses = Object.assign({}, configReponses || {}, { relation_rule: relationRuleVal });
      }
    }

    const thSel = document.getElementById('editQThematiqueSelect');
    const thVal = (thSel && thSel.value === '__NEW__')
      ? document.getElementById('editQThematiqueCustom').value.trim()
      : (thSel ? thSel.value : document.getElementById('editQThematique').value.trim());

    const sjSel = document.getElementById('editQSujetSelect');
    const sjVal = (sjSel && (sjSel.style.display === 'none' || sjSel.value === '__NEW__'))
      ? document.getElementById('editQSujetCustom').value.trim()
      : (sjSel ? sjSel.value : document.getElementById('editQSujet').value.trim());

    const nQuestLieVal = parseInt(document.getElementById('editQNQuestLie')?.value || 0, 10);
    const parentQObj = nQuestLieVal > 0 ? (state.questions || []).find(pq => Number(pq.id) === Number(nQuestLieVal)) : null;
    const rawPackVal = document.getElementById('editQPack')?.value;
    const parsedPackVal = rawPackVal ? parseInt(rawPackVal, 10) : NaN;
    const packIdVal = Number.isFinite(parsedPackVal) ? parsedPackVal : ((nQuestLieVal > 0 && classeVal !== 8) ? 2 : 1);

    const qData = {
      thematique: thVal || (classeVal === 8 ? 'Identité' : 'Divers'),
      sujet: sjVal || (classeVal === 8 ? 'Identité' : 'Général'),
      classe: classeVal,
      type: typeVal,
      cible: parseInt(document.getElementById('editQCible').value, 10),
      texte: document.getElementById('editQTexte').value.trim(),
      n_quest_lie: nQuestLieVal,
      pack_id: packIdVal,
      config_reponses: configReponses
    };

    try {
      if (!isNew && editQInitialGroupState && Number(editQInitialGroupState.qid) === Number(qid)) {
        const attachedChildren = getAttachedQuestionsForParent(qid);
        if (attachedChildren.length > 0) {
          const changedFields = detectEditQGroupChanges(editQInitialGroupState, qData);
          if (changedFields.length > 0) {
            openEditGroupPropagateModal({
              url: `${API_BASE}/api/questions/${qid}`,
              method: 'PUT',
              qid,
              qData,
              changedFields,
              attachedChildren
            });
            return;
          }
        }
      }

      const url = isNew ? `${API_BASE}/api/questions` : `${API_BASE}/api/questions/${qid}`;
      const method = isNew ? 'POST' : 'PUT';
      await saveEditedQuestionRequest(url, method, qData, isNew, qid);
    } catch (err) {
      alert(err.message);
    }
  });

  // Suppression Question (depuis la modale d'édition)
  document.getElementById('btnDeleteQuestion').addEventListener('click', async () => {
    const qid = parseInt(document.getElementById('editQId').value, 10);
    if (!qid) return;
    await requestDeleteQuestion(qid, true);
  });

  // Les boutons d'accès aux Questions d'Identité (+ sur moi et + sur l'autre) sont déclenchés directement via onclick="openIdentityDeck(...)"
}

function clearOldBookReadingHighlight() {
  document.querySelectorAll('#apropos-pourquoi .old-book-paragraph.old-book-para-active').forEach(el => {
    el.classList.remove('old-book-para-active');
  });
}

function updateAProposReadBtnUi(isReading) {
  const btn = document.getElementById('btnReadPourquoiAssistant');
  if (!btn) return;
  if (isReading) {
    btn.classList.remove('btn-primary');
    btn.classList.add('btn-danger', 'is-reading');
    btn.innerHTML = '<span>⏹️</span> Arrêter la lecture';
  } else {
    btn.classList.remove('btn-danger', 'is-reading');
    btn.classList.add('btn-primary');
    btn.innerHTML = '<span>🔊</span> Faire lire par l\'Assistant';
  }
}

function stopAProposAssistantReading(closeDockToo = true) {
  clearOldBookReadingHighlight();
  updateAProposReadBtnUi(false);
  if (closeDockToo && typeof clioState !== 'undefined' && clioState.isOpen && clioState.mode === 'apropos-pourquoi') {
    closeClioDock(true);
  }
}

function toggleAProposAssistantReading() {
  if (typeof clioState !== 'undefined' && clioState.isOpen && clioState.mode === 'apropos-pourquoi') {
    stopAProposAssistantReading(true);
    return;
  }
  switchAProposPage('pourquoi');
  if (typeof clioState !== 'undefined') {
    clioState.voiceEnabled = true;
    saveClioPreferences();
  }
  openClioAssistant('apropos-pourquoi');
}

function switchAProposPage(pageKey, options = {}) {
  const validPages = ['pourquoi', 'comment', 'questions', 'faq'];
  const targetKey = validPages.includes(pageKey) ? pageKey : 'pourquoi';
  state.aproposPage = targetKey;

  if (targetKey !== 'pourquoi') {
    stopAProposAssistantReading(true);
  }

  document.querySelectorAll('.apropos-page-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.aproposPage === targetKey);
  });

  document.querySelectorAll('.apropos-page-pane').forEach(pane => {
    const isTarget = pane.id === `apropos-page-${targetKey}`;
    pane.classList.toggle('active', isTarget);
    pane.style.display = isTarget ? 'block' : 'none';
  });

  if (!options.skipHistory) {
    syncBrowserHistory('roles-guide', targetKey, options.replaceHistory ? 'replace' : 'push');
  }

  const activePane = document.getElementById(`apropos-page-${targetKey}`);
  if (activePane) {
    activePane.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function scrollToAProposSection(sectionId) {
  const pageMap = {
    'apropos-pourquoi': 'pourquoi',
    'apropos-comment': 'comment',
    'apropos-questions': 'questions',
    'apropos-faq': 'faq'
  };
  if (pageMap[sectionId]) {
    switchAProposPage(pageMap[sectionId]);
    return;
  }
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
window.switchAProposPage = switchAProposPage;
window.toggleAProposAssistantReading = toggleAProposAssistantReading;
window.stopAProposAssistantReading = stopAProposAssistantReading;
window.scrollToAProposSection = scrollToAProposSection;

// ==========================================================================
// GESTION DE L'HISTORIQUE NAVIGATEUR (PRÉCÉDENT / SUIVANT / LIEN DIRECT)
// ==========================================================================
const VALID_MAIN_TABS = new Set([
  'dashboard',
  'profiles',
  'questionnaire',
  'affinity',
  'my-affinities',
  'admin-affinity',
  'questions-bank',
  'roles-guide',
  'devices-preview',
  'admin'
]);

let isRestoringFromPopstate = false;

function getDefaultSubViewForTab(tabName) {
  if (tabName === 'roles-guide') return state.aproposPage || 'pourquoi';
  if (tabName === 'questions-bank') return state.bankView || 'active';
  if (tabName === 'admin') return state.adminSubTab || 'users';
  if (tabName === 'questionnaire') return state.questionnaireStatsOpen ? 'stats' : 'list';
  return null;
}

function buildNavHash(tabName, subView = null) {
  const safeTab = VALID_MAIN_TABS.has(tabName) ? tabName : 'dashboard';
  return subView ? `#${safeTab}/${subView}` : `#${safeTab}`;
}

function parseNavRouteFromLocation(rawState = null) {
  if (rawState && rawState.affNav && VALID_MAIN_TABS.has(rawState.tab)) {
    return { tab: rawState.tab, subView: rawState.subView || null };
  }
  const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
  if (!rawHash) return null;
  const parts = rawHash.split('/').filter(Boolean);
  const tab = parts[0];
  if (!VALID_MAIN_TABS.has(tab)) return null;
  const subView = parts[1] || null;
  return { tab, subView };
}

function canAccessMainTab(tabName) {
  if (!VALID_MAIN_TABS.has(tabName)) return false;
  if (tabName === 'questionnaire' && isCurrentAdmin()) return false;
  if (tabName === 'my-affinities' && getActiveRole() !== 'subscriber') return false;
  if ((tabName === 'admin-affinity' || tabName === 'questions-bank' || tabName === 'devices-preview' || tabName === 'admin') && !isCurrentAdmin()) {
    return false;
  }
  return true;
}

function syncBrowserHistory(tabName, subView = null, mode = 'push') {
  if (isRestoringFromPopstate || typeof window.history === 'undefined') return;
  const safeTab = VALID_MAIN_TABS.has(tabName) ? tabName : 'dashboard';
  const normalizedSub = subView || getDefaultSubViewForTab(safeTab);
  const targetHash = buildNavHash(safeTab, normalizedSub);
  const currentState = window.history.state;
  const sameState = currentState && currentState.affNav && currentState.tab === safeTab && (currentState.subView || null) === (normalizedSub || null);
  const sameHash = window.location.hash === targetHash;

  if (mode === 'push' && sameState && sameHash) {
    return;
  }

  const nextState = { affNav: true, tab: safeTab, subView: normalizedSub || null };
  try {
    if (mode === 'replace') {
      window.history.replaceState(nextState, '', targetHash);
    } else {
      window.history.pushState(nextState, '', targetHash);
    }
  } catch (err) {
    console.warn('Historique navigateur indisponible:', err);
  }
}

async function applyNavRoute(route, options = {}) {
  const requestedTab = route && VALID_MAIN_TABS.has(route.tab) ? route.tab : 'dashboard';
  if (!canAccessMainTab(requestedTab)) {
    switchTab('dashboard', { skipHistory: true });
    syncBrowserHistory('dashboard', null, 'replace');
    return;
  }

  const requestedSub = route ? route.subView : null;
  switchTab(requestedTab, { skipHistory: true });

  if (requestedTab === 'roles-guide') {
    const validPages = ['pourquoi', 'comment', 'questions', 'faq'];
    const targetPage = validPages.includes(requestedSub) ? requestedSub : (state.aproposPage || 'pourquoi');
    switchAProposPage(targetPage, { skipHistory: true });
  } else if (requestedTab === 'questions-bank') {
    const validViews = ['active', 'arbitrage', 'stats'];
    const targetView = validViews.includes(requestedSub) ? requestedSub : (state.bankView || 'active');
    if (typeof switchBankView === 'function') {
      await switchBankView(targetView, { skipHistory: true });
    }
  } else if (requestedTab === 'admin') {
    const validSubTabs = ['users', 'requests', 'history', 'backups', 'ai', 'roles'];
    const targetSub = validSubTabs.includes(requestedSub) ? requestedSub : (state.adminSubTab || 'users');
    if (typeof switchAdminSubTab === 'function') {
      switchAdminSubTab(targetSub, { skipHistory: true });
    }
  } else if (requestedTab === 'questionnaire') {
    const targetQView = requestedSub === 'stats' ? 'stats' : 'list';
    if (typeof switchQuestionnaireView === 'function') {
      switchQuestionnaireView(targetQView, { skipHistory: true });
    }
  }

  if (options.replaceHistory) {
    syncBrowserHistory(requestedTab, getDefaultSubViewForTab(requestedTab), 'replace');
  }
}

function initBrowserHistoryNavigation() {
  if (window.__affinityHistoryBound) return;
  window.__affinityHistoryBound = true;

  const initialRoute = parseNavRouteFromLocation(window.history.state);
  if (!initialRoute) {
    syncBrowserHistory('dashboard', null, 'replace');
  } else {
    window.history.replaceState(
      { affNav: true, tab: initialRoute.tab, subView: initialRoute.subView || getDefaultSubViewForTab(initialRoute.tab) },
      '',
      buildNavHash(initialRoute.tab, initialRoute.subView || getDefaultSubViewForTab(initialRoute.tab))
    );
  }

  window.addEventListener('popstate', async (event) => {
    // Fermer le tiroir mobile s'il est ouvert
    const sidebar = document.getElementById('appSidebar') || document.querySelector('.sidebar');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    if (sidebar?.classList.contains('open')) {
      sidebar.classList.remove('open');
      sidebarBackdrop?.classList.remove('active');
      document.body.style.overflow = '';
    }

    const route = parseNavRouteFromLocation(event.state) || { tab: 'dashboard', subView: null };
    isRestoringFromPopstate = true;
    try {
      await applyNavRoute(route);
    } finally {
      isRestoringFromPopstate = false;
    }
  });
}

// Bascule d'onglets
function switchTab(tabName, options = {}) {
  // Sécurité d'accès : Questionnaires membres non accessibles directement en rôle Administrateur
  if (tabName === 'questionnaire' && isCurrentAdmin()) {
    showToast('⚠️ Les questionnaires ne sont pas utilisés par le rôle Administrateur.');
    return;
  }
  // Sécurité d'accès : Mes Affinités réservé aux Abonnés
  if (tabName === 'my-affinities' && getActiveRole() !== 'subscriber') {
    showToast('⚠️ La section Mes Affinités est réservée aux membres Abonnés.');
    return;
  }
  // Sécurité d'accès : Section Affinité Superviseur réservée aux Administrateurs
  if (tabName === 'admin-affinity' && !isCurrentAdmin()) {
    showToast('⚠️ Accès restreint : La section Affinité est réservée aux administrateurs.');
    return;
  }
  // Sécurité d'accès : Banque de questions réservée exclusivement aux Administrateurs
  if (tabName === 'questions-bank' && !isCurrentAdmin()) {
    showToast('⚠️ Accès restreint : La banque de questions est réservée aux administrateurs.');
    return;
  }
  // Sécurité d'accès : Aperçu Mobile & Montre réservé exclusivement aux Administrateurs
  if (tabName === 'devices-preview' && !isCurrentAdmin()) {
    showToast('⚠️ Accès restreint : La section Mobile & Montre est réservée aux administrateurs.');
    return;
  }
  // Sécurité d'accès : Console d'administration réservée aux Administrateurs
  if (tabName === 'admin' && !isCurrentAdmin()) {
    showToast('⚠️ Accès restreint : La console d\'administration est réservée aux administrateurs.');
    return;
  }

  if (tabName !== 'roles-guide' && typeof clioState !== 'undefined' && clioState.isOpen && clioState.mode === 'apropos-pourquoi') {
    stopAProposAssistantReading(true);
  }

  document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const targetPane = document.getElementById(`tab-${tabName}`);
  const targetNav = document.querySelector(`.nav-item[data-tab="${tabName}"]`);

  if (targetPane) targetPane.classList.add('active');
  if (targetNav) targetNav.classList.add('active');
  state.activeTab = tabName;

  if (!options.skipHistory) {
    syncBrowserHistory(tabName, getDefaultSubViewForTab(tabName), options.replaceHistory ? 'replace' : 'push');
  }

  // Remettre en haut la zone centrale défilante lors d'un changement d'onglet
  const mainContentEl = document.querySelector('.main-content');
  if (mainContentEl) mainContentEl.scrollTop = 0;
  window.scrollTo(0, 0);

  const titles = {
    'dashboard': { title: 'Tableau de bord', sub: 'Aperçu global, dynamique des profils et affinités calculées' },
    'profiles': { 
      title: isCurrentAdmin() ? 'Gestion des Profils' : 'Mon Profil', 
      sub: isCurrentAdmin() ? 'Supervisez et gérez les comptes membres' : 'Consultez et complétez votre profil, vos informations et vos questions autorisées' 
    },
    'questionnaire': { title: 'Questionnaires', sub: 'Axes Vécu (V), Actuel (A), Découverte (D), Partage (P) et Goûts (G)' },
    'affinity': { title: 'Demande de Match & Radar d\'Affinité', sub: 'Calcul multidimensionnel, synergie croisée et points de fusion' },
    'my-affinities': { title: 'Mes Affinités', sub: 'Posez vos questions via IA sur les membres matchés qui ont autorisé l\'exploration' },
    'admin-affinity': { title: 'Affinité', sub: 'Simulez des questions IA sur un membre et consultez les échanges horodatés entre membres' },
    'questions-bank': { title: 'Banque de Questions', sub: 'Gestion des jeux, des classes et des thématiques' },
    'devices-preview': { title: 'Multi-Plateforme (Mobile & Montre)', sub: 'Simulation en direct sur Smartphone et Smartwatch' },
    'admin': { title: 'Administration', sub: 'Supervision des membres, des demandes d\'accès, de l\'historique et des sauvegardes' },
    'roles-guide': { title: 'A propos...', sub: 'Le pourquoi, le comment, les questions et les questions fréquentes d\'Affinity' }
  };

  if (titles[tabName]) {
    document.getElementById('pageTitle').textContent = titles[tabName].title;
    document.getElementById('pageSubtitle').textContent = titles[tabName].sub;
  }

  if (tabName === 'dashboard') {
    refreshDashboardPendingHighlights();
    if (typeof loadDashboardMemberActivities === 'function') loadDashboardMemberActivities();
  } else if (tabName === 'profiles') {
    if (!isCurrentAdmin()) {
      renderSingleUserProfile();
    } else {
      renderProfilesGrid();
    }
  } else if (tabName === 'questionnaire') {
    updateQuestionnaireProfileHeader();
    updateProgressBar();
    renderQuestionsDeck();
    if (state.questionnaireStatsOpen) {
      renderQuestionnaireStatistics();
    }
    if (typeof syncClioOptionUi === 'function') syncClioOptionUi();
  } else if (tabName === 'affinity') {
    updateProfileDropdowns();
    updateAffinityAccessUi();
    updateAffinitySelectorsStatus();
    updateTargetProfilePreview();
    loadMatchRequests();
    renderMatchCandidates(state.matchGenderFilter || 'opposite');
  } else if (tabName === 'my-affinities') {
    loadAiSuggestedQuestions(false);
    loadMatchRequests().then(() => refreshSubscriberAiMatchSelector());
  } else if (tabName === 'admin-affinity') {
    populateAdminAiSelectors();
    populateAdminExchangesFilters();
    loadAdminAffinityExchanges();
    loadAiSuggestedQuestions(true);
  } else if (tabName === 'questions-bank') {
    populateBankFilters();
    renderQuestionsTable();
    loadQuestions();
    loadPendingQuestions();
  } else if (tabName === 'devices-preview') {
    updateDevicesPreview();
  } else if (tabName === 'admin') {
    switchAdminSubTab(state.adminSubTab || 'users', { skipHistory: true });
    loadAdminAccessRequests(); // Met à jour le badge des demandes d'accès en attente
  } else if (tabName === 'roles-guide') {
    switchAProposPage(state.aproposPage || 'pourquoi', { skipHistory: true });
  }
}

// Helpers Rôles & Privilèges
function getActiveProfile() {
  return state.profiles.find(p => p.id === state.activeProfileId);
}

function getLoggedInAdmin() {
  if (state.realAdminId) {
    return state.profiles.find(p => p.id === state.realAdminId);
  }
  return state.profiles.find(p => p.role === 'admin');
}

function isRealAdmin() {
  if (state.currentUser) {
    return state.currentUser.role === 'admin';
  }
  if (state.realAdminId) {
    const me = state.profiles ? state.profiles.find(p => p.id === state.realAdminId) : null;
    return me?.role === 'admin';
  }
  const cur = getActiveProfile();
  return cur?.role === 'admin';
}

function getActiveRole() {
  if (state.simulatedRole) {
    return state.simulatedRole;
  }
  if (state.adminInspectingProfileId && isRealAdmin()) {
    return 'admin';
  }
  const p = getActiveProfile();
  return p?.role || 'guest';
}

function isCurrentAdmin() {
  return getActiveRole() === 'admin';
}

function isCurrentSubscriberOrAdmin() {
  const r = getActiveRole();
  return r === 'subscriber' || r === 'admin';
}

// Remplissage dynamique des menus déroulants de profil de test
function populateSimulatedProfileDropdowns(role, selectedProfileId) {
  const headerSelect = document.getElementById('selectSimulatedProfile');
  const bannerSelect = document.getElementById('bannerSimulatedProfileSelect');
  if (!headerSelect && !bannerSelect) return;

  const currentRole = role || 'subscriber';
  const matching = state.profiles.filter(p => p.role === currentRole);
  const others = state.profiles.filter(p => p.role !== currentRole && p.role !== 'admin');

  let optionsHtml = '';

  if (matching.length > 0) {
    const groupTitle = currentRole === 'subscriber' ? '⭐ Abonnés disponibles' : '👤 Invités disponibles';
    optionsHtml += `<optgroup label="${groupTitle}">` + matching.map(p => {
      const isSel = (p.id === selectedProfileId) ? 'selected' : '';
      return `<option value="${p.id}" ${isSel}>${p.pseudo} (${formatAffId(p.id)}${getRoleTextSuffix(p)})</option>`;
    }).join('') + `</optgroup>`;
  }

  if (others.length > 0) {
    const groupTitle = currentRole === 'subscriber' ? '👤 Autres profils (Invités)' : '⭐ Autres profils (Abonnés)';
    optionsHtml += `<optgroup label="${groupTitle}">` + others.map(p => {
      const isSel = (p.id === selectedProfileId) ? 'selected' : '';
      const roleTag = p.role === 'subscriber' ? '⭐' : '👤';
      return `<option value="${p.id}" ${isSel}>${roleTag} ${p.pseudo} (${formatAffId(p.id)}${getRoleTextSuffix(p)})</option>`;
    }).join('') + `</optgroup>`;
  }

  if (!optionsHtml) {
    optionsHtml = `<option value="">(Aucun profil membre créé)</option>`;
  }

  if (headerSelect) {
    headerSelect.innerHTML = optionsHtml;
    headerSelect.value = selectedProfileId;
  }
  if (bannerSelect) {
    bannerSelect.innerHTML = optionsHtml;
    bannerSelect.value = selectedProfileId;
  }
}

// Activation ou changement de vue de simulation pour l'administrateur
function setSimulatedRole(role, targetProfileId = null) {
  if (!isRealAdmin()) return;
  if (!role || role === 'none' || role === 'admin') {
    exitRoleSimulation();
    return;
  }

  // Mémoriser l'administrateur d'origine si pas encore fait
  if (!state.realAdminId && state.activeProfileId) {
    const curr = state.profiles.find(p => p.id === state.activeProfileId);
    if (curr && curr.role === 'admin') {
      state.realAdminId = curr.id;
    }
  }

  state.simulatedRole = role;

  // Déterminer le profil à incarner
  let chosenId = targetProfileId;
  if (!chosenId) {
    const matching = state.profiles.filter(p => p.role === role);
    chosenId = matching.length > 0 ? matching[0].id : state.activeProfileId;
  }
  state.simulatedProfileId = chosenId;

  // Afficher et remplir les sélecteurs de profil
  populateSimulatedProfileDropdowns(role, chosenId);

  const headerBox = document.getElementById('headerSimProfileBox');
  if (headerBox) headerBox.style.display = 'inline-flex';

  const banner = document.getElementById('roleSimulationBanner');
  const label = document.getElementById('simulatedRoleLabel');
  if (banner && label) {
    banner.style.display = 'flex';
    label.className = `sim-role-name ${role}`;
    label.textContent = (role === 'subscriber') ? '⭐ Abonné' : '👤 Invité';
  }

  const selectRole = document.getElementById('selectSimulatedRole');
  if (selectRole) selectRole.value = role;

  // Appliquer le profil incarné
  const prof = state.profiles.find(p => p.id === chosenId);
  setActiveProfile(chosenId);
  updateProfileDropdowns();
  applyRolePermissionsUi();

  showToast(`👁️ Mode Test : Vue ${role === 'subscriber' ? 'Abonné' : 'Invité'} activée sous le profil « <strong>${prof ? prof.pseudo : '#' + chosenId}</strong> »`);

  // Si l'utilisateur est sur l'onglet Profil, rafraîchir sa fiche
  const currentTab = document.querySelector('.nav-item.active')?.getAttribute('data-tab');
  if (currentTab === 'profiles') {
    renderSingleUserProfile();
  }
}

// Changement du profil incarné pendant la simulation
function changeSimulatedProfile(profileId) {
  const pid = parseInt(profileId, 10);
  const prof = state.profiles.find(p => p.id === pid);
  if (!prof) return;

  state.simulatedProfileId = pid;

  // Synchronisation du rôle simulé si le profil choisi a un statut différent
  const profRole = (prof.role === 'subscriber') ? 'subscriber' : 'guest';
  if (prof.role !== 'admin' && state.simulatedRole !== profRole) {
    state.simulatedRole = profRole;
    const selectRole = document.getElementById('selectSimulatedRole');
    if (selectRole) selectRole.value = profRole;

    const label = document.getElementById('simulatedRoleLabel');
    if (label) {
      label.className = `sim-role-name ${profRole}`;
      label.textContent = (profRole === 'subscriber') ? '⭐ Abonné' : '👤 Invité';
    }
  }

  const headerSelect = document.getElementById('selectSimulatedProfile');
  const bannerSelect = document.getElementById('bannerSimulatedProfileSelect');
  if (headerSelect) headerSelect.value = pid;
  if (bannerSelect) bannerSelect.value = pid;

  setActiveProfile(pid);
  updateProfileDropdowns();
  applyRolePermissionsUi();

  showToast(`👁️ Profil incarné : <strong>${prof.pseudo}</strong> (${formatAffId(pid)}) [${profRole === 'subscriber' ? 'Abonné' : 'Invité'}]`);

  const currentTab = document.querySelector('.nav-item.active')?.getAttribute('data-tab');
  if (currentTab === 'profiles') {
    renderSingleUserProfile();
  } else if (currentTab === 'affinity') {
    updateAffinitySelectorsStatus();
    updateTargetProfilePreview();
    loadMatchRequests();
    renderMatchCandidates(state.matchGenderFilter || 'opposite');
  } else if (currentTab === 'my-affinities') {
    loadMatchRequests().then(() => refreshSubscriberAiMatchSelector());
  }
}

// Tester immédiatement la vue sous un profil précis depuis la liste admin
function testViewAsProfile(profileId) {
  const prof = state.profiles.find(p => p.id === profileId);
  if (!prof) return;
  state.adminInspectingProfileId = null;

  const targetRole = (prof.role === 'admin') ? 'none' : (prof.role || 'guest');
  if (targetRole === 'none') {
    exitRoleSimulation();
    setActiveProfile(profileId);
  } else {
    setSimulatedRole(targetRole, profileId);
    switchTab('profiles');
  }
}

function exitRoleSimulation() {
  state.simulatedRole = null;
  state.simulatedProfileId = null;

  const banner = document.getElementById('roleSimulationBanner');
  if (banner) banner.style.display = 'none';

  const headerBox = document.getElementById('headerSimProfileBox');
  if (headerBox) headerBox.style.display = 'none';

  const select = document.getElementById('selectSimulatedRole');
  if (select) select.value = 'none';

  // Rétablir le compte administrateur réel
  if (state.realAdminId) {
    setActiveProfile(state.realAdminId);
  }

  showToast('👑 Retour à la vue Administrateur');
  applyRolePermissionsUi();

  const currentTab = document.querySelector('.nav-item.active')?.getAttribute('data-tab');
  if (currentTab === 'profiles') {
    renderProfilesGrid();
  }
}

// Fermeture de la fiche individuelle et retour immédiat à la liste de gestion des profils
function exitToProfilesList() {
  if (state.realAdminId) {
    revertToAdmin();
    return;
  }
  exitRoleSimulation();
  const profilesAdminView = document.getElementById('profilesAdminView');
  const singleProfileUserView = document.getElementById('singleProfileUserView');
  if (profilesAdminView && singleProfileUserView) {
    profilesAdminView.style.display = 'block';
    singleProfileUserView.style.display = 'none';
  }
  const exitBar = document.getElementById('ckpAdminExitBar');
  if (exitBar) exitBar.style.display = 'none';
  switchTab('profiles');
  renderProfilesGrid();
}

function applyRolePermissionsUi() {
  const effectiveRole = getActiveRole();

  // 1. Badge dans le widget profil
  const roleBadge = document.getElementById('activeRoleBadge');
  if (roleBadge) {
    roleBadge.className = `role-badge ${effectiveRole}`;
    if (state.simulatedRole) {
      roleBadge.innerHTML = (effectiveRole === 'subscriber') ? '⭐ Abonné (Test)' : '👤 Invité (Test)';
    } else {
      if (effectiveRole === 'admin') {
        roleBadge.innerHTML = '👑 Admin';
      } else if (effectiveRole === 'subscriber') {
        roleBadge.innerHTML = '⭐ Abonné';
      } else {
        roleBadge.innerHTML = '👤 Invité';
      }
    }
  }
  syncIaBadgeEl('activeIaBadge', (state.adminInspectingProfileId && isRealAdmin() && !state.simulatedRole) ? getLoggedInAdmin() : getActiveProfile());

  // 2. Renommer l'onglet Profil dans la sidebar : "Mon Profil" pour Invité/Abonné, "Gestion des Profils" pour Admin
  const navProfilesLabel = document.getElementById('navProfilesLabel');
  if (navProfilesLabel) {
    navProfilesLabel.textContent = isCurrentAdmin() ? 'Gestion des Profils' : 'Mon Profil';
  }

  // 2b. Cloisonnement de la vue Profils :
  // - Les Invités et Abonnés ne voient et n'interviennent que sur leur propre profil (singleProfileUserView)
  // - L'Administrateur a accès à la vue complète (profilesAdminView)
  const profilesAdminView = document.getElementById('profilesAdminView');
  const singleProfileUserView = document.getElementById('singleProfileUserView');
  if (profilesAdminView && singleProfileUserView) {
    if (isCurrentAdmin() && !state.adminInspectingProfileId) {
      profilesAdminView.style.display = 'block';
      singleProfileUserView.style.display = 'none';
      renderProfilesGrid();
    } else {
      profilesAdminView.style.display = 'none';
      singleProfileUserView.style.display = 'block';
      renderSingleUserProfile();
    }
  }

  // 3. Onglet Admin dans la sidebar
  const navAdmin = document.getElementById('navAdminItem');
  if (navAdmin) {
    if (isCurrentAdmin()) {
      navAdmin.style.display = 'flex';
    } else {
      navAdmin.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-admin') {
        switchTab('dashboard');
      }
    }
  }

  // 3b. Onglet Banque de questions dans la sidebar (Réservé exclusivement à l'Admin)
  const navBank = document.getElementById('navQuestionsBankItem');
  if (navBank) {
    if (isCurrentAdmin()) {
      navBank.style.display = 'flex';
    } else {
      navBank.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-questions-bank') {
        switchTab('dashboard');
      }
    }
  }

  // 3c. Onglet Questionnaire dans la sidebar (masqué pour l'Administrateur, accessible aux Invités et Abonnés)
  const navQuestionnaire = document.getElementById('navQuestionnaireItem');
  if (navQuestionnaire) {
    if (isCurrentAdmin()) {
      navQuestionnaire.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-questionnaire') {
        switchTab('dashboard');
      }
    } else {
      navQuestionnaire.style.display = 'flex';
    }
  }

  // 3c bis. Onglet Mobile & Montre dans la sidebar (Réservé exclusivement à l'Administrateur)
  const navDevicesPreview = document.getElementById('navDevicesPreviewItem');
  if (navDevicesPreview) {
    if (isCurrentAdmin()) {
      navDevicesPreview.style.display = 'flex';
    } else {
      navDevicesPreview.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-devices-preview') {
        switchTab('dashboard');
      }
    }
  }

  // 3c ter. Onglet Mes Affinités dans la sidebar (Visible exclusivement pour les Abonnés)
  const navMyAffinities = document.getElementById('navMyAffinitiesItem');
  if (navMyAffinities) {
    if (effectiveRole === 'subscriber') {
      navMyAffinities.style.display = 'flex';
    } else {
      navMyAffinities.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-my-affinities') {
        switchTab('dashboard');
      }
    }
  }

  // 3c quater. Onglet Affinité dans la sidebar (Visible exclusivement pour les Administrateurs)
  const navAdminAffinity = document.getElementById('navAdminAffinityItem');
  if (navAdminAffinity) {
    if (isCurrentAdmin()) {
      navAdminAffinity.style.display = 'flex';
    } else {
      navAdminAffinity.style.display = 'none';
      const currentActivePane = document.querySelector('.tab-pane.active');
      if (currentActivePane && currentActivePane.id === 'tab-admin-affinity') {
        switchTab('dashboard');
      }
    }
  }

  // 3d. Adaptation du Hero Banner du Dashboard selon le rôle
  const btnHeroAction = document.getElementById('btnHeroAction');
  const heroTextP = document.getElementById('heroBannerSubtitle');
  if (isCurrentAdmin()) {
    if (btnHeroAction) {
      btnHeroAction.textContent = 'Gérer la banque de questions';
      btnHeroAction.onclick = () => switchTab('questions-bank');
    }
    if (heroTextP) {
      heroTextP.textContent = "Supervisez les profils membres, administrez la banque de questions et pilotez les calculs d'affinités électives.";
    }
  } else {
    if (btnHeroAction) {
      btnHeroAction.textContent = 'Commencer à répondre';
      btnHeroAction.onclick = () => switchTab('questionnaire');
    }
    if (heroTextP) {
      heroTextP.textContent = "Complétez votre profil, répondez aux axes Vécu (V), Actuel (A), Découverte (D) et Partage (P), et révélez la proximité élective entre profils.";
    }
  }

  // 4. Sélecteur de simulation dans le header (accessible pour un vrai admin en vue normale admin uniquement)
  const simSwitchBox = document.getElementById('simulationSwitchBox');
  if (simSwitchBox) {
    simSwitchBox.style.display = (isRealAdmin() && isCurrentAdmin() && !state.simulatedRole) ? 'flex' : 'none';
  }

  // 5. Calculateur d'Affinité (Verrouillé si Invité)
  updateAffinityAccessUi();

  // 5b. Adaptation du bouton et du gestionnaire de match
  const btnMatch = document.getElementById('btnComputeAffinity');
  if (btnMatch) {
    if (effectiveRole === 'subscriber') {
      btnMatch.innerHTML = '<span>💌</span> Demande de Match';
    } else if (effectiveRole === 'admin') {
      btnMatch.innerHTML = '<span>⚡</span> Lancer un Match Direct';
    } else {
      btnMatch.innerHTML = '<span>🔒</span> Réservé aux Abonnés';
    }
  }

  // 5c. Section des demandes de match (Abonnés et Admins)
  const mrSection = document.getElementById('matchRequestsSection');
  if (mrSection) {
    if (effectiveRole === 'subscriber' || effectiveRole === 'admin') {
      mrSection.style.display = 'block';
      loadMatchRequests();
    } else {
      mrSection.style.display = 'none';
    }
  }

  // 6. Banque de questions (Bouton d'ajout et boutons d'édition)
  const btnAddQ = document.getElementById('btnOpenAddQuestion');
  if (btnAddQ) {
    btnAddQ.style.display = isCurrentAdmin() ? 'inline-flex' : 'none';
  }

  // 7. Bouton Nouveau Profil dans le header (Visible exclusivement pour l'Administrateur)
  const btnNewProfile = document.getElementById('btnNewProfileModal');
  if (btnNewProfile) {
    btnNewProfile.style.display = isCurrentAdmin() ? 'inline-flex' : 'none';
  }

  // 8. Boutons persistants Revenir Administrateur (sidebar et header)
  // Strictement réservés à l'Administrateur ayant explicitement activé une simulation de rôle
  const showRevert = Boolean(isRealAdmin() && state.simulatedRole);

  const btnRevertSidebar = document.getElementById('btnRevertToAdmin');
  const btnRevertHeader = document.getElementById('btnHeaderRevertAdmin');
  if (btnRevertSidebar) {
    btnRevertSidebar.style.display = showRevert ? 'flex' : 'none';
  }
  if (btnRevertHeader) {
    btnRevertHeader.style.display = showRevert ? 'inline-flex' : 'none';
  }

  updateQuestionnaireProfileHeader();
  renderQuestionsTable();
  updateAdminCockpitRoleBar();
  if (typeof syncDashboardBottomView === 'function') {
    syncDashboardBottomView();
    if (typeof loadDashboardMemberActivities === 'function') {
      loadDashboardMemberActivities();
    }
  }
}

function updateQuestionnaireProfileHeader() {
  const metaBar = document.getElementById('questionnaireMetaBar');
  const profInfo = document.getElementById('qActiveProfileInfo');
  const profSelectorWrap = document.getElementById('qProfileSelectorWrap');
  if (!metaBar) return;

  const curProf = getActiveProfile();
  if (profSelectorWrap) {
    profSelectorWrap.style.display = isCurrentAdmin() ? 'flex' : 'none';
  }
  if (profInfo) {
    profInfo.style.display = 'flex';
    const avatarEl = document.getElementById('qActiveProfileAvatar');
    const pseudoEl = document.getElementById('qActiveProfilePseudo');
    const roleEl = document.getElementById('qActiveProfileRole');
    const subEl = document.getElementById('qActiveProfileSub');
    if (curProf) {
      if (avatarEl) applyAvatarToElement(avatarEl, curProf.pseudo, curProf.avatar);
      if (pseudoEl) pseudoEl.textContent = curProf.pseudo || 'Mon Profil';
      if (roleEl) {
        roleEl.className = `role-badge ${curProf.role}`;
        if (curProf.role === 'admin') {
          roleEl.textContent = '👑 Admin • Accès Abonné';
        } else if (curProf.role === 'subscriber') {
          roleEl.textContent = '⭐ Abonné';
        } else {
          roleEl.textContent = '👤 Invité';
        }
      }
      syncIaBadgeEl('qActiveProfileIaBadge', curProf);
      if (subEl) {
        if (curProf.role === 'admin') {
          subEl.textContent = 'Accès complet au questionnaire (tous les jeux et classes) comme un Abonné';
        } else {
          subEl.textContent = (curProf.role === 'subscriber')
            ? 'Complétez vos réponses pour révéler vos affinités électives'
            : 'Complétez vos réponses pour découvrir votre indice de compatibilité';
        }
      }
    }
  }
}
window.updateQuestionnaireProfileHeader = updateQuestionnaireProfileHeader;

function revertToAdmin() {
  if (!isRealAdmin()) return;
  let adminId = state.realAdminId;
  if (!adminId && state.profiles) {
    const adm = state.profiles.find(p => p.role === 'admin');
    if (adm) adminId = adm.id;
  }
  if (!adminId) adminId = 1;

  state.realAdminId = adminId;
  state.simulatedRole = null;
  state.simulatedProfileId = null;

  // Masquer les bandeaux et sélecteurs de simulation
  state.adminInspectingProfileId = null;
  const banner = document.getElementById('roleSimulationBanner');
  if (banner) banner.style.display = 'none';

  const select = document.getElementById('selectSimulatedRole');
  if (select) select.value = 'none';

  const headerBox = document.getElementById('headerSimProfileBox');
  if (headerBox) headerBox.style.display = 'none';

  const exitBar = document.getElementById('ckpAdminExitBar');
  if (exitBar) exitBar.style.display = 'none';

  // Rétablir le profil actif sur l'administrateur
  setActiveProfile(adminId);
  applyRolePermissionsUi();

  // Si on était dans la vue unitaire, rétablir la vue complète des profils
  const profilesAdminView = document.getElementById('profilesAdminView');
  const singleProfileUserView = document.getElementById('singleProfileUserView');
  if (profilesAdminView && singleProfileUserView) {
    profilesAdminView.style.display = 'block';
    singleProfileUserView.style.display = 'none';
  }

  showToast('👑 Session Administrateur rétablie');
  renderProfilesGrid();
}
window.revertToAdmin = revertToAdmin;

// ==========================================================================
// GESTION DU CALCULATEUR D'AFFINITÉ & GALERIE DES PROFILS COMPLÉTÉS
// ==========================================================================

function isCurrentProfileCompleted() {
  const curProf = getActiveProfile();
  if (!curProf) return false;
  if (curProf.role === 'admin') return true;
  if (curProf.is_completed === true) return true;

  // 1. Complétude des caractéristiques d'identité (Classe 8 : seuil de 95% pour tolérer les questions non applicables)
  const sPct = state.selfCompletionPct ?? curProf.self_completion_pct ?? 0;
  const pPct = state.partnerCompletionPct ?? curProf.partner_completion_pct ?? 0;
  if (sPct < 95 || pPct < 95) return false;

  // 2. Fiche de base (sexe, date de naissance, localisation, bio)
  const hasBasic = Boolean(
    curProf.has_identity || 
    (curProf.sexe && (curProf.sexe === 1 || curProf.sexe === 2) && curProf.date_naissance && (curProf.habite_commune || curProf.ville) && curProf.bio)
  );
  return hasBasic;
}

function updateAffinityAccessUi() {
  const role = getActiveRole();
  const guestLock = document.getElementById('affinityGuestLock');
  const incompleteLock = document.getElementById('affinityIncompleteLock');
  const calcContent = document.getElementById('affinityCalculatorContent');
  
  if (!guestLock || !calcContent) return;

  // Masquer les anciens panneaux manuels résiduels
  const selectorPanel = document.getElementById('affinitySelectorPanel');
  if (selectorPanel) selectorPanel.style.display = 'none';

  const previewCard = document.getElementById('targetProfilePreviewCard');
  if (previewCard) previewCard.style.display = 'none';

  // 1. Rôle Invité : bloqué par le panneau Invité
  if (role === 'guest') {
    guestLock.style.display = 'block';
    if (incompleteLock) incompleteLock.style.display = 'none';
    calcContent.style.display = 'none';
    return;
  }

  // 2. Rôle Administrateur : Espace Superviseur dédié (Section profils disponibles supprimée)
  if (isCurrentAdmin()) {
    guestLock.style.display = 'none';
    if (incompleteLock) incompleteLock.style.display = 'none';
    calcContent.style.display = 'block';

    // RÈGLE DEMANDÉE : Pour l'administrateur, la section profils complétés disponibles doit être supprimée
    const candidatesSection = document.getElementById('matchCandidatesSection');
    if (candidatesSection) candidatesSection.style.display = 'none';

    // Afficher la section Superviseur des matchs (simulations discrètes & historique exhaustif)
    const adminSupervision = document.getElementById('adminMatchSupervisionSection');
    if (adminSupervision) {
      adminSupervision.style.display = 'block';
      populateAdminDiscreetProfileSelectors();
      loadAdminSupervisionMatches();
    }

    // Masquer le module de demandes bilatérales abonnés
    const subMatchSection = document.getElementById('subscriberMatchSection');
    if (subMatchSection) subMatchSection.style.display = 'none';

    return;
  }

  // 3. Rôle Abonné : vérifier obligatoirement que son profil est complété à 100%
  const isComplete = isCurrentProfileCompleted();
  if (!isComplete) {
    guestLock.style.display = 'none';
    if (incompleteLock) {
      incompleteLock.style.display = 'block';
      const sPct = state.selfCompletionPct ?? 0;
      const pPct = state.partnerCompletionPct ?? 0;
      const elPctSelf = document.getElementById('lockPctSelf');
      const elPctPartner = document.getElementById('lockPctPartner');
      if (elPctSelf) elPctSelf.textContent = `${sPct}%`;
      if (elPctPartner) elPctPartner.textContent = `${pPct}%`;
    }
    calcContent.style.display = 'none';
    return;
  }

  // 4. Abonné avec profil 100% complété : Galerie des candidats disponibles & Demandes
  guestLock.style.display = 'none';
  if (incompleteLock) incompleteLock.style.display = 'none';
  calcContent.style.display = 'block';

  // Afficher la galerie des profils candidats complétés pour l'abonné
  const candidatesSection = document.getElementById('matchCandidatesSection');
  if (candidatesSection) candidatesSection.style.display = 'block';

  // Masquer la section Superviseur administrateur
  const adminSupervision = document.getElementById('adminMatchSupervisionSection');
  if (adminSupervision) adminSupervision.style.display = 'none';

  // Afficher les demandes de match de l'abonné
  const subMatchSection = document.getElementById('subscriberMatchSection');
  if (subMatchSection) {
    subMatchSection.style.display = 'block';
    loadMatchRequests();
  }

  renderMatchCandidates(state.matchGenderFilter || 'opposite');
}

// ==========================================
// CALCUL DE DISTANCE CLIENT & COORDONNÉES
// ==========================================
const CITY_COORDINATES = {
  "paris": [48.8566, 2.3522], "lyon": [45.7640, 4.8357], "marseille": [43.2965, 5.3698],
  "toulouse": [43.6047, 1.4442], "nice": [43.7102, 7.2620], "nantes": [47.2184, -1.5536],
  "strasbourg": [48.5734, 7.7521], "montpellier": [43.6108, 3.8767], "bordeaux": [44.8378, -0.5792],
  "lille": [50.6292, 3.0573], "rennes": [48.1173, -1.6778], "reims": [49.2583, 4.0317],
  "toulon": [43.1242, 5.9280], "saint-etienne": [45.4397, 4.3872], "le havre": [49.4944, 0.1079],
  "grenoble": [45.1885, 5.7245], "dijon": [47.3220, 5.0415], "angers": [47.4784, -0.5632],
  "villeurbanne": [45.7719, 4.8902], "nimes": [43.8367, 4.3601], "clermont-ferrand": [45.7772, 3.0870],
  "aix-en-provence": [43.5297, 5.4474], "brest": [48.3904, -4.4861], "tours": [47.3941, 0.6848],
  "amiens": [49.8941, 2.2957], "annecy": [45.8992, 6.1294], "metz": [49.1193, 6.1757],
  "besancon": [47.2378, 6.0241], "perpignan": [42.6887, 2.8948], "orleans": [47.9029, 1.9093],
  "caen": [49.1829, -0.3707], "mulhouse": [47.7508, 7.3359], "rouen": [49.4432, 1.0999],
  "nancy": [48.6921, 6.1844], "avignon": [43.9493, 4.8055], "poitiers": [46.5802, 0.3404],
  "la rochelle": [46.1603, -1.1511], "pau": [43.2951, -0.3708], "calais": [50.9513, 1.8587],
  "cannes": [43.5528, 7.0174], "antibes": [43.5804, 7.1251], "valence": [44.9333, 4.8917],
  "bruxelles": [50.8503, 4.3517], "geneve": [46.2044, 6.1432], "lausanne": [46.5197, 6.6323],
  "luxembourg": [49.6116, 6.1319], "monaco": [43.7384, 7.4246]
};

function calculateDistanceKmClient(city1, city2) {
  if (!city1 || !city2) return null;
  const c1 = city1.trim().toLowerCase();
  const c2 = city2.trim().toLowerCase();
  if (c1 === c2) return 0;
  let coord1 = null, coord2 = null;
  for (const [name, pos] of Object.entries(CITY_COORDINATES)) {
    if (name.includes(c1) || c1.includes(name)) { coord1 = pos; break; }
  }
  for (const [name, pos] of Object.entries(CITY_COORDINATES)) {
    if (name.includes(c2) || c2.includes(name)) { coord2 = pos; break; }
  }
  if (!coord1 || !coord2) {
    let h1 = 0, h2 = 0;
    for (let i = 0; i < c1.length; i++) h1 = (h1 << 5) - h1 + c1.charCodeAt(i);
    for (let i = 0; i < c2.length; i++) h2 = (h2 << 5) - h2 + c2.charCodeAt(i);
    return (Math.abs(h1 - h2) % 420) + 60;
  }
  const toRad = x => (x * Math.PI) / 180;
  const lat1 = toRad(coord1[0]), lon1 = toRad(coord1[1]);
  const lat2 = toRad(coord2[0]), lon2 = toRad(coord2[1]);
  const dlat = lat2 - lat1, dlon = lon2 - lon1;
  const a = Math.sin(dlat / 2)**2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dlon / 2)**2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6371 * c);
}

function setMatchGenderFilter(filterType) {
  state.matchGenderFilter = filterType || 'opposite';
  renderMatchCandidates(state.matchGenderFilter);
}

function renderMatchCandidates(filterType = null) {
  const grid = document.getElementById('matchCandidatesGrid');
  if (!grid) return;

  if (!filterType) {
    filterType = state.matchGenderFilter || 'opposite';
  } else {
    state.matchGenderFilter = filterType;
  }

  const curProf = getActiveProfile();
  const selP1Val = parseInt(document.getElementById('affProfile1')?.value, 10);
  const p1 = (!isCurrentAdmin() && curProf)
    ? curProf
    : ((state.profiles || []).find(p => p.id === selP1Val) || curProf);
  const p1Id = p1 ? p1.id : null;
  const p1Sexe = p1 ? Number(p1.sexe || 0) : 0; // 1 = Homme, 2 = Femme
  const oppositeSexe = (p1Sexe === 1) ? 2 : (p1Sexe === 2 ? 1 : 0);

  // Mise à jour de l'apparence des boutons de filtres de sexe
  const btnOpp = document.getElementById('btnFilterOpposite');
  const btnSame = document.getElementById('btnFilterSame');
  const btnAll = document.getElementById('btnFilterAll');
  const lblOpp = document.getElementById('labelFilterOpposite');
  const lblSame = document.getElementById('labelFilterSame');

  if (btnOpp) btnOpp.classList.toggle('active', filterType === 'opposite');
  if (btnSame) btnSame.classList.toggle('active', filterType === 'same');
  if (btnAll) btnAll.classList.toggle('active', filterType === 'all');

  if (lblOpp) {
    lblOpp.textContent = (p1Sexe === 1) ? '👩 Femmes (Sexe opposé)' : (p1Sexe === 2 ? '👨 Hommes (Sexe opposé)' : 'Sexe opposé');
  }
  if (lblSame) {
    lblSame.textContent = (p1Sexe === 1) ? '👨 Hommes (Même sexe)' : (p1Sexe === 2 ? '👩 Femmes (Même sexe)' : 'Même sexe');
  }

  // Candidats éligibles :
  // - Profils complétés
  // - Différents de P1
  // - Rôle abonné (non-admin)
  const eligibleCompleted = (state.profiles || []).filter(p => {
    if (p.id === p1Id) return false;
    if (p.role === 'admin') return false;
    const isComp = Boolean(p.is_completed || (p.has_identity && (p.self_completion_pct ?? 0) >= 95 && (p.partner_completion_pct ?? 0) >= 95));
    return isComp;
  });

  // Application du filtre de sexe
  let filtered = [];
  if (filterType === 'opposite' && oppositeSexe !== 0) {
    filtered = eligibleCompleted.filter(p => p.sexe === oppositeSexe);
  } else if (filterType === 'same' && p1Sexe !== 0) {
    filtered = eligibleCompleted.filter(p => p.sexe === p1Sexe);
  } else {
    filtered = eligibleCompleted;
  }

  const myVille = p1 ? (p1.habite_commune || p1.ville || '') : '';

  // Calcul du nombre de matchs déjà réalisés et de la distance pour chaque candidat
  filtered.forEach(p => {
    const candidateVille = p.habite_commune || p.ville || '';
    p.distance_km = calculateDistanceKmClient(myVille, candidateVille);

    // Décompte des matchs acceptés entre p1 et p
    const myMatches = state.myAcceptedMatches || [];
    const acceptedCount = myMatches.filter(m => 
      (m.sender_id === p.id && m.receiver_id === p1Id) ||
      (m.sender_id === p1Id && m.receiver_id === p.id)
    ).length;
    p.matches_count = acceptedCount;
  });

  // Application du tri choisi
  const sortChoice = document.getElementById('selectMatchSort')?.value || 'matches_and_distance';
  if (sortChoice === 'matches_and_distance') {
    // RÈGLE DEMANDÉE : trier par nombre de matchs déjà réalisés (décroissant) ET la distance qui les sépare (croissant)
    filtered.sort((a, b) => {
      if (b.matches_count !== a.matches_count) {
        return b.matches_count - a.matches_count;
      }
      const distA = (a.distance_km !== null && a.distance_km !== undefined) ? a.distance_km : 99999;
      const distB = (b.distance_km !== null && b.distance_km !== undefined) ? b.distance_km : 99999;
      return distA - distB;
    });
  } else if (sortChoice === 'distance_only') {
    filtered.sort((a, b) => {
      const distA = (a.distance_km !== null && a.distance_km !== undefined) ? a.distance_km : 99999;
      const distB = (b.distance_km !== null && b.distance_km !== undefined) ? b.distance_km : 99999;
      return distA - distB;
    });
  } else if (sortChoice === 'matches_only') {
    filtered.sort((a, b) => b.matches_count - a.matches_count);
  } else if (sortChoice === 'last_login') {
    filtered.sort((a, b) => String(b.last_login_at || '').localeCompare(String(a.last_login_at || '')));
  } else if (sortChoice === 'pseudo') {
    filtered.sort((a, b) => a.pseudo.localeCompare(b.pseudo));
  }

  const countBadge = document.getElementById('matchCandidatesCount');
  if (countBadge) {
    countBadge.textContent = `${filtered.length} candidat${filtered.length > 1 ? 's' : ''}`;
  }

  if (filtered.length === 0) {
    let emptyHint = '';
    if (filterType === 'opposite') {
      emptyHint = `Aucun profil complété du sexe opposé n'est actuellement disponible.<br>Vous pouvez élargir votre recherche à <strong>Tous les sexes</strong> avec le bouton ci-dessus.`;
    } else {
      emptyHint = `Aucun autre membre n'a encore complété son profil à 100% dans cette catégorie.`;
    }

    grid.innerHTML = `
      <div class="candidate-empty-state">
        <div class="ces-icon">🔍</div>
        <strong style="color:var(--text-bright); font-size:15px;">Aucun candidat disponible pour ce filtre</strong>
        <p>${emptyHint}</p>
        ${filterType !== 'all' ? `
          <button type="button" class="btn btn-sm btn-secondary" onclick="setMatchGenderFilter('all')">
            <span>👥</span> Élargir à tous les profils complétés
          </button>
        ` : ''}
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const sexeLabel = (p.sexe === 1) ? 'Homme' : (p.sexe === 2 ? 'Femme' : 'Non précisé');
    const sexeIcon = (p.sexe === 1) ? '👨' : (p.sexe === 2 ? '👩' : '👤');
    const ageStr = p.age ? `${p.age} ans` : '';
    const locationStr = p.habite_commune || p.ville || 'Localisation non renseignée';
    const subDetails = [sexeIcon + ' ' + sexeLabel, ageStr, locationStr].filter(Boolean).join(' &bull; ');
    const bioSnippet = p.bio ? `"${p.bio}"` : "Présentation non renseignée.";
    const rechercheSnippet = p.recherche_de ? `Recherche : <strong>${p.recherche_de}</strong>` : '';

    const distStr = (p.distance_km === 0) 
      ? '📍 Même commune &bull; 0 km' 
      : (p.distance_km !== null ? `🚗 ${p.distance_km} km` : '📍 Distance non calculée');

    const lastLoginHtml = formatProfileLastLoginShort(p.last_login_at);
    const hasMatches = (p.matches_count > 0);
    const matchesBadgeHtml = hasMatches 
      ? `<div class="cmc-badge-matches active" title="Vous avez déjà réalisé ${p.matches_count} match(s) avec ce membre">🤝 ${p.matches_count} match${p.matches_count > 1 ? 's' : ''} déjà réalisé${p.matches_count > 1 ? 's' : ''}</div>`
      : `<div class="cmc-badge-matches zero">✨ Aucun match pour l'instant</div>`;
    const loginCountTitle = p.login_count ? ` (${p.login_count} connexion${p.login_count > 1 ? 's' : ''} enregistrée${p.login_count > 1 ? 's' : ''})` : '';
    const loginBadgeHtml = p.last_login_at
      ? `<div class="cmc-badge-login" title="Dernière connexion enregistrée : ${escapeHtml(lastLoginHtml)}${loginCountTitle}">🕒 Dernière connexion : ${escapeHtml(lastLoginHtml)}</div>`
      : `<div class="cmc-badge-login is-never" title="Aucune connexion enregistrée à ce jour">🕒 Jamais connecté</div>`;
    const idTagHtml = isCurrentAdmin() ? `<span class="uph-id-tag">${formatAffId(p.id)}</span>` : '';

    return `
      <div class="candidate-match-card ${hasMatches ? 'has-history-card' : ''}" id="candidateCard_${p.id}" onclick="handleCandidateCardClick(event, ${p.id}, ${p.matches_count})">
        <div>
          <div class="cmc-top">
            <div class="cmc-avatar">${renderAvatarInnerHtml(p.pseudo, p.avatar)}</div>
            <div class="cmc-info">
              <div class="cmc-pseudo-row">
                <span class="cmc-pseudo">${p.pseudo}</span>
                ${idTagHtml}
                ${getIaBadgeHtml(p, true)}
              </div>
              <div class="cmc-sub-row">${subDetails}</div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:5px;">
                <div class="cmc-badge-dist">${distStr}</div>
                ${matchesBadgeHtml}
                ${loginBadgeHtml}
              </div>
            </div>
          </div>
          <div class="cmc-body" style="margin-top:12px;">
            ${bioSnippet}
          </div>
          ${rechercheSnippet ? `<div class="cmc-recherche" style="margin-top:8px;">${rechercheSnippet}</div>` : ''}
        </div>
        <div class="cmc-actions-bottom" style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap;">
          ${hasMatches ? `
            <button type="button" class="btn btn-sm btn-gradient" style="flex:1; justify-content:center;" onclick="event.stopPropagation(); openMatchesHistoryForProfile(${p.id})">
              <span>📜</span> Historique des Matchs (${p.matches_count})
            </button>
            <button type="button" class="btn btn-sm btn-outline" style="justify-content:center;" title="Demander un nouveau match avec ce membre" onclick="event.stopPropagation(); openNewMatchRequestModal(${p.id})">
              <span>💌</span> Nouveau Match
            </button>
          ` : `
            <button type="button" class="btn btn-sm btn-primary" style="width:100%; justify-content:center;" onclick="event.stopPropagation(); openNewMatchRequestModal(${p.id})">
              <span>💌</span> Demander un Match
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// Clic sur une carte candidat :
// - Si match(s) déjà réalisé(s) : ouvre directement l'historique complet
// - Si aucun match : ouvre la demande de match
function handleCandidateCardClick(event, candidateId, matchesCount) {
  if (event.target.closest('button')) return;
  if (matchesCount > 0) {
    openMatchesHistoryForProfile(candidateId);
  } else {
    openNewMatchRequestModal(candidateId);
  }
}

async function selectCandidateAndMatch(candidateId) {
  const curProf = getActiveProfile();
  if (curProf && curProf.role === 'admin') {
    const aff2 = document.getElementById('affProfile2');
    if (aff2) aff2.value = candidateId;
    updateAffinitySelectorsStatus();
    await updateTargetProfilePreview();
    await computeAffinityAction();
    const resultsCard = document.getElementById('affinityResultsContainer');
    if (resultsCard) resultsCard.scrollIntoView({ behavior: 'smooth' });
  } else {
    // Membre abonné : ouvre le tunnel de demande ou d'historique
    const myMatches = state.myAcceptedMatches || [];
    const p1Id = curProf ? curProf.id : null;
    const count = myMatches.filter(m => (m.sender_id === candidateId && m.receiver_id === p1Id) || (m.sender_id === p1Id && m.receiver_id === candidateId)).length;
    if (count > 0) {
      openMatchesHistoryForProfile(candidateId);
    } else {
      openNewMatchRequestModal(candidateId);
    }
  }
}

// Contrôle administrateur de rôle dans le Cockpit
function updateAdminCockpitRoleBar() {
  const bar = document.getElementById('adminCockpitRoleBar');
  if (!bar) return;
  const curProf = getActiveProfile();
  const isReal = isRealAdmin();
  // Afficher la barre seulement si l'utilisateur est un vrai administrateur et qu'il consulte un profil membre (hors compte admin 1)
  if (isReal && curProf && curProf.id !== 1) {
    bar.style.display = 'flex';
    const badge = document.getElementById('acrbCurrentBadge');
    const btnSub = document.getElementById('btnAcrbMakeSubscriber');
    const btnGst = document.getElementById('btnAcrbMakeGuest');
    if (badge) {
      badge.className = `role-badge ${curProf.role}`;
      badge.textContent = (curProf.role === 'subscriber') ? '⭐ Abonné' : '👤 Invité';
    }
    syncIaBadgeEl('acrbCurrentIaBadge', curProf);
    if (btnSub) btnSub.style.display = (curProf.role === 'subscriber') ? 'none' : 'inline-flex';
    if (btnGst) btnGst.style.display = (curProf.role === 'guest') ? 'none' : 'inline-flex';
  } else {
    bar.style.display = 'none';
  }
}

async function acrbSetCurrentRole(newRole) {
  const curProf = getActiveProfile();
  if (!curProf) return;
  await changeProfileRole(curProf.id, newRole);
  updateAdminCockpitRoleBar();
  applyRolePermissionsUi();
}

function isProductionEnvironment() {
  if (state && state.registrationEnabled === false) return true;
  if (state && state.isProductionEnv === true) return true;
  const host = (window.location.hostname || '').toLowerCase();
  return [
    'affinity30.fr', 'www.affinity30.fr',
    'affinity30.com', 'www.affinity30.com',
    'affinity30.net', 'www.affinity30.net',
    'affinity-3l9i.onrender.com'
  ].includes(host);
}

function applyProductionAuthPolicy() {
  const isProd = isProductionEnvironment();
  const btnToggleRegister = document.getElementById('btnToggleRegister');
  const tabsContainer = document.querySelector('.auth-tabs-toggle');
  const marqueeBar = document.getElementById('authProdMarqueeBar');
  const formRegister = document.getElementById('formRegister');

  if (isProd) {
    if (btnToggleRegister) btnToggleRegister.style.display = 'none';
    if (tabsContainer) tabsContainer.style.display = 'none';
    if (formRegister) formRegister.style.display = 'none';
    if (marqueeBar) marqueeBar.style.display = 'block';
  } else {
    if (btnToggleRegister) btnToggleRegister.style.display = '';
    if (marqueeBar) marqueeBar.style.display = 'none';
  }
}

function openAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'flex';
    applyProductionAuthPolicy();
    if (isProductionEnvironment()) {
      switchAuthView('login');
    }
    document.getElementById('loginInput')?.focus();
  }
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function switchAuthView(view) {
  const btnToggleLogin = document.getElementById('btnToggleLogin');
  const btnToggleRegister = document.getElementById('btnToggleRegister');
  const formLogin = document.getElementById('formLogin');
  const formRegister = document.getElementById('formRegister');
  const formForgot = document.getElementById('formForgotPassword');
  const formReset = document.getElementById('formResetPassword');
  const tabsContainer = document.querySelector('.auth-tabs-toggle');
  const subtitle = document.getElementById('authSubtitle');

  // Cacher tous les formulaires
  if (formLogin) formLogin.style.display = 'none';
  if (formRegister) formRegister.style.display = 'none';
  if (formForgot) formForgot.style.display = 'none';
  if (formReset) formReset.style.display = 'none';

  if (view === 'register' && isProductionEnvironment()) {
    view = 'login';
  }

  if (view === 'login') {
    if (tabsContainer) tabsContainer.style.display = isProductionEnvironment() ? 'none' : 'flex';
    if (btnToggleLogin) btnToggleLogin.classList.add('active');
    if (btnToggleRegister) btnToggleRegister.classList.remove('active');
    if (formLogin) formLogin.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Accès sécurisé à votre espace relationnel';
    document.getElementById('loginInput')?.focus();
  } else if (view === 'register') {
    if (tabsContainer) tabsContainer.style.display = 'flex';
    if (btnToggleRegister) btnToggleRegister.classList.add('active');
    if (btnToggleLogin) btnToggleLogin.classList.remove('active');
    if (formRegister) formRegister.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Création instantanée de votre profil Invité';
    document.getElementById('regPseudo')?.focus();
  } else if (view === 'forgot') {
    if (tabsContainer) tabsContainer.style.display = 'none';
    if (formForgot) formForgot.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Récupération de mot de passe';
    document.getElementById('forgotLoginInput')?.focus();
  } else if (view === 'reset') {
    if (tabsContainer) tabsContainer.style.display = 'none';
    if (formReset) formReset.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Définir un nouveau mot de passe';
    document.getElementById('resetCodeInput')?.focus();
  }
}
window.switchAuthView = switchAuthView;

function setupAuthListeners() {
  const btnToggleLogin = document.getElementById('btnToggleLogin');
  const btnToggleRegister = document.getElementById('btnToggleRegister');
  const formLogin = document.getElementById('formLogin');
  const formRegister = document.getElementById('formRegister');
  const formForgot = document.getElementById('formForgotPassword');
  const formReset = document.getElementById('formResetPassword');
  const btnLogout = document.getElementById('btnLogout');

  if (btnToggleLogin) {
    btnToggleLogin.addEventListener('click', () => switchAuthView('login'));
  }
  if (btnToggleRegister) {
    btnToggleRegister.addEventListener('click', () => switchAuthView('register'));
  }

  // Connexion
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const login = document.getElementById('loginInput').value.trim();
      const password = document.getElementById('loginPassword').value.trim();
      const feedback = document.getElementById('loginFeedback');
      const btnToggle = document.getElementById('btnToggleLogin');
      const btnSubmit = document.getElementById('btnSubmitLogin');

      if (!login || !password) {
        if (!login) document.getElementById('loginInput')?.focus();
        else if (!password) document.getElementById('loginPassword')?.focus();
        return;
      }

      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>⏳</span> Connexion en cours...';
      }
      feedback.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ login, password })
        });
        const data = await res.json();
        if (!res.ok) {
          feedback.textContent = data.error || 'Erreur lors de la connexion.';
          feedback.style.display = 'block';
          feedback.style.background = 'rgba(239, 68, 68, 0.15)';
          feedback.style.color = '#ef4444';
          feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        } else {
          setAuthToken(data.token);
          state.currentUser = data.profile;
          state.activeProfileId = data.profile.id;
          if (data.profile.role === 'admin') {
            state.realAdminId = data.profile.id;
          } else {
            state.realAdminId = null;
            state.simulatedRole = null;
            state.simulatedProfileId = null;
          }
          closeAuthModal();
          showToast(`Bienvenue ${data.profile.pseudo} !`, 'success');
          await loadInitialData();
          if (data.profile.role !== 'admin') {
            switchTab('profiles');
            renderSingleUserProfile();
          }
        }
      } catch (err) {
        feedback.textContent = 'Erreur réseau, veuillez réessayer.';
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#ef4444';
        feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
      } finally {
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '<span>🔐</span> Se connecter';
        }
      }
    });
  }

  // Inscription rapide (pseudo et mot de passe uniquement)
  if (formRegister) {
    formRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pseudo = document.getElementById('regPseudo').value.trim();
      const password = document.getElementById('regPassword').value.trim();
      const consentCb = document.getElementById('regConsentCheckbox');
      const feedback = document.getElementById('registerFeedback');
      const btnSubmit = document.getElementById('btnSubmitRegister');

      if (!pseudo || !password) return;
      const pwdCheck = checkPasswordPolicy(password, pseudo);
      if (!pwdCheck.valid) {
        feedback.textContent = pwdCheck.error;
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#ef4444';
        feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        return;
      }
      if (consentCb && !consentCb.checked) {
        feedback.textContent = 'Vous devez certifier avoir 18 ans ou plus, accepter les CGU et consentir au traitement de vos données.';
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#ef4444';
        feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        return;
      }
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Création en cours...';
      feedback.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pseudo, password, consent_accepted: true })
        });
        const data = await res.json();
        if (!res.ok) {
          feedback.textContent = data.error || 'Erreur lors de l\'inscription.';
          feedback.style.display = 'block';
          feedback.style.background = 'rgba(239, 68, 68, 0.15)';
          feedback.style.color = '#ef4444';
          feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        } else {
          setAuthToken(data.token);
          state.currentUser = data.profile;
          state.activeProfileId = data.profile.id;
          closeAuthModal();
          showToast(`Compte créé avec succès ! Bienvenue ${data.profile.pseudo}`, 'success');
          await loadInitialData();
        }
      } catch (err) {
        feedback.textContent = 'Erreur réseau, veuillez réessayer.';
        feedback.style.display = 'block';
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>✨</span> Créer mon profil Invité';
      }
    });
  }

  // Mot de passe oublié - Étape 1 : Demande de code
  if (formForgot) {
    formForgot.addEventListener('submit', async (e) => {
      e.preventDefault();
      const login_or_email = document.getElementById('forgotLoginInput').value.trim();
      const feedback = document.getElementById('forgotFeedback');
      const btnSubmit = document.getElementById('btnSubmitForgot');

      if (!login_or_email) return;
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Vérification en cours...';
      feedback.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ login_or_email })
        });
        const data = await res.json();
        if (!res.ok) {
          feedback.textContent = data.error || 'Impossible de traiter la demande.';
          feedback.style.display = 'block';
          feedback.style.background = 'rgba(239, 68, 68, 0.15)';
          feedback.style.color = '#ef4444';
          feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        } else {
          state.lastForgotIdentifier = login_or_email;
          const targetNotice = document.getElementById('resetTargetIdentifier');
          if (targetNotice) targetNotice.textContent = data.email_masked ? `${data.pseudo} (${data.email_masked})` : data.pseudo;
          
          const banner = document.getElementById('resetCodeBanner');
          const codeInput = document.getElementById('resetCodeInput');
          switchAuthView('reset');
          const resetFeed = document.getElementById('resetFeedback');

          if (data.email_sent) {
            if (banner) banner.textContent = 'Envoyé par e-mail';
            if (codeInput) codeInput.value = '';
            if (resetFeed) {
              resetFeed.innerHTML = `📧 <strong>Code envoyé par e-mail</strong> à <strong>${escapeHtml(data.email_masked || 'votre adresse')}</strong>.<br><span style="font-size:12px;">Consultez votre boîte de réception (et vos courriers indésirables), puis saisissez le code à 6 chiffres ci-dessous (valable 15 minutes).</span>`;
              resetFeed.style.display = 'block';
              resetFeed.style.background = 'rgba(16, 185, 129, 0.15)';
              resetFeed.style.color = '#34d399';
              resetFeed.style.border = '1px solid rgba(16, 185, 129, 0.3)';
            }
          } else {
            if (banner && data.reset_code) banner.textContent = data.reset_code;
            if (codeInput && data.reset_code) codeInput.value = data.reset_code;
            if (resetFeed) {
              resetFeed.innerHTML = `✅ <strong>Code de réinitialisation (mode local) :</strong> <span style="color:#38bdf8; font-size:16px; font-weight:bold; letter-spacing:2px;">${escapeHtml(data.reset_code || '')}</span><br><span style="font-size:12px;">Le code est déjà renseigné ci-dessous. Définissez simplement votre nouveau mot de passe.</span>`;
              resetFeed.style.display = 'block';
              resetFeed.style.background = 'rgba(16, 185, 129, 0.15)';
              resetFeed.style.color = '#34d399';
              resetFeed.style.border = '1px solid rgba(16, 185, 129, 0.3)';
            }
          }
        }
      } catch (err) {
        feedback.textContent = 'Erreur réseau, veuillez réessayer.';
        feedback.style.display = 'block';
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>📧</span> Envoyer le code de réinitialisation';
      }
    });
  }

  // Mot de passe oublié - Étape 2 : Validation du nouveau mot de passe
  if (formReset) {
    formReset.addEventListener('submit', async (e) => {
      e.preventDefault();
      const login_or_email = state.lastForgotIdentifier || document.getElementById('forgotLoginInput')?.value.trim();
      const reset_code = document.getElementById('resetCodeInput').value.trim();
      const new_password = document.getElementById('resetNewPassword').value.trim();
      const confirm_password = document.getElementById('resetConfirmPassword').value.trim();
      const feedback = document.getElementById('resetFeedback');
      const btnSubmit = document.getElementById('btnSubmitReset');

      if (!reset_code || !new_password) return;
      if (new_password !== confirm_password) {
        feedback.textContent = 'Les mots de passe ne correspondent pas.';
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#ef4444';
        feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        return;
      }

      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Réinitialisation en cours...';
      feedback.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ login_or_email, reset_code, new_password })
        });
        const data = await res.json();
        if (!res.ok) {
          feedback.textContent = data.error || 'Erreur lors de la réinitialisation.';
          feedback.style.display = 'block';
          feedback.style.background = 'rgba(239, 68, 68, 0.15)';
          feedback.style.color = '#ef4444';
          feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
        } else {
          showToast('Mot de passe réinitialisé avec succès ! Veuillez vous connecter.', 'success');
          switchAuthView('login');
          const loginIn = document.getElementById('loginInput');
          if (loginIn && login_or_email) loginIn.value = login_or_email;
          const loginPwd = document.getElementById('loginPassword');
          if (loginPwd) {
            loginPwd.value = '';
            loginPwd.focus();
          }
        }
      } catch (err) {
        feedback.textContent = 'Erreur réseau, veuillez réessayer.';
        feedback.style.display = 'block';
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>🔒</span> Valider le nouveau mot de passe';
      }
    });
  }

  // Déconnexion via modale personnalisée (« Demande de déconnexion »)
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      openLogoutConfirmModal();
    });
  }
}

function openLogoutConfirmModal() {
  const modal = document.getElementById('modalLogoutConfirm');
  if (modal) {
    modal.style.display = 'flex';
    const okBtn = document.getElementById('btnConfirmLogoutOk');
    if (okBtn) okBtn.focus();
  }
}

function closeLogoutConfirmModal() {
  const modal = document.getElementById('modalLogoutConfirm');
  if (modal) modal.style.display = 'none';
}

async function confirmLogoutAction() {
  closeLogoutConfirmModal();
  stopInactivityWatcher();
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {},
    });
  } catch (e) {}
  removeAuthToken();
  state.currentUser = null;
  state.activeProfileId = null;
  state.realAdminId = null;
  if (typeof closeClioDock === 'function') closeClioDock(true);
  openAuthModal();
  showToast('Vous avez été déconnecté.', 'info');
}
window.openLogoutConfirmModal = openLogoutConfirmModal;
window.closeLogoutConfirmModal = closeLogoutConfirmModal;
window.confirmLogoutAction = confirmLogoutAction;

// Chargement initial
async function loadInitialData() {
  const token = getAuthToken();
  if (!token) {
    openAuthModal();
    return;
  }

  try {
    const meRes = await authFetch(`${API_BASE}/api/auth/me`);
    if (!meRes.ok) {
      let errMsg = null;
      let errReason = null;
      try {
        const errData = await meRes.json();
        errMsg = errData && errData.error;
        errReason = errData && errData.reason;
      } catch (e) {}
      removeAuthToken();
      stopInactivityWatcher();
      openAuthModal();
      if (errReason === 'inactivity_timeout' && errMsg) {
        const feedback = document.getElementById('loginFeedback');
        if (feedback) {
          feedback.textContent = errMsg;
          feedback.style.display = 'block';
          feedback.style.background = 'rgba(245, 158, 11, 0.15)';
          feedback.style.color = '#fbbf24';
          feedback.style.border = '1px solid rgba(245, 158, 11, 0.35)';
        }
        showToast(errMsg, 'warning');
      }
      return;
    }
    const meData = await meRes.json();
    state.currentUser = meData.user;
    state.activeProfileId = meData.user.id;
    if (meData.user.role === 'admin') {
      state.realAdminId = meData.user.id;
    } else {
      state.realAdminId = null;
    }
    applyInactivityConfig(meData);
    closeAuthModal();
  } catch (err) {
    console.error('Erreur vérification session:', err);
    openAuthModal();
    return;
  }

  try {
    await loadProfiles();
    if (state.activeProfileId) {
      setActiveProfile(state.activeProfileId);
      if (!isCurrentAdmin()) {
        renderSingleUserProfile();
      }
    }
  } catch (err) {
    console.error('Erreur chargement profil initial:', err);
  }

  // Chargements complémentaires protégés
  try { await loadPacks(); } catch (e) { console.warn(e); }
  try { await loadQuestions(); } catch (e) { console.warn(e); }
  try { await loadPendingQuestions(); } catch (e) { console.warn(e); }
  try { await loadStats(); } catch (e) { console.warn(e); }
  try { await loadAiSuggestedQuestions(isCurrentAdmin()); } catch (e) { console.warn(e); }

  // Restaurer la vue demandée dans l'URL (#onglet/sous-vue) après chargement complet
  const initialRoute = parseNavRouteFromLocation(window.history.state);
  if (initialRoute && (initialRoute.tab !== 'dashboard' || initialRoute.subView)) {
    await applyNavRoute(initialRoute, { replaceHistory: true });
  } else {
    syncBrowserHistory('dashboard', null, 'replace');
  }
}

// Profils
async function loadProfiles() {
  try {
    const res = await authFetch(`${API_BASE}/api/profiles`);
    const data = await res.json();
    state.profiles = data.profiles || [];
    
    // Mémoriser l'administrateur système connecté UNIQUEMENT si l'utilisateur connecté est administrateur
    if (state.currentUser && state.currentUser.role === 'admin') {
      state.realAdminId = state.currentUser.id;
    } else if (state.currentUser && state.currentUser.role !== 'admin') {
      state.realAdminId = null;
      state.simulatedRole = null;
      state.simulatedProfileId = null;
    }

    renderProfilesGrid();
    renderDashboardProfiles();
    updateProfileDropdowns();
    updateHeroLastLoginBadge(getActiveProfile() || state.currentUser || null);
    if (document.getElementById('tab-admin')?.classList.contains('active')) {
      renderAdminUsersTable();
    }
  } catch (err) {
    console.error('Erreur chargement profils:', err);
  }
}

function setActiveProfile(id) {
  state.activeProfileId = id;
  
  // Si l'administrateur sélectionne un profil hors simulation, enregistrer son ID
  if (!state.simulatedRole) {
    const curr = state.profiles.find(p => p.id === id);
    if (curr && curr.role === 'admin') {
      state.realAdminId = curr.id;
    }
  }

  // Si on n'est pas un admin réel et qu'aucune simulation n'est en cours
  if (!isRealAdmin() && !state.simulatedRole) {
    const banner = document.getElementById('roleSimulationBanner');
    if (banner) banner.style.display = 'none';
    const select = document.getElementById('selectSimulatedRole');
    if (select) select.value = 'none';
    const headerBox = document.getElementById('headerSimProfileBox');
    if (headerBox) headerBox.style.display = 'none';
  }

  const prof = state.profiles.find(p => p.id === id);
  const sidebarProf = (state.adminInspectingProfileId && isRealAdmin() && !state.simulatedRole)
    ? (getLoggedInAdmin() || prof)
    : prof;
  if (sidebarProf) {
    document.getElementById('activePseudo').textContent = sidebarProf.pseudo;
    applyAvatarToElement(document.getElementById('activeAvatar'), sidebarProf.pseudo, sidebarProf.avatar);
    const mobAvatar = document.getElementById('mobileActiveAvatar');
    if (mobAvatar) applyAvatarToElement(mobAvatar, sidebarProf.pseudo, sidebarProf.avatar);

    // Statut de la fiche d'identité (Non requis pour un Administrateur)
    const statusPill = document.getElementById('activeStatusPill');
    if (statusPill) {
      if (sidebarProf.role === 'admin') {
        statusPill.innerHTML = '<span class="status-dot cyan"></span> Superviseur Système';
      } else if (sidebarProf.has_identity) {
        statusPill.innerHTML = '<span class="status-dot success"></span> Profil complété';
      } else {
        statusPill.innerHTML = '<span class="status-dot warning"></span> Profil à compléter';
      }
    }

    applyRolePermissionsUi();
    updateHeroLastLoginBadge(sidebarProf);
  } else {
    updateHeroLastLoginBadge(state.currentUser || null);
  }

  const qSelect = document.getElementById('qSelectProfile');
  if (qSelect) qSelect.value = id;
  updateQuestionnaireFilters();
  loadActiveProfileAnswers();
  loadIdentityAnswers(id);
  if (typeof loadClioPreferencesForProfile === 'function') {
    loadClioPreferencesForProfile(id);
  }
  if (typeof refreshDashboardPendingHighlights === 'function') {
    refreshDashboardPendingHighlights();
  }
  if (typeof loadDashboardMemberActivities === 'function') {
    loadDashboardMemberActivities();
  }
}

window.onQProfileChange = function(val) {
  if (!val) return;
  const pid = parseInt(val, 10);
  setActiveProfile(pid);
};

function updateActiveProfileWidget() {
  if (state.activeProfileId) setActiveProfile(state.activeProfileId);
}

function updateProfileDropdowns() {
  const qSelect = document.getElementById('qSelectProfile');
  const aff1 = document.getElementById('affProfile1');
  const aff2 = document.getElementById('affProfile2');

  // Seuls les membres (Abonnés et Invités) sont éligibles aux questionnaires et aux matchs
  const memberProfiles = state.profiles.filter(p => p.role !== 'admin');

  const memberOptionsHtml = memberProfiles.map(p => {
    const roleTag = (p.role === 'subscriber') ? '⭐' : '👤';
    return `<option value="${p.id}">${roleTag}${isAiProfile(p) ? ' 🤖' : ''} ${p.pseudo}</option>`;
  }).join('');

  if (qSelect) {
    if (!isCurrentAdmin() && state.activeProfileId) {
      const myProf = state.profiles.find(p => p.id === state.activeProfileId);
      if (myProf) {
        qSelect.innerHTML = `<option value="${myProf.id}">${myProf.pseudo}${getRoleTextSuffix(myProf)}</option>`;
        qSelect.value = myProf.id;
        qSelect.disabled = true;
      }
    } else {
      const adminProf = state.profiles.find(p => p.role === 'admin');
      const adminOptionHtml = adminProf 
        ? `<option value="${adminProf.id}">👑 ${adminProf.pseudo} (Compte Administrateur)</option>` 
        : '';
      qSelect.innerHTML = adminOptionHtml + memberOptionsHtml;
      qSelect.disabled = false;
      const activeExists = state.profiles.some(p => p.id === state.activeProfileId);
      if (activeExists) {
        qSelect.value = state.activeProfileId;
      } else if (adminProf) {
        qSelect.value = adminProf.id;
      } else if (memberProfiles.length > 0) {
        qSelect.value = memberProfiles[0].id;
      }
    }
  }

  if (aff1) {
    if (!isCurrentAdmin() && state.activeProfileId) {
      const myProf = state.profiles.find(p => p.id === state.activeProfileId);
      if (myProf) {
        aff1.innerHTML = `<option value="${myProf.id}">⭐ ${myProf.pseudo}${getRoleTextSuffix(myProf)} (Moi)</option>`;
        aff1.value = myProf.id;
        aff1.disabled = true;
      }
    } else {
      aff1.innerHTML = memberProfiles.length > 0 
        ? memberOptionsHtml 
        : '<option value="">Aucun membre disponible</option>';
      aff1.disabled = false;
    }
  }

  if (aff2) {
    aff2.innerHTML = memberProfiles.length > 0 
      ? memberOptionsHtml 
      : '<option value="">Aucun membre disponible</option>';
    if (memberProfiles.length > 1) {
      aff2.selectedIndex = 1;
    }
  }

  updateAffinitySelectorsStatus();
}

function renderProfilesGrid(filter = '') {
  const container = document.getElementById('profilesGrid');
  if (!container) return;

  const filtered = state.profiles.filter(p => {
    const term = filter.toLowerCase();
    return p.pseudo.toLowerCase().includes(term) ||
           (p.ville && p.ville.toLowerCase().includes(term));
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>Aucun profil trouvé. Créez votre premier profil pour commencer !</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(p => {
    const isReady = p.has_identity;
    const role = p.role || 'guest';
    const isAdmin = (role === 'admin');
    const roleBadge = getRoleBadgesHtml(p, { includeAdminRoleName: true });

    return `
      <div class="profile-card ${isAdmin ? 'admin-system-card' : ''}">
        <div class="profile-top">
          <div class="p-avatar-large" style="${isAdmin ? 'background: linear-gradient(135deg, #00F2FE 0%, #4FACFE 100%); color: #07090E; font-weight:800;' : ''}">
            ${renderAvatarInnerHtml(p.pseudo, p.avatar)}
          </div>
          <div class="p-meta">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <h4>${p.pseudo}</h4>
              ${roleBadge}
            </div>
            <p style="${isAdmin ? 'color:var(--accent-cyan); font-weight:500;' : ''}">
              ${isAdmin ? 'Superviseur de la Plateforme Affinity' : (p.ville ? `Membre (${p.ville})` : 'Membre Affinity')}
            </p>
          </div>
        </div>

        ${!isAdmin ? `
          <div class="profile-stats-row">
            <div>Ville : <strong>${p.ville || 'Non précisée'}</strong></div>
            <div>Questions : <strong>${p.answers_count || 0}</strong></div>
          </div>
          <div class="profile-status-badge" style="margin-bottom: 14px;">
            ${isReady 
              ? '<span class="status-badge-live"><span class="status-dot success"></span> Profil complété</span>' 
              : '<span class="status-badge-live" style="color:var(--accent-amber)"><span class="status-dot warning"></span> Profil à compléter</span>'}
          </div>
        ` : `
          <div class="profile-status-badge" style="margin-bottom: 14px;">
            <span class="status-badge-live" style="color:var(--accent-cyan); background:rgba(0, 242, 254, 0.08); border-color:rgba(0, 242, 254, 0.25);">
              <span class="status-dot cyan"></span> Compte Administrateur
            </span>
          </div>
        `}

        <div class="profile-actions">
          ${isAdmin ? `
            <div class="profile-actions-row">
              <button class="btn btn-sm btn-primary" onclick="openProfileCockpitDirect(${p.id})" title="Consulter et modifier ce profil" style="width:100%;">
                <span>👤</span> Mon Profil
              </button>
            </div>
          ` : (isRealAdmin() || isCurrentAdmin()) ? `
            <div class="profile-actions-row">
              <button class="btn btn-sm btn-primary" onclick="openProfileCockpitDirect(${p.id})" title="Consulter et administrer ce profil">
                <span>👤</span> Voir le Profil
              </button>
              <button class="btn btn-sm btn-secondary" onclick="selectAndGoToQuestionnaire(${p.id})" title="Consulter le questionnaire de ce membre">
                <span>✍️</span> Questionnaire
              </button>
            </div>
            <div class="profile-actions-row">
              <button class="btn btn-sm btn-outline" onclick="testViewAsProfile(${p.id})" title="Simuler l'application comme ce membre" style="border-color:rgba(56,189,248,0.4); color:#38BDF8;">
                <span>👁️</span> Simuler
              </button>
              <button class="btn btn-sm btn-outline" onclick="deleteProfileConfirm(${p.id}, '${p.pseudo}')" title="Supprimer ce profil" style="border-color:rgba(239,68,68,0.35); color:#f87171;">
                <span>🗑️</span> Supprimer
              </button>
            </div>
            <div class="profile-actions-row" style="margin-top:4px;">
              ${p.role === 'guest' ? `
                <button class="btn btn-xs btn-secondary" onclick="changeProfileRole(${p.id}, 'subscriber')" title="Accorder le statut d'abonné à ${p.pseudo}" style="width:100%;">
                  <span>⭐</span> Accorder statut Abonné
                </button>
              ` : `
                <button class="btn btn-xs btn-outline" onclick="changeProfileRole(${p.id}, 'guest')" title="Définir ${p.pseudo} en statut invité" style="width:100%;">
                  <span>👤</span> Définir statut Invité
                </button>
              `}
            </div>
          ` : `
            <div class="profile-actions-row">
              <button class="btn btn-sm btn-primary" onclick="openProfileCockpitDirect(${p.id})" title="Consulter et modifier ce profil">
                <span>👤</span> Voir le Profil
              </button>
              <button class="btn btn-sm btn-secondary" onclick="selectAndGoToQuestionnaire(${p.id})" title="Accéder aux questionnaires">
                <span>✍️</span> Questionnaire
              </button>
            </div>
            <div class="profile-actions-row">
              <button class="btn btn-sm btn-outline" onclick="openIdentityDeck('self', ${p.id})" title="Répondre à vos caractéristiques personnelles (+ sur moi)">
                <span>👤</span> + sur moi
              </button>
              <button class="btn btn-sm btn-outline partner-btn" onclick="openIdentityDeck('partner', ${p.id})" title="Définir les critères pour l'autre (+ sur l'autre)">
                <span>👥</span> + sur l'autre
              </button>
            </div>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// Ouvrir directement la fiche cockpit pour un profil sélectionné
function openProfileCockpitDirect(profileId) {
  if (isRealAdmin() && !state.realAdminId && state.profiles) {
    const adm = state.profiles.find(p => p.role === 'admin');
    if (adm) state.realAdminId = adm.id;
  }
  const targetProf = state.profiles ? state.profiles.find(p => p.id === profileId) : null;
  if (isRealAdmin() && !state.simulatedRole && targetProf && targetProf.role !== 'admin') {
    state.adminInspectingProfileId = profileId;
  } else {
    state.adminInspectingProfileId = null;
  }
  setActiveProfile(profileId);
  const profilesAdminView = document.getElementById('profilesAdminView');
  const singleProfileUserView = document.getElementById('singleProfileUserView');
  if (profilesAdminView && singleProfileUserView) {
    profilesAdminView.style.display = 'none';
    singleProfileUserView.style.display = 'block';
  }
  const exitBar = document.getElementById('ckpAdminExitBar');
  if (exitBar) {
    exitBar.style.display = isRealAdmin() ? 'flex' : 'none';
  }
  renderSingleUserProfile();
}

// Helpers Identifiant Unique AFF-XXXX
function formatAffId(profileOrId) {
  if (!profileOrId) return 'AFF-0';
  if (typeof profileOrId === 'object') {
    if (profileOrId.code_profil) return profileOrId.code_profil;
    return (profileOrId.role === 'admin' ? 'ADM-' : 'AFF-') + profileOrId.id;
  }
  const pid = Number(profileOrId);
  const p = state.profiles ? state.profiles.find(x => x.id === pid) : null;
  if (p && p.code_profil) return p.code_profil;
  if (p && p.role === 'admin') return 'ADM-' + pid;
  return (pid === 1 ? 'ADM-' : 'AFF-') + pid;
}

function copyMyAffId() {
  const p = getActiveProfile();
  if (!p) return;
  const affId = formatAffId(p.id);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(affId).then(() => {
      showToast(`📋 Identifiant membre <strong>${affId}</strong> copié !`);
    }).catch(() => {
      showToast(`Identifiant membre : ${affId}`);
    });
  } else {
    showToast(`Identifiant membre : ${affId}`);
  }
}

// ==========================================================================
// VUE COCKPIT PROFIL INDIVIDUEL COMPACT (INVITÉ & ABONNÉ)
// ==========================================================================
async function renderSingleUserProfile() {
  let p = getActiveProfile();
  if (!p && state.currentUser) {
    p = state.currentUser;
  }
  if (!p) return;

  // Récupération systématique et fraîche de la fiche d'identité enregistrée en base
  try {
    const resId = await authFetch(`${API_BASE}/api/profiles/${p.id}/identity`);
    if (resId.ok) {
      const cardData = await resId.json();
      if (cardData && typeof cardData === 'object') {
        Object.assign(p, cardData);
      }
    }
  } catch (e) {
    console.warn("Erreur chargement identité profil:", e);
  }

  const affId = formatAffId(p.id);
  const role = p.role || 'guest';
  const isSub = (role === 'subscriber');

  // 1. En-tête profil gauche
  const elAvatar = document.getElementById('myProfileAvatar');
  const elRoleBadge = document.getElementById('myProfileRoleBadge');
  const elAffId = document.getElementById('myProfileAffId');
  const inputProfileId = document.getElementById('ckpProfileId');

  if (inputProfileId) inputProfileId.value = p.id;
  if (elAvatar) applyAvatarToElement(elAvatar, p.pseudo, p.avatar);
  const btnRemoveAvatar = document.getElementById('myProfileAvatarRemoveBtn');
  if (btnRemoveAvatar) {
    btnRemoveAvatar.style.display = isCustomAvatarUrl(p.avatar) ? 'flex' : 'none';
  }
  if (elAffId) elAffId.textContent = affId;
  if (elRoleBadge) {
    elRoleBadge.className = `role-badge ${role}`;
    elRoleBadge.textContent = role === 'admin' ? '👑 Administrateur' : (role === 'subscriber' ? '⭐ Abonné' : '👤 Invité');
  }
  syncIaBadgeEl('myProfileIaBadge', p);

  // Barre de fermeture pour l'administrateur consultant la fiche d'un profil
  const exitBar = document.getElementById('ckpAdminExitBar');
  if (exitBar) {
    exitBar.style.display = isRealAdmin() ? 'flex' : 'none';
  }

  // 2. Remplissage direct du Formulaire d'Identité (gauche)
  const elFullName = document.getElementById('myProfileFullName');
  const computedName = p.pseudo || 'Non renseigné';
  if (elFullName) elFullName.textContent = computedName;

  const fPseudo = document.getElementById('ckpInputPseudo');
  const fSexe = document.getElementById('ckpSelectSexe');
  const fBirth = document.getElementById('ckpInputBirth');
  const fSitFamille = document.getElementById('ckpSelectSituationFamille');
  const fRecherche = document.getElementById('ckpSelectRecherche');
  const fBio = document.getElementById('ckpInputBio');
  const fAime = document.getElementById('ckpInputAimeChezMoi');
  const fAimePas = document.getElementById('ckpInputAimePasChezMoi');

  if (fPseudo) fPseudo.value = p.pseudo || '';
  const fEmail = document.getElementById('ckpInputEmail');
  if (fEmail) fEmail.value = p.email || '';
  if (fSexe) fSexe.value = p.sexe ?? 0;
  if (fBirth) {
    fBirth.value = p.date_naissance || '';
    updateDateInputAgeFeedback(fBirth, document.getElementById('ckpAgeBadge'), document.getElementById('ckpAgeFeedback'));
  }
  if (fSitFamille) fSitFamille.value = p.situation_famille || p.statut || '';
  if (fRecherche) fRecherche.value = p.recherche_de || '';
  const fOrientation = document.getElementById('ckpSelectOrientation');
  if (fOrientation) fOrientation.value = p.orientation_sexuelle || '';

  const fPaysNaiss = document.getElementById('ckpInputPaysNaissance');
  const fHabPays = document.getElementById('ckpHabitePays');
  const fHabReg = document.getElementById('ckpHabiteRegion');
  const fHabRegSel = document.getElementById('ckpHabiteRegionSelect');
  const fHabRegTxt = document.getElementById('ckpHabiteRegionText');
  const fHabCom = document.getElementById('ckpHabiteCommune');

  if (fPaysNaiss) {
    let pNaiss = p.pays_naissance || '';
    if (pNaiss && !['France', 'UE', 'Hors UE'].includes(pNaiss)) {
      pNaiss = 'France';
    }
    fPaysNaiss.value = pNaiss;
  }

  const curPays = p.habite_pays || (p.habite_commune || p.ville ? 'France' : 'France');
  const finalPays = (curPays === 'France' || curPays === 'UE' || curPays === 'Hors UE') ? curPays : 'France';
  if (fHabPays) fHabPays.value = finalPays;

  const regDeptVal = p.habite_region_dept || '';
  if (fHabReg) fHabReg.value = regDeptVal;

  if (finalPays === 'France') {
    if (fHabRegSel) {
      fHabRegSel.style.display = 'block';
      let matched = false;
      if (regDeptVal) {
        for (let opt of fHabRegSel.options) {
          if (opt.value === regDeptVal || opt.value.startsWith(regDeptVal) || opt.value.includes(regDeptVal)) {
            fHabRegSel.value = opt.value;
            matched = true;
            break;
          }
        }
      }
      if (!matched && !regDeptVal) fHabRegSel.value = '';
    }
    if (fHabRegTxt) fHabRegTxt.style.display = 'none';
  } else {
    if (fHabRegSel) fHabRegSel.style.display = 'none';
    if (fHabRegTxt) {
      fHabRegTxt.style.display = 'block';
      fHabRegTxt.value = regDeptVal;
    }
  }

  if (fHabCom) fHabCom.value = p.habite_commune || p.ville || '';
  if (fBio) fBio.value = p.bio || '';
  if (fAime) fAime.value = p.aime_chez_moi || '';
  if (fAimePas) fAimePas.value = p.aime_pas_chez_moi || '';

  const isAdminProfile = (p.role === 'admin');

  // Pour l'administrateur : masquer les accès questionnaires/identité/demandes (inutiles) et afficher Supervision Plateforme
  const btnIdentitySelf = document.getElementById('btnOpenIdentityQuestionsTop');
  const btnIdentityPartner = document.getElementById('btnOpenPartnerQuestionsTop');
  if (btnIdentitySelf) btnIdentitySelf.style.display = isAdminProfile ? 'none' : 'inline-flex';
  if (btnIdentityPartner) btnIdentityPartner.style.display = isAdminProfile ? 'none' : 'inline-flex';

  const kpiAnswersCard = document.getElementById('ckpKpiAnswersCard');
  if (kpiAnswersCard) kpiAnswersCard.style.display = isAdminProfile ? 'none' : 'flex';

  const btnCkpAdminOverview = document.getElementById('btnCkpTabAdminOverview');
  const btnCkpCatalog = document.getElementById('btnCkpTabCatalog');
  const btnCkpAdminReq = document.getElementById('btnCkpTabAdminRequests');
  if (btnCkpAdminOverview) btnCkpAdminOverview.style.display = isAdminProfile ? 'inline-flex' : 'none';
  if (btnCkpCatalog) btnCkpCatalog.style.display = isAdminProfile ? 'none' : 'inline-flex';
  if (btnCkpAdminReq) btnCkpAdminReq.style.display = isAdminProfile ? 'none' : 'inline-flex';

  // 🔐 Sécurité & Changement de mot de passe (accessible sur son propre profil)
  const secSection = document.getElementById('ckpSecuritySection');
  const isOwnProfile = (!state.currentUser || p.id === state.currentUser.id);
  if (secSection) {
    secSection.style.display = isOwnProfile ? 'block' : 'none';
  }
  const pwdPanel = document.getElementById('ckpChangePasswordPanel');
  if (pwdPanel) pwdPanel.style.display = 'none';
  const pwdArrow = document.getElementById('ckpPasswordToggleArrow');
  if (pwdArrow) pwdArrow.textContent = '▼';
  const oldPwd = document.getElementById('ckpOldPassword');
  const newPwd = document.getElementById('ckpNewPassword');
  const confPwd = document.getElementById('ckpConfirmNewPassword');
  if (oldPwd) oldPwd.value = '';
  if (newPwd) newPwd.value = '';
  if (confPwd) confPwd.value = '';
  const pwdFeed = document.getElementById('ckpChangePasswordFeedback');
  if (pwdFeed) { pwdFeed.style.display = 'none'; pwdFeed.textContent = ''; }

  checkHabiteCommuneCoherence();
  checkProfileCompleteness();
  updateIdentityCompletionBadge();
  if (!isAdminProfile) {
    loadIdentityAnswers(p.id);
  }

  // 3. Visibilité de l'onglet Matchs et bascule du volet droit selon le rôle
  const btnMatches = document.getElementById('btnCkpTabMatches');
  if (btnMatches) {
    btnMatches.style.display = (!isAdminProfile && isSub) ? 'inline-flex' : 'none';
  }

  // 4. Chargement des sous-panneaux
  if (isAdminProfile) {
    switchCockpitSubTab('admin-overview');
    loadAdminProfileOverview();
  } else {
    if (document.getElementById('paneCkpAdminOverview')?.classList.contains('active')
      || (!isSub && document.getElementById('paneCkpMatches')?.classList.contains('active'))) {
      switchCockpitSubTab('catalog');
    }
    loadProfileCatalogAccess(p.id);
    loadProfileAdminRequests(p.id);
    if (isSub) {
      loadProfileCockpitMatches(p.id);
    }
  }
  if (typeof syncClioOptionUi === 'function') {
    syncClioOptionUi();
  }
}

// Déplier / replier le formulaire de changement de mot de passe dans le profil
function toggleChangePasswordPanel() {
  const panel = document.getElementById('ckpChangePasswordPanel');
  const arrow = document.getElementById('ckpPasswordToggleArrow');
  if (!panel) return;
  const isHidden = (panel.style.display === 'none' || !panel.style.display);
  panel.style.display = isHidden ? 'block' : 'none';
  if (arrow) arrow.textContent = isHidden ? '▲' : '▼';
  if (isHidden) {
    document.getElementById('ckpOldPassword')?.focus();
  }
}
window.toggleChangePasswordPanel = toggleChangePasswordPanel;

// Soumission du changement de mot de passe depuis le profil
async function submitChangePassword() {
  const oldPwdInput = document.getElementById('ckpOldPassword');
  const newPwdInput = document.getElementById('ckpNewPassword');
  const confPwdInput = document.getElementById('ckpConfirmNewPassword');
  const feedback = document.getElementById('ckpChangePasswordFeedback');
  const btnSubmit = document.getElementById('btnSubmitChangePassword');

  const old_password = oldPwdInput?.value || '';
  const new_password = newPwdInput?.value?.trim() || '';
  const confirm_password = confPwdInput?.value?.trim() || '';

  if (!old_password) {
    if (feedback) {
      feedback.textContent = 'Veuillez saisir votre mot de passe actuel.';
      feedback.style.display = 'block';
      feedback.style.background = 'rgba(239, 68, 68, 0.15)';
      feedback.style.color = '#ef4444';
      feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    }
    oldPwdInput?.focus();
    return;
  }

  if (new_password.length < 4) {
    if (feedback) {
      feedback.textContent = 'Le nouveau mot de passe doit comporter au moins 4 caractères.';
      feedback.style.display = 'block';
      feedback.style.background = 'rgba(239, 68, 68, 0.15)';
      feedback.style.color = '#ef4444';
      feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    }
    newPwdInput?.focus();
    return;
  }

  if (new_password !== confirm_password) {
    if (feedback) {
      feedback.textContent = 'La confirmation ne correspond pas au nouveau mot de passe.';
      feedback.style.display = 'block';
      feedback.style.background = 'rgba(239, 68, 68, 0.15)';
      feedback.style.color = '#ef4444';
      feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    }
    confPwdInput?.focus();
    return;
  }

  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Modification en cours...';
  }
  if (feedback) feedback.style.display = 'none';

  try {
    const res = await authFetch(`${API_BASE}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ old_password, new_password })
    });
    const data = await res.json();
    if (!res.ok) {
      if (feedback) {
        feedback.textContent = data.error || 'Erreur lors de la modification du mot de passe.';
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#ef4444';
        feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
      }
    } else {
      if (feedback) {
        feedback.textContent = '✔ Mot de passe modifié avec succès !';
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(16, 185, 129, 0.15)';
        feedback.style.color = '#34d399';
        feedback.style.border = '1px solid rgba(16, 185, 129, 0.3)';
      }
      showToast('Votre mot de passe a été mis à jour avec succès.', 'success');
      if (oldPwdInput) oldPwdInput.value = '';
      if (newPwdInput) newPwdInput.value = '';
      if (confPwdInput) confPwdInput.value = '';
      setTimeout(() => {
        const panel = document.getElementById('ckpChangePasswordPanel');
        if (panel) panel.style.display = 'none';
        const arrow = document.getElementById('ckpPasswordToggleArrow');
        if (arrow) arrow.textContent = '▼';
        if (feedback) feedback.style.display = 'none';
      }, 3000);
    }
  } catch (err) {
    if (feedback) {
      feedback.textContent = 'Erreur réseau, impossible de modifier le mot de passe.';
      feedback.style.display = 'block';
      feedback.style.background = 'rgba(239, 68, 68, 0.15)';
      feedback.style.color = '#ef4444';
      feedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    }
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = '<span>🔒</span> Enregistrer le nouveau mot de passe';
    }
  }
}
window.submitChangePassword = submitChangePassword;

// Bascule des onglets du cockpit profil
function switchCockpitSubTab(tabName) {
  const tabs = {
    'admin-overview': { btn: 'btnCkpTabAdminOverview', pane: 'paneCkpAdminOverview' },
    'catalog': { btn: 'btnCkpTabCatalog', pane: 'paneCkpCatalog' },
    'admin-requests': { btn: 'btnCkpTabAdminRequests', pane: 'paneCkpAdminRequests' },
    'matches': { btn: 'btnCkpTabMatches', pane: 'paneCkpMatches' }
  };

  Object.entries(tabs).forEach(([name, def]) => {
    const btn = document.getElementById(def.btn);
    const pane = document.getElementById(def.pane);
    if (btn && pane) {
      if (name === tabName) {
        btn.classList.add('active');
        pane.classList.add('active');
        pane.style.display = 'block';
      } else {
        btn.classList.remove('active');
        pane.classList.remove('active');
        pane.style.display = 'none';
      }
    }
  });
}

async function loadAdminProfileOverview() {
  const profiles = Array.isArray(state.profiles) ? state.profiles : [];
  const members = profiles.filter(p => p.role !== 'admin');
  const subsCount = members.filter(p => p.role === 'subscriber').length;
  const guestsCount = members.filter(p => p.role !== 'subscriber').length;

  const elMembers = document.getElementById('admOvTotalMembers');
  const elMembersSub = document.getElementById('admOvMembersSub');
  const elBank = document.getElementById('admOvBankQuestions');
  if (elMembers) elMembers.textContent = members.length;
  if (elMembersSub) elMembersSub.textContent = `${subsCount} abonné${subsCount > 1 ? 's' : ''} • ${guestsCount} invité${guestsCount > 1 ? 's' : ''}`;
  if (elBank) elBank.textContent = (state.questions || []).length;

  const [reqsData, pendData, bkpData, histData] = await Promise.all([
    fetch(`${API_BASE}/api/admin/access-requests`).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(`${API_BASE}/api/admin/questions/pending`).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(`${API_BASE}/api/admin/backups`).then(r => r.ok ? r.json() : null).catch(() => null),
    authFetch(`${API_BASE}/api/admin/user-actions-history?limit=5`).then(r => r.ok ? r.json() : null).catch(() => null)
  ]);

  const allReqs = reqsData?.requests || [];
  const pendingReqs = allReqs.filter(r => r.status === 'pending');
  const pendingQs = pendData?.pending_questions || [];
  const pendingMains = pendingQs.filter(q => !q.n_quest_lie || q.n_quest_lie === 0 || q.classe === 8);

  const elReqs = document.getElementById('admOvPendingReqs');
  const elPendQ = document.getElementById('admOvPendingQuestions');
  const elPendQSub = document.getElementById('admOvPendingQSub');
  const badgeOverview = document.getElementById('badgeCountAdminOverview');
  const bkpHint = document.getElementById('admOvBackupsHint');

  if (elReqs) elReqs.textContent = pendingReqs.length;
  if (elPendQ) elPendQ.textContent = pendingQs.length;
  if (elPendQSub) elPendQSub.textContent = pendingQs.length > 0 ? `${pendingMains.length} princ. / ${pendingQs.length - pendingMains.length} attach.` : 'À arbitrer';
  if (badgeOverview) badgeOverview.textContent = pendingReqs.length + pendingQs.length;
  if (bkpHint && bkpData) {
    const bCount = bkpData.total || 0;
    bkpHint.textContent = `${bCount} sauvegarde${bCount > 1 ? 's' : ''} locale${bCount > 1 ? 's' : ''}`;
  }

  const alertsBox = document.getElementById('adminOverviewAlertsBox');
  if (alertsBox) {
    const alertRows = [];
    if (pendingReqs.length > 0) {
      alertRows.push(`
        <div class="admin-ov-alert-row is-warning">
          <div>
            <strong>✉️ ${pendingReqs.length} demande${pendingReqs.length > 1 ? 's' : ''} d'accès en attente</strong>
            <div class="text-dim-sm">${pendingReqs.slice(0, 3).map(r => `${escapeHtml(r.pseudo || '')} (${escapeHtml(r.target_type === 'classe' ? 'Catégorie ' + r.target_value : r.target_value)})`).join(' • ')}</div>
          </div>
          <button type="button" class="btn btn-xs btn-primary" onclick="switchTab('admin'); switchAdminSubTab('requests');">Traiter</button>
        </div>
      `);
    } else {
      alertRows.push(`
        <div class="admin-ov-alert-row is-ok">
          <div><strong>✅ Demandes d'accès à jour</strong><div class="text-dim-sm">Aucune demande membre en attente.</div></div>
        </div>
      `);
    }

    if (pendingQs.length > 0) {
      alertRows.push(`
        <div class="admin-ov-alert-row is-warning">
          <div>
            <strong>⚖️ ${pendingQs.length} proposition${pendingQs.length > 1 ? 's' : ''} à arbitrer</strong>
            <div class="text-dim-sm">${pendingMains.length} question${pendingMains.length > 1 ? 's' : ''} principale${pendingMains.length > 1 ? 's' : ''} et ${pendingQs.length - pendingMains.length} rattachée${(pendingQs.length - pendingMains.length) > 1 ? 's' : ''}.</div>
          </div>
          <button type="button" class="btn btn-xs btn-outline" style="border-color:#f59e0b; color:#fbbf24;" onclick="switchTab('questions-bank'); switchBankView('arbitrage');">Arbitrer</button>
        </div>
      `);
    } else {
      alertRows.push(`
        <div class="admin-ov-alert-row is-ok">
          <div><strong>✅ Arbitrage à jour</strong><div class="text-dim-sm">Toutes les propositions ont été examinées.</div></div>
        </div>
      `);
    }
    alertsBox.innerHTML = alertRows.join('');
  }

  const activityBox = document.getElementById('adminOverviewRecentActivity');
  if (activityBox) {
    const items = histData?.items || [];
    if (items.length === 0) {
      activityBox.innerHTML = `<div class="empty-requests-msg">Aucune activité récente enregistrée.</div>`;
    } else {
      activityBox.innerHTML = items.map(it => {
        const dt = it.created_at ? new Date(it.created_at.replace(' ', 'T')).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
        return `
          <div class="admin-ov-activity-item">
            <div style="min-width:0; flex:1;">
              <strong style="color:#7dd3fc;">${escapeHtml(it.pseudo || ('#' + it.profile_id))}</strong>
              <span style="color:var(--text-main);"> — ${escapeHtml(it.summary || it.target_label || it.action_type || '')}</span>
            </div>
            <span style="font-size:11px; color:var(--text-dim); white-space:nowrap;">${escapeHtml(dt)}</span>
          </div>
        `;
      }).join('');
    }
  }
}
window.loadAdminProfileOverview = loadAdminProfileOverview;

// Chargement du Catalogue et des Droits d'Accès du profil avec Rendu Graphique, Packs & Coches Cliquables
async function loadProfileCatalogAccess(profileId) {
  const pid = profileId || state.activeProfileId;
  if (!pid) return;

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${pid}/catalog-access`);
    if (!res.ok) throw new Error('Erreur lors du chargement du catalogue');
    const data = await res.json();

    const packs = data.packs || [];
    const classes = data.classes || [];
    const catalog = data.catalog || data.thematiques || [];

    // Calculs synthétiques exacts croisant Jeux autorisés × Classes autorisées
    const allowedClassesCount = classes.filter(cl => cl.has_access).length;
    const totalClassesCount = classes.length;

    let totalQuestions = (typeof data.total_questions === 'number') ? data.total_questions : 0;
    let allowedQuestions = (typeof data.allowed_questions === 'number') ? data.allowed_questions : 0;
    let totalAnswered = (typeof data.answered_allowed_questions === 'number') ? data.answered_allowed_questions : 0;

    if (typeof data.allowed_questions !== 'number') {
      catalog.forEach(th => {
        totalQuestions += (th.total_questions || 0);
        allowedQuestions += (th.allowed_questions || 0);
        totalAnswered += (th.answered_questions || 0);
      });
    }
    const accessPct = totalQuestions > 0 ? Math.round((allowedQuestions / totalQuestions) * 100) : 0;

    let totalSubjects = 0;
    let allowedSubjects = 0;
    catalog.forEach(th => {
      (th.sujets || []).forEach(s => {
        totalSubjects++;
        if (s.has_access) allowedSubjects++;
      });
    });

    // Mise à jour des cartes KPI
    const kpiRate = document.getElementById('ckpKpiAccessRate');
    const kpiClasses = document.getElementById('ckpKpiClassesCount');
    const kpiAnswers = document.getElementById('ckpKpiAnswersCount');
    const badgeCatalog = document.getElementById('badgeCountCatalog');

    if (kpiRate) kpiRate.textContent = `${accessPct}%`;
    if (kpiClasses) kpiClasses.textContent = `${allowedClassesCount} / ${totalClassesCount}`;
    const answeredPctGlobal = allowedQuestions > 0 ? Math.round((totalAnswered / allowedQuestions) * 100) : 0;
    if (kpiAnswers) {
      kpiAnswers.innerHTML = `${totalAnswered} / ${allowedQuestions} <span class="ckp-kpi-pct-pill">${answeredPctGlobal}%</span>`;
    }
    if (badgeCatalog) badgeCatalog.textContent = `${accessPct}%`;

    const profObj = state.profiles ? state.profiles.find(p => p.id === pid) : null;
    const isAdm = (profObj && profObj.role === 'admin');
    const answersCard = document.getElementById('ckpKpiAnswersCard');
    if (answersCard) answersCard.style.display = isAdm ? 'none' : 'flex';

    state.currentClasses = classes;
    state.currentPacks = packs;
    state.currentCatalog = catalog;

    // 1. Rendu graphique des Jeux de questions (Packs) avec Retirer, Demander ou En cours
    const packsContainer = document.getElementById('ckpPacksChips');
    if (packsContainer && packs.length > 0) {
      packsContainer.innerHTML = packs.map(pk => {
        const safeNom = (pk.nom || `Jeu #${pk.id}`).replace(/'/g, "\\'");
        const totalCnt = Number(pk.count || 0);
        const accessibleCnt = (typeof pk.allowed_count === 'number') ? pk.allowed_count : totalCnt;
        const answeredCnt = Number(pk.answered_count || 0);
        const isPartialScope = Boolean(pk.has_access && accessibleCnt < totalCnt);
        const concernedCnt = isPartialScope ? accessibleCnt : totalCnt;
        const completionPct = concernedCnt > 0 ? Math.round((answeredCnt / concernedCnt) * 100) : 0;

        let actionBtnHtml = '';
        let cardClass = pk.has_access ? 'is-allowed' : 'is-locked';
        let badgeIcon = pk.has_access ? '<div class="ckp-badge-check" title="Accès validé">✓</div>' : '<div class="ckp-badge-lock" title="Jeu verrouillé">🔒</div>';
        let statusTag = pk.has_access
          ? '<span class="ckp-status-chip is-open">Débloqué</span>'
          : '<span class="ckp-status-chip is-closed">Bloqué</span>';

        if (pk.has_pending) {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-pending" onclick="event.stopPropagation(); showToast('⏳ Une demande est en cours d\\'examen par l\\'administrateur pour ce jeu.')" title="Demande en cours auprès de l'administrateur">
              ⏳ En cours
            </button>
          `;
          statusTag = '<span class="ckp-status-chip is-pending">⏳ Demande en cours</span>';
        } else if (pk.has_access) {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-revoke" onclick="event.stopPropagation(); togglePackAccessPrompt(${pid}, ${pk.id}, '${safeNom}', true)" title="Demander le retrait de l'accès">
              Retirer
            </button>
          `;
        } else {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-unlock" onclick="event.stopPropagation(); togglePackAccessPrompt(${pid}, ${pk.id}, '${safeNom}', false)" title="Demander l'accès à l'administrateur">
              Demander
            </button>
          `;
        }

        const pctStateCls = completionPct >= 100 && concernedCnt > 0 ? 'is-done' : (answeredCnt > 0 ? 'is-progress' : 'is-zero');
        const concernedHtml = isPartialScope
          ? `<span class="ckp-metric-pill is-concerned" title="${concernedCnt} question(s) accessibles dans vos catégories autorisées sur ${totalCnt} au total dans ce jeu">❓ <strong>${concernedCnt}</strong> <span class="ckp-metric-sub">/ ${totalCnt}</span> concernée${concernedCnt > 1 ? 's' : ''}</span>`
          : `<span class="ckp-metric-pill is-concerned" title="${concernedCnt} question(s) concernée(s) dans ce jeu">❓ <strong>${concernedCnt}</strong> question${concernedCnt > 1 ? 's' : ''}</span>`;
        const answeredHtml = `<span class="ckp-metric-pill is-answered ${pctStateCls}" title="${answeredCnt} question(s) répondue(s) sur ${concernedCnt} (${completionPct}%)">✍️ <strong>${answeredCnt}</strong> rép. <span class="ckp-metric-pct">${completionPct}%</span></span>`;

        return `
          <div class="ckp-pack-card ${cardClass}" title="Jeu : ${escapeHtml(pk.nom)} — ${concernedCnt} question(s) concernée(s), ${answeredCnt} répondue(s) (${completionPct}%)">
            <div class="ckp-card-top">
              ${badgeIcon}
              <div class="ckp-class-info">
                <div class="ckp-class-title">${escapeHtml(pk.nom)} <span class="ckp-code-muted">(${escapeHtml(pk.code || 'PACK')})</span></div>
                <div class="ckp-class-sub">${statusTag}</div>
              </div>
              ${actionBtnHtml}
            </div>
            <div class="ckp-card-metrics">
              ${concernedHtml}
              ${answeredHtml}
            </div>
            <div class="ckp-card-progress-track" title="${completionPct}% répondues">
              <div class="ckp-card-progress-fill ${pctStateCls}" style="width: ${completionPct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // 2. Rendu graphique des Niveaux & Classes : Clic carte -> Consultation Thématiques (sans action), Boutons Retirer / Demander / En cours
    // Règle ARP001 : Ne pas faire apparaître Classe 8 (accessible via + sur moi) et griser Classe 1 (toujours accordée, non retirable)
    const classesContainer = document.getElementById('ckpClassesChips');
    const displayClasses = (classes || []).filter(cl => cl.classe !== 8);
    if (classesContainer && displayClasses.length > 0) {
      classesContainer.innerHTML = displayClasses.map(cl => {
        const safeLabel = (cl.nom || cl.label || `Catégorie ${cl.classe}`).replace(/'/g, "\\'");
        const answeredCnt = Number(cl.answered_count || 0);
        const totalCnt = Number(cl.count || 0);
        const accessibleCnt = (typeof cl.allowed_count === 'number') ? cl.allowed_count : totalCnt;
        const isPartialScope = Boolean(cl.has_access && accessibleCnt < totalCnt);
        const concernedCnt = isPartialScope ? accessibleCnt : totalCnt;
        const completionPct = concernedCnt > 0 ? Math.round((answeredCnt / concernedCnt) * 100) : 0;

        let actionBtnHtml = '';
        let cardClass = cl.has_access ? 'is-allowed' : 'is-locked';
        let badgeIcon = cl.has_access ? '<div class="ckp-badge-check" title="Accès validé">✓</div>' : '<div class="ckp-badge-lock" title="Classe verrouillée">🔒</div>';

        // Règle spécifique : Catégorie 1 - Au quotidien est grisée car on ne peut la retirer et est toujours accordée
        if (cl.classe === 1) {
          cardClass = 'is-allowed is-standard-locked';
          actionBtnHtml = `
            <span class="badge-fixed-standard" title="La Catégorie 1 - Au quotidien est le socle permanent commun, toujours accordée et non retirable">
              Accordée
            </span>
          `;
        } else if (cl.has_pending) {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-pending" onclick="event.stopPropagation(); showToast('⏳ Une demande est en cours d\\'examen par l\\'administrateur pour cette catégorie.')" title="Demande en cours auprès de l'administrateur">
              ⏳ En cours
            </button>
          `;
        } else if (cl.has_access) {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-revoke" onclick="event.stopPropagation(); toggleClassAccessPrompt(${pid}, ${cl.classe}, '${safeLabel}', true)" title="Demander le retrait de l'accès">
              Retirer
            </button>
          `;
        } else {
          actionBtnHtml = `
            <button type="button" class="btn-ckp-unlock" onclick="event.stopPropagation(); toggleClassAccessPrompt(${pid}, ${cl.classe}, '${safeLabel}', false)" title="Demander l'accès à l'administrateur">
              Demander
            </button>
          `;
        }

        const cardTitle = cl.classe === 1
          ? 'Catégorie 1 - Au quotidien (toujours accordée) : cliquez pour afficher les thématiques'
          : 'Cliquez pour afficher les thématiques et les questions répondues pour cette catégorie';

        const pctStateCls = completionPct >= 100 && concernedCnt > 0 ? 'is-done' : (answeredCnt > 0 ? 'is-progress' : 'is-zero');
        const concernedHtml = isPartialScope
          ? `<span class="ckp-metric-pill is-concerned" title="${concernedCnt} question(s) accessibles via vos jeux autorisés sur ${totalCnt} au total dans cette catégorie">❓ <strong>${concernedCnt}</strong> <span class="ckp-metric-sub">/ ${totalCnt}</span> concernée${concernedCnt > 1 ? 's' : ''}</span>`
          : `<span class="ckp-metric-pill is-concerned" title="${concernedCnt} question(s) concernée(s) dans cette catégorie">❓ <strong>${concernedCnt}</strong> question${concernedCnt > 1 ? 's' : ''}</span>`;
        const answeredHtml = `<span class="ckp-metric-pill is-answered ${pctStateCls}" title="${answeredCnt} question(s) répondue(s) sur ${concernedCnt} (${completionPct}%)">✍️ <strong>${answeredCnt}</strong> rép. <span class="ckp-metric-pct">${completionPct}%</span></span>`;

        return `
          <div class="ckp-class-card ${cardClass}" onclick="openClasseDetailModal(${cl.classe})" title="${cardTitle}">
            <div class="ckp-card-top">
              ${badgeIcon}
              <div class="ckp-class-info">
                <div class="ckp-class-title">${escapeHtml(cl.nom || cl.label)}</div>
                <div class="ckp-class-sub"><span class="ckp-link-hint">Voir thématiques &rarr;</span></div>
              </div>
              ${actionBtnHtml}
            </div>
            <div class="ckp-card-metrics">
              ${concernedHtml}
              ${answeredHtml}
            </div>
            <div class="ckp-card-progress-track" title="${completionPct}% répondues">
              <div class="ckp-card-progress-fill ${pctStateCls}" style="width: ${completionPct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Erreur chargement catalogue profil:', err);
  }
}

// Modale informative pour un Niveau & Classe de questions (CONSULTATION PURE SANS ACTION)
function openClasseDetailModal(classNum) {
  const classes = state.currentClasses || [];
  const cl = classes.find(c => c.classe === classNum);
  if (!cl) return;

  const titleEl = document.getElementById('mclClasseTitle');
  const badgeEl = document.getElementById('mclClasseStatusBadge');
  const totalEl = document.getElementById('mclTotalQuestions');
  const answeredEl = document.getElementById('mclAnsweredQuestions');
  const pctEl = document.getElementById('mclCompletionPct');
  const listEl = document.getElementById('mclThemesList');

  const total = cl.count || 0;
  const answered = cl.answered_count || 0;
  const pct = total > 0 ? Math.round((answered / total) * 100) : 0;

  if (titleEl) titleEl.textContent = cl.nom || `Catégorie ${cl.classe}`;

  if (badgeEl) {
    if (cl.has_pending) {
      badgeEl.className = 'badge-tag';
      badgeEl.style.background = 'rgba(245, 158, 11, 0.2)';
      badgeEl.style.color = '#FBBF24';
      badgeEl.textContent = '⏳ Demande en cours';
    } else if (cl.has_access) {
      badgeEl.className = 'badge-tag status-dot success';
      badgeEl.style.background = 'rgba(16, 185, 129, 0.2)';
      badgeEl.style.color = '#34D399';
      badgeEl.textContent = '✓ Accès Actif';
    } else {
      badgeEl.className = 'badge-tag';
      badgeEl.style.background = 'rgba(239, 68, 68, 0.2)';
      badgeEl.style.color = '#F87171';
      badgeEl.textContent = '🔒 Verrouillée';
    }
  }

  if (totalEl) totalEl.textContent = total;
  if (answeredEl) answeredEl.textContent = answered;
  if (pctEl) pctEl.textContent = `${pct}%`;

  if (listEl) {
    const themas = cl.thematiques || [];
    if (themas.length === 0) {
      listEl.innerHTML = '<div class="empty-requests-msg">Aucune thématique recensée dans cette catégorie.</div>';
    } else {
      listEl.innerHTML = themas.map(th => {
        const thTot = th.total || 0;
        const thAns = th.answered || 0;
        const thPct = thTot > 0 ? Math.round((thAns / thTot) * 100) : 0;

        return `
          <div class="mcl-theme-row">
            <div class="mcl-tr-left">
              <span class="ckp-trc-icon">📁</span>
              <div>
                <strong style="font-size:13px; color:var(--text-main);">${th.thematique}</strong>
                <div style="font-size:11px; color:var(--text-dim); margin-top:2px;">
                  ${thAns} sur ${thTot} questions répondues (${thPct}%)
                </div>
              </div>
            </div>
            <div class="mcl-tr-right">
              <div class="ckp-progress-track" style="width: 100px; margin-bottom: 0;">
                <div class="ckp-progress-bar" style="width: ${thPct}%;"></div>
              </div>
              <span style="font-size:12px; font-weight:700; color:${thAns === thTot && thTot > 0 ? '#34D399' : 'var(--text-main)'}; min-width:38px; text-align:right;">
                ${thPct}%
              </span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const modal = document.getElementById('modalClasseDetail');
  if (modal) modal.style.display = 'flex';
}

// Helpers interactifs pour confirmer et transmettre les demandes d'octroi ou de retrait
async function togglePackAccessPrompt(profileId, packId, packName, hasAccess) {
  const actionType = hasAccess ? 'revoke' : 'grant';
  const actionLabel = hasAccess ? 'la suppression / le retrait de l\'accès' : 'l\'ouverture / l\'accès';
  const confirmMsg = `Souhaitez-vous envoyer une demande à l'administrateur pour ${actionLabel} au jeu de questions « ${packName} » ?`;
  
  if (!(await showAffinityConfirm(confirmMsg))) return;
  sendAdminAccessRequest('pack', packId, actionType, `Jeu « ${packName} »`);
}

async function toggleClassAccessPrompt(profileId, classNum, className, hasAccess) {
  const actionType = hasAccess ? 'revoke' : 'grant';
  const actionLabel = hasAccess ? 'la suppression / le retrait de l\'accès' : 'l\'ouverture / l\'accès';
  const confirmMsg = `Souhaitez-vous envoyer une demande à l'administrateur pour ${actionLabel} à la catégorie « ${className} » ?`;
  
  if (!(await showAffinityConfirm(confirmMsg))) return;
  sendAdminAccessRequest('classe', classNum, actionType, className);
}

async function toggleSubjectAccessPrompt(profileId, themeName, subjectName, hasAccess) {
  const actionType = hasAccess ? 'revoke' : 'grant';
  const actionLabel = hasAccess ? 'la suppression / le retrait de l\'accès' : 'l\'ouverture / l\'accès';
  const fullName = `${themeName} - ${subjectName}`;
  const confirmMsg = `Souhaitez-vous envoyer une demande à l'administrateur pour ${actionLabel} au sujet « ${fullName} » ?`;
  
  if (!(await showAffinityConfirm(confirmMsg))) return;
  sendAdminAccessRequest('thematique', fullName, actionType, fullName);
}

// Ouverture de la modale détaillée d'une thématique
function openThematiqueDetailModal(thematiqueName) {
  const pid = state.activeProfileId;
  const catalog = state.currentCatalog || [];
  const theme = catalog.find(t => t.thematique === thematiqueName);
  const safeThema = thematiqueName.replace(/'/g, "\\'");

  const elTitle = document.getElementById('mthThematiqueTitle');
  const elBadge = document.getElementById('mthCoverageBadge');
  const elGrid = document.getElementById('mthSubjectsGrid');
  const btnGo = document.getElementById('mthBtnGoAnswer');
  const btnGoFooter = document.getElementById('mthBtnGoAnswerFooter');

  if (elTitle) elTitle.textContent = thematiqueName;

  if (theme) {
    const sujets = theme.sujets || [];
    const allowed = sujets.filter(s => s.has_access).length;
    const total = sujets.length;
    const pct = total > 0 ? Math.round((allowed / total) * 100) : 0;
    if (elBadge) {
      elBadge.className = `badge-tag ${pct === 100 ? 'status-dot success' : ''}`;
      elBadge.textContent = `${allowed} / ${total} sujets autorisés (${pct}%)`;
    }

    if (elGrid) {
      if (sujets.length === 0) {
        elGrid.innerHTML = '<div class="empty-requests-msg">Aucun sujet recensé dans cette thématique.</div>';
      } else {
        elGrid.innerHTML = sujets.map(s => {
          const safeSujet = s.sujet.replace(/'/g, "\\'");
          const sTot = s.total_questions || 0;
          const sAns = s.answered_questions || 0;
          const sPct = sTot > 0 ? Math.round((sAns / sTot) * 100) : 0;

          let btnHtml = '';
          if (s.has_pending) {
            btnHtml = `
              <button type="button" class="btn-ckp-pending" onclick="event.stopPropagation(); showToast('⏳ Une demande est déjà en cours d\\'examen par l\\'administrateur pour ce sujet.')" title="Demande en cours auprès de l'administrateur">
                ⏳ En cours
              </button>
            `;
          } else if (s.has_access) {
            btnHtml = `
              <button type="button" class="btn-ckp-revoke" onclick="event.stopPropagation(); toggleSubjectAccessPrompt(${pid}, '${safeThema}', '${safeSujet}', true)" title="Demander le retrait de l'accès">
                Retirer
              </button>
            `;
          } else {
            btnHtml = `
              <button type="button" class="btn-ckp-unlock" onclick="event.stopPropagation(); toggleSubjectAccessPrompt(${pid}, '${safeThema}', '${safeSujet}', false)" title="Demander l'accès à l'administrateur">
                Demander
              </button>
            `;
          }

          if (s.has_access) {
            return `
              <div class="mth-subject-card is-allowed" title="Sujet : ${s.sujet}">
                <div class="mth-subj-left">
                  <span class="ckp-mini-check">✓</span>
                  <div>
                    <div class="mth-subj-title">${s.sujet}</div>
                    <div class="mth-subj-classe">${s.classe_label || 'Catégorie ' + s.classe} &bull; ${sAns}/${sTot} questions répondues (${sPct}%) &bull; <span style="color:#34D399;">Accès actif</span></div>
                  </div>
                </div>
                ${btnHtml}
              </div>
            `;
          } else {
            return `
              <div class="mth-subject-card is-locked" title="Sujet : ${s.sujet}">
                <div class="mth-subj-left">
                  <span class="ckp-mini-lock">🔒</span>
                  <div>
                    <div class="mth-subj-title">${s.sujet}</div>
                    <div class="mth-subj-classe">${s.classe_label || 'Catégorie ' + s.classe} &bull; ${sAns}/${sTot} questions &bull; <span style="color:${s.has_pending ? '#FBBF24' : 'var(--accent-pink)'};">${s.has_pending ? 'Demande en cours' : 'Verrouillé'}</span></div>
                  </div>
                </div>
                ${btnHtml}
              </div>
            `;
          }
        }).join('');
      }
    }
  }

  // Brancher les boutons d'action vers le questionnaire
  const goAction = () => goToQuestionnaireThematique(thematiqueName);
  if (btnGo) btnGo.onclick = goAction;
  if (btnGoFooter) btnGoFooter.onclick = goAction;

  const modal = document.getElementById('modalThematiqueDetail');
  if (modal) modal.style.display = 'flex';
}

// Débranchement direct vers l'onglet Questionnaire avec filtrage sur la thématique
function goToQuestionnaireThematique(thematiqueName) {
  closeModals();
  switchTab('questionnaire');
  
  // Appliquer le filtre thématique dans le questionnaire
  const selThema = document.getElementById('qFilterThematique');
  if (selThema) {
    // Vérifier si l'option existe, sinon la créer
    const exists = Array.from(selThema.options).some(o => o.value === thematiqueName);
    if (!exists && thematiqueName !== 'ALL') {
      const opt = document.createElement('option');
      opt.value = thematiqueName;
      opt.textContent = thematiqueName;
      selThema.appendChild(opt);
    }
    selThema.value = thematiqueName;
  }

  renderQuestionsDeck();
  showToast(`✍️ Thématique « <strong>${thematiqueName}</strong> » sélectionnée pour la saisie !`);

  // Scroll doux vers le haut des questions
  const deck = document.getElementById('questionsDeck');
  if (deck) deck.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Envoi d'une demande d'accès ou de retrait à l'administrateur
async function sendAdminAccessRequest(targetType, targetValue, actionType = 'grant', displayLabel = '') {
  const p = getActiveProfile();
  if (!p) return;

  const typeDesc = displayLabel || (targetType === 'classe' ? `la Classe ${targetValue}` : `l'élément "${targetValue}"`);
  const isRevoke = (actionType === 'revoke');

  try {
    const res = await fetch(`${API_BASE}/api/access-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: p.id,
        target_type: targetType,
        target_value: String(targetValue),
        action_type: actionType
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'envoi');
    
    if (isRevoke) {
      showToast(`Demande de <strong>retrait</strong> transmise à l'administrateur pour ${typeDesc}.`);
    } else {
      showToast(`Demande d'<strong>accès</strong> transmise à l'administrateur pour ${typeDesc} !`);
    }
    
    loadProfileAdminRequests(p.id);
    loadProfileCatalogAccess(p.id);
  } catch (err) {
    alert(err.message);
  }
}

// Chargement des demandes d'accès envoyées à l'administrateur
async function loadProfileAdminRequests(profileId) {
  const pid = profileId || state.activeProfileId;
  if (!pid) return;

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${pid}/access-requests`);
    if (!res.ok) return;
    const data = await res.json();
    const reqs = data.requests || [];

    const pendingCount = reqs.filter(r => r.status === 'pending').length;
    const badge = document.getElementById('badgeCountAdminRequests');
    if (badge) badge.textContent = pendingCount;

    const container = document.getElementById('ckpAdminRequestsList');
    if (!container) return;

    if (reqs.length === 0) {
      container.innerHTML = `
        <div class="empty-requests-msg">
          ✉️ Vous n'avez envoyé aucune demande d'accès à l'administrateur.<br>
          <span style="font-size:11.5px; opacity:0.8;">Utilisez le bouton "Demander" dans l'onglet Catalogue pour solliciter l'ouverture de nouvelles catégories ou thématiques.</span>
        </div>
      `;
      return;
    }

    container.innerHTML = reqs.map(r => {
      const isRevoke = (r.action_type === 'revoke');
      let statusBadge = '';
      if (r.status === 'pending') {
        statusBadge = '<span class="req-status-badge pending">⏳ En attente de validation</span>';
      } else if (r.status === 'approved') {
        statusBadge = isRevoke 
          ? '<span class="req-status-badge approved">✅ Retrait effectué</span>' 
          : '<span class="req-status-badge approved">✅ Accès Accordé</span>';
      } else {
        statusBadge = '<span class="req-status-badge rejected">❌ Refusé</span>';
      }

      const actionBadge = isRevoke
        ? '<span class="req-action-badge revoke">➖ Retrait</span>'
        : '<span class="req-action-badge grant">➕ Accès</span>';

      const targetTypeLabel = r.target_type === 'classe' ? '🏷️ Catégorie' : (r.target_type === 'pack' ? '📦 Jeu' : '📁 Domaine');
      const dateStr = r.created_at ? new Date(r.created_at).toLocaleString('fr-FR') : '';

      return `
        <div class="ckp-request-card">
          <div class="req-header">
            <div class="req-title" style="display:flex; align-items:center; gap:8px;">
              ${actionBadge}
              <span><strong>${targetTypeLabel}</strong> : ${r.target_value}</span>
            </div>
            ${statusBadge}
          </div>
          <div class="req-meta">
            <span>Envoyée le : ${dateStr}</span>
            ${r.responded_at ? `<span>Traité le : ${new Date(r.responded_at).toLocaleString('fr-FR')}</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement demandes admin:', err);
  }
}

// Chargement compact des Matchs pour l'Abonné dans son cockpit
async function loadProfileCockpitMatches(profileId) {
  const pid = profileId || state.activeProfileId;
  if (!pid) return;

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${pid}/match-requests`);
    if (!res.ok) return;
    const data = await res.json();

    const received = data.received || [];
    const sent = data.sent || [];
    const pendingReceived = received.filter(r => r.status === 'pending');

    const badge = document.getElementById('badgeCountMyMatches');
    if (badge) badge.textContent = pendingReceived.length;

    const container = document.getElementById('ckpMyMatchesList');
    if (!container) return;

    if (received.length === 0 && sent.length === 0) {
      container.innerHTML = `
        <div class="empty-requests-msg">
          💌 Aucune demande de match pour le moment.<br>
          <span style="font-size:11.5px; opacity:0.8;">Rendez-vous dans l'onglet <strong>Demande de Match</strong> pour solliciter un autre abonné.</span>
        </div>
      `;
      return;
    }

    let html = '';
    if (received.length > 0) {
      html += '<div class="ckp-section-title" style="margin-top:0;">Demandes Reçues</div>';
      html += received.map(req => {
        const isPending = req.status === 'pending';
        const senderPseudo = req.sender_pseudo || `Membre #${req.sender_id}`;
        const affId = formatAffId(req.sender_id);
        return `
          <div class="ckp-request-card">
            <div class="req-header">
              <div class="req-title">
                <strong>${senderPseudo}</strong> (${affId})
              </div>
              <span class="req-status-badge ${req.status}">
                ${req.status === 'pending' ? '⏳ Reçue' : (req.status === 'accepted' ? '✅ Acceptée' : '❌ Refusée')}
              </span>
            </div>
            ${isPending ? `
              <div style="display:flex; gap:8px; margin-top:10px;">
                <button class="btn btn-xs btn-primary" onclick="respondMatchRequestAction(${req.id}, 'accept')">
                  Accepter
                </button>
                <button class="btn btn-xs btn-outline" onclick="respondMatchRequestAction(${req.id}, 'reject')">
                  Refuser
                </button>
              </div>
            ` : (req.status === 'accepted' ? `
              <div style="margin-top:8px;">
                <button class="btn btn-xs btn-outline" onclick="viewAcceptedMatchResult(${JSON.stringify(req.affinity_result).replace(/"/g, '&quot;')})">
                  📊 Voir le résultat
                </button>
              </div>
            ` : '')}
          </div>
        `;
      }).join('');
    }

    if (sent.length > 0) {
      html += '<div class="ckp-section-title" style="margin-top:16px;">Demandes Envoyées</div>';
      html += sent.map(req => {
        const targetPseudo = req.target_pseudo || `Membre #${req.target_id}`;
        const affId = formatAffId(req.target_id);
        return `
          <div class="ckp-request-card">
            <div class="req-header">
              <div class="req-title">
                Vers <strong>${targetPseudo}</strong> (${affId})
              </div>
              <span class="req-status-badge ${req.status}">
                ${req.status === 'pending' ? '⏳ En attente' : (req.status === 'accepted' ? '✅ Acceptée' : '❌ Refusée')}
              </span>
            </div>
            ${req.status === 'accepted' && req.affinity_result ? `
              <div style="margin-top:8px;">
                <button class="btn btn-xs btn-outline" onclick="viewAcceptedMatchResult(${JSON.stringify(req.affinity_result).replace(/"/g, '&quot;')})">
                  📊 Voir le résultat
                </button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    container.innerHTML = html;
  } catch (err) {
    console.error('Erreur chargement matchs cockpit:', err);
  }
}

// ==========================================
// GESTION DE L'ADMINISTRATION DES RÔLES
// ==========================================
function openAdminForcePasswordModal(profileId, pseudo) {
  const modal = document.getElementById('modalAdminForcePassword');
  if (!modal) return;
  document.getElementById('adminForcePwdProfileId').value = String(profileId);
  document.getElementById('adminForcePwdTargetLabel').textContent = `#${profileId} — ${pseudo || 'Profil'}`;
  document.getElementById('adminForcePwdInput').value = '';
  const fb = document.getElementById('adminForcePwdFeedback');
  if (fb) { fb.style.display = 'none'; fb.textContent = ''; }
  modal.style.display = 'flex';
  setTimeout(() => document.getElementById('adminForcePwdInput')?.focus(), 40);
}

function closeAdminForcePasswordModal() {
  const modal = document.getElementById('modalAdminForcePassword');
  if (modal) modal.style.display = 'none';
}

// ==========================================================================
// POLITIQUE DE SÉCURITÉ DES MOTS DE PASSE (CLIENT)
// ==========================================================================
function checkPasswordPolicy(pwd, pseudo = '') {
  const s = String(pwd || '');
  const checks = [
    { ok: s.length >= 8, label: '8 caractères min.' },
    { ok: /[A-Z]/.test(s), label: '1 majuscule (A-Z)' },
    { ok: /[a-z]/.test(s), label: '1 minuscule (a-z)' },
    { ok: /[0-9]/.test(s), label: '1 chiffre (0-9)' },
    { ok: /[^A-Za-z0-9\s]/.test(s), label: '1 caractère spécial (!@#$...)' },
  ];
  const notPseudo = !pseudo || s.trim().toLowerCase() !== String(pseudo).trim().toLowerCase();
  const valid = checks.every(c => c.ok) && notPseudo && s.length <= 128;
  let error = null;
  if (!valid) {
    const firstMissing = checks.find(c => !c.ok);
    if (firstMissing) error = `Mot de passe trop faible : requis — ${firstMissing.label}.`;
    else if (!notPseudo) error = 'Le mot de passe ne peut pas être identique au pseudo.';
    else error = 'Le mot de passe ne doit pas dépasser 128 caractères.';
  }
  return { valid, checks, notPseudo, error };
}

function updatePasswordPolicyHint(inputId, hintId) {
  const inp = document.getElementById(inputId);
  const hint = document.getElementById(hintId);
  if (!inp || !hint) return;
  const val = inp.value || '';
  const { checks } = checkPasswordPolicy(val);
  hint.innerHTML = checks.map(c =>
    `<span style="display:inline-block; margin-right:8px; color:${c.ok ? '#34d399' : 'var(--text-dim)'}; font-weight:${c.ok ? '600' : '400'};">${c.ok ? '✔' : '○'} ${c.label}</span>`
  ).join('');
}
window.updatePasswordPolicyHint = updatePasswordPolicyHint;

async function submitAdminForcePassword() {
  const profileId = parseInt(document.getElementById('adminForcePwdProfileId')?.value || '0', 10);
  const newPassword = (document.getElementById('adminForcePwdInput')?.value || '').trim();
  const targetPseudo = (document.getElementById('adminForcePwdTargetLabel')?.textContent || '').trim();
  const fb = document.getElementById('adminForcePwdFeedback');
  const pol = checkPasswordPolicy(newPassword, targetPseudo);
  if (!profileId || !pol.valid) {
    if (fb) {
      fb.textContent = `⚠️ ${pol.error || 'Mot de passe non conforme.'}`;
      fb.style.display = 'block';
      fb.style.background = 'rgba(239,68,68,0.15)';
      fb.style.color = '#f87171';
    }
    return;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/admin/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: profileId, new_password: newPassword })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de modifier le mot de passe.');
    showToast(`🔑 ${data.message || 'Mot de passe mis à jour !'}`);
    closeAdminForcePasswordModal();
  } catch (err) {
    if (fb) {
      fb.textContent = `⚠️ ${err.message}`;
      fb.style.display = 'block';
      fb.style.background = 'rgba(239,68,68,0.15)';
      fb.style.color = '#f87171';
    }
  }
}
window.openAdminForcePasswordModal = openAdminForcePasswordModal;
window.closeAdminForcePasswordModal = closeAdminForcePasswordModal;
window.submitAdminForcePassword = submitAdminForcePassword;

function renderAdminUsersTable() {
  const tbody = document.getElementById('adminUsersTableBody');
  if (!tbody) return;

  const admins = state.profiles.filter(p => p.role === 'admin').length;
  const subs = state.profiles.filter(p => p.role === 'subscriber').length;
  const guests = state.profiles.filter(p => p.role === 'guest' || !p.role).length;

  const cAdm = document.getElementById('adminCountAdmins');
  const cSub = document.getElementById('adminCountSubscribers');
  const cGst = document.getElementById('adminCountGuests');
  if (cAdm) cAdm.textContent = admins;
  if (cSub) cSub.textContent = subs;
  if (cGst) cGst.textContent = guests;

  if (state.profiles.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px;">Aucun profil enregistré.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.profiles.map(p => {
    const role = p.role || 'guest';
    const roleBadgeHtml = getRoleBadgesHtml(p, { includeAdminRoleName: true });

    let quickActionBtn = '';
    if (role === 'guest') {
      quickActionBtn = `<button class="btn btn-xs btn-secondary" onclick="changeProfileRole(${p.id}, 'subscriber')" title="Accorder le statut d'abonné" style="white-space:nowrap; padding:4px 8px; font-size:11px;">⭐ Passer Abonné</button>`;
    } else if (role === 'subscriber') {
      quickActionBtn = `<button class="btn btn-xs btn-outline" onclick="changeProfileRole(${p.id}, 'guest')" title="Définir en statut invité" style="white-space:nowrap; padding:4px 8px; font-size:11px;">👤 Passer Invité</button>`;
    } else {
      quickActionBtn = `<span style="font-size:11px; color:var(--text-dim); white-space:nowrap;">Titulaire Admin</span>`;
    }

    // Résumé exact du périmètre de questionnaires accordé
    let qaSummary = 'Accès Total';
    const qa = p.question_access;
    if (qa && (qa.allowed_packs !== 'ALL' || qa.allowed_classes !== 'ALL' || qa.allowed_types !== 'ALL')) {
      const activeClassIds = [1, 2, 3, 4, 5, 9];
      const normPacks = Array.isArray(qa.allowed_packs) ? qa.allowed_packs.map(Number).sort((a, b) => a - b) : null;
      const normClasses = Array.isArray(qa.allowed_classes) ? qa.allowed_classes.map(Number).sort((a, b) => a - b) : null;
      const allPacksCovered = !normPacks || (state.packs && state.packs.length > 0 && state.packs.every(pk => normPacks.includes(Number(pk.id))));
      const allClassesCovered = !normClasses || activeClassIds.every(cid => normClasses.includes(cid));

      if (!allPacksCovered || !allClassesCovered || qa.allowed_types !== 'ALL') {
        const parts = [];
        if (normPacks && !allPacksCovered) {
          parts.push(normPacks.length === 0 ? '0 jeu' : (normPacks.length <= 2 ? normPacks.map(id => `Jeu ${id}`).join(', ') : `${normPacks.length} jeux`));
        }
        if (normClasses && !allClassesCovered) {
          parts.push(normClasses.length === 0 ? '0 classe' : (normClasses.length <= 5 ? `Cl. ${normClasses.join(', ')}` : `${normClasses.length} classes`));
        }
        if (qa.allowed_types !== 'ALL') {
          parts.push(`${qa.allowed_types.length} type${qa.allowed_types.length > 1 ? 's' : ''}`);
        }
        qaSummary = parts.length > 0 ? parts.join(' &bull; ') : 'Accès Total';
      }
    }

    return `
      <tr>
        <td>#${p.id}</td>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <div class="ap-avatar" style="width:28px; height:28px; font-size:11px;">${p.pseudo.charAt(0).toUpperCase()}</div>
            <div>
              <strong>${p.pseudo}</strong>
              <div style="font-size:10.5px; color:var(--text-dim); margin-top:1px;">
                ${p.last_login_at ? `🕒 ${escapeHtml(formatProfileLastLoginShort(p.last_login_at))}` : '🕒 Jamais connecté'}
              </div>
            </div>
          </div>
        </td>
        <td>${role === 'admin' ? '<span style="color:var(--accent-cyan); font-weight:600;">👑 Non requise (Admin)</span>' : (p.has_identity ? '<span style="color:var(--accent-teal);">✓ Complété</span>' : '<span style="color:var(--text-dim)">À compléter</span>')}</td>
        <td>${p.ville || '-'}</td>
        <td>${role === 'admin' ? '<span style="color:var(--text-dim);">- (Non concerné)</span>' : `<strong>${p.answers_count || 0}</strong> / 172`}</td>
        <td>${roleBadgeHtml}</td>
        <td>
          <button class="badge-pqa-btn" onclick="openProfileQuestionAccessModal(${p.id})" title="Gérer les jeux, classes et types pour ce profil">
            <span>⚙️</span> ${qaSummary}
          </button>
        </td>
        <td>
          <select class="role-select" onchange="changeProfileRole(${p.id}, this.value)">
            <option value="guest" ${role === 'guest' ? 'selected' : ''}>👤 Invité</option>
            <option value="subscriber" ${role === 'subscriber' ? 'selected' : ''}>⭐ Abonné</option>
            <option value="admin" ${role === 'admin' ? 'selected' : ''}>👑 Administrateur</option>
          </select>
        </td>
        <td style="text-align:right;">
          <div style="display:flex; flex-wrap:wrap; justify-content:flex-end; align-items:center; gap:5px; max-width:260px; margin-left:auto;">
            ${quickActionBtn}
            <button class="btn btn-xs btn-outline" onclick="openAdminForcePasswordModal(${p.id}, decodeURIComponent('${encodeURIComponent(p.pseudo || '')}'))" title="Forcer / réinitialiser le mot de passe de ${escapeHtml(p.pseudo || '')}" style="border-color:rgba(245,158,11,0.45); color:#fbbf24; display:inline-flex; align-items:center; gap:4px; padding:4px 8px; white-space:nowrap;">
              <span>🔑</span> MDP
            </button>
            ${p.role !== 'admin' ? `
              <button class="btn btn-xs btn-outline" onclick="openMemberAnswersHistory(decodeURIComponent('${encodeURIComponent(p.pseudo || '')}'))" title="Consulter l'historique horodaté des réponses de ${p.pseudo}" style="border-color:rgba(16,185,129,0.4); color:#34d399; display:inline-flex; align-items:center; gap:4px; padding:4px 8px; white-space:nowrap;">
                <span>📜</span> Réponses
              </button>
              <button class="btn btn-xs btn-outline" onclick="testViewAsProfile(${p.id})" title="Tester l'application en tant que ${p.pseudo}" style="border-color:rgba(56,189,248,0.4); color:#38BDF8; display:inline-flex; align-items:center; gap:4px; padding:4px 8px; white-space:nowrap;">
                <span>👁️</span> Tester
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function changeProfileRole(profileId, newRole) {
  try {
    const res = await fetch(`${API_BASE}/api/profiles/${profileId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la mise à jour du rôle');

    const roleLabels = { 'admin': 'Administrateur', 'subscriber': 'Abonné', 'guest': 'Invité' };
    showToast(`Rôle de l'utilisateur mis à jour : ${roleLabels[newRole] || newRole}`);
    await loadProfiles();
    if (state.activeProfileId === profileId) {
      setActiveProfile(profileId);
    }
    renderAdminUsersTable();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

// ==========================================================================
// GESTION DES DEMANDES D'ACCÈS REÇUES PAR L'ADMINISTRATEUR
// ==========================================================================
async function loadAdminAccessRequests() {
  const tbody = document.getElementById('adminAccessRequestsTableBody');
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE}/api/admin/access-requests`);
    if (!res.ok) return;
    const data = await res.json();
    const reqs = data.requests || [];
    const pendingReqs = reqs.filter(r => r.status === 'pending');
    
    // Mise à jour du badge de notification sur le bouton d'onglet
    const pendingBadge = document.getElementById('adminPendingRequestsBadge');
    if (pendingBadge) {
      if (pendingReqs.length > 0) {
        pendingBadge.textContent = pendingReqs.length;
        pendingBadge.style.display = 'inline-flex';
      } else {
        pendingBadge.style.display = 'none';
      }
    }

    const batchBtn = document.getElementById('btnBatchApproveRequests');
    if (batchBtn) {
      if (pendingReqs.length > 0) {
        batchBtn.style.display = 'inline-flex';
        batchBtn.innerHTML = `<span>✅</span> Tout accorder (${pendingReqs.length})`;
      } else {
        batchBtn.style.display = 'none';
      }
    }

    if (reqs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--text-dim);">Aucune demande d'accès reçue pour le moment.</td></tr>`;
      return;
    }

    tbody.innerHTML = reqs.map(r => {
      const isPending = r.status === 'pending';
      const isRevoke = (r.action_type === 'revoke');
      const role = r.role || 'guest';
      const roleBadge = getRoleBadgesHtml(r);
      
      const targetLabel = r.target_type === 'classe' ? `Catégorie ${r.target_value}` : r.target_value;
      const typeBadge = r.target_type === 'classe' ? '🏷️ Catégorie' : (r.target_type === 'pack' ? '📦 Jeu' : '📁 Domaine');
      const dateStr = r.created_at ? new Date(r.created_at).toLocaleString('fr-FR') : '-';

      const actionBadge = isRevoke
        ? '<span class="req-action-badge revoke">➖ Retrait d\'accès</span>'
        : '<span class="req-action-badge grant">➕ Demande d\'accès</span>';

      let statusBadge = '';
      if (r.status === 'pending') {
        statusBadge = '<span class="req-status-badge pending">⏳ En attente</span>';
      } else if (r.status === 'approved') {
        statusBadge = isRevoke
          ? '<span class="req-status-badge approved">✅ Retiré</span>'
          : '<span class="req-status-badge approved">✅ Accordé</span>';
      } else {
        statusBadge = '<span class="req-status-badge rejected">❌ Refusé</span>';
      }

      let actionsHtml = '';
      if (isPending) {
        if (isRevoke) {
          actionsHtml = `
            <div style="display:flex; justify-content:flex-end; gap:6px;">
              <button class="btn btn-xs btn-outline" style="border-color:#EF4444; color:#F87171;" onclick="respondAdminAccessRequest(${r.id}, 'approved')" title="Valider le retrait de l'accès">
                Retirer
              </button>
              <button class="btn btn-xs btn-outline" onclick="respondAdminAccessRequest(${r.id}, 'rejected')" title="Refuser le retrait">
                Refuser
              </button>
            </div>
          `;
        } else {
          actionsHtml = `
            <div style="display:flex; justify-content:flex-end; gap:6px;">
              <button class="btn btn-xs btn-primary" onclick="respondAdminAccessRequest(${r.id}, 'approved')" title="Accorder immédiatement l'accès">
                Accorder
              </button>
              <button class="btn btn-xs btn-outline" onclick="respondAdminAccessRequest(${r.id}, 'rejected')" title="Refuser la demande">
                Refuser
              </button>
            </div>
          `;
        }
      } else {
        actionsHtml = `<span style="font-size:11.5px; color:var(--text-dim);">${r.responded_at ? new Date(r.responded_at).toLocaleDateString('fr-FR') : 'Traité'}</span>`;
      }

      return `
        <tr>
          <td>${dateStr}</td>
          <td><strong>${r.pseudo}</strong> <span style="font-size:11px; opacity:0.7;">(#${r.profile_id})</span></td>
          <td>${roleBadge}</td>
          <td>${actionBadge}</td>
          <td><strong>${targetLabel}</strong></td>
          <td>${typeBadge}</td>
          <td>${statusBadge}</td>
          <td style="text-align:right;">${actionsHtml}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement demandes admin:', err);
  }
}

async function respondAdminAccessRequest(requestId, action) {
  try {
    const res = await fetch(`${API_BASE}/api/access-requests/${requestId}/respond`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du traitement');
    showToast(action === 'approved' ? 'Demande approuvée avec succès ! Droits mis à jour.' : 'Demande refusée.');
    await loadProfiles();
    loadAdminAccessRequests();
    if (state.activeProfileId) {
      loadProfileCatalogAccess(state.activeProfileId);
      loadProfileAdminRequests(state.activeProfileId);
    }
    refreshDashboardPendingHighlights();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

async function batchApproveAdminAccessRequests() {
  if (!(await showAffinityConfirm('Confirmez-vous l\'approbation de toutes les demandes d\'accès en attente ?'))) return;
  try {
    const res = await fetch(`${API_BASE}/api/admin/access-requests/batch-respond`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approved' })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du traitement par lot');
    showToast(data.message || 'Toutes les demandes ont été approuvées avec succès !');
    await loadProfiles();
    loadAdminAccessRequests();
    if (state.activeProfileId) {
      loadProfileCatalogAccess(state.activeProfileId);
      loadProfileAdminRequests(state.activeProfileId);
    }
    refreshDashboardPendingHighlights();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

window.respondAdminAccessRequest = respondAdminAccessRequest;
window.batchApproveAdminAccessRequests = batchApproveAdminAccessRequests;

// ==========================================================================
// DASHBOARD : MISE EN ÉVIDENCE DES DEMANDES OU RÉPONSES REÇUES EN ATTENTE
// ==========================================================================
function formatShortDateFr(rawTs) {
  if (!rawTs) return '';
  try {
    const txt = String(rawTs).trim();
    const isoCandidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(txt)
      ? txt.replace(' ', 'T') + 'Z'
      : txt;
    const d = new Date(isoCandidate);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
        + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    }
  } catch {}
  return String(rawTs).slice(0, 16);
}

function formatProfileLastLoginShort(rawTs) {
  return formatShortDateFr(rawTs);
}

function updateHeroLastLoginBadge(prof = null) {
  const valEl = document.getElementById('heroLastLoginValue');
  if (!valEl) return;
  const target = prof || getActiveProfile() || state.currentUser || null;
  const ts = target?.last_login_at || state.currentUser?.last_login_at || null;
  if (ts) {
    valEl.textContent = formatShortDateFr(ts);
  } else {
    valEl.textContent = 'Aucune connexion enregistrée';
  }
}
window.updateHeroLastLoginBadge = updateHeroLastLoginBadge;

function updateNavAffinityPendingBadge(count) {
  const b = document.getElementById('navAffinityPendingBadge');
  if (!b) return;
  if (!isCurrentAdmin() && count > 0) {
    b.textContent = String(count);
    b.style.display = 'inline-flex';
  } else {
    b.style.display = 'none';
  }
}

function openMatchRequestFromDashboard(requestId, subTab = 'received') {
  switchTab('affinity');
  setTimeout(() => {
    switchMatchSubTab(subTab);
    const targetCard = document.getElementById(
      subTab === 'received' ? `matchReqCard_${requestId}` : `matchReqSentCard_${requestId}`
    ) || document.getElementById('subscriberMatchSection');
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetCard.style.boxShadow = '0 0 0 2px #f59e0b, 0 8px 25px rgba(245, 158, 11, 0.28)';
      setTimeout(() => { targetCard.style.boxShadow = ''; }, 2400);
    }
  }, 180);
}

function openSentMatchResultFromDashboard(requestId) {
  const sentList = state.matchRequests?.sent || [];
  const req = sentList.find(s => Number(s.id) === Number(requestId));
  if (req && req.affinity_result) {
    openMatchResultsModal(req.affinity_result, {
      title: '🎉 Résultat du Match Accepté',
      subtitle: `Accord conclu avec ${req.receiver_pseudo}`,
      restitutionMode: req.validated_restitution || 'percentage'
    });
  } else {
    openMatchRequestFromDashboard(requestId, 'sent');
  }
}

function renderAdminPendingListOnly() {
  const listEl = document.getElementById('dashAdminPendingList');
  const countEl = document.getElementById('dashAdminPendingCount');
  if (!listEl) return;

  const items = Array.isArray(state.adminPendingItems) ? state.adminPendingItems : [];
  const activeFilter = state.adminPendingFilter || 'ALL';
  const searchVal = (state.adminPendingSearch || '').trim().toLowerCase();

  const filtered = items.filter(it => {
    if (activeFilter !== 'ALL' && it.filterKey !== activeFilter) return false;
    if (searchVal && !it.searchText.includes(searchVal)) return false;
    return true;
  });

  if (countEl) {
    countEl.textContent = filtered.length === items.length
      ? `${items.length} élément(s)`
      : `${filtered.length} / ${items.length} élément(s)`;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-dim); font-size:12.5px; background:rgba(15,23,42,0.5); border-radius:10px;">Aucun élément ne correspond à ce filtre.</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(it => `
    <div class="dash-pending-row ${it.rowClass}">
      <div class="dash-pending-row-main">
        <div class="dash-pending-row-top">
          ${it.typeBadge}
          <span class="dash-pending-row-title">${it.titleHtml}</span>
        </div>
        <div class="dash-pending-row-meta">${it.metaHtml}</div>
      </div>
      <div class="dash-pending-row-actions">
        ${it.actionHtml}
      </div>
    </div>
  `).join('');
}

function setAdminPendingFilter(filterKey) {
  state.adminPendingFilter = filterKey || 'ALL';
  document.querySelectorAll('#dashboardPendingHighlights .dash-admin-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === state.adminPendingFilter);
  });
  renderAdminPendingListOnly();
}

function setAdminPendingSearch(val) {
  state.adminPendingSearch = val || '';
  renderAdminPendingListOnly();
}

function renderAdminDashboardPendingBox() {
  const box = document.getElementById('dashboardPendingHighlights');
  if (!box) return;
  const items = Array.isArray(state.adminPendingItems) ? state.adminPendingItems : [];
  if (items.length === 0) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }

  const countBy = (key) => items.filter(it => it.filterKey === key).length;
  const filterDefs = [
    { key: 'ALL', label: `Tout (${items.length})` },
    { key: 'ACCESS_GRANT', label: `🔑 Demandes d'accès (${countBy('ACCESS_GRANT')})` },
    { key: 'ACCESS_REVOKE', label: `🔓 Retraits d'accès (${countBy('ACCESS_REVOKE')})` },
    { key: 'ARBITRAGE', label: `⚖️ Arbitrage questions (${countBy('ARBITRAGE')})` },
    { key: 'MATCH', label: `💌 Matchs en attente (${countBy('MATCH')})` }
  ];

  const activeFilter = state.adminPendingFilter || 'ALL';
  const searchVal = state.adminPendingSearch || '';

  box.style.display = 'block';
  box.innerHTML = `
    <div class="dash-pending-header">
      <div class="dash-pending-title-wrap">
        <span class="dash-pending-pulse"></span>
        <div>
          <h3 style="margin:0; font-size:15.5px; color:#fbbf24;">Demandes &amp; Éléments en attente (${items.length})</h3>
          <p style="margin:2px 0 0 0; font-size:12px; color:var(--text-dim);">Liste complète filtrable des demandes d'accès, propositions de questions à arbitrer et matchs en attente.</p>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span id="dashAdminPendingCount" style="font-size:11.5px; color:#fde68a; font-weight:600;">${items.length} élément(s)</span>
        <button type="button" class="btn btn-xs btn-outline" onclick="refreshDashboardPendingHighlights()">🔄 Actualiser</button>
      </div>
    </div>
    <div class="dash-admin-filters-bar">
      <div class="dash-admin-filter-pills">
        ${filterDefs.map(f => `
          <button type="button" class="dash-admin-filter-pill ${activeFilter === f.key ? 'active' : ''}" data-filter="${f.key}" onclick="setAdminPendingFilter('${f.key}')">
            ${escapeHtml(f.label)}
          </button>
        `).join('')}
      </div>
      <input type="text" id="inputAdminPendingSearch" class="select-compact" placeholder="🔍 Filtrer par membre, sujet..." value="${escapeHtml(searchVal)}" oninput="setAdminPendingSearch(this.value)" style="min-width:210px; font-size:12px; padding:5px 10px;">
    </div>
    <div class="dash-pending-list" id="dashAdminPendingList"></div>
  `;

  renderAdminPendingListOnly();
}

async function refreshDashboardPendingHighlights() {
  const box = document.getElementById('dashboardPendingHighlights');
  if (!box) return;

  // 1. Cas Administrateur : liste complète filtrable + barre de défilement (accès, arbitrage, matchs)
  if (isCurrentAdmin()) {
    updateNavAffinityPendingBadge(0);
    try {
      const [accRes, pendQRes, subMatchRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/access-requests`).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch(`${API_BASE}/api/admin/questions/pending`).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch(`${API_BASE}/api/admin/subscriber-match-requests`).then(r => r.ok ? r.json() : null).catch(() => null)
      ]);

      const pendingAcc = (accRes?.requests || []).filter(r => r.status === 'pending');
      const pendingQs = pendQRes?.questions || [];
      const pendingMatches = (subMatchRes?.requests || []).filter(m => m.status === 'pending' && !m.is_admin_discreet);

      const items = [];

      pendingAcc.forEach(r => {
        const prof = (state.profiles || []).find(p => p.id === r.profile_id) || r;
        const pseudo = r.pseudo || prof.pseudo || `Profil #${r.profile_id}`;
        const targetLbl = r.target_type === 'classe' ? `Catégorie ${r.target_value}` : (r.target_value || '');
        const isRevoke = (r.action_type === 'revoke');
        const filterKey = isRevoke ? 'ACCESS_REVOKE' : 'ACCESS_GRANT';
        items.push({
          filterKey,
          searchText: `${pseudo} ${targetLbl} ${r.target_type || ''} ${isRevoke ? 'retrait' : 'acces'}`.toLowerCase(),
          rowClass: isRevoke ? 'is-revoke' : 'is-urgent',
          typeBadge: isRevoke
            ? '<span class="dash-pending-type-pill is-revoke">🔓 Retrait d\'accès</span>'
            : '<span class="dash-pending-type-pill is-access">🔑 Demande d\'accès</span>',
          titleHtml: `<strong>${escapeHtml(pseudo)}</strong> ${getIaBadgeHtml(prof, true)} &bull; <strong>${escapeHtml(targetLbl)}</strong>`,
          metaHtml: `${escapeHtml(r.target_type || 'périmètre')} ${r.created_at ? `&bull; Reçue le ${escapeHtml(formatShortDateFr(r.created_at))}` : ''}`,
          actionHtml: `<button type="button" class="btn btn-xs btn-primary" onclick="switchTab('admin'); switchAdminSubTab('requests');">🛡️ Traiter</button>
            <button type="button" class="btn btn-xs btn-outline" style="border-color:rgba(248,113,113,0.45); color:#f87171;" onclick="openAdminDeletePendingModal('access_request', ${r.id}, decodeURIComponent('${encodeURIComponent(`${pseudo} • ${targetLbl}`)}'))">🗑️ Supprimer</button>`
        });
      });

      pendingQs.forEach(q => {
        const th = q.thematique || 'Général';
        const suj = q.sujet || 'Général';
        const cl = q.classe || 1;
        items.push({
          filterKey: 'ARBITRAGE',
          searchText: `${q.texte || ''} ${th} ${suj} classe ${cl} arbitrage`.toLowerCase(),
          rowClass: 'is-arbitrage',
          typeBadge: '<span class="dash-pending-type-pill is-arbitrage">⚖️ Arbitrage question</span>',
          titleHtml: `<strong>${escapeHtml(q.texte || `Question #${q.id}`)}</strong>`,
          metaHtml: `Catégorie ${cl} &bull; ${escapeHtml(th)} &bull; ${escapeHtml(suj)} &bull; ${escapeHtml(q.pack_nom || `Jeu ${q.pack_id || 1}`)}`,
          actionHtml: `<button type="button" class="btn btn-xs btn-primary" onclick="switchTab('questions-bank'); switchBankView('arbitrage');">⚖️ Arbitrer</button>
            <button type="button" class="btn btn-xs btn-outline" style="border-color:rgba(248,113,113,0.45); color:#f87171;" onclick="openAdminDeletePendingModal('arbitrage_question', ${q.id}, decodeURIComponent('${encodeURIComponent(q.texte || `Question #${q.id}`)}'))">🗑️ Supprimer</button>`
        });
      });

      pendingMatches.forEach(m => {
        const pSender = (state.profiles || []).find(p => p.id === m.sender_id) || { pseudo: m.sender_pseudo, code_profil: m.sender_code };
        const pRec = (state.profiles || []).find(p => p.id === m.receiver_id) || { pseudo: m.receiver_pseudo, code_profil: m.receiver_code };
        const clTxt = m.proposed_classes === 'ALL'
          ? 'Toutes catégories'
          : (Array.isArray(m.proposed_classes) ? `Catégories ${m.proposed_classes.join(', ')}` : 'Périmètre personnalisé');
        items.push({
          filterKey: 'MATCH',
          searchText: `${m.sender_pseudo || ''} ${m.receiver_pseudo || ''} match ${clTxt}`.toLowerCase(),
          rowClass: 'is-info',
          typeBadge: '<span class="dash-pending-type-pill is-match">💌 Match en attente</span>',
          titleHtml: `<strong>${escapeHtml(m.sender_pseudo)}</strong> ${getIaBadgeHtml(pSender, true)} ➜ <strong>${escapeHtml(m.receiver_pseudo)}</strong> ${getIaBadgeHtml(pRec, true)}`,
          metaHtml: `${escapeHtml(clTxt)} &bull; En attente de réponse (${escapeHtml(formatShortDateFr(m.created_at))})`,
          actionHtml: `<button type="button" class="btn btn-xs btn-outline" onclick="switchTab('affinity')">🔮 Superviser</button>
            <button type="button" class="btn btn-xs btn-outline" style="border-color:rgba(248,113,113,0.45); color:#f87171;" onclick="openAdminDeletePendingModal('match', ${m.id}, decodeURIComponent('${encodeURIComponent(`${m.sender_pseudo} → ${m.receiver_pseudo}`)}'))">🗑️ Supprimer</button>`
        });
      });

      state.adminPendingItems = items;
      if (!state.adminPendingFilter) state.adminPendingFilter = 'ALL';
      if (typeof state.adminPendingSearch !== 'string') state.adminPendingSearch = '';
      renderAdminDashboardPendingBox();
    } catch (err) {
      console.error('Erreur dashboard admin alerts:', err);
    }
    return;
  }

  // 2. Cas Membre (Abonné / Invité, incluant simulation admin)
  const pid = state.activeProfileId;
  if (!pid) {
    box.style.display = 'none';
    updateNavAffinityPendingBadge(0);
    return;
  }

  try {
    const [mrRes, arRes, noticesRes] = await Promise.all([
      fetch(`${API_BASE}/api/profiles/${pid}/match-requests`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API_BASE}/api/profiles/${pid}/access-requests`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API_BASE}/api/profiles/${pid}/admin-notices`).then(r => r.ok ? r.json() : null).catch(() => null)
    ]);

    if (mrRes) {
      state.matchRequests = mrRes;
      state.myAcceptedMatches = [
        ...(mrRes.received || []).filter(r => r.status === 'accepted'),
        ...(mrRes.sent || []).filter(s => s.status === 'accepted')
      ];
      try {
        renderMatchRequests(mrRes);
      } catch (e) {
        console.warn('renderMatchRequests:', e);
      }
    }

    const receivedPending = (mrRes?.received || []).filter(r => r.status === 'pending');
    const sentResponded = (mrRes?.sent || [])
      .filter(s => s.status === 'accepted' || s.status === 'declined')
      .sort((a, b) => String(b.responded_at || b.created_at || '').localeCompare(String(a.responded_at || a.created_at || '')));
    const sentPending = (mrRes?.sent || []).filter(s => s.status === 'pending');

    const accReqs = arRes?.requests || [];
    const accPending = accReqs.filter(r => r.status === 'pending');
    const accResponded = accReqs
      .filter(r => r.status === 'approved' || r.status === 'rejected')
      .sort((a, b) => String(b.responded_at || b.created_at || '').localeCompare(String(a.responded_at || a.created_at || '')));
    receivedPending.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    sentPending.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

    updateNavAffinityPendingBadge(receivedPending.length);

    const rows = [];
    const formatTargetLabel = (r) => {
      if (r.target_type === 'classe') {
        return (window.AFFINITY_CLASSE_LONG_LABELS && window.AFFINITY_CLASSE_LONG_LABELS[r.target_value])
          || `Catégorie ${r.target_value}`;
      }
      return r.target_value || '';
    };

    // 0. Notifications de suppression effectuées par l'administrateur (avec motif)
    const adminNotices = noticesRes?.notices || [];
    adminNotices.forEach(n => {
      rows.push({
        sortTs: n.created_at || '',
        html: `
        <div class="dash-pending-row is-declined" style="border-left: 3px solid #f87171;">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill is-declined" style="background:rgba(239,68,68,0.18); color:#fca5a5;">🗑️ Demande supprimée</span>
              <span class="dash-pending-row-title"><strong>${escapeHtml(n.title || 'Demande supprimée par l’administrateur')}</strong></span>
            </div>
            <div class="dash-pending-row-meta">
              ${escapeHtml(n.summary || '')}
              ${n.reason ? `<div style="margin-top:3px; color:#fecaca;"><strong>Raison indiquée :</strong> ${escapeHtml(n.reason)}</div>` : ''}
              ${n.created_at ? `<div style="margin-top:2px; opacity:0.8;">Supprimée le ${escapeHtml(formatShortDateFr(n.created_at))}</div>` : ''}
            </div>
          </div>
          <div class="dash-pending-row-actions">
            <button type="button" class="btn btn-xs btn-outline" onclick="dismissAdminNotice(${n.id})">
              ✓ Compris
            </button>
          </div>
        </div>
      `
      });
    });

    // 1. Demandes de match reçues en attente de validation
    receivedPending.forEach(req => {
      const senderProf = (state.profiles || []).find(p => p.id === req.sender_id) || { pseudo: req.sender_pseudo };
      const clsTxt = Array.isArray(req.proposed_classes)
        ? `Périmètres : ${req.proposed_classes.map(c => formatMatchScopeShortLabel(c)).join(', ')}`
        : 'Périmètre complet';
      rows.push({
        sortTs: req.created_at || '',
        html: `
        <div class="dash-pending-row is-urgent">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill is-access">💌 Demande reçue</span>
              <span class="req-status-badge pending">⏳ À valider</span>
              <span class="dash-pending-row-title">De <strong>${escapeHtml(req.sender_pseudo)}</strong> ${getIaBadgeHtml(senderProf, true)}</span>
            </div>
            <div class="dash-pending-row-meta">${escapeHtml(clsTxt)} &bull; Reçue le ${escapeHtml(formatShortDateFr(req.created_at))}</div>
          </div>
          <div class="dash-pending-row-actions">
            <button type="button" class="btn btn-xs btn-primary" onclick="openMatchRequestFromDashboard(${req.id}, 'received')">
              ✅ Répondre / Valider
            </button>
          </div>
        </div>
      `
      });
    });

    // 2. Réponses reçues aux demandes de match envoyées
    sentResponded.forEach(req => {
      const recProf = (state.profiles || []).find(p => p.id === req.receiver_id) || { pseudo: req.receiver_pseudo };
      const isAcc = req.status === 'accepted';
      const scoreVal = req.affinity_result?.score_global;
      const canAi = isAcc && req.partner_allows_ai !== false;
      rows.push({
        sortTs: req.responded_at || req.created_at || '',
        html: `
        <div class="dash-pending-row ${isAcc ? 'is-positive' : 'is-declined'}">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill ${isAcc ? 'is-positive' : 'is-declined'}">${isAcc ? '🎉 Réponse positive' : '📩 Réponse reçue'}</span>
              <span class="req-status-badge ${isAcc ? 'approved' : 'rejected'}">${isAcc ? '✅ Match Accepté' : '❌ Déclinée'}</span>
              <span class="dash-pending-row-title"><strong>${escapeHtml(req.receiver_pseudo)}</strong> ${getIaBadgeHtml(recProf, true)}</span>
            </div>
            <div class="dash-pending-row-meta">
              ${isAcc ? 'A accepté' : 'A décliné'} votre demande${isAcc && scoreVal !== undefined ? ` (Affinité <strong>${scoreVal}%</strong>)` : ''}${req.responded_at ? ` &bull; Réponse le ${escapeHtml(formatShortDateFr(req.responded_at))}` : ''}
            </div>
          </div>
          <div class="dash-pending-row-actions">
            ${isAcc ? `
              <button type="button" class="btn btn-xs btn-primary" onclick="openSentMatchResultFromDashboard(${req.id})">
                🔮 Voir le résultat
              </button>
            ` : `
              <button type="button" class="btn btn-xs btn-outline" onclick="openMatchRequestFromDashboard(${req.id}, 'sent')">
                📤 Voir
              </button>
            `}
            ${canAi ? `
              <button type="button" class="btn btn-xs btn-outline" style="border-color:rgba(236,72,153,0.45); color:#f9a8d4;" onclick="focusSubscriberAiOnMatch(${req.id}, ${req.receiver_id})">
                💞 Questions IA
              </button>
            ` : ''}
          </div>
        </div>
      `
      });
    });

    // 3. Demandes d'accès en attente
    accPending.forEach(r => {
      const targetLbl = formatTargetLabel(r);
      rows.push({
        sortTs: r.created_at || '',
        html: `
        <div class="dash-pending-row is-info">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill is-match">🔑 Demande d'accès</span>
              <span class="dash-pending-row-title"><strong>${escapeHtml(targetLbl)}</strong></span>
            </div>
            <div class="dash-pending-row-meta">En attente de validation admin &bull; ${escapeHtml(formatShortDateFr(r.created_at))}</div>
          </div>
          <div class="dash-pending-row-actions">
            <button type="button" class="btn btn-xs btn-outline" onclick="switchTab('profiles')">👤 Mon Profil</button>
          </div>
        </div>
      `
      });
    });

    // 4. Réponses aux demandes d'accès
    accResponded.forEach(r => {
      const targetLbl = formatTargetLabel(r);
      const isOk = (r.status === 'approved');
      rows.push({
        sortTs: r.responded_at || r.created_at || '',
        html: `
        <div class="dash-pending-row ${isOk ? 'is-positive' : 'is-declined'}">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill ${isOk ? 'is-positive' : 'is-declined'}">${isOk ? '🔓 Accès accordé' : '🔒 Accès refusé'}</span>
              <span class="dash-pending-row-title"><strong>${escapeHtml(targetLbl)}</strong></span>
            </div>
            <div class="dash-pending-row-meta">
              Accès <strong>${isOk ? 'Accordé' : 'Refusé'}</strong>${r.responded_at ? ` le ${escapeHtml(formatShortDateFr(r.responded_at))}` : ''}
            </div>
          </div>
          <div class="dash-pending-row-actions">
            <button type="button" class="btn btn-xs btn-outline" onclick="switchTab('profiles')">👤 Voir mes accès</button>
          </div>
        </div>
      `
      });
    });

    // 5. Demandes de match envoyées toujours en attente de réponse
    sentPending.forEach(req => {
      const recProf = (state.profiles || []).find(p => p.id === req.receiver_id) || { pseudo: req.receiver_pseudo };
      rows.push({
        sortTs: req.created_at || '',
        html: `
        <div class="dash-pending-row is-info">
          <div class="dash-pending-row-main">
            <div class="dash-pending-row-top">
              <span class="dash-pending-type-pill is-match">⏳ Demande envoyée</span>
              <span class="dash-pending-row-title">En attente de <strong>${escapeHtml(req.receiver_pseudo)}</strong> ${getIaBadgeHtml(recProf, true)}</span>
            </div>
            <div class="dash-pending-row-meta">Envoyée le ${escapeHtml(formatShortDateFr(req.created_at))}</div>
          </div>
          <div class="dash-pending-row-actions">
            <button type="button" class="btn btn-xs btn-outline" onclick="openMatchRequestFromDashboard(${req.id}, 'sent')">📤 Suivre</button>
          </div>
        </div>
      `
      });
    });

    // Tri chronologique décroissant : du plus récent au plus ancien
    rows.sort((a, b) => String(b.sortTs || '').localeCompare(String(a.sortTs || '')));

    if (rows.length === 0) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }

    const totalActionRequired = receivedPending.length;
    const headerTitle = totalActionRequired > 0
      ? `🔔 ${totalActionRequired} demande(s) reçue(s) en attente de votre réponse !`
      : '📬 Suivi de vos demandes & réponses reçues';

    box.style.display = 'block';
    box.innerHTML = `
      <div class="dash-pending-header">
        <div class="dash-pending-title-wrap">
          <span class="dash-pending-pulse" style="${totalActionRequired === 0 ? 'background:#38bdf8;' : ''}"></span>
          <div>
            <h3 style="margin:0; font-size:15.5px; color:${totalActionRequired > 0 ? '#fbbf24' : 'var(--text-bright)'};">${headerTitle}</h3>
            <p style="margin:2px 0 0 0; font-size:12px; color:var(--text-dim);">Accédez directement à vos demandes reçues, validations et réponses.</p>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:11.5px; color:var(--text-dim); font-weight:600;">${rows.length} élément(s)</span>
          <button type="button" class="btn btn-xs btn-outline" onclick="refreshDashboardPendingHighlights()">🔄 Actualiser</button>
        </div>
      </div>
      <div class="dash-pending-list is-compact">${rows.map(r => r.html).join('')}</div>
    `;
  } catch (err) {
    console.error('Erreur dashboard membre alerts:', err);
  }
}
function openAdminDeletePendingModal(itemType, itemId, label) {
  const modal = document.getElementById('modalAdminDeletePendingItem');
  if (!modal) return;
  document.getElementById('adminDelPendingType').value = itemType || '';
  document.getElementById('adminDelPendingId').value = String(itemId || '');
  document.getElementById('adminDelPendingLabel').textContent = label || `#${itemId}`;
  document.getElementById('adminDelPendingReason').value = '';
  const fb = document.getElementById('adminDelPendingFeedback');
  if (fb) { fb.style.display = 'none'; fb.textContent = ''; }
  modal.style.display = 'flex';
  setTimeout(() => document.getElementById('adminDelPendingReason')?.focus(), 50);
}

function closeAdminDeletePendingModal() {
  const modal = document.getElementById('modalAdminDeletePendingItem');
  if (modal) modal.style.display = 'none';
}

async function submitAdminDeletePendingItem() {
  const itemType = (document.getElementById('adminDelPendingType')?.value || '').trim();
  const itemId = parseInt(document.getElementById('adminDelPendingId')?.value || '0', 10);
  const reason = (document.getElementById('adminDelPendingReason')?.value || '').trim();
  const fb = document.getElementById('adminDelPendingFeedback');
  if (!itemType || !itemId) return;
  try {
    const res = await authFetch(`${API_BASE}/api/admin/pending-items/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_type: itemType, item_id: itemId, reason })
    });
    const data = await res.json();
    if (!res.ok) {
      if (fb) {
        fb.textContent = data.error || 'Erreur lors de la suppression.';
        fb.style.display = 'block';
        fb.style.background = 'rgba(239,68,68,0.15)';
        fb.style.color = '#fca5a5';
      }
      return;
    }
    closeAdminDeletePendingModal();
    showToast(data.message || 'Demande supprimée.', 'success');
    await refreshDashboardPendingHighlights();
    if (typeof loadAdminSupervisionMatches === 'function' && itemType === 'match') {
      try { loadAdminSupervisionMatches(); } catch (e) {}
    }
  } catch (err) {
    if (fb) {
      fb.textContent = 'Erreur réseau, veuillez réessayer.';
      fb.style.display = 'block';
      fb.style.background = 'rgba(239,68,68,0.15)';
      fb.style.color = '#fca5a5';
    }
  }
}

async function dismissAdminNotice(noticeId) {
  if (!noticeId) return;
  try {
    const res = await authFetch(`${API_BASE}/api/admin-notices/${noticeId}/dismiss`, { method: 'POST' });
    if (res.ok) {
      await refreshDashboardPendingHighlights();
    }
  } catch (err) {
    console.warn('Impossible de masquer la notification :', err);
  }
}

// ==========================================================================
// MENTIONS LÉGALES, RGPD, CGU, EXPORT & SUPPRESSION DE COMPTE
// ==========================================================================
function openLegalModal(tabName = 'mentions') {
  const modal = document.getElementById('modalLegalDocs');
  if (!modal) return;
  modal.style.display = 'flex';
  switchLegalTab(tabName);
}

function closeLegalModal() {
  const modal = document.getElementById('modalLegalDocs');
  if (modal) modal.style.display = 'none';
}

function switchLegalTab(tabName) {
  const panes = {
    mentions: document.getElementById('legalPaneMentions'),
    privacy: document.getElementById('legalPanePrivacy'),
    cgu: document.getElementById('legalPaneCgu'),
  };
  const btns = {
    mentions: document.getElementById('btnLegalTabMentions'),
    privacy: document.getElementById('btnLegalTabPrivacy'),
    cgu: document.getElementById('btnLegalTabCgu'),
  };
  Object.keys(panes).forEach(k => {
    if (panes[k]) panes[k].style.display = (k === tabName) ? 'block' : 'none';
    if (btns[k]) {
      btns[k].classList.toggle('btn-primary', k === tabName);
      btns[k].classList.toggle('btn-outline', k !== tabName);
    }
  });
}

async function exportMyProfileData() {
  const pid = state.activeProfileId || state.currentUser?.id;
  if (!pid) return;
  try {
    const res = await authFetch(`${API_BASE}/api/profiles/${pid}/export`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Impossible d'exporter vos données.");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `affinity_mes_donnees_${pid}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Vos données ont été exportées au format JSON.', 'success');
  } catch (err) {
    showToast(err.message || "Erreur lors de l'export.", 'error');
  }
}

function openDeleteMyAccountModal() {
  const u = state.currentUser;
  if (!u) return;
  if (u.role === 'admin' && (!state.simulatedProfileId || state.simulatedProfileId === u.id)) {
    showToast("Un compte administrateur ne peut pas s'auto-supprimer depuis l'interface.", 'warning');
    return;
  }
  const modal = document.getElementById('modalDeleteMyAccount');
  if (!modal) return;
  document.getElementById('deleteMyAccountPseudoHint').textContent = u.pseudo || '';
  document.getElementById('deleteMyAccountConfirmInput').value = '';
  const fb = document.getElementById('deleteMyAccountFeedback');
  if (fb) { fb.style.display = 'none'; fb.textContent = ''; }
  modal.style.display = 'flex';
}

function closeDeleteMyAccountModal() {
  const modal = document.getElementById('modalDeleteMyAccount');
  if (modal) modal.style.display = 'none';
}

async function submitDeleteMyAccount() {
  const u = state.currentUser;
  if (!u) return;
  const typed = (document.getElementById('deleteMyAccountConfirmInput')?.value || '').trim();
  const fb = document.getElementById('deleteMyAccountFeedback');
  if (typed !== (u.pseudo || '').trim()) {
    if (fb) {
      fb.textContent = "Le pseudo saisi ne correspond pas exactement à votre pseudo.";
      fb.style.display = 'block';
      fb.style.background = 'rgba(239,68,68,0.15)';
      fb.style.color = '#fca5a5';
    }
    return;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/profiles/${u.id}/self-delete`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      if (fb) {
        fb.textContent = data.error || 'Suppression impossible.';
        fb.style.display = 'block';
        fb.style.background = 'rgba(239,68,68,0.15)';
        fb.style.color = '#fca5a5';
      }
      return;
    }
    closeDeleteMyAccountModal();
    stopInactivityWatcher();
    removeAuthToken();
    state.currentUser = null;
    state.activeProfileId = null;
    state.realAdminId = null;
    if (typeof closeClioDock === 'function') closeClioDock(true);
    openAuthModal();
    showToast('Votre compte et toutes vos données ont été définitivement supprimés.', 'info');
  } catch (err) {
    if (fb) {
      fb.textContent = 'Erreur réseau, veuillez réessayer.';
      fb.style.display = 'block';
      fb.style.background = 'rgba(239,68,68,0.15)';
      fb.style.color = '#fca5a5';
    }
  }
}

window.openLegalModal = openLegalModal;
window.closeLegalModal = closeLegalModal;
window.switchLegalTab = switchLegalTab;
window.exportMyProfileData = exportMyProfileData;
window.openDeleteMyAccountModal = openDeleteMyAccountModal;
window.closeDeleteMyAccountModal = closeDeleteMyAccountModal;
window.submitDeleteMyAccount = submitDeleteMyAccount;
window.openAdminDeletePendingModal = openAdminDeletePendingModal;
window.closeAdminDeletePendingModal = closeAdminDeletePendingModal;
window.submitAdminDeletePendingItem = submitAdminDeletePendingItem;
window.dismissAdminNotice = dismissAdminNotice;
window.openMatchRequestFromDashboard = openMatchRequestFromDashboard;
window.openSentMatchResultFromDashboard = openSentMatchResultFromDashboard;
window.refreshDashboardPendingHighlights = refreshDashboardPendingHighlights;
window.setAdminPendingFilter = setAdminPendingFilter;
window.setAdminPendingSearch = setAdminPendingSearch;

// ==========================================================================
// GESTION ADMINISTRATIVE DU PÉRIMÈTRE DE QUESTIONS PAR PROFIL
// ==========================================================================
function openProfileQuestionAccessModal(profileId) {
  const prof = state.profiles.find(p => p.id === profileId);
  if (!prof) return;

  document.getElementById('pqaProfileId').value = prof.id;
  document.getElementById('pqaModalPseudo').textContent = prof.pseudo;

  const badgeEl = document.getElementById('pqaModalProfileBadge');
  if (badgeEl) {
    const role = prof.role || 'guest';
    badgeEl.className = `role-badge ${role}`;
    badgeEl.textContent = role === 'admin' ? '👑 Admin' : (role === 'subscriber' ? '⭐ Abonné' : '👤 Invité');
  }
  syncIaBadgeEl('pqaModalProfileIaBadge', prof);

  const qa = prof.question_access || { allowed_packs: 'ALL', allowed_classes: 'ALL', allowed_types: 'ALL' };

  // 1. Remplissage des Packs
  const packsContainer = document.getElementById('pqaPacksContainer');
  if (packsContainer) {
    if (state.packs.length === 0) {
      packsContainer.innerHTML = '<p class="text-dim-sm">Aucun jeu / pack répertorié.</p>';
    } else {
      const allPacks = qa.allowed_packs === 'ALL';
      const allowedPackIds = Array.isArray(qa.allowed_packs) ? qa.allowed_packs.map(Number) : [];

      packsContainer.innerHTML = state.packs.map(pk => {
        const isChecked = allPacks || allowedPackIds.includes(Number(pk.id));
        const countQ = state.questions.filter(q => q.pack_id === pk.id).length;
        return `
          <label class="pqa-check-item">
            <input type="checkbox" name="pqaPack" value="${pk.id}" ${isChecked ? 'checked' : ''} onchange="updatePqaPreview()">
            <span class="pqa-check-label">
              <strong style="font-size:13px;">${pk.nom}</strong>
              <span class="pqa-desc-mini">${pk.code} &bull; ${countQ} questions</span>
            </span>
          </label>
        `;
      }).join('');
    }
  }

  // 2. Remplissage des Classes
  const allClasses = qa.allowed_classes === 'ALL';
  const allowedClassIds = Array.isArray(qa.allowed_classes) ? qa.allowed_classes.map(Number) : [];
  document.querySelectorAll('input[name="pqaClasse"]').forEach(cb => {
    const val = parseInt(cb.value, 10);
    cb.checked = allClasses || allowedClassIds.includes(val);
  });

  updatePqaPreview();
  document.getElementById('modalProfileQuestionAccess').style.display = 'flex';
}

function pqaSelectAllPacks(selectAll) {
  document.querySelectorAll('input[name="pqaPack"]').forEach(cb => { cb.checked = selectAll; });
  updatePqaPreview();
}

function pqaSelectAllClasses(selectAll) {
  document.querySelectorAll('input[name="pqaClasse"]').forEach(cb => { cb.checked = selectAll; });
  updatePqaPreview();
}

function pqaSelectStandardsOnly() {
  document.querySelectorAll('input[name="pqaClasse"]').forEach(cb => {
    cb.checked = (cb.value === '1');
  });
  updatePqaPreview();
}

function pqaResetDefaultAccess() {
  pqaSelectAllPacks(true);
  pqaSelectAllClasses(true);
  updatePqaPreview();
  showToast('Configuration réinitialisée : Accès Total');
}

function updatePqaPreview() {
  const packCbs = Array.from(document.querySelectorAll('input[name="pqaPack"]'));
  const classeCbs = Array.from(document.querySelectorAll('input[name="pqaClasse"]'));

  const checkedPacks = packCbs.filter(cb => cb.checked).map(cb => parseInt(cb.value, 10));
  const checkedClasses = classeCbs.filter(cb => cb.checked).map(cb => parseInt(cb.value, 10));

  const allPacks = (packCbs.length > 0 && checkedPacks.length === packCbs.length);
  const allClasses = (classeCbs.length > 0 && checkedClasses.length === classeCbs.length);

  // Compter les questions actives éligibles (hors Classe 8 Identité)
  const eligibleCount = state.questions.filter(q => {
    if (Number(q.classe) === 8) return false;
    const packOk = (packCbs.length === 0) ? true : (allPacks ? true : checkedPacks.includes(Number(q.pack_id)));
    const classeOk = allClasses ? true : checkedClasses.includes(Number(q.classe));
    return packOk && classeOk;
  }).length;

  const counterEl = document.getElementById('pqaCounterNumber');
  if (counterEl) counterEl.textContent = eligibleCount;

  const summaryEl = document.getElementById('pqaSummaryText');
  if (summaryEl) {
    if (allPacks && allClasses) {
      summaryEl.innerHTML = '<span style="color:#34D399; font-weight:600;">Accès intégral à toutes les questions de la banque.</span>';
    } else {
      const details = [];
      details.push(`${checkedPacks.length}/${packCbs.length || 1} jeu(x)`);
      details.push(`${checkedClasses.length}/${classeCbs.length} classe(s)`);
      summaryEl.textContent = `Périmètre personnalisé : ${details.join(' • ')}`;
    }
  }
}

async function saveProfileQuestionAccess() {
  const profileId = parseInt(document.getElementById('pqaProfileId').value, 10);
  if (!profileId) return;

  const packCbs = Array.from(document.querySelectorAll('input[name="pqaPack"]'));
  const classeCbs = Array.from(document.querySelectorAll('input[name="pqaClasse"]'));

  const checkedPacks = packCbs.filter(cb => cb.checked).map(cb => parseInt(cb.value, 10));
  const checkedClasses = classeCbs.filter(cb => cb.checked).map(cb => parseInt(cb.value, 10));

  if (checkedPacks.length === 0) {
    alert('Attention : vous devez sélectionner au moins un jeu de questions.');
    return;
  }
  if (checkedClasses.length === 0) {
    alert('Attention : vous devez sélectionner au moins une catégorie de questions.');
    return;
  }

  const allPacks = (packCbs.length > 0 && checkedPacks.length === packCbs.length);
  const allClasses = (classeCbs.length > 0 && checkedClasses.length === classeCbs.length);

  const payload = {
    allowed_packs: allPacks ? 'ALL' : checkedPacks,
    allowed_classes: allClasses ? 'ALL' : checkedClasses,
    allowed_types: 'ALL'
  };

  try {
    const res = await fetch(`${API_BASE}/api/profiles/${profileId}/question-access`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'enregistrement');

    const prof = state.profiles.find(p => p.id === profileId);
    showToast(`✨ Périmètre de questionnaires mis à jour pour ${prof ? prof.pseudo : '#' + profileId} !`);
    closeModals();
    await loadProfiles();

    if (state.activeProfileId === profileId) {
      renderQuestionsDeck();
      updateProgressBar();
  updateIdentityCompletionBadge();
    }
    renderAdminUsersTable();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

function renderDashboardProfiles() {
  // Remplacé par la liste des dernières activités sur le tableau de bord administrateur
}

function syncDashboardBottomView() {
  const memberCard = document.getElementById('dashboardMemberActivitiesCard');
  const titleEl = document.getElementById('dashActivitiesTitle');
  const subEl = document.getElementById('dashActivitiesSubtitle');
  const btnFullHist = document.getElementById('btnDashAdminFullHistory');
  const listEl = document.getElementById('dashboardMemberActivitiesList');
  if (!memberCard) return;

  const isAdm = isCurrentAdmin();
  memberCard.style.display = 'block';
  if (titleEl) {
    titleEl.textContent = isAdm ? 'Dernières activités' : 'Mes dernières activités';
  }
  if (subEl) {
    subEl.textContent = isAdm
      ? 'Historique chronologique des dernières connexions, réponses et actions sur la plateforme.'
      : 'Historique chronologique de vos connexions, réponses et mises à jour.';
  }
  if (btnFullHist) {
    btnFullHist.style.display = isAdm ? 'inline-flex' : 'none';
  }
  if (listEl) {
    listEl.classList.toggle('is-admin-five', isAdm);
  }
}
window.syncDashboardBottomView = syncDashboardBottomView;

async function loadDashboardMemberActivities() {
  syncDashboardBottomView();

  const listEl = document.getElementById('dashboardMemberActivitiesList');
  const countEl = document.getElementById('dashMemberActivitiesCount');
  if (!listEl) return;

  const isAdm = isCurrentAdmin();
  const typeMeta = {
    USER_LOGIN: { cls: 'user-login', label: '🔐 Connexion', rowCls: 'is-connexion' },
    QUESTION_ANSWER: { cls: 'question-answer', label: '🎯 Questionnaire', rowCls: 'is-reponse' },
    IDENTITY_SELF: { cls: 'identity-self', label: '🧬 + sur moi', rowCls: 'is-reponse' },
    IDENTITY_PARTNER: { cls: 'identity-partner', label: '💞 + sur l\'autre', rowCls: 'is-reponse' },
    IDENTITY_CARD_UPDATE: { cls: 'card-update', label: '🪪 Fiche profil', rowCls: 'is-modification' },
    ACCESS_REQUEST: { cls: 'question-answer', label: '🔑 Demande d\'accès', rowCls: 'is-info' },
    MATCH_REQUEST: { cls: 'identity-partner', label: '💌 Demande de match', rowCls: 'is-info' },
    PASSWORD_CHANGE: { cls: 'password', label: '🔒 Mot de passe', rowCls: 'is-modification' },
    QUESTION_BANK_CREATE: { cls: 'question-answer', label: '➕ Création question', rowCls: 'is-reponse' },
    QUESTION_BANK_UPDATE: { cls: 'card-update', label: '✏️ Modif. question', rowCls: 'is-modification' },
    QUESTION_BANK_DELETE: { cls: 'password', label: '🗑️ Suppr. question', rowCls: 'is-modification' },
    QUESTION_BANK_ATTACH: { cls: 'card-update', label: '🔗 Rattachement', rowCls: 'is-modification' },
    QUESTION_BANK_VALIDATE: { cls: 'question-answer', label: '✅ Validation arbitrage', rowCls: 'is-reponse' },
    QUESTION_BANK_RESTORE: { cls: 'question-answer', label: '↩️ Restauration', rowCls: 'is-reponse' }
  };

  if (isAdm) {
    try {
      const res = await authFetch(`${API_BASE}/api/admin/user-actions-history?limit=40&offset=0`);
      if (!res.ok) throw new Error('Erreur chargement activités plateforme');
      const data = await res.json();
      const acts = Array.isArray(data.items) ? data.items : [];
      const total = data.filtered_count ?? data.total_count ?? acts.length;

      if (countEl) {
        countEl.textContent = `${total} activité${total > 1 ? 's' : ''}`;
      }

      if (acts.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state-mini" style="padding: 18px 10px;">
            <div class="empty-icon">📜</div>
            <p>Aucune activité enregistrée pour le moment.</p>
          </div>
        `;
        return;
      }

      listEl.innerHTML = acts.map(act => {
        const tm = typeMeta[act.action_type] || { cls: 'question-answer', label: act.action_type || 'Activité', rowCls: '' };
        const isConn = (act.action_category === 'connexion' || act.action_type === 'USER_LOGIN' || act.nature === 'Connexion');
        const isModif = !isConn && (act.nature === 'Modification' || act.action_category === 'modification');
        const rowCls = tm.rowCls || (isConn ? 'is-connexion' : (isModif ? 'is-modification' : 'is-reponse'));
        const naturePill = isConn
          ? '<span class="uah-badge connexion">Connexion</span>'
          : (isModif
              ? '<span class="uah-badge modification">🔄 Modification</span>'
              : '<span class="uah-badge first-entry">✨ 1ère saisie</span>');
        const actorPseudo = act.pseudo || `Profil #${act.profile_id || '?'}`;
        const iaBadge = getIaBadgeHtml(act, true);
        const targetTxt = act.target_label ? escapeHtml(act.target_label) : escapeHtml(tm.label);
        const summaryTxt = act.summary ? escapeHtml(act.summary) : '';
        const dateTxt = formatShortDateFr(act.created_at) || '';

        return `
          <div class="dash-activity-row is-compact-row ${rowCls}">
            <div class="dash-activity-main">
              <div class="dash-activity-top">
                <span class="uah-type-tag ${tm.cls}">${escapeHtml(tm.label)}</span>
                ${!isConn ? naturePill : ''}
                <span class="dash-activity-actor"><strong>${escapeHtml(actorPseudo)}</strong> ${iaBadge}</span>
                <span class="dash-activity-title">${targetTxt}</span>
              </div>
              ${summaryTxt ? `<div class="dash-activity-summary">${summaryTxt}</div>` : ''}
            </div>
            <div class="dash-activity-date">${escapeHtml(dateTxt)}</div>
          </div>
        `;
      }).join('');
    } catch (err) {
      console.error('Erreur chargement dernières activités admin:', err);
      listEl.innerHTML = '<div class="empty-state-mini"><p>Impossible de charger les dernières activités.</p></div>';
    }
    return;
  }

  const pid = state.activeProfileId;
  if (!pid) {
    if (countEl) countEl.textContent = '0 activité';
    listEl.innerHTML = '<div class="empty-state-mini"><p>Connectez-vous pour consulter vos activités récentes.</p></div>';
    return;
  }

  try {
    const res = await authFetch(`${API_BASE}/api/profiles/${pid}/activities?limit=30`);
    if (!res.ok) throw new Error('Erreur chargement activités');
    const data = await res.json();
    const acts = Array.isArray(data.activities) ? data.activities : [];
    const total = data.total ?? acts.length;

    if (countEl) {
      countEl.textContent = `${total} activité${total > 1 ? 's' : ''}`;
    }

    if (acts.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state-mini" style="padding: 18px 10px;">
          <div class="empty-icon">📜</div>
          <p>Aucune activité enregistrée pour le moment.</p>
          <button type="button" class="btn btn-sm btn-primary" onclick="switchTab('questionnaire')">Commencer à répondre</button>
        </div>
      `;
      return;
    }

    listEl.innerHTML = acts.map(act => {
      const tm = typeMeta[act.action_type] || { cls: 'question-answer', label: act.action_type || 'Activité', rowCls: '' };
      const isConn = (act.action_category === 'connexion' || act.action_type === 'USER_LOGIN' || act.nature === 'Connexion');
      const isModif = !isConn && (act.nature === 'Modification' || act.action_category === 'modification');
      const rowCls = tm.rowCls || (isConn ? 'is-connexion' : (isModif ? 'is-modification' : 'is-reponse'));
      const naturePill = isConn
        ? '<span class="uah-badge connexion">Connexion</span>'
        : (isModif
            ? '<span class="uah-badge modification">🔄 Modification</span>'
            : '<span class="uah-badge first-entry">✨ 1ère saisie</span>');
      const titleTxt = act.target_label ? escapeHtml(act.target_label) : escapeHtml(tm.label);
      const summaryTxt = act.summary ? escapeHtml(act.summary) : '';
      const dateTxt = formatShortDateFr(act.created_at) || '';

      return `
        <div class="dash-activity-row ${rowCls}">
          <div class="dash-activity-main">
            <div class="dash-activity-top">
              <span class="uah-type-tag ${tm.cls}">${escapeHtml(tm.label)}</span>
              ${!isConn ? naturePill : ''}
              <span class="dash-activity-title">${titleTxt}</span>
            </div>
            ${summaryTxt ? `<div class="dash-activity-summary">${summaryTxt}</div>` : ''}
          </div>
          <div class="dash-activity-date">${escapeHtml(dateTxt)}</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement dernières activités:', err);
    listEl.innerHTML = '<div class="empty-state-mini"><p>Impossible de charger vos dernières activités.</p></div>';
  }
}
window.loadDashboardMemberActivities = loadDashboardMemberActivities;

function selectAndGoToQuestionnaire(id) {
  const prof = state.profiles ? state.profiles.find(p => p.id === id) : null;
  if (prof && prof.role !== 'admin' && (isRealAdmin() || isCurrentAdmin())) {
    setSimulatedRole(prof.role || 'subscriber', id);
    switchTab('questionnaire');
  } else {
    setActiveProfile(id);
    switchTab('questionnaire');
  }
}

async function deleteProfileConfirm(id, pseudo) {
  if (!isCurrentAdmin() && id !== state.activeProfileId) {
    alert('Seul un administrateur peut supprimer les profils d\'autres membres.');
    return;
  }
  if (await showAffinityConfirm(`Confirmez-vous la suppression du profil "${pseudo}" et de toutes ses réponses ?`)) {
    try {
      const res = await fetch(`${API_BASE}/api/profiles/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Profil "${pseudo}" supprimé.`);
        await loadProfiles();
        if (state.activeProfileId === id) {
          state.activeProfileId = state.profiles[0]?.id || null;
          updateActiveProfileWidget();
        }
      }
    } catch (err) {
      alert('Erreur suppression : ' + err.message);
    }
  }
}

// Modal Profil
async function openIdentityCardModal(profileId) {
  const prof = state.profiles.find(p => p.id === profileId);
  document.getElementById('idProfileId').value = profileId;
  document.getElementById('modalIdTitle').textContent = `Profil de ${prof?.pseudo || 'ce membre'}`;

  // Remplir pseudo, email et ID calculé
  const elPseudo = document.getElementById('idPseudo');
  if (elPseudo) elPseudo.value = prof?.pseudo || '';
  const elEmail = document.getElementById('idEmail');
  if (elEmail) elEmail.value = prof?.email || '';
  const elAff = document.getElementById('idAffDisplay');
  if (elAff) elAff.value = formatAffId(profileId);

  // Charger les données existantes
  try {
    const res = await fetch(`${API_BASE}/api/profiles/${profileId}/identity`);
    const card = await res.json();
    document.getElementById('idSexe').value = card.sexe ?? 0;
    const idOrientEl = document.getElementById('idOrientationSexuelle');
    if (idOrientEl) idOrientEl.value = card.orientation_sexuelle || '';
    const modBirth = document.getElementById('idDateNaiss');
    if (modBirth) {
      modBirth.value = card.date_naissance || '';
      updateDateInputAgeFeedback(modBirth, document.getElementById('modalAgeBadge'), document.getElementById('modalAgeFeedback'));
    }
    const mPaysNaiss = document.getElementById('idPaysNaissance');
    const mHabPays = document.getElementById('idHabitePays');
    const mHabReg = document.getElementById('idHabiteRegion');
    const mHabCom = document.getElementById('idHabiteCommune');

    if (mPaysNaiss) {
      let pNaiss = card.pays_naissance || '';
      if (pNaiss && !['France', 'UE', 'Hors UE'].includes(pNaiss)) pNaiss = 'France';
      mPaysNaiss.value = pNaiss;
    }
    const curHPays = card.habite_pays || (card.habite_commune || card.ville ? 'France' : 'France');
    if (mHabPays) mHabPays.value = (curHPays === 'France' || curHPays === 'UE' || curHPays === 'Hors UE') ? curHPays : 'France';
    if (mHabReg) mHabReg.value = card.habite_region_dept || '';
    if (mHabCom) mHabCom.value = card.habite_commune || card.ville || '';
    const mCity = document.getElementById('idVille');
    if (mCity) mCity.value = card.habite_commune || card.ville || '';
    updateIdentityCompletionBadge();
    document.getElementById('idStatut').value = card.statut || '';
    
    document.getElementById('idBio').value = card.bio || '';
    const elAime = document.getElementById('idAimeChezMoi');
    if (elAime) elAime.value = card.aime_chez_moi || '';
    const elAimePas = document.getElementById('idAimePasChezMoi');
    if (elAimePas) elAimePas.value = card.aime_pas_chez_moi || '';
  } catch (err) {
    console.error(err);
  }

  const fId = document.getElementById('formIdentityCard');
  if (fId) fId.scrollTop = 0;
  document.getElementById('modalIdentityCard').style.display = 'flex';
}

function openCreateProfileModal() {
  document.getElementById('inputPseudo').value = '';
  document.getElementById('modalCreateProfile').style.display = 'flex';
}

function closeModals() {
  document.querySelectorAll('.modal-backdrop').forEach(m => m.style.display = 'none');
}

// Questions & Packs
async function loadPacks() {
  try {
    const res = await fetch(`${API_BASE}/api/packs`);
    const data = await res.json();
    state.packs = data.packs || [];
    const filter = document.getElementById('qFilterPack');
    if (filter) {
      filter.innerHTML = `<option value="ALL">Tous les jeux / domaines</option>` +
        state.packs.map(pk => `<option value="${pk.id}">${pk.nom}</option>`).join('');
    }
  } catch (err) {
    console.error(err);
  }
}

async function loadQuestions() {
  try {
    const res = await fetch(`${API_BASE}/api/questions`);
    const data = await res.json();
    state.questions = (data.questions || []).map(q => {
      if (q.thematique) q.thematique = normalizeThematique(q.thematique);
      return q;
    });
    populateBankFilters();
    renderQuestionsTable();
    updateQuestionnaireFilters();
    updateProgressBar();
    renderQuestionsDeck();
    const activeBadge = document.getElementById('badgeActiveQuestionsCount');
    if (activeBadge) activeBadge.textContent = state.questions.length;
    updateStatsDisplay();
    updateIdentityCompletionBadge();
  } catch (err) {
    console.error(err);
  }
}

async function loadActiveProfileAnswers() {
  if (!state.activeProfileId) return;
  try {
    const res = await fetch(`${API_BASE}/api/profiles/${state.activeProfileId}/answers`);
    const data = await res.json();
    state.answersMap = {};
    state.answersPrivacyMap = {};
    state.answersNotesMap = data.notes || {};
    (data.answers || []).forEach(ans => {
      state.answersMap[`${ans.question_id}_${ans.axis}`] = ans.value;
      if (ans.is_private) {
        state.answersPrivacyMap[ans.question_id] = true;
      } else if (!(ans.question_id in state.answersPrivacyMap)) {
        // Mémoriser le choix explicite "non privé" pour les questions déjà répondues
        state.answersPrivacyMap[ans.question_id] = false;
      }
    });
    (data.private_question_ids || []).forEach(qid => {
      state.answersPrivacyMap[qid] = true;
    });
    renderQuestionsDeck();
    updateProgressBar();
    updateIdentityCompletionBadge();
    if (state.questionnaireStatsOpen) {
      renderQuestionnaireStatistics();
    }
  } catch (err) {
    console.error(err);
  }
}

const RELATION_RULE_BADGES = {
  give_to_male: { label: 'Pratiquer → Homme', title: 'Visible par : Femme hétéro, Femme bi, Homme homo, Homme bi' },
  receive_male: { label: 'Recevoir (Homme)', title: 'Visible par : Homme hétéro, Homme homo, Homme bi' },
  give_to_female: { label: 'Pratiquer → Femme', title: 'Visible par : Homme hétéro, Homme bi, Femme homo, Femme bi' },
  receive_female: { label: 'Recevoir (Femme)', title: 'Visible par : Femme hétéro, Femme homo, Femme bi' },
  involves_male: { label: 'Implique un homme', title: 'Visible par tous sauf Femme homosexuelle (ex. Fellation)' },
  involves_female: { label: 'Implique une femme', title: 'Visible par tous sauf Homme homosexuel (ex. Cunnilingus)' }
};

function getQuestionRelationRule(q) {
  if (!q) return '';
  const cfg = parseQuestionConfig(q.config_reponses);
  return (cfg && typeof cfg.relation_rule === 'string') ? cfg.relation_rule.trim() : '';
}

function isQuestionEligibleForProfile(q, prof) {
  const rule = getQuestionRelationRule(q);
  const profSexe = Number(prof?.sexe ?? 0);
  const orientRaw = (prof?.orientation_sexuelle || '').trim().toLowerCase();
  const isHomo = orientRaw.startsWith('homo');
  const isBi = orientRaw.startsWith('bi');
  const isHetero = orientRaw.startsWith('hétéro') || orientRaw.startsWith('hetero') || (!isHomo && !isBi);

  if (rule) {
    if (profSexe !== 1 && profSexe !== 2) return true;
    if (rule === 'receive_male') return profSexe === 1;
    if (rule === 'receive_female') return profSexe === 2;
    if (rule === 'give_to_male') {
      return (profSexe === 2 && (isHetero || isBi)) || (profSexe === 1 && (isHomo || isBi));
    }
    if (rule === 'give_to_female') {
      return (profSexe === 1 && (isHetero || isBi)) || (profSexe === 2 && (isHomo || isBi));
    }
    if (rule === 'involves_male') {
      return !(profSexe === 2 && isHomo);
    }
    if (rule === 'involves_female') {
      return !(profSexe === 1 && isHomo);
    }
  }

  // Fallback classique selon N_CIBLE
  if (profSexe === 1 && Number(q.cible) === 2) return false;
  if (profSexe === 2 && Number(q.cible) === 1) return false;
  return true;
}

function getActiveProfileEligibleQuestions() {
  if (!state.activeProfileId) return state.questions;
  const prof = state.profiles.find(p => p.id === state.activeProfileId);
  if (!prof) return state.questions;

  // L'administrateur dispose d'un accès complet aux questionnaires (comme un rôle abonné, hors classe 8 Identité)
  if (prof.role === 'admin') {
    return state.questions.filter(q => {
      if (q.classe === 8 || q.classe === '8' || q.type === 'P' || q.type === 'T') return false;
      return isQuestionEligibleForProfile(q, prof);
    });
  }

  if (!prof.question_access) return state.questions;

  const qa = prof.question_access;
  const allPacks = qa.allowed_packs === 'ALL';
  const allowedPackIds = Array.isArray(qa.allowed_packs) ? qa.allowed_packs : [];

  const allClasses = qa.allowed_classes === 'ALL';
  const allowedClassIds = Array.isArray(qa.allowed_classes) ? qa.allowed_classes : [];

  const allTypes = qa.allowed_types === 'ALL';
  const allowedTypeVals = Array.isArray(qa.allowed_types) ? qa.allowed_types : [];

  return state.questions.filter(q => {
    // Règle stricte : les questions de classe 8 (Identité) se renseignent uniquement dans '+ sur vous' et '+ sur l'autre'
    if (q.classe === 8 || q.classe === '8' || q.type === 'P' || q.type === 'T') return false;

    // Prise en compte de la règle relationnelle (si définie) ou de N_CIBLE selon sexe et orientation sexuelle
    if (!isQuestionEligibleForProfile(q, prof)) return false;

    const pkOk = allPacks || allowedPackIds.map(Number).includes(Number(q.pack_id));
    const clOk = allClasses || allowedClassIds.map(Number).includes(Number(q.classe));
    const tyOk = allTypes || allowedTypeVals.includes(q.type);
    return pkOk && clOk && tyOk;
  });
}

function updateProgressBar() {
  const eligible = getActiveProfileEligibleQuestions();
  const total = eligible.length;
  const answered = eligible.filter(q => isQuestionAnswered(q)).length;
  const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
  document.getElementById('qProgressPct').textContent = `${pct}% (${answered}/${total})`;
  document.getElementById('qProgressFill').style.width = `${pct}%`;
  const badgeQList = document.getElementById('badgeQListCount');
  if (badgeQList) badgeQList.textContent = total;
  const badgeQRate = document.getElementById('badgeQStatsRate');
  if (badgeQRate) badgeQRate.textContent = `${pct}% (${answered}/${total})`;
}

function getQuestionAnswerProgress(q) {
  if (!q) return { answered: 0, total: 0, complete: false, partial: false };
  if (q.type === 'M' || q.type === 'MULTI') {
    const enabledAxes = resolveQuestionEnabledAxes(q);
    const total = enabledAxes.length;
    const answered = enabledAxes.filter(ax => !!state.answersMap[`${q.id}_${ax}`]).length;
    return {
      answered,
      total,
      complete: total > 0 && answered >= total,
      partial: answered > 0 && answered < total
    };
  } else {
    const answered = state.answersMap[`${q.id}_G`] ? 1 : 0;
    return { answered, total: 1, complete: answered === 1, partial: false };
  }
}

function isQuestionAnswered(q) {
  return getQuestionAnswerProgress(q).complete;
}

function getQuestionnaireFilterSpecs() {
  return [
    {
      key: 'pack',
      elId: 'qFilterPack',
      allLabel: cnt => `Tous les jeux (${cnt})`,
      getValue: q => String(q.pack_id || 1),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${(items[0] && items[0].pack_nom) || (state.packs.find(p => String(p.id) === String(k))?.nom) || `Jeu ${k}`} (${items.length})`
    },
    {
      key: 'classe',
      elId: 'qFilterClasse',
      allLabel: cnt => `Toutes les catégories (${cnt})`,
      getValue: q => String(q.classe),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${window.AFFINITY_CLASSE_LABELS[k] || `Catégorie ${k}`} (${items.length})`
    },
    {
      key: 'type',
      elId: 'qFilterType',
      allLabel: cnt => `Tous les types (${cnt})`,
      getValue: q => normalizeQuestionTypeCode(q.type),
      sortKeys: keys => {
        const order = { M: 0, G: 1, P: 2, T: 3 };
        return keys.sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
      },
      getLabel: (k, items) => `${window.AFFINITY_TYPE_LABELS[k] || k} (${items.length})`
    },
    {
      key: 'thematique',
      elId: 'qFilterThematique',
      allLabel: cnt => `Toutes les thématiques (${cnt})`,
      getValue: q => normalizeThematique(q.thematique),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: (k, items) => `${k} (${items.length})`
    },
    {
      key: 'sujet',
      elId: 'qFilterSujet',
      allLabel: cnt => `Tous les sujets (${cnt})`,
      getValue: q => String(q.sujet || '').trim(),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: (k, items) => `${k} (${items.length})`
    },
    {
      key: 'cible',
      elId: 'qFilterCible',
      allLabel: cnt => `Toutes les cibles (${cnt})`,
      getValue: q => String(q.cible ?? 0),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${window.AFFINITY_CIBLE_LABELS[k] || `Cible ${k}`} (${items.length})`
    },
    {
      key: 'status',
      elId: 'qFilterStatus',
      dynamic: false,
      match: (q, v) => v === 'UNANSWERED' ? !isQuestionAnswered(q) : (v === 'ANSWERED' ? isQuestionAnswered(q) : true),
      updateStaticOptions: (el, subPool) => {
        let ans = 0; let unans = 0;
        subPool.forEach(q => { if (isQuestionAnswered(q)) ans++; else unans++; });
        const oAll = el.querySelector('option[value="ALL"]');
        const oUn = el.querySelector('option[value="UNANSWERED"]');
        const oAn = el.querySelector('option[value="ANSWERED"]');
        if (oAll) oAll.textContent = `Toutes les questions (${subPool.length})`;
        if (oUn) oUn.textContent = `Non répondues uniquement (${unans})`;
        if (oAn) oAn.textContent = `Répondues uniquement (${ans})`;
      }
    },
    {
      key: 'hierarchie',
      elId: 'qFilterHierarchie',
      dynamic: false,
      match: (q, v) => {
        const isSub = Boolean(q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);
        return v === 'MAIN' ? !isSub : (v === 'SUB' ? isSub : true);
      }
    }
  ];
}

function updateQuestionnaireFilters(changedKey = null) {
  const filterPack = document.getElementById('qFilterPack');
  const filterClasse = document.getElementById('qFilterClasse');
  if (!filterPack || !filterClasse) return;
  const eligible = getActiveProfileEligibleQuestions();
  refreshCascadingFilters(eligible, getQuestionnaireFilterSpecs(), changedKey);
}

function updateQuestionnaireSujetsDropdown() {
  updateQuestionnaireFilters('thematique');
}

function onQuestionnaireFilterChanged(changedKey = null) {
  updateQuestionnaireFilters(changedKey);
  renderQuestionsDeck();
}
window.onQuestionnaireFilterChanged = onQuestionnaireFilterChanged;

function onQThematiqueChange() {
  onQuestionnaireFilterChanged('thematique');
}
window.onQThematiqueChange = onQThematiqueChange;

function updateFilterSelectionCountBadge(badgeId, filteredCount, totalCount, isFiltered) {
  const badge = document.getElementById(badgeId);
  if (!badge) return;
  const f = Number(filteredCount || 0);
  const t = Number(totalCount || 0);
  badge.classList.toggle('is-filtered', Boolean(isFiltered));
  if (isFiltered) {
    badge.textContent = `🎯 ${f} / ${t} question${f > 1 ? 's' : ''} concernée${f > 1 ? 's' : ''}`;
    badge.title = `${f} question(s) concernée(s) par les filtres sélectionnés sur ${t} disponible(s)`;
  } else {
    badge.textContent = `🎯 ${t} question${t > 1 ? 's' : ''}`;
    badge.title = `${t} question(s) affichée(s) au total`;
  }
}

function getQuestionSearchMeta(scope) {
  if (scope === 'bank') {
    return {
      wrapId: 'bankSearchBarWrap',
      inputId: 'bankFilterSearchInput',
      btnId: 'btnToggleBankSearch',
      render: () => renderBankDeck()
    };
  }
  return {
    wrapId: 'qSearchBarWrap',
    inputId: 'qFilterSearchInput',
    btnId: 'btnToggleQSearch',
    render: () => renderQuestionsDeck()
  };
}

function updateQuestionSearchBtnState(scope) {
  const meta = getQuestionSearchMeta(scope);
  const wrap = document.getElementById(meta.wrapId);
  const inp = document.getElementById(meta.inputId);
  const btn = document.getElementById(meta.btnId);
  if (!btn) return;
  const isOpen = wrap && wrap.style.display !== 'none';
  const hasVal = inp && inp.value.trim().length > 0;
  btn.classList.toggle('is-active', Boolean(isOpen || hasVal));
}

function toggleQuestionSearchBar(scope) {
  const meta = getQuestionSearchMeta(scope);
  const wrap = document.getElementById(meta.wrapId);
  const inp = document.getElementById(meta.inputId);
  if (!wrap) return;
  const isHidden = (wrap.style.display === 'none' || !wrap.style.display);
  if (isHidden) {
    wrap.style.display = 'flex';
    updateQuestionSearchBtnState(scope);
    if (inp) setTimeout(() => inp.focus(), 30);
  } else {
    if (inp && inp.value.trim()) {
      inp.value = '';
      meta.render();
    }
    wrap.style.display = 'none';
    updateQuestionSearchBtnState(scope);
  }
}

function onQuestionSearchInput(scope) {
  const meta = getQuestionSearchMeta(scope);
  updateQuestionSearchBtnState(scope);
  meta.render();
}

function clearQuestionSearchBar(scope, closeAfter = false) {
  const meta = getQuestionSearchMeta(scope);
  const wrap = document.getElementById(meta.wrapId);
  const inp = document.getElementById(meta.inputId);
  const hadText = Boolean(inp && inp.value.trim());
  if (inp) inp.value = '';
  if (closeAfter && wrap) wrap.style.display = 'none';
  else if (inp) inp.focus();
  updateQuestionSearchBtnState(scope);
  if (hadText) meta.render();
}

function matchesQuestionTextQuery(q, rawQuery) {
  const normQuery = normalizeQuestionSearchStr(rawQuery);
  if (!normQuery) return true;
  const cleanId = normQuery.replace(/^#/, '');
  if (/^#\d+$/.test(normQuery) && String(q.id) === cleanId) return true;
  return normalizeQuestionSearchStr(q.texte || '').includes(normQuery);
}

window.toggleQuestionSearchBar = toggleQuestionSearchBar;
window.onQuestionSearchInput = onQuestionSearchInput;
window.clearQuestionSearchBar = clearQuestionSearchBar;

function resetQuestionnaireFilters() {
  ['qFilterPack', 'qFilterClasse', 'qFilterType', 'qFilterThematique', 'qFilterSujet', 'qFilterCible', 'qFilterStatus', 'qFilterHierarchie'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = 'ALL';
  });
  const qSearchInp = document.getElementById('qFilterSearchInput');
  if (qSearchInp) qSearchInp.value = '';
  const qSearchWrap = document.getElementById('qSearchBarWrap');
  if (qSearchWrap) qSearchWrap.style.display = 'none';
  updateQuestionSearchBtnState('q');
  updateQuestionnaireFilters(null);
  renderQuestionsDeck();
}
window.resetQuestionnaireFilters = resetQuestionnaireFilters;

// Rendu du deck de questions (Saisie rapide V-A-D-P & Goûts)
function renderQuestionsDeck() {
  const deck = document.getElementById('questionsDeck');
  if (!deck) return;

  if (!state.activeProfileId) {
    document.getElementById('qNoProfileWarning').style.display = 'block';
    deck.innerHTML = '';
    return;
  }
  document.getElementById('qNoProfileWarning').style.display = 'none';

  const curProf = getActiveProfile();
  let adminBannerHtml = '';
  if (curProf && curProf.role === 'admin') {
    adminBannerHtml = `
      <div style="background: rgba(56,189,248,0.1); border: 1px solid rgba(56,189,248,0.3); border-radius: var(--radius-md); padding: 12px 16px; margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 22px;">👑</span>
          <div>
            <div style="font-size: 13.5px; color: var(--accent-cyan); font-weight: 700;">
              Accès Administrateur — Droits complets Abonné actifs
            </div>
            <div style="font-size: 12px; color: var(--text-dim); margin-top: 2px;">
              Vous accédez à tous les jeux et classes de questions et vos réponses sont enregistrées sur votre profil (ou pour le membre sélectionné ci-dessus).
            </div>
          </div>
        </div>
      </div>`;
  }

  // Ne PAS appeler updateQuestionnaireFilters() ici pour ne pas écraser les sélecteurs pendant le filtrage utilisateur
  const eligible = getActiveProfileEligibleQuestions();
  if (eligible.length === 0) {
    updateFilterSelectionCountBadge('qQuestionsCountBadge', 0, 0, false);
    deck.innerHTML = adminBannerHtml + `
      <div class="empty-state">
        <p>🔒 <strong>Périmètre restreint :</strong> Aucune question n'est autorisée pour ce profil selon la configuration définie par l'administrateur.</p>
      </div>`;
    return;
  }

  const packFilter = document.getElementById('qFilterPack')?.value || 'ALL';
  const classeFilter = document.getElementById('qFilterClasse')?.value || 'ALL';
  const typeFilter = document.getElementById('qFilterType')?.value || 'ALL';
  const themaFilter = document.getElementById('qFilterThematique')?.value || 'ALL';
  const sujetFilter = document.getElementById('qFilterSujet')?.value || 'ALL';
  const cibleFilter = document.getElementById('qFilterCible')?.value || 'ALL';
  const statusFilter = document.getElementById('qFilterStatus')?.value || 'ALL';
  const hierarchieFilter = document.getElementById('qFilterHierarchie')?.value || 'ALL';
  const qSearchQuery = document.getElementById('qFilterSearchInput')?.value || '';

  const matchesNonStatusFilters = (q) => {
    if (qSearchQuery.trim() && !matchesQuestionTextQuery(q, qSearchQuery)) return false;
    if (packFilter !== 'ALL' && String(q.pack_id) !== String(packFilter)) return false;
    if (classeFilter !== 'ALL' && String(q.classe) !== String(classeFilter)) return false;
    if (typeFilter !== 'ALL' && normalizeQuestionTypeCode(q.type) !== typeFilter) return false;
    if (themaFilter !== 'ALL' && normalizeThematique(q.thematique) !== themaFilter) return false;
    if (sujetFilter !== 'ALL' && String(q.sujet) !== String(sujetFilter)) return false;
    if (cibleFilter !== 'ALL' && String(q.cible) !== String(cibleFilter)) return false;
    if (hierarchieFilter === 'MAIN') {
      // Question principale : pas de parent ou question de classe 8
      if (q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8) return false;
    } else if (hierarchieFilter === 'SUB') {
      // Sous-question : a un parent distinct et n'est pas de classe 8
      if (!q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || q.classe === 8) return false;
    }
    return true;
  };

  // En filtre "Non répondues uniquement", si les questions attachées ne sont pas masquées,
  // conserver la question principale à sa place tant qu'il reste au moins une question attachée non répondue.
  const parentsWithPendingSubIds = new Set();
  if (statusFilter === 'UNANSWERED' && hierarchieFilter === 'ALL') {
    eligible.forEach(sq => {
      const isAttachedSub = Boolean(sq.n_quest_lie && sq.n_quest_lie !== 0 && sq.n_quest_lie !== sq.id && sq.classe !== 8);
      if (!isAttachedSub) return;
      if (!matchesNonStatusFilters(sq)) return;
      if (!isQuestionAnswered(sq)) {
        parentsWithPendingSubIds.add(sq.n_quest_lie);
      }
    });
  }

  const filtered = eligible.filter(q => {
    if (!matchesNonStatusFilters(q)) return false;
    if (statusFilter === 'UNANSWERED') {
      if (isQuestionAnswered(q) && !parentsWithPendingSubIds.has(q.id)) return false;
    } else if (statusFilter === 'ANSWERED') {
      if (!isQuestionAnswered(q)) return false;
    }
    return true;
  });

  const hasQSelectionFilter = (
    packFilter !== 'ALL' || classeFilter !== 'ALL' || typeFilter !== 'ALL' ||
    themaFilter !== 'ALL' || sujetFilter !== 'ALL' || cibleFilter !== 'ALL' ||
    statusFilter !== 'ALL' || hierarchieFilter !== 'ALL' || Boolean(qSearchQuery.trim())
  );
  updateFilterSelectionCountBadge('qQuestionsCountBadge', filtered.length, eligible.length, hasQSelectionFilter);

  if (filtered.length === 0) {
    if (statusFilter === 'UNANSWERED') {
      deck.innerHTML = adminBannerHtml + `
        <div class="empty-state" style="padding: 36px 20px; text-align: center;">
          <span style="font-size: 38px; display: block; margin-bottom: 10px;">🎉</span>
          <h4 style="color: #34D399; margin-bottom: 6px;">Toutes les questions sont répondues !</h4>
          <p style="color: var(--text-dim); font-size: 13px;">Vous avez déjà répondu à l'ensemble des questions correspondant aux critères sélectionnés.</p>
        </div>`;
    } else {
      deck.innerHTML = adminBannerHtml + `<div class="empty-state"><p>Aucune question ne correspond aux filtres sélectionnés.</p></div>`;
    }
    return;
  }

  const classeLabels = window.AFFINITY_CLASSE_LABELS;

  // Référentiel des profils d'échelles Multi-Axes (aligné avec server.py et les valeurs pivots 1..5, 9)
  const MULTI_SCALE_PROFILES = window.AFFINITY_MULTI_SCALE_PROFILES;

  const scalesG = [
    { val: 1, label: 'J’aime' },
    { val: 2, label: 'Je n’aime pas' },
    { val: 3, label: 'Sans plus' },
    { val: 4, label: 'J’adore' },
    { val: 5, label: 'Je déteste' },
    { val: 6, label: 'Allergique' },
    { val: 7, label: 'Inconnu' }
  ];

  const axisMetaLabels = {
    V: '(V) Par le passé, l’avez-vous déjà fait ?',
    A: '(A) Aujourd’hui, le faites-vous ?',
    D: '(D) À l’avenir, en avez-vous envie ?',
    P: '(P) Si votre partenaire pratique ou aime cela :'
  };

  const axisMetaLabelsByProfile = {
    comportement: {
      V: '(V) Par le passé, était-ce votre cas ?',
      A: '(A) Aujourd’hui, est-ce votre cas ?',
      D: '(D) À l’avenir, quelle attitude souhaitez-vous ?',
      P: '(P) Si votre partenaire pratique ou aime cela :'
    },
    valeurs: {
      V: '(V) Par le passé, quelle importance cela avait-il ?',
      A: '(A) Aujourd’hui, quelle importance cela a-t-il ?',
      D: '(D) À l’avenir, quelle importance voulez-vous lui donner ?',
      P: '(P) Si votre partenaire pratique ou aime cela :'
    },
    partenaire: {
      V: '(V) Par le passé, avez-vous connu ce profil ?',
      A: '(A) Aujourd’hui, fréquentez-vous ce profil ?',
      D: '(D) À l’avenir, est-ce ce que vous recherchez ?'
    }
  };

  function getAxisMetaLabelForQuestion(qObj, ax) {
    const profKey = (typeof resolveQuestionScaleProfile === 'function')
      ? resolveQuestionScaleProfile(qObj)
      : 'pratique';
    const override = axisMetaLabelsByProfile[profKey];
    return (override && override[ax]) ? override[ax] : (axisMetaLabels[ax] || ax);
  }

  function renderSingleQuestionCard(q, isSub = false, isContextOnly = false) {
    const isMulti = (q.type === 'M' || q.type === 'MULTI');
    let answersUi = '';

    if (isContextOnly) {
      answersUi = `
        <div style="font-size: 12px; color: var(--text-muted); padding: 6px 10px; background: rgba(56,189,248,0.06); border: 1px solid rgba(56,189,248,0.2); border-radius: 8px;">
          🌳 Question principale de référence (${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}) — ses questions attachées du Jeu sélectionné s'affichent ci-dessous.
        </div>
      `;
    } else if (!isMulti) {
      // Type G (Goûts)
      const currentVal = state.answersMap[`${q.id}_G`] || 0;
      answersUi = `
        <div class="axis-row">
          <div class="axis-label-col">
            <span class="axis-tag">G</span> Goûts
          </div>
          <div class="btn-scale-group">
            ${scalesG.map(s => `
              <button class="btn-scale ${currentVal === s.val ? 'selected' : ''}" 
                      onclick="recordAnswer(${q.id}, 'G', ${s.val})">
                ${s.label}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      // Type MULTI : affiche uniquement les axes actifs avec le profil d'échelle adapté au sujet/config
      const enabledAxes = resolveQuestionEnabledAxes(q);
      answersUi = `
        <div class="answers-matrix">
          ${enabledAxes.map(ax => {
            const curVal = state.answersMap[`${q.id}_${ax}`] || 0;
            const axScales = getQuestionAxisScales(q, ax);
            const labelColStyle = ax === 'P' ? ' style="min-width: 200px; width: auto;"' : '';
            return `
              <div class="axis-row">
                <div class="axis-label-col"${labelColStyle}>
                  <span class="axis-tag">${ax}</span> ${escapeHtml(getAxisMetaLabelForQuestion(q, ax))}
                </div>
                <div class="btn-scale-group">
                  ${axScales.map(s => `
                    <button class="btn-scale ${curVal === s.val ? 'selected' : ''}" 
                            onclick="recordAnswer(${q.id}, '${ax}', ${s.val})">
                      ${escapeHtml(s.label)}
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    const enabledAxesStr = isMulti ? resolveQuestionEnabledAxes(q).join('-') : '';
    const multiProfKey = isMulti ? resolveQuestionScaleProfile(q) : '';
    const multiProfName = isMulti && MULTI_SCALE_PROFILES && MULTI_SCALE_PROFILES[multiProfKey]
      ? MULTI_SCALE_PROFILES[multiProfKey].label
      : 'Multi-Axes';
    const typeBadgeHtml = isMulti
      ? `<span class="badge-tag type" title="Profil : ${escapeHtml(multiProfName)}&#10;Axes actifs : ${escapeHtml(enabledAxesStr)}">Multi-Axes (${escapeHtml(enabledAxesStr || 'V-A-D-P')})</span>`
      : (q.type === 'P'
          ? '<span class="badge-tag type" style="background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">Sur Moi (P)</span>'
          : (q.type === 'T'
              ? '<span class="badge-tag type" style="background:rgba(236,72,153,0.18); color:#f472b6; border:1px solid rgba(236,72,153,0.35);">Sur l\'Autre (T)</span>'
              : '<span class="badge-tag type">Goût (G)</span>'));

    const cibleBadgeHtml = q.cible === 0 
      ? '<span class="badge-tag" style="background:rgba(148,163,184,0.15); color:#cbd5e1;">Mixte (0)</span>'
      : (q.cible === 1 
          ? '<span class="badge-tag" style="background:rgba(56,189,248,0.15); color:#38bdf8;">Homme (1)</span>'
          : '<span class="badge-tag" style="background:rgba(236,72,153,0.15); color:#f472b6;">Femme (2)</span>');

    const ansProg = getQuestionAnswerProgress(q);
    const statusBadgeHtml = ansProg.complete
      ? '<span class="badge-soft" style="background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); font-size: 11px; padding: 2px 7px; font-weight: 600;">✅ Répondue</span>'
      : (ansProg.partial
          ? `<span class="badge-soft" style="background: rgba(245,158,11,0.15); color: #fbbf24; border: 1px solid rgba(245,158,11,0.35); font-size: 11px; padding: 2px 7px; font-weight: 600;" title="${ansProg.answered} axe(s) répondu(s) sur ${ansProg.total}">⏳ Partielle (${ansProg.answered}/${ansProg.total})</span>`
          : '<span class="badge-soft" style="background: rgba(148,163,184,0.12); color: var(--text-dim); border: 1px solid rgba(148,163,184,0.25); font-size: 11px; padding: 2px 7px; font-weight: 500;">⚪ À répondre</span>');

    const isParent = Boolean(q.subquestions_count && q.subquestions_count > 0);
    const isOutsideFilter = Boolean(q._isOutsideFilter);
    let hierBadge = '';
    if (isSub) {
      hierBadge = `<span class="badge-tag subquestion-tag" title="Question de précision attachée à #${q.n_quest_lie}">↳ Précision de #${q.n_quest_lie}</span>`;
    } else if (isParent) {
      hierBadge = `<span class="badge-tag parent-tag" title="Question d'origine regroupant ${q.subquestions_count} question(s) de précision">📂 Question d'origine (${q.subquestions_count})</span>`;
    }
    const outsideBadge = isOutsideFilter
      ? `<span class="badge-outside-filter" title="Question parente affichée hors critères de filtre pour conserver l'arborescence de ses questions attachées">🔍 Hors filtre (question parente)</span>`
      : '';

    return `
      <div class="question-card ${isSub ? 'is-subquestion' : ''}${isOutsideFilter ? ' is-outside-filter-parent' : ''}" id="qcard-${q.id}">
        <div class="q-card-header" style="flex-wrap: wrap; gap: 10px; align-items: center;">
          <div class="q-badge-group" style="flex: 1 1 320px;">
            <span class="badge-tag">#${q.id} &bull; ${escapeHtml(q.thematique || '')} &bull; ${escapeHtml(q.sujet || '')}</span>
            <span class="badge-tag badge-pack">🎮 ${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}</span>
            <span class="badge-tag classe">${classeLabels[q.classe] || 'Catégorie ' + q.classe}</span>
            ${typeBadgeHtml}
            ${cibleBadgeHtml}
            ${statusBadgeHtml}
            ${hierBadge}
            ${outsideBadge}
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${!isContextOnly ? `
              <label class="q-private-toggle-label ${getEffectiveQuestionPrivacy(q) ? 'is-private' : ''}" title="Si coché, votre réponse ne sera pas affichée en clair aux autres membres (indiquée « Privé » dans le détail), tout en restant incluse dans le calcul d'affinité. Cochée par défaut pour les catégories 4, 5 et 9.">
                <input type="checkbox" ${getEffectiveQuestionPrivacy(q) ? 'checked' : ''} onchange="toggleQuestionPrivacy(${q.id}, this.checked)">
                <span>🔒 Privé</span>
              </label>
            ` : ''}
            ${isCurrentAdmin() ? `<button class="btn btn-sm btn-outline" title="Modifier la question" onclick="openEditQuestionModal(${q.id})" style="font-size:12px; padding:4px 8px; border-radius:6px;">✏️ Modifier</button>` : ''}
          </div>
        </div>
        <div class="q-text">${isSub ? '<span class="subquestion-indicator">↳</span> ' : ''}${escapeHtml(q.texte || '')}</div>
        ${answersUi}
        ${!isContextOnly ? renderQuestionNoteBox(q.id) : ''}
      </div>
    `;
  }

  // Rendu hiérarchique selon le filtre sélectionné
  if (hierarchieFilter === 'MAIN') {
    deck.innerHTML = adminBannerHtml + filtered.map(q => renderSingleQuestionCard(q, false)).join('');
  } else {
    // Regroupement hiérarchique complet : Question d'origine -> Questions de précision attachées
    const mainQuestions = filtered.filter(q => !q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || q.classe === 8);
    const subQuestions = filtered.filter(q => q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);

    // Si un filtre (Jeu, Classe, Type, Thématique, Sujet, Cible, Statut...) exclut la question parente
    // d'une question attachée retenue, afficher tout de même la question parente et la matérialiser visuellement.
    const eligibleIds = new Set(eligible.map(eq => eq.id));
    const treeMains = [...mainQuestions];
    if (subQuestions.length > 0) {
      const existingMainIds = new Set(treeMains.map(mq => mq.id));
      const allSourceQuestions = Array.isArray(state.questions) ? state.questions : [];
      subQuestions.forEach(sq => {
        const pid = sq.n_quest_lie;
        if (!pid || existingMainIds.has(pid)) return;
        const parentObj = eligible.find(item => item.id === pid)
          || allSourceQuestions.find(item => item.id === pid);
        if (parentObj && Number(parentObj.classe) !== 8) {
          existingMainIds.add(pid);
          treeMains.push({
            ...parentObj,
            _isContextOnly: !eligibleIds.has(pid),
            _isOutsideFilter: true
          });
        }
      });
    }

    const renderedSubIds = new Set();
    let deckHtml = '';

    treeMains.forEach(mainQ => {
      // 1. Carte de la question d'origine
      deckHtml += renderSingleQuestionCard(mainQ, false, !!mainQ._isContextOnly);

      // 2. Questions de précision attachées à cette question d'origine
      const attachedSubs = subQuestions.filter(sq => sq.n_quest_lie === mainQ.id);
      if (attachedSubs.length > 0) {
        attachedSubs.forEach(sq => renderedSubIds.add(sq.id));
        const answeredSubs = attachedSubs.filter(sq => isQuestionAnswered(sq)).length;

        deckHtml += `
          <div class="q-attached-subquestions-wrap" id="attached-subs-${mainQ.id}">
            <div class="q-attached-header">
              <div class="q-attached-title">
                <span style="font-size:14px;">📎</span>
                <strong>${attachedSubs.length} question${attachedSubs.length > 1 ? 's' : ''} de précision attachée${attachedSubs.length > 1 ? 's' : ''}</strong>
                <span style="opacity:0.75; font-size:11px;">(précise la question #${mainQ.id})</span>
              </div>
              <div class="q-attached-progress">
                ${answeredSubs}/${attachedSubs.length} répondue${attachedSubs.length > 1 ? 's' : ''}
              </div>
            </div>
            <div class="q-attached-list">
              ${attachedSubs.map(sq => renderSingleQuestionCard(sq, true)).join('')}
            </div>
          </div>
        `;
      }
    });

    // 3. Sous-questions orphelines éventuelles (dont la question parente a été filtrée)
    const orphanSubs = subQuestions.filter(sq => !renderedSubIds.has(sq.id));
    if (orphanSubs.length > 0) {
      deckHtml += orphanSubs.map(sq => renderSingleQuestionCard(sq, true)).join('');
    }

    deck.innerHTML = adminBannerHtml + deckHtml;
  }
}

// ==========================================================================
// STATISTIQUES DES TAUX DE RÉPONSE PAR REGROUPEMENT (SECTION QUESTIONNAIRE)
// ==========================================================================

function switchQuestionnaireView(view, options = {}) {
  const nextOpen = (view === 'stats');
  state.questionnaireStatsOpen = nextOpen;
  if (!options.skipHistory) {
    syncBrowserHistory('questionnaire', nextOpen ? 'stats' : 'list', options.replaceHistory ? 'replace' : 'push');
  }

  const qContainer = document.getElementById('questionnaireQuestionsContainer');
  const statsView = document.getElementById('questionnaireStatsView');
  const btnList = document.getElementById('btnViewQList');
  const btnStats = document.getElementById('btnViewQStats');

  if (nextOpen) {
    if (qContainer) qContainer.style.display = 'none';
    if (statsView) statsView.style.display = 'block';
    if (btnStats) {
      btnStats.classList.add('active');
      btnStats.style.background = 'rgba(168,85,247,0.22)';
      btnStats.style.borderColor = '#a855f7';
      btnStats.style.color = '#ffffff';
    }
    if (btnList) {
      btnList.classList.remove('active');
      btnList.style.background = 'rgba(56,189,248,0.08)';
      btnList.style.borderColor = 'rgba(56,189,248,0.25)';
      btnList.style.color = 'var(--text-muted)';
    }
    renderQuestionnaireStatistics();
  } else {
    if (statsView) statsView.style.display = 'none';
    if (qContainer) qContainer.style.display = 'block';
    if (btnList) {
      btnList.classList.add('active');
      btnList.style.background = 'rgba(56,189,248,0.16)';
      btnList.style.borderColor = 'rgba(56,189,248,0.45)';
      btnList.style.color = '#ffffff';
    }
    if (btnStats) {
      btnStats.classList.remove('active');
      btnStats.style.background = 'rgba(168,85,247,0.08)';
      btnStats.style.borderColor = 'rgba(168,85,247,0.3)';
      btnStats.style.color = '#c084fc';
    }
    renderQuestionsDeck();
  }
}
window.switchQuestionnaireView = switchQuestionnaireView;

function toggleQuestionnaireStatsView(forceState) {
  const nextOpen = (typeof forceState === 'boolean') ? forceState : !state.questionnaireStatsOpen;
  switchQuestionnaireView(nextOpen ? 'stats' : 'questions');
}
window.toggleQuestionnaireStatsView = toggleQuestionnaireStatsView;

function applyQStatFilter(filterKind, filterVal, extraVal = '') {
  // Réinitialiser d'abord les filtres pour cibler proprement le regroupement choisi
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.options) {
      if (Array.from(el.options).some(o => String(o.value) === String(val))) {
        el.value = String(val);
      }
    } else {
      el.value = String(val);
    }
  };
  ['qFilterPack', 'qFilterClasse', 'qFilterType', 'qFilterThematique', 'qFilterSujet', 'qFilterCible', 'qFilterStatus', 'qFilterHierarchie'].forEach(id => setVal(id, 'ALL'));
  updateQuestionnaireFilters(null);

  if (filterKind === 'pack') {
    setVal('qFilterPack', filterVal);
  } else if (filterKind === 'classe') {
    setVal('qFilterClasse', filterVal);
  } else if (filterKind === 'type') {
    setVal('qFilterType', filterVal);
  } else if (filterKind === 'thematique') {
    setVal('qFilterThematique', filterVal);
  } else if (filterKind === 'sujet') {
    if (extraVal) {
      setVal('qFilterThematique', extraVal);
      updateQuestionnaireFilters('thematique');
    }
    setVal('qFilterSujet', filterVal);
  } else if (filterKind === 'cible') {
    setVal('qFilterCible', filterVal);
  } else if (filterKind === 'hierarchie') {
    setVal('qFilterHierarchie', filterVal);
  } else if (filterKind === 'status') {
    setVal('qFilterStatus', filterVal);
  }

  updateQuestionnaireFilters(filterKind);
  toggleQuestionnaireStatsView(false);
}
window.applyQStatFilter = applyQStatFilter;

function filterQStatsSujetsTable() {
  const input = document.getElementById('qStatSujetSearchInput');
  const q = (input ? input.value : '').trim().toLowerCase();
  document.querySelectorAll('#qStatSujetsTableBody tr.stat-table-tr').forEach(tr => {
    const th = tr.getAttribute('data-thema') || '';
    const sj = tr.getAttribute('data-sujet') || '';
    tr.style.display = (!q || th.includes(q) || sj.includes(q)) ? '' : 'none';
  });
}
window.filterQStatsSujetsTable = filterQStatsSujetsTable;

function buildQStatGroupRows(items, onClickFn) {
  return items.map(it => {
    const pct = it.total > 0 ? ((it.answered / it.total) * 100).toFixed(1) : '0.0';
    const pctNum = parseFloat(pct);
    const barColor = pctNum >= 80 ? '#10b981' : (pctNum >= 35 ? it.color : '#f59e0b');
    const clickAttr = onClickFn ? `onclick="${onClickFn(it)}" title="Cliquer pour ouvrir ces questions dans le questionnaire"` : '';
    return `
      <div class="stat-row-item" ${clickAttr}>
        <div class="stat-row-header">
          <span class="stat-row-title">
            <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${it.color}; flex-shrink:0;"></span>
            <span>${escapeHtml(it.label)}</span>
          </span>
          <span class="stat-row-count" style="color:${barColor}; white-space:nowrap;">
            ${it.answered} / ${it.total} <span style="font-size:11px; color:var(--text-muted); font-weight:600;">(${pct}%)</span>
          </span>
        </div>
        <div class="stat-progress-track">
          <div class="stat-progress-fill" style="width: ${pct}%; background: ${barColor};"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderQuestionnaireStatistics() {
  const container = document.getElementById('questionnaireStatsView');
  if (!container) return;

  if (!state.activeProfileId) {
    container.innerHTML = `<div class="empty-state"><p>Veuillez sélectionner un profil pour afficher ses taux de réponse.</p></div>`;
    return;
  }

  const curProf = getActiveProfile();
  const eligible = getActiveProfileEligibleQuestions();
  const totalQ = eligible.length;
  const answeredQ = eligible.filter(q => isQuestionAnswered(q)).length;
  const remainingQ = Math.max(0, totalQ - answeredQ);
  const globalPct = totalQ > 0 ? ((answeredQ / totalQ) * 100).toFixed(1) : '0.0';

  const eligibleIds = new Set(eligible.map(q => q.id));
  let totalAxesSaved = 0;
  Object.keys(state.answersMap || {}).forEach(k => {
    const qid = parseInt(k.split('_')[0], 10);
    if (eligibleIds.has(qid) && state.answersMap[k] !== null && state.answersMap[k] !== undefined) {
      totalAxesSaved++;
    }
  });

  // 1. Regroupement par Jeu / Pack
  const packColors = ['#38bdf8', '#a855f7', '#f59e0b', '#10b981'];
  const packsDef = (state.packs && state.packs.length > 0)
    ? state.packs
    : [
        { id: 1, nom: 'Jeu 1 (Questionnaire initial)' },
        { id: 2, nom: 'Jeu 2 (Approfondissement)' },
        { id: 3, nom: 'Jeu 3 (Questions abonnés)' }
      ];
  const packGroups = packsDef.map((pk, idx) => {
    const qs = eligible.filter(q => Number(q.pack_id) === Number(pk.id));
    return {
      key: String(pk.id),
      label: pk.nom,
      total: qs.length,
      answered: qs.filter(isQuestionAnswered).length,
      color: packColors[idx % packColors.length]
    };
  }).filter(g => g.total > 0);

  // 2. Regroupement par Catégorie de Sensibilité
  const classeLabels = window.AFFINITY_CLASSE_LABELS;
  const classeColors = {
    0: '#94a3b8', 1: '#38bdf8', 2: '#818cf8', 3: '#f472b6', 4: '#c084fc', 5: '#fb7185', 8: '#34d399', 9: '#fbbf24'
  };
  const classGroups = [1, 2, 3, 4, 5, 8, 9, 0].map(cId => {
    const qs = eligible.filter(q => Number(q.classe) === Number(cId));
    return {
      key: String(cId),
      label: classeLabels[cId] || `Catégorie ${cId}`,
      total: qs.length,
      answered: qs.filter(isQuestionAnswered).length,
      color: classeColors[cId] || '#cbd5e1'
    };
  }).filter(g => g.total > 0);

  // 3. Regroupement par Thématique et par Sujet
  const themasMap = {};
  const sujetsMap = {};
  eligible.forEach(q => {
    const th = normalizeThematique(q.thematique) || 'Non définie';
    const sj = String(q.sujet || 'Général').trim();
    const ans = isQuestionAnswered(q);

    if (!themasMap[th]) themasMap[th] = { total: 0, answered: 0, sujets: new Set() };
    themasMap[th].total++;
    if (ans) themasMap[th].answered++;
    themasMap[th].sujets.add(sj);

    const sKey = `${th}:::${sj}`;
    if (!sujetsMap[sKey]) sujetsMap[sKey] = { thema: th, sujet: sj, total: 0, answered: 0 };
    sujetsMap[sKey].total++;
    if (ans) sujetsMap[sKey].answered++;
  });

  const themaPalette = ['#a855f7', '#38bdf8', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e'];
  const themaGroups = Object.keys(themasMap)
    .sort((a, b) => themasMap[b].total - themasMap[a].total)
    .map((th, idx) => ({
      key: th,
      label: `${th} (${themasMap[th].sujets.size} sujet${themasMap[th].sujets.size > 1 ? 's' : ''})`,
      rawThema: th,
      total: themasMap[th].total,
      answered: themasMap[th].answered,
      color: themaPalette[idx % themaPalette.length]
    }));

  const sujetsList = Object.values(sujetsMap).sort((a, b) => {
    if (a.thema !== b.thema) return a.thema.localeCompare(b.thema);
    return b.total - a.total;
  });

  // 4. Regroupement par Type (M, G, P, T) et par Axe (V, A, D, P, G)
  const qTypeM = eligible.filter(q => normalizeQuestionTypeCode(q.type) === 'M');
  const qTypeG = eligible.filter(q => normalizeQuestionTypeCode(q.type) === 'G');
  const qTypeP = eligible.filter(q => normalizeQuestionTypeCode(q.type) === 'P');
  const qTypeT = eligible.filter(q => normalizeQuestionTypeCode(q.type) === 'T');
  const typeAndAxisGroups = [
    {
      label: 'Type M — Multi-Axes (≥ 1 axe renseigné)',
      total: qTypeM.length,
      answered: qTypeM.filter(isQuestionAnswered).length,
      color: '#a855f7'
    },
    {
      label: '↳ Axe V (Vécu / Passé)',
      total: qTypeM.length,
      answered: qTypeM.filter(q => !!state.answersMap[`${q.id}_V`]).length,
      color: '#60a5fa'
    },
    {
      label: '↳ Axe A (Actuel / Présent)',
      total: qTypeM.length,
      answered: qTypeM.filter(q => !!state.answersMap[`${q.id}_A`]).length,
      color: '#34d399'
    },
    {
      label: '↳ Axe D (Découverte / Poursuite)',
      total: qTypeM.length,
      answered: qTypeM.filter(q => !!state.answersMap[`${q.id}_D`]).length,
      color: '#f472b6'
    },
    {
      label: '↳ Axe P (Partage / Autre)',
      total: qTypeM.length,
      answered: qTypeM.filter(q => !!state.answersMap[`${q.id}_P`]).length,
      color: '#fbbf24'
    },
    {
      label: 'Type G — Goûts & Préférences (Axe G)',
      total: qTypeG.length,
      answered: qTypeG.filter(isQuestionAnswered).length,
      color: '#38bdf8'
    },
    {
      label: 'Type P — Sur Moi (Personnelles)',
      total: qTypeP.length,
      answered: qTypeP.filter(isQuestionAnswered).length,
      color: '#10b981'
    },
    {
      label: 'Type T — Sur l\'Autre (Tolérance)',
      total: qTypeT.length,
      answered: qTypeT.filter(isQuestionAnswered).length,
      color: '#f59e0b'
    }
  ].filter(g => g.total > 0);

  // 5. Regroupement par Cible, Hiérarchie et Statut de réponse
  const cibleGroups = [
    { key: '0', label: '0 - Mixte (Tous)', color: '#38bdf8' },
    { key: '1', label: '1 - Hommes', color: '#60a5fa' },
    { key: '2', label: '2 - Femmes', color: '#f472b6' }
  ].map(c => {
    const qs = eligible.filter(q => String(q.cible) === c.key);
    return { ...c, total: qs.length, answered: qs.filter(isQuestionAnswered).length };
  }).filter(g => g.total > 0);

  const mainQs = eligible.filter(q => !q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || q.classe === 8);
  const subQs = eligible.filter(q => q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);
  const hierGroups = [
    { key: 'MAIN', label: 'Questions principales', total: mainQs.length, answered: mainQs.filter(isQuestionAnswered).length, color: '#38bdf8' },
    { key: 'SUB', label: 'Questions attachées (sous-questions)', total: subQs.length, answered: subQs.filter(isQuestionAnswered).length, color: '#c084fc' }
  ].filter(g => g.total > 0);

  const statusGroups = [
    { key: 'ANSWERED', label: 'Questions répondues', total: totalQ, answered: answeredQ, color: '#10b981' },
    { key: 'UNANSWERED', label: 'Questions non répondues', total: totalQ, answered: remainingQ, color: '#f59e0b' }
  ];

  const profName = curProf ? escapeHtml(curProf.pseudo) : 'Profil actif';

  container.innerHTML = `
    <div class="stats-overview-banner" style="background: linear-gradient(135deg, rgba(168,85,247,0.12) 0%, rgba(56,189,248,0.12) 100%); border: 1px solid rgba(168,85,247,0.35); border-radius: var(--radius-md); padding: 20px; margin-bottom: 20px;">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;">
        <div>
          <h3 style="font-size: 18px; font-weight: 800; color: #e9d5ff; margin: 0 0 4px 0; display: flex; align-items: center; gap: 8px;">
            <span>📊</span> Taux de réponse par regroupement — ${profName}
          </h3>
          <p style="font-size: 13px; color: var(--text-muted); margin: 0;">
            Suivez votre avancement par Jeu, Classe, Thématique, Type/Axe, Cible, Hiérarchie et Sujet. Cliquez sur n'importe quel regroupement pour y répondre directement.
          </p>
        </div>
        <button type="button" class="btn btn-sm btn-primary" onclick="toggleQuestionnaireStatsView(false)" style="white-space: nowrap;">
          <span>✍️</span> Retour au questionnaire
        </button>
      </div>

      <div class="q-stats-kpi-grid">
        <div class="q-stats-kpi-card">
          <div class="q-stats-kpi-val" style="color: #38bdf8;">${globalPct}%</div>
          <div class="q-stats-kpi-lbl">Taux de réponse global</div>
        </div>
        <div class="q-stats-kpi-card">
          <div class="q-stats-kpi-val" style="color: #10b981;">${answeredQ} <span style="font-size:13px; color:var(--text-muted); font-weight:600;">/ ${totalQ}</span></div>
          <div class="q-stats-kpi-lbl">Questions répondues</div>
        </div>
        <div class="q-stats-kpi-card">
          <div class="q-stats-kpi-val" style="color: #f59e0b;">${remainingQ}</div>
          <div class="q-stats-kpi-lbl">Questions restantes</div>
        </div>
        <div class="q-stats-kpi-card">
          <div class="q-stats-kpi-val" style="color: #c084fc;">${totalAxesSaved}</div>
          <div class="q-stats-kpi-lbl">Valeurs V/A/D/P/G saisies</div>
        </div>
      </div>
    </div>

    <div class="stats-grid-dashboard" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 18px; margin-bottom: 22px;">
      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">🎲 Taux par Jeu / Pack</h4>
          <span class="badge-soft">${packGroups.length} jeu${packGroups.length > 1 ? 'x' : ''}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(packGroups, it => `applyQStatFilter('pack', '${escapeHtml(it.key)}')`)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">🏷️ Taux par Catégorie de Sensibilité</h4>
          <span class="badge-soft">${classGroups.length} classe${classGroups.length > 1 ? 's' : ''}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(classGroups, it => `applyQStatFilter('classe', '${escapeHtml(it.key)}')`)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">📂 Taux par Thématique</h4>
          <span class="badge-soft">${themaGroups.length} thématique${themaGroups.length > 1 ? 's' : ''}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(themaGroups, it => `applyQStatFilter('thematique', '${escapeHtml(it.rawThema)}')`)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">🧩 Taux par Type &amp; Axe (V/A/D/P/G)</h4>
          <span class="badge-soft">Axes détaillés</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(typeAndAxisGroups, null)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">👥 Taux par Cible</h4>
          <span class="badge-soft">${cibleGroups.length} cible${cibleGroups.length > 1 ? 's' : ''}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(cibleGroups, it => `applyQStatFilter('cible', '${escapeHtml(it.key)}')`)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">🔀 Taux par Niveau Hiérarchique</h4>
          <span class="badge-soft">Principales / Attachées</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(hierGroups, it => `applyQStatFilter('hierarchie', '${escapeHtml(it.key)}')`)}
        </div>
      </div>

      <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid var(--border-subtle); padding-bottom:10px;">
          <h4 style="margin:0; font-size:15px; color:var(--text-bright);">📌 Répartition par Statut de réponse</h4>
          <span class="badge-soft">${totalQ} questions</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${buildQStatGroupRows(statusGroups, it => `applyQStatFilter('status', '${escapeHtml(it.key)}')`)}
        </div>
      </div>
    </div>

    <div class="stat-card-box" style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 20px;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; border-bottom:1px solid var(--border-subtle); padding-bottom:12px; flex-wrap:wrap; gap:10px;">
        <div>
          <h4 style="margin:0; font-size:16px; color:var(--text-bright);">📝 Taux de réponse détaillé par Sujet</h4>
          <p style="margin:3px 0 0 0; font-size:12px; color:var(--text-dim);">Chaque sujet rattaché à sa thématique avec avancement en %.</p>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <input type="text" id="qStatSujetSearchInput" class="custom-select" placeholder="🔍 Filtrer les sujets..." oninput="filterQStatsSujetsTable()" style="padding: 6px 12px; font-size: 12.5px; width: 190px;">
          <span class="badge-soft">${sujetsList.length} sujets</span>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table class="custom-table" style="width:100%; border-collapse:collapse; font-size:13px;">
          <thead>
            <tr style="background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--border-color); text-align:left;">
              <th style="padding:10px 14px;">Thématique</th>
              <th style="padding:10px 14px;">Sujet</th>
              <th style="padding:10px 14px; text-align:center;">Répondues / Total</th>
              <th style="padding:10px 14px; text-align:center;">Taux de réponse</th>
              <th style="padding:10px 14px; text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody id="qStatSujetsTableBody">
            ${sujetsList.map(item => {
              const pct = item.total > 0 ? ((item.answered / item.total) * 100).toFixed(1) : '0.0';
              const barColor = parseFloat(pct) >= 80 ? '#10b981' : (parseFloat(pct) > 0 ? '#38bdf8' : '#64748b');
              return `
                <tr class="stat-table-tr" data-thema="${escapeHtml(item.thema.toLowerCase())}" data-sujet="${escapeHtml(item.sujet.toLowerCase())}" style="border-bottom: 1px solid rgba(255,255,255,0.04);">
                  <td style="padding:10px 14px; font-weight:600; color:var(--text-bright);">📂 ${escapeHtml(item.thema)}</td>
                  <td style="padding:10px 14px; color:var(--text-main);">${escapeHtml(item.sujet)}</td>
                  <td style="padding:10px 14px; text-align:center; font-weight:700;">
                    <span class="badge-soft" style="font-size:12px; padding:3px 10px;">${item.answered} / ${item.total}</span>
                  </td>
                  <td style="padding:10px 14px; text-align:center;">
                    <div style="display:flex; align-items:center; justify-content:center; gap:8px;">
                      <div style="width:80px; height:7px; background:rgba(255,255,255,0.08); border-radius:4px; overflow:hidden;">
                        <div style="width:${pct}%; height:100%; background:${barColor}; border-radius:4px;"></div>
                      </div>
                      <span style="font-size:12px; font-weight:700; color:${barColor}; min-width:44px; text-align:right;">${pct}%</span>
                    </div>
                  </td>
                  <td style="padding:10px 14px; text-align:right;">
                    <button type="button" class="btn btn-outline btn-sm" onclick="applyQStatFilter('sujet', '${escapeHtml(item.sujet)}', '${escapeHtml(item.thema)}')" style="font-size:11.5px; padding:4px 10px;">
                      ✍️ Répondre
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
window.renderQuestionnaireStatistics = renderQuestionnaireStatistics;

// Enregistrement d'une réponse (accessible à tous les rôles autorisés, y compris l'Administrateur comme un Abonné)
async function recordAnswer(questionId, axis, value, source = 'manuel') {
  if (!state.activeProfileId) return false;

  // Mise à jour optimiste dans l'état local (Privé par défaut sur catégories 4, 5 et 9)
  const effectiveIsPrivate = getEffectiveQuestionPrivacy(questionId);
  if (!state.answersPrivacyMap) state.answersPrivacyMap = {};
  state.answersPrivacyMap[questionId] = effectiveIsPrivate;
  state.answersMap[`${questionId}_${axis}`] = value;
  renderQuestionsDeck();
  updateProgressBar();
  updateQuestionnaireFilters();
  updateIdentityCompletionBadge();
  if (state.questionnaireStatsOpen) {
    renderQuestionnaireStatistics();
  }

  try {
    const res = await fetch(`${API_BASE}/api/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: state.activeProfileId,
        source,
        is_private: effectiveIsPrivate,
        answers: [{ question_id: questionId, axis, value }]
      })
    });
    if (!res.ok) throw new Error('Erreur enregistrement');
    showToast(`Réponse [${axis}] enregistrée !`);
    loadStats();
    return true;
  } catch (err) {
    console.error(err);
    showToast('⚠️ Erreur lors de l’enregistrement en base.');
    return false;
  }
}

function isQuestionPrivateByDefault(qOrId) {
  const qObj = (qOrId && typeof qOrId === 'object')
    ? qOrId
    : (state.questions || []).find(item => Number(item.id) === Number(qOrId));
  const cl = Number(qObj?.classe || 0);
  return cl === 4 || cl === 5 || cl === 9;
}

function getEffectiveQuestionPrivacy(qOrId) {
  const qid = (qOrId && typeof qOrId === 'object') ? qOrId.id : qOrId;
  if (state.answersPrivacyMap && typeof state.answersPrivacyMap[qid] === 'boolean') {
    return state.answersPrivacyMap[qid];
  }
  return isQuestionPrivateByDefault(qOrId);
}

async function toggleQuestionPrivacy(questionId, isPrivate) {
  if (!state.activeProfileId) return;
  if (!state.answersPrivacyMap) state.answersPrivacyMap = {};
  state.answersPrivacyMap[questionId] = !!isPrivate;
  renderQuestionsDeck();

  try {
    const res = await authFetch(`${API_BASE}/api/answers/privacy`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: state.activeProfileId,
        question_id: questionId,
        is_private: !!isPrivate
      })
    });
    if (!res.ok) throw new Error('Erreur mise à jour confidentialité');
    showToast(isPrivate ? '🔒 Question marquée comme privée.' : '🔓 Question visible selon les accords de match.');
  } catch (err) {
    console.error(err);
    showToast('⚠️ Impossible de mettre à jour la confidentialité de cette question.');
  }
}

function renderQuestionNoteBox(questionId) {
  const noteVal = (state.answersNotesMap && state.answersNotesMap[String(questionId)]) || '';
  const hasNote = Boolean(noteVal.trim());
  return `
    <div class="q-note-wrap" id="qNoteWrap_${questionId}">
      <button type="button" class="q-note-toggle ${hasNote ? 'has-note' : ''}" onclick="toggleQuestionNoteEditor(${questionId})" title="Ajouter ou modifier une explication complémentaire à votre réponse">
        <span>💬 ${hasNote ? 'Explication complémentaire' : 'Ajouter une explication'}</span>
        ${hasNote ? `<span class="q-note-preview">${escapeHtml(noteVal.slice(0, 80))}${noteVal.length > 80 ? '…' : ''}</span>` : ''}
      </button>
      <div class="q-note-editor" id="qNoteEditor_${questionId}" style="display:none;">
        <textarea id="qNoteInput_${questionId}" class="q-note-textarea" rows="2" maxlength="1000" placeholder="Précisez votre réponse (contexte, exception, nuance…) — visible dans les matchs autorisés et prise en compte par l'IA Affinity.">${escapeHtml(noteVal)}</textarea>
        <div class="q-note-actions">
          <span class="q-note-hint">Visible uniquement si la réponse n'est pas masquée en « Privé ».</span>
          <div style="display:flex; gap:6px;">
            ${hasNote ? `<button type="button" class="btn btn-xs btn-outline" onclick="saveQuestionNote(${questionId}, true)" title="Supprimer l'explication">🗑️</button>` : ''}
            <button type="button" class="btn btn-xs btn-outline" onclick="toggleQuestionNoteEditor(${questionId}, false)">Annuler</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="saveQuestionNote(${questionId}, false)">💾 Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function toggleQuestionNoteEditor(questionId, forceState = null) {
  const editor = document.getElementById(`qNoteEditor_${questionId}`);
  if (!editor) return;
  const open = forceState !== null ? Boolean(forceState) : (editor.style.display === 'none');
  editor.style.display = open ? 'block' : 'none';
  if (open) {
    const inp = document.getElementById(`qNoteInput_${questionId}`);
    if (inp) setTimeout(() => inp.focus(), 20);
  }
}

async function saveQuestionNote(questionId, clearNote = false) {
  if (!state.activeProfileId) return;
  const inp = document.getElementById(`qNoteInput_${questionId}`);
  const noteText = clearNote ? '' : (inp ? inp.value.trim() : '');
  try {
    const res = await authFetch(`${API_BASE}/api/answers/note`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: state.activeProfileId,
        question_id: questionId,
        note: noteText
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur enregistrement explication');
    if (!state.answersNotesMap) state.answersNotesMap = {};
    if (data.note) {
      state.answersNotesMap[String(questionId)] = data.note;
      showToast('💬 Explication complémentaire enregistrée.');
    } else {
      delete state.answersNotesMap[String(questionId)];
      showToast('🗑️ Explication complémentaire supprimée.');
    }
    renderQuestionsDeck();
  } catch (err) {
    console.error(err);
    showToast(`⚠️ ${err.message || 'Impossible d\'enregistrer l\'explication.'}`);
  }
}
window.toggleQuestionNoteEditor = toggleQuestionNoteEditor;
window.saveQuestionNote = saveQuestionNote;

// ==========================================
// CALCULATEUR & RADAR D'AFFINITÉ
// ==========================================
function updateAffinitySelectors() {
  updateProfileDropdowns();
  updateAffinitySelectorsStatus();
  updateTargetProfilePreview();

  const subSec = document.getElementById('subscriberMatchSection');
  const admHub = document.getElementById('adminMatchHub');
  if (admHub) admHub.style.display = 'none';
  if (isCurrentAdmin()) {
    if (subSec) subSec.style.display = 'none';
    loadAdminMatchHubData();
  } else {
    if (subSec) subSec.style.display = 'block';
  }
}

async function loadAdminMatchHubData() {
  if (!isRealAdmin()) return;
  populateAdminDiscreetProfileSelectors();
  if (typeof populateAdminAiSelectors === 'function') populateAdminAiSelectors();
  if (typeof populateAdminExchangesFilters === 'function') populateAdminExchangesFilters();
  if (isCurrentAdmin() && typeof loadAdminSupervisionMatches === 'function') {
    await loadAdminSupervisionMatches();
  }
}
window.loadAdminMatchHubData = loadAdminMatchHubData;

function updateAffinitySelectorsStatus() {
  const p1Id = parseInt(document.getElementById('affProfile1')?.value, 10);
  const p2Id = parseInt(document.getElementById('affProfile2')?.value, 10);

  const p1 = state.profiles.find(p => p.id === p1Id);
  const p2 = state.profiles.find(p => p.id === p2Id);

  const stat1 = document.getElementById('idStatus1');
  const stat2 = document.getElementById('idStatus2');

  if (p1 && stat1) {
    stat1.innerHTML = p1.has_identity 
      ? '<span class="status-dot success"></span> Profil complété'
      : '<span class="status-dot warning"></span> Profil à compléter (Obligatoire)';
  }
  if (p2 && stat2) {
    stat2.innerHTML = p2.has_identity 
      ? '<span class="status-dot success"></span> Profil complété'
      : '<span class="status-dot warning"></span> Profil à compléter (Obligatoire)';
  }
}

// ==========================================================================
// APERÇU DU PROFIL 2 & DISTANCE KILOMÉTRIQUE
// ==========================================================================
async function updateTargetProfilePreview() {
  const p1Id = parseInt(document.getElementById('affProfile1')?.value, 10);
  const p2Id = parseInt(document.getElementById('affProfile2')?.value, 10);
  const previewCard = document.getElementById('targetProfilePreviewCard');
  if (!previewCard) return;

  // L'administrateur en vue normale admin ne souhaite pas voir ce bandeau d'aperçu personnel
  if (isCurrentAdmin() || !p2 || p1Id === p2Id) {
    previewCard.style.display = 'none';
    return;
  }

  const p1 = state.profiles.find(p => p.id === p1Id);
  const p2 = state.profiles.find(p => p.id === p2Id);

  if (!p2 || p1Id === p2Id) {
    previewCard.style.display = 'none';
    return;
  }

  previewCard.style.display = 'block';

  // Remplissage infos profil ciblé
  const elPseudo = document.getElementById('tpcPseudo');
  const elAffId = document.getElementById('tpcAffId');
  const elAvatar = document.getElementById('tpcAvatar');
  const elStatut = document.getElementById('tpcStatut');
  const elVille = document.getElementById('tpcVille');
  const elDist = document.getElementById('tpcDistanceBadge');
  const elBio = document.getElementById('tpcBioText');

  if (elPseudo) elPseudo.textContent = p2.pseudo;
  if (elAffId) {
    elAffId.textContent = formatAffId(p2.id);
    elAffId.style.display = isCurrentAdmin() ? '' : 'none';
  }
  if (elAvatar) applyAvatarToElement(elAvatar, p2.pseudo, p2.avatar);
  const elTpcRole = document.getElementById('tpcRoleBadge');
  if (elTpcRole) {
    const r2 = p2.role || 'guest';
    elTpcRole.className = `role-badge ${r2}`;
    elTpcRole.textContent = r2 === 'admin' ? '👑 Admin' : (r2 === 'subscriber' ? '⭐ Abonné' : '👤 Invité');
  }
  syncIaBadgeEl('tpcIaBadge', p2);
  const elSubInfo = document.getElementById('tpcSubInfo');
  if (elSubInfo) {
    const lastConnTxt = p2.last_login_at ? `🕒 Dernière connexion : ${formatProfileLastLoginShort(p2.last_login_at)}` : '🕒 Jamais connecté';
    elSubInfo.innerHTML = `${escapeHtml(p2.prenom || p2.pseudo || '')}${p2.nom ? ' ' + escapeHtml(p2.nom) : ''} &bull; ${escapeHtml(p2.statut || 'Statut non précisé')} &bull; ${escapeHtml(lastConnTxt)}`;
  }
  if (elStatut) elStatut.textContent = p2.statut || 'Statut non précisé';
  if (elVille) elVille.textContent = p2.ville || 'Ville non renseignée';
  if (elBio) elBio.textContent = p2.bio ? `"${p2.bio}"` : 'Aucune présentation fournie pour le moment.';

  // Calcul et affichage de la distance kilométrique
  if (elDist) {
    if (p1 && p1.ville && p2.ville) {
      if (p1.ville.trim().toLowerCase() === p2.ville.trim().toLowerCase()) {
        elDist.className = 'tpc-distance-badge same-city';
        elDist.innerHTML = `📍 Même ville (${p1.ville}) &bull; 0 km`;
      } else {
        try {
          const res = await fetch(`${API_BASE}/api/distance?ville1=${encodeURIComponent(p1.ville)}&ville2=${encodeURIComponent(p2.ville)}`);
          const dData = await res.json();
          if (dData.distance_km !== null) {
            elDist.className = 'tpc-distance-badge';
            elDist.innerHTML = `🚗 Distance : <strong>${dData.distance_km} km</strong> (${p1.ville} ⇄ ${p2.ville})`;
          } else {
            elDist.className = 'tpc-distance-badge unknown';
            elDist.innerHTML = `📍 ${p1.ville} ⇄ ${p2.ville} (distance non calculée)`;
          }
        } catch {
          elDist.className = 'tpc-distance-badge unknown';
          elDist.innerHTML = `📍 ${p1.ville} ⇄ ${p2.ville}`;
        }
      }
    } else {
      elDist.className = 'tpc-distance-badge unknown';
      elDist.innerHTML = `📍 Ville non renseignée dans le profil`;
    }
  }

  // Diagnostic préalable de compatibilité identité (+ sur moi & + sur l'autre)
  await loadAndRenderIdentityCompatibilityPreview(p1Id, p2Id, p1, p2);
}

async function loadAndRenderIdentityCompatibilityPreview(p1Id, p2Id, p1, p2) {
  const container = document.getElementById('tpcIdentityCompatContainer');
  if (!container) return;

  const badgeEl = document.getElementById('tpcCompatStatusBadge');
  const summaryEl = document.getElementById('tpcCompatSummaryText');
  const dir1Title = document.getElementById('tpcDir1Title');
  const dir2Title = document.getElementById('tpcDir2Title');
  const dir1List = document.getElementById('tpcDir1List');
  const dir2List = document.getElementById('tpcDir2List');

  if (badgeEl) {
    badgeEl.className = 'tic-status-badge status-neutral';
    badgeEl.textContent = '⏳ Analyse...';
  }
  if (summaryEl) summaryEl.textContent = 'Évaluation des tolérances réciproques en cours...';

  try {
    const res = await fetch(`${API_BASE}/api/affinity/identity-compatibility?p1=${p1Id}&p2=${p2Id}`);
    if (!res.ok) return;
    const compat = await res.json();

    state.lastTargetIdentityCompat = compat;

    let badgeCls = 'status-neutral';
    let badgeTxt = 'ℹ️ Non défini';
    if (compat.compatibility_level === 'COMPATIBLE') {
      badgeCls = 'status-compatible';
      badgeTxt = 'Compatible ✅';
    } else if (compat.compatibility_level === 'PARTIEL') {
      badgeCls = 'status-partial';
      badgeTxt = `Partiel (${compat.compatibility_score}%) ⚠️`;
    } else if (compat.compatibility_level === 'INCOMPATIBLE') {
      badgeCls = 'status-incompatible';
      badgeTxt = `Non compatible (${compat.incompatible_count} divergent(s)) ❌`;
    }

    if (badgeEl) {
      badgeEl.className = `tic-status-badge ${badgeCls}`;
      badgeEl.textContent = badgeTxt;
    }
    if (summaryEl) {
      summaryEl.textContent = compat.summary_text;
    }

    const p1Pseudo = p1?.pseudo || 'Vous';
    const p2Pseudo = p2?.pseudo || 'L\'autre';

    if (dir1Title) dir1Title.textContent = `👤 Vos critères envers ${p2Pseudo}`;
    if (dir2Title) dir2Title.textContent = `👥 Critères de ${p2Pseudo} envers vous`;

    const renderCritHtml = (critList) => {
      if (!critList || critList.length === 0) {
        return `<div style="font-size:12px; color:var(--text-dim); padding:6px; font-style:italic;">Aucune tolérance restrictive définie</div>`;
      }
      return critList.map(c => {
        let cardCls = 'crit-inconnu';
        let bCls = 'b-neutral';
        if (c.status === 'compatible') {
          cardCls = 'crit-compatible';
          bCls = 'b-compat';
        } else if (c.status === 'incompatible') {
          cardCls = 'crit-incompatible';
          bCls = 'b-incompat';
        }
        return `
          <div class="tic-crit-card ${cardCls}">
            <div class="tic-crit-top">
              <span class="tic-crit-name">${c.dimension}</span>
              <span class="tic-crit-badge ${bCls}">${c.badge}</span>
            </div>
            <div class="tic-crit-detail">${c.detail}</div>
          </div>
        `;
      }).join('');
    };

    if (dir1List) dir1List.innerHTML = renderCritHtml(compat.p1_towards_p2?.criteria);
    if (dir2List) dir2List.innerHTML = renderCritHtml(compat.p2_towards_p1?.criteria);

  } catch (err) {
    console.warn("Erreur chargement compatibilité identité :", err);
    if (badgeEl) {
      badgeEl.className = 'tic-status-badge status-neutral';
      badgeEl.textContent = 'Non évalué';
    }
  }
}

function toggleIdentityCompatDetails() {
  const pane = document.getElementById('tpcCompatDetailsPane');
  const icon = document.getElementById('tpcCompatToggleIcon');
  if (!pane) return;
  const isHidden = (pane.style.display === 'none' || pane.style.display === '');
  pane.style.display = isHidden ? 'block' : 'none';
  if (icon) icon.classList.toggle('open', isHidden);
}

// ==========================================================================
// SYSTÈME BILATÉRAL DE DEMANDE DE MATCH & CALCUL
// ==========================================================================
async function handleAffinityOrMatchAction() {
  const role = getActiveRole();
  if (role === 'guest') {
    alert('🔒 Fonctionnalité réservée : Les invités ne peuvent pas envoyer de demande de match.');
    return;
  }
  if (role === 'subscriber') {
    await sendMatchRequest();
  } else {
    // Administrateur : calcul d'affinité direct avec option de demande
    await computeAffinityAction();
  }
}

// ==========================================================================
// SYSTÈME DE MODALES DE DEMANDE DE MATCH & HISTORIQUE DES MATCHS
// ==========================================================================

// Ouvrir la modale de demande de match pour un profil cible
function openNewMatchRequestModal(partnerId) {
  const curProf = getActiveProfile();
  if (!curProf) {
    alert('Veuillez vous connecter pour envoyer une demande de match.');
    return;
  }
  if (curProf.role === 'guest') {
    alert('🔒 Fonctionnalité réservée : Les invités ne peuvent pas envoyer de demande de match.');
    return;
  }
  if (curProf.role === 'admin') {
    alert('Un compte administrateur supervise la plateforme et effectue les calculs directs sans demande bilatérale.');
    return;
  }

  const partner = (state.profiles || []).find(p => p.id === partnerId);
  if (!partner) {
    alert('Profil partenaire introuvable.');
    return;
  }

  state.pendingTargetMatchPartnerId = partnerId;

  // Remplissage infos profil ciblé
  const modal = document.getElementById('modalNewMatchRequest');
  const elPseudo = document.getElementById('nmrTargetPseudo');
  const elAffId = document.getElementById('nmrTargetAffId');
  const elAvatar = document.getElementById('nmrTargetAvatar');
  const elLoc = document.getElementById('nmrTargetLocation');
  const elDist = document.getElementById('nmrTargetDistanceBadge');
  const elSub = document.getElementById('nmrTargetSubtitle');

  if (elPseudo) elPseudo.textContent = partner.pseudo;
  if (elAffId) {
    elAffId.textContent = formatAffId(partner.id);
    elAffId.style.display = isCurrentAdmin() ? '' : 'none';
  }
  if (elAvatar) applyAvatarToElement(elAvatar, partner.pseudo, partner.avatar);
  const partVille = partner.habite_commune || partner.ville || 'Localisation non précisée';
  const myVille = curProf.habite_commune || curProf.ville || '';
  if (elLoc) elLoc.textContent = partVille;
  if (elSub) elSub.textContent = `Proposition de calcul d'affinité bilatérale avec ${partner.pseudo}`;

  const distKm = calculateDistanceKmClient(myVille, partVille);
  if (elDist) {
    if (distKm === 0) {
      elDist.textContent = `📍 Même commune (0 km)`;
    } else if (distKm !== null) {
      elDist.textContent = `🚗 ~${distKm} km (${myVille || '?'} ⇄ ${partVille})`;
    } else {
      elDist.textContent = `📍 Localisation distante`;
    }
  }

  // Périmètres par défaut (réinitialisation puis vérification asynchrone des 50 % par catégorie)
  state.nmrIdentityOnlyMode = false;
  state.nmrEligibility = null;
  const idOnlyNotice = document.getElementById('nmrIdentityOnlyNotice');
  if (idOnlyNotice) idOnlyNotice.style.display = 'none';
  document.querySelectorAll('input[name="nmrClass"]').forEach(cb => {
    cb.disabled = false;
    const oldBadge = document.getElementById(`nmrEligBadge_${cb.value}`);
    if (oldBadge) oldBadge.remove();
  });
  setNmrClassesPreset('standards');
  document.querySelectorAll('input[data-nmr-ai], input[data-nmr-priv]').forEach(el => {
    el.checked = false;
  });

  if (modal) modal.style.display = 'flex';
  loadNmrCategoryEligibility(curProf.id, partnerId);
}

async function loadNmrCategoryEligibility(senderId, receiverId) {
  try {
    const res = await fetch(`${API_BASE}/api/match-requests/eligibility?p1=${senderId}&p2=${receiverId}`);
    if (!res.ok) return;
    const data = await res.json();
    state.nmrEligibility = data;
    state.nmrIdentityOnlyMode = Boolean(data.identity_only_mode);

    const listEl = document.getElementById('nmrClassesList');
    const pairsList = Array.isArray(data.pairs_list) ? data.pairs_list : [];
    const catLabels = {
      1: 'Catégorie 1 : Au quotidien',
      2: 'Catégorie 2 : Personnelles',
      3: 'Catégorie 3 : Intimes',
      4: 'Catégorie 4 : Privées',
      5: 'Catégorie 5 : A caractère sexuel',
      9: 'Catégorie 9 : Interdits / Fantasmes'
    };
    const catSubLabels = {
      1: "Vie quotidienne, goûts généraux, centres d'intérêt",
      2: 'Traits de caractère, valeurs, habitudes personnelles',
      3: 'Vie de couple, proximité affective, préférences intimes',
      4: 'Sujets privés et réservés (Privé par défaut)',
      5: 'Pratiques, sensualité et sexualité (Privé par défaut)',
      9: 'Limites absolues et fantasmes (Privé par défaut)'
    };

    if (listEl && pairsList.length > 0) {
      // Regrouper visuellement par Jeu
      const groups = new Map();
      pairsList.forEach(item => {
        const pk = item.pack_id;
        if (!groups.has(pk)) groups.set(pk, { pack_nom: item.pack_nom || `Jeu ${pk}`, items: [] });
        groups.get(pk).items.push(item);
      });

      let html = '';
      groups.forEach((grp, pkId) => {
        html += `<div style="margin-top:${html ? '12px' : '2px'}; margin-bottom:4px; font-size:12px; font-weight:700; color:#7dd3fc; display:flex; align-items:center; gap:6px; border-bottom:1px solid rgba(56,189,248,0.2); padding-bottom:4px;">🎮 ${escapeHtml(grp.pack_nom)}</div>`;
        grp.items.forEach(info => {
          const scopeKey = info.key || `${pkId}:${info.classe}`;
          const domKey = scopeKey.replace(/[^a-zA-Z0-9]/g, '_');
          const ok = Boolean(info.eligible);
          const defaultChecked = ok && (info.classe === 1 || info.classe === 2);
          const badgeColor = ok ? '#34d399' : '#fbbf24';
          const badgeTxt = ok
            ? `✅ Éligible — Vous : <strong>${info.p1_pct}%</strong> &bull; Destinataire : <strong>${info.p2_pct}%</strong> (${info.p1_answered}/${info.p1_total} et ${info.p2_answered}/${info.p2_total})`
            : `🔒 Minimum 50% requis — Vous : <strong>${info.p1_pct}%</strong> &bull; Destinataire : <strong>${info.p2_pct}%</strong> (${info.p1_answered}/${info.p1_total} et ${info.p2_answered}/${info.p2_total})`;
          html += `
            <div class="nmr-class-item ${!defaultChecked ? 'disabled' : ''}" id="nmrItemClass_${domKey}">
              <div class="nmr-class-top">
                <label style="display:flex; align-items:center; gap:10px; cursor:${ok ? 'pointer' : 'not-allowed'}; margin:0; flex:1;">
                  <input type="checkbox" name="nmrClass" value="${escapeHtml(scopeKey)}" data-pack-id="${pkId}" data-classe="${info.classe}" ${defaultChecked ? 'checked' : ''} ${ok ? '' : 'disabled'} onchange="updateNmrClassItemState('${escapeHtml(scopeKey)}')">
                  <div>
                    <strong style="color:var(--text-bright); font-size:13px;">${escapeHtml(grp.pack_nom)} &bull; ${escapeHtml(catLabels[info.classe] || ('Catégorie ' + info.classe))}</strong>
                    <div style="font-size:11px; color:var(--text-dim);">${escapeHtml(catSubLabels[info.classe] || '')}</div>
                    <div id="nmrEligBadge_${domKey}" style="font-size:11px; margin-top:3px; color:${badgeColor};">${badgeTxt}</div>
                  </div>
                </label>
                <div class="nmr-rest-group" style="display:flex; gap:4px;">
                  <button type="button" class="btn btn-xs nmr-btn-mode active" id="nmrMode_${domKey}_pct" title="Afficher uniquement les scores en % par thématique et sujet" onclick="setNmrClassMode('${escapeHtml(scopeKey)}', 'percentage')" ${defaultChecked ? '' : 'disabled style="opacity:0.4; pointer-events:none;"'}>📊 %</button>
                  <button type="button" class="btn btn-xs nmr-btn-mode" id="nmrMode_${domKey}_det" title="Afficher le détail et la comparaison question par question" onclick="setNmrClassMode('${escapeHtml(scopeKey)}', 'detail')" ${defaultChecked ? '' : 'disabled style="opacity:0.4; pointer-events:none;"'}>🔍 Détail</button>
                </div>
              </div>
              <div class="nmr-class-perms">
                <label class="nmr-perm-pill nmr-perm-ai">
                  <input type="checkbox" id="nmrReqAi_${domKey}" data-nmr-ai="${escapeHtml(scopeKey)}" ${defaultChecked ? '' : 'disabled'}>
                  <span>🤖 Autoriser questions IA</span>
                </label>
                <label class="nmr-perm-pill nmr-perm-priv">
                  <input type="checkbox" id="nmrReqPriv_${domKey}" data-nmr-priv="${escapeHtml(scopeKey)}" ${defaultChecked ? '' : 'disabled'}>
                  <span>🔓 Voir vos réponses privées</span>
                </label>
              </div>
            </div>
          `;
        });
      });
      listEl.innerHTML = html;
      const bodyEl = listEl.closest('.modal-body');
      if (bodyEl) bodyEl.scrollTop = 0;
    }

    const idOnlyNotice = document.getElementById('nmrIdentityOnlyNotice');
    if (idOnlyNotice) {
      idOnlyNotice.style.display = state.nmrIdentityOnlyMode ? 'block' : 'none';
    }
  } catch (err) {
    console.warn('Erreur vérification éligibilité 50%:', err);
  }
}

function closeNewMatchRequestModal() {
  const modal = document.getElementById('modalNewMatchRequest');
  if (modal) modal.style.display = 'none';
  state.pendingTargetMatchPartnerId = null;
}

function _nmrDomKey(scopeKey) {
  return String(scopeKey || '').replace(/[^a-zA-Z0-9]/g, '_');
}

function updateNmrClassItemState(scopeKey) {
  const domKey = _nmrDomKey(scopeKey);
  const cb = document.querySelector(`input[name="nmrClass"][value="${scopeKey}"]`);
  const item = document.getElementById(`nmrItemClass_${domKey}`) || document.getElementById(`nmrItemClass${scopeKey}`);
  if (item && cb) {
    item.classList.toggle('disabled', !cb.checked);
    const btns = item.querySelectorAll('.nmr-btn-mode');
    btns.forEach(b => {
      b.disabled = !cb.checked;
      b.style.opacity = cb.checked ? '1' : '0.4';
      b.style.pointerEvents = cb.checked ? 'auto' : 'none';
    });
    const aiCb = document.getElementById(`nmrReqAi_${domKey}`) || document.getElementById(`nmrReqAi_${scopeKey}`);
    const privCb = document.getElementById(`nmrReqPriv_${domKey}`) || document.getElementById(`nmrReqPriv_${scopeKey}`);
    if (aiCb) aiCb.disabled = !cb.checked;
    if (privCb) privCb.disabled = !cb.checked;
  }
}

function toggleNmrAllOption(kind) {
  const attr = kind === 'private' ? 'data-nmr-priv' : 'data-nmr-ai';
  const selectedClasses = Array.from(document.querySelectorAll('input[name="nmrClass"]:checked:not(:disabled)')).map(cb => cb.value);
  if (selectedClasses.length === 0) return;
  const inputs = selectedClasses
    .map(cl => document.querySelector(`input[${attr}="${cl}"]`))
    .filter(Boolean);
  const allChecked = inputs.length > 0 && inputs.every(el => el.checked);
  inputs.forEach(el => {
    el.checked = !allChecked;
  });
}

function setNmrClassMode(scopeKey, mode) {
  const domKey = _nmrDomKey(scopeKey);
  const btnPct = document.getElementById(`nmrMode_${domKey}_pct`) || document.getElementById(`nmrMode_${scopeKey}_pct`);
  const btnDet = document.getElementById(`nmrMode_${domKey}_det`) || document.getElementById(`nmrMode_${scopeKey}_det`);
  if (btnPct && btnDet) {
    if (mode === 'percentage') {
      btnPct.classList.add('active');
      btnDet.classList.remove('active');
    } else {
      btnDet.classList.add('active');
      btnPct.classList.remove('active');
    }
  }
  const cb = document.querySelector(`input[name="nmrClass"][value="${scopeKey}"]`);
  if (cb && !cb.disabled && !cb.checked) {
    cb.checked = true;
    updateNmrClassItemState(scopeKey);
  }
}

function setNmrAllRestitution(mode) {
  const cbs = Array.from(document.querySelectorAll('input[name="nmrClass"]:not(:disabled)'));
  cbs.forEach(cb => setNmrClassMode(cb.value, mode));
}

function setNmrClassesPreset(preset) {
  const cbs = document.querySelectorAll('input[name="nmrClass"]');
  cbs.forEach(cb => {
    if (cb.disabled) {
      cb.checked = false;
      updateNmrClassItemState(cb.value);
      return;
    }
    const clAttr = cb.dataset.classe ? parseInt(cb.dataset.classe, 10) : parseInt(String(cb.value).split(':').pop(), 10);
    if (preset === 'standards') {
      cb.checked = (clAttr === 1 || clAttr === 2);
    } else if (preset === 'all') {
      cb.checked = true;
    }
    updateNmrClassItemState(cb.value);
  });
}

async function submitNewMatchRequest() {
  const partnerId = state.pendingTargetMatchPartnerId;
  const curProf = getActiveProfile();
  if (!curProf || !partnerId) {
    alert('Session expirée ou partenaire invalide.');
    return;
  }

  const cbs = Array.from(document.querySelectorAll('input[name="nmrClass"]:checked:not(:disabled)'));
  const selectedClasses = cbs.map(cb => String(cb.value).includes(':') ? String(cb.value) : parseInt(cb.value, 10));
  if (selectedClasses.length === 0 && !state.nmrIdentityOnlyMode) {
    alert('Veuillez cocher au moins un couple Jeu / Catégorie éligible (>= 50 % de réponses chez les deux membres).');
    return;
  }

  // RÈGLE DEMANDÉE : Le niveau de restitution + options IA & privées par couple Jeu/Catégorie
  const proposedRestitution = {};
  const proposedAiClasses = {};
  const proposedPrivateClasses = {};
  selectedClasses.forEach(cl => {
    const domKey = _nmrDomKey(cl);
    const btnDet = document.getElementById(`nmrMode_${domKey}_det`) || document.getElementById(`nmrMode_${cl}_det`);
    const isDet = btnDet && btnDet.classList.contains('active');
    proposedRestitution[String(cl)] = isDet ? 'detail' : 'percentage';
    const aiCb = document.getElementById(`nmrReqAi_${domKey}`) || document.getElementById(`nmrReqAi_${cl}`);
    const privCb = document.getElementById(`nmrReqPriv_${domKey}`) || document.getElementById(`nmrReqPriv_${cl}`);
    proposedAiClasses[String(cl)] = !!(aiCb && aiCb.checked);
    proposedPrivateClasses[String(cl)] = !!(privCb && privCb.checked);
  });

  const partner = (state.profiles || []).find(p => p.id === partnerId);
  const pPseudo = partner ? partner.pseudo : `Membre #${partnerId}`;

  const btnSubmit = document.getElementById('btnSubmitNewMatchRequest');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<span>⏳</span> Transmission en cours...';
  }

  try {
    const senderAllowAi = Object.values(proposedAiClasses).some(Boolean);
    const res = await fetch(`${API_BASE}/api/match-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_id: curProf.id,
        receiver_id: partnerId,
        proposed_classes: selectedClasses,
        proposed_restitution: proposedRestitution,
        proposed_ai_classes: proposedAiClasses,
        proposed_private_classes: proposedPrivateClasses,
        sender_allow_ai: senderAllowAi
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la transmission de la demande');

    showToast(`💌 Demande de match envoyée à ${pPseudo} avec succès !`);
    closeNewMatchRequestModal();
    await loadMatchRequests();
    renderMatchCandidates();

    // Basculer sur le sous-onglet des demandes envoyées
    switchMatchSubTab('sent');
  } catch (err) {
    alert('Erreur : ' + err.message);
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = '<span>💌</span> Envoyer la Demande de Match';
    }
  }
}

// ==========================================================================
// HISTORIQUE DES MATCHS AVEC UN ABONNÉ SPÉCIFIQUE
// ==========================================================================
async function openMatchesHistoryForProfile(partnerId) {
  const curProf = getActiveProfile();
  if (!curProf) return;

  const partner = (state.profiles || []).find(p => p.id === partnerId);
  if (!partner) {
    alert('Profil partenaire introuvable.');
    return;
  }

  state.activeHistoryPartnerId = partnerId;

  const modal = document.getElementById('modalSubscriberMatchHistory');
  const titleEl = document.getElementById('smhTitle');
  const subEl = document.getElementById('smhSubtitle');
  const avatarEl = document.getElementById('smhPartnerAvatar');
  const listEl = document.getElementById('smhMatchesList');

  if (titleEl) titleEl.textContent = `Historique des Matchs avec ${partner.pseudo}`;
  if (avatarEl) applyAvatarToElement(avatarEl, partner.pseudo, partner.avatar);

  if (listEl) {
    listEl.innerHTML = `<div style="text-align:center; padding:25px; color:var(--text-dim);">⏳ Chargement de l'historique des matchs...</div>`;
  }

  if (modal) modal.style.display = 'flex';

  try {
    const res = await fetch(`${API_BASE}/api/match-requests/history?p1=${curProf.id}&p2=${partnerId}`);
    if (!res.ok) throw new Error('Impossible de charger l\'historique des matchs.');
    const data = await res.json();
    const matches = data.matches || [];

    state.currentPartnerMatchesHistory = matches;

    if (subEl) {
      const idSuffix = isCurrentAdmin() ? ` (${formatAffId(partner.id)})` : '';
      subEl.textContent = `${matches.length} match${matches.length > 1 ? 's' : ''} réalisé${matches.length > 1 ? 's' : ''} d'un commun accord avec ${partner.pseudo}${idSuffix}`;
    }

    if (matches.length === 0) {
      if (listEl) {
        listEl.innerHTML = `
          <div style="text-align:center; padding:30px; background:rgba(255,255,255,0.03); border-radius:10px; border:1px dashed var(--border-color);">
            <div style="font-size:32px; margin-bottom:8px;">🤝</div>
            <strong style="color:var(--text-bright); font-size:14px;">Aucun match réalisé pour le moment</strong>
            <p style="font-size:12.5px; color:var(--text-dim); margin:4px 0 14px 0;">Vous n'avez pas encore validé de calcul d'affinité bilatérale avec ${partner.pseudo}.</p>
            <button type="button" class="btn btn-sm btn-primary" onclick="requestNewMatchFromHistory()">
              <span>💌</span> Proposer un premier Match
            </button>
          </div>
        `;
      }
      return;
    }

    const classeLabels = window.AFFINITY_CLASSE_LONG_LABELS;

    if (listEl) {
      listEl.innerHTML = matches.map((m, idx) => {
        const rawDate = m.responded_at || m.created_at;
        const d = new Date(rawDate);
        const dateFr = !isNaN(d.getTime()) 
          ? d.toLocaleDateString('fr-FR', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' })
          : 'Date inconnue';
        const timeFr = !isNaN(d.getTime()) 
          ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          : '';

        const score = m.score_global ?? (m.affinity_result ? m.affinity_result.score_global : 0);
        let scoreBadgeClass = 'b-high';
        if (score < 50) scoreBadgeClass = 'b-low';
        else if (score < 75) scoreBadgeClass = 'b-med';

        const classes = Array.isArray(m.validated_classes) ? m.validated_classes : [1, 2];
        const classesTags = classes.map(cl => `<span class="smh-class-tag">${classeLabels[cl] || `Catégorie ${cl}`}</span>`).join('');

        const isDetail = (m.validated_restitution === 'detail');
        const restBadge = isDetail 
          ? `<span class="smh-rest-badge detail" title="Validation complète : détail question par question">🔍 Détail question par question</span>`
          : `<span class="smh-rest-badge percentage" title="Validation : pourcentages par thématique et sujet">📊 Pourcentage (thématique &amp; sujet)</span>`;

        return `
          <div class="smh-match-card" onclick="displayMatchResultFromHistory(${m.id})">
            <div class="smh-mc-header">
              <div class="smh-mc-date-wrap">
                <span class="smh-mc-icon">📅</span>
                <div>
                  <div class="smh-mc-date">${dateFr} &agrave; ${timeFr}</div>
                  <div class="smh-mc-seq">Match #${matches.length - idx} &bull; ${restBadge}</div>
                </div>
              </div>
              <div class="smh-mc-score ${scoreBadgeClass}">
                <span class="score-num">${score}%</span>
                <span class="score-lbl">Affinité</span>
              </div>
            </div>

            <div class="smh-mc-classes">
              <span style="font-size:11.5px; color:var(--text-dim); margin-right:4px;">Catégories incluses :</span>
              ${classesTags}
            </div>

            <div class="smh-mc-footer">
              <span style="font-size:12px; color:var(--accent-teal); font-weight:600;">👉 Cliquez pour accéder au résultat complet</span>
              <button type="button" class="btn btn-xs btn-primary" onclick="event.stopPropagation(); displayMatchResultFromHistory(${m.id})">
                <span>📊</span> Voir le Résultat
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<div style="text-align:center; padding:20px; color:#f87171;">Erreur lors du chargement : ${err.message}</div>`;
    }
  }
}

function closeSubscriberMatchHistoryModal() {
  const modal = document.getElementById('modalSubscriberMatchHistory');
  if (modal) modal.style.display = 'none';
  state.activeHistoryPartnerId = null;
}

function requestNewMatchFromHistory() {
  const partnerId = state.activeHistoryPartnerId;
  closeSubscriberMatchHistoryModal();
  if (partnerId) {
    openNewMatchRequestModal(partnerId);
  }
}

// Clic sur un match : affiche immédiatement son résultat complet
// Clic sur un match dans l'historique abonné : ouvre la fenêtre modale dédiée
function displayMatchResultFromHistory(matchId) {
  const matches = state.currentPartnerMatchesHistory || [];
  const match = matches.find(m => m.id === matchId);
  if (!match || !match.affinity_result) {
    alert('Résultat de ce match introuvable.');
    return;
  }

  closeSubscriberMatchHistoryModal();

  // RÈGLE DEMANDÉE : C'est un clic sur une ligne de l'historique qui affiche une fenêtre spécifique avec les résultats
  openMatchResultsModal(match.affinity_result, {
    matchDate: match.responded_at || match.created_at,
    restitutionMode: match.validated_restitution || 'percentage',
    partnerPseudo: match.receiver_id === getActiveProfile()?.id ? match.sender_pseudo : match.receiver_pseudo,
    title: `Résultat du Match : ${match.sender_pseudo} ⇄ ${match.receiver_pseudo}`,
    subtitle: `Calcul d'affinité bilatérale validé d'un commun accord`
  });
}

// ==========================================================================
// FENÊTRE MODALE SPÉCIFIQUE DÉDIÉE DE RÉSULTATS DE MATCH
// ==========================================================================
function openMatchResultsModal(affinityResult, options = {}) {
  const modal = document.getElementById('modalMatchResultsView');
  if (!modal) return;

  const p1 = affinityResult.profile1 || {};
  const p2 = affinityResult.profile2 || {};
  const p1Pseudo = p1.pseudo || 'Membre 1';
  const p2Pseudo = p2.pseudo || 'Membre 2';

  const titleEl = document.getElementById('mrvTitle');
  const subEl = document.getElementById('mrvSubtitle');
  const badgeEl = document.getElementById('mrvBadgeType');

  if (titleEl) {
    titleEl.textContent = options.title || `Rapport d'Affinité : ${p1Pseudo} ⇄ ${p2Pseudo}`;
  }
  if (subEl) {
    const dStr = options.matchDate ? new Date(options.matchDate).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
    subEl.textContent = options.subtitle || `Calcul élective bilatérale &bull; Enregistré le ${dStr}`;
  }

  if (badgeEl) {
    if (options.isDiscreet) {
      badgeEl.style.display = 'inline-block';
      badgeEl.className = 'role-badge badge-discreet';
      badgeEl.textContent = '🕵️ Match discret Admin';
    } else {
      badgeEl.style.display = 'none';
    }
  }

  // Rendu des graphiques et scores dans le container situé dans la modale
  state.lastAffinityResult = affinityResult;
  renderAffinityResults(affinityResult, options);

  modal.style.display = 'flex';
}

function closeMatchResultsModal() {
  const modal = document.getElementById('modalMatchResultsView');
  if (modal) modal.style.display = 'none';
}

function viewAcceptedMatchResult(affinityResult, options = {}) {
  // Rediriger systématiquement vers la fenêtre dédiée
  openMatchResultsModal(affinityResult, options);
}

async function sendMatchRequest() {
  const p1Id = parseInt(document.getElementById('affProfile1')?.value, 10);
  const p2Id = parseInt(document.getElementById('affProfile2')?.value, 10);

  if (p1Id === p2Id) {
    alert('Veuillez sélectionner un autre profil que le vôtre pour envoyer une demande de match.');
    return;
  }
  openNewMatchRequestModal(p2Id);
}

async function loadMatchRequests() {
  if (!state.activeProfileId) return;
  try {
    const res = await fetch(`${API_BASE}/api/profiles/${state.activeProfileId}/match-requests`);
    if (!res.ok) return;
    const data = await res.json();
    state.matchRequests = data;
    state.myAcceptedMatches = [
      ...(data.received || []).filter(r => r.status === 'accepted'),
      ...(data.sent || []).filter(s => s.status === 'accepted')
    ];
    renderMatchRequests(data);
  } catch (err) {
    console.error('Erreur chargement match requests:', err);
  }
}

function switchMatchSubTab(tab) {
  const btnRec = document.getElementById('btnTabReceivedMatches') || document.getElementById('btnTabRequestsReceived');
  const btnSent = document.getElementById('btnTabSentMatches') || document.getElementById('btnTabRequestsSent');
  const paneRec = document.getElementById('paneReceivedMatches') || document.getElementById('requestsReceivedPanel');
  const paneSent = document.getElementById('paneSentMatches') || document.getElementById('requestsSentPanel');

  if (tab === 'received') {
    btnRec?.classList.add('active');
    btnSent?.classList.remove('active');
    if (paneRec) paneRec.style.display = 'block';
    if (paneSent) paneSent.style.display = 'none';
  } else {
    btnSent?.classList.add('active');
    btnRec?.classList.remove('active');
    if (paneSent) paneSent.style.display = 'block';
    if (paneRec) paneRec.style.display = 'none';
  }
}

function safeScopeKey(cl) {
  return String(cl).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function formatMatchScopeLabel(cl) {
  const s = String(cl || '');
  const labels = window.AFFINITY_CLASSE_LONG_LABELS || {};
  if (s.includes(':')) {
    const [pkStr, clStr] = s.split(':');
    const pkObj = (state.packs || []).find(p => Number(p.id) === Number(pkStr));
    const pkName = pkObj ? pkObj.nom : `Jeu ${pkStr}`;
    const clName = labels[clStr] || `Catégorie ${clStr}`;
    return `${pkName} • ${clName}`;
  }
  return labels[s] || `Catégorie ${s}`;
}

function formatMatchScopeShortLabel(cl) {
  const s = String(cl || '');
  if (s.includes(':')) {
    const [pkStr, clStr] = s.split(':');
    return `J${pkStr}-C${clStr}`;
  }
  return `C${s}`;
}

function setReqClassMode(requestId, classId, mode) {
  const k = safeScopeKey(classId);
  const btnPct = document.getElementById(`btnReqModePct_${requestId}_${k}`);
  const btnDet = document.getElementById(`btnReqModeDet_${requestId}_${k}`);
  if (btnPct && btnDet) {
    if (mode === 'percentage') {
      btnPct.classList.add('active');
      btnDet.classList.remove('active');
    } else {
      btnDet.classList.add('active');
      btnPct.classList.remove('active');
    }
  }
}

function toggleReqClassRow(requestId, classId) {
  const k = safeScopeKey(classId);
  const cb = document.querySelector(`input[name="reqClass_${requestId}"][value="${classId}"]`);
  const btnPct = document.getElementById(`btnReqModePct_${requestId}_${k}`);
  const btnDet = document.getElementById(`btnReqModeDet_${requestId}_${k}`);
  const aiCb = document.getElementById(`reqAiClass_${requestId}_${k}`);
  const privCb = document.getElementById(`reqPrivClass_${requestId}_${k}`);
  if (cb && btnPct && btnDet) {
    btnPct.disabled = !cb.checked;
    btnDet.disabled = !cb.checked;
    btnPct.style.opacity = cb.checked ? '1' : '0.4';
    btnDet.style.opacity = cb.checked ? '1' : '0.4';
  }
  if (cb) {
    if (aiCb) {
      aiCb.disabled = !cb.checked;
      if (!cb.checked) aiCb.checked = false;
    }
    if (privCb) {
      privCb.disabled = !cb.checked;
      if (!cb.checked) privCb.checked = false;
    }
    syncReqGlobalAiState(requestId);
  }
}

function toggleAllReqAiClasses(requestId, checked) {
  document.querySelectorAll(`input[name="reqAiClass_${requestId}"]`).forEach(aiCb => {
    const classId = aiCb.value;
    const clsCb = document.querySelector(`input[name="reqClass_${requestId}"][value="${classId}"]`);
    if (!clsCb || clsCb.checked) {
      aiCb.checked = !!checked;
    }
  });
}

function syncReqGlobalAiState(requestId) {
  const globalCb = document.getElementById(`reqAllowAi_${requestId}`);
  if (!globalCb) return;
  const anyChecked = Array.from(document.querySelectorAll(`input[name="reqAiClass_${requestId}"]`)).some(el => el.checked);
  globalCb.checked = anyChecked;
}

function parseRestitutionField(rawVal) {
  if (rawVal && typeof rawVal === 'object') {
    return { obj: rawVal, defMode: 'percentage' };
  }
  if (typeof rawVal === 'string') {
    const trimmed = rawVal.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          return { obj: parsed, defMode: 'percentage' };
        }
      } catch (e) { /* ignore */ }
    }
    return { obj: {}, defMode: trimmed.toLowerCase() === 'detail' ? 'detail' : 'percentage' };
  }
  return { obj: {}, defMode: 'percentage' };
}

function renderMatchRequests(data) {
  const receivedList = document.getElementById('listReceivedMatches') || document.getElementById('matchRequestsReceivedList');
  const sentList = document.getElementById('listSentMatches') || document.getElementById('matchRequestsSentList');
  const countReceivedBadge = document.getElementById('badgeCountReceived') || document.getElementById('countRequestsReceivedBadge');
  const countSentBadge = document.getElementById('badgeCountSent') || document.getElementById('countRequestsSentBadge');

  const received = data.received || [];
  const sent = data.sent || [];

  // Regrouper par partenaire TOUS onglets confondus (received + sent) :
  // seul le match le plus récent avec un partenaire apparaît par défaut, dans son onglet d'origine.
  const combinedReqs = [
    ...received.map(r => ({ item: r, dir: 'received', partnerId: String(r.sender_id) })),
    ...sent.map(s => ({ item: s, dir: 'sent', partnerId: String(s.receiver_id) }))
  ].sort((a, b) => {
    const da = String(a.item.created_at || a.item.responded_at || '');
    const db = String(b.item.created_at || b.item.responded_at || '');
    if (db !== da) return db.localeCompare(da);
    return Number(b.item.id) - Number(a.item.id);
  });

  const seenPartners = new Set();
  const recSplit = { latest: [], history: [] };
  const sentSplit = { latest: [], history: [] };
  combinedReqs.forEach(entry => {
    const targetSplit = entry.dir === 'received' ? recSplit : sentSplit;
    if (!seenPartners.has(entry.partnerId)) {
      seenPartners.add(entry.partnerId);
      targetSplit.latest.push(entry.item);
    } else {
      targetSplit.history.push(entry.item);
    }
  });

  const pendingReceived = recSplit.latest.filter(r => r.status === 'pending');
  if (countReceivedBadge) countReceivedBadge.textContent = pendingReceived.length ? `${pendingReceived.length}` : '0';
  if (countSentBadge) countSentBadge.textContent = sentSplit.latest.length ? `${sentSplit.latest.length}` : '0';
  updateNavAffinityPendingBadge(pendingReceived.length);

  const classeLabels = window.AFFINITY_CLASSE_LONG_LABELS;
  const receivedVisible = window._showReceivedMatchHistory ? [...recSplit.latest, ...recSplit.history] : recSplit.latest;
  const sentVisible = window._showSentMatchHistory ? [...sentSplit.latest, ...sentSplit.history] : sentSplit.latest;

  // 1. Demandes Reçues (Destinataire : validation complète ou partielle par catégorie)
  if (receivedList) {
    if (received.length === 0) {
      receivedList.innerHTML = '<div class="empty-requests-msg">📬 Vous n\'avez reçu aucune demande de match pour le moment.</div>';
    } else {
      const histBtnHtml = recSplit.history.length > 0
        ? `<div style="display:flex; justify-content:flex-end; margin-bottom:10px;">
            <button type="button" class="btn btn-xs btn-outline" onclick="toggleReceivedMatchHistory()">
              ${window._showReceivedMatchHistory ? '🔼 Masquer l’historique' : `📜 Historique (${recSplit.history.length} ancien${recSplit.history.length > 1 ? 's' : ''})`}
            </button>
          </div>`
        : '';
      const emptyLatestMsg = receivedVisible.length === 0
        ? '<div class="empty-requests-msg" style="padding:14px;">📬 Aucun match récent dans les demandes reçues — consultez <strong>Demandes Envoyées</strong> ou cliquez sur <strong>Historique</strong>.</div>'
        : '';
      receivedList.innerHTML = histBtnHtml + emptyLatestMsg + receivedVisible.map(req => {
        const isPending = req.status === 'pending';
        const isAccepted = req.status === 'accepted';
        const isDeclined = req.status === 'declined';

        const statusLabel = isPending 
          ? '<span class="mrc-status-badge pending">⏳ En attente de votre validation</span>' 
          : (isAccepted 
              ? '<span class="mrc-status-badge accepted">✅ Match Accepté &amp; Réalisé</span>' 
              : '<span class="mrc-status-badge declined">❌ Refusée</span>');

        const proposedClasses = Array.isArray(req.proposed_classes) ? req.proposed_classes : [1, 2];
        const validatedClasses = Array.isArray(req.validated_classes) ? req.validated_classes : proposedClasses;

        // Dictionnaire des modes proposés par catégorie
        const parsedPropRest = parseRestitutionField(req.proposed_restitution);
        const proposedRestObj = parsedPropRest.obj;
        const defaultProposedMode = parsedPropRest.defMode;

        // Lignes de configuration par catégorie
        const propAiMap = (typeof req.proposed_ai_classes === 'object' && req.proposed_ai_classes !== null) ? req.proposed_ai_classes : {};
        const propPrivMap = (typeof req.proposed_private_classes === 'object' && req.proposed_private_classes !== null) ? req.proposed_private_classes : {};
        const hasGranularAiProposal = Object.keys(propAiMap).length > 0;
        const valAiMap = (typeof req.validated_ai_classes === 'object' && req.validated_ai_classes !== null) ? req.validated_ai_classes : {};
        const valPrivMap = (typeof req.validated_private_classes === 'object' && req.validated_private_classes !== null) ? req.validated_private_classes : {};

        let classesConfigHtml = '';
        let anyInitialAiChecked = false;
        if (isPending) {
          classesConfigHtml = proposedClasses.map(cl => {
            const clStr = String(cl);
            const clKey = safeScopeKey(clStr);
            const clArg = clStr.replace(/'/g, "\\'");
            const propMode = proposedRestObj[clStr] || defaultProposedMode;
            const propModeLabel = propMode === 'detail' ? '🔍 Détail' : '📊 %';
            const aiRequested = !!propAiMap[clStr];
            const privRequested = !!propPrivMap[clStr];
            const aiDefaultChecked = hasGranularAiProposal ? aiRequested : true;
            if (aiDefaultChecked) anyInitialAiChecked = true;
            return `
              <div class="mrc-class-config-row" style="padding:9px 12px; background:rgba(255,255,255,0.02); border-radius:8px; margin-bottom:7px; border:1px solid rgba(255,255,255,0.06);">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                  <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer; margin:0; flex:1; flex-wrap:wrap;">
                    <input type="checkbox" name="reqClass_${req.id}" value="${escapeHtml(clStr)}" checked style="accent-color:var(--accent-teal);" onchange="toggleReqClassRow(${req.id}, '${clArg}')">
                    <span style="color:var(--text-bright); font-weight:600;">${escapeHtml(formatMatchScopeLabel(clStr))}</span>
                    <span class="mrc-req-flag mode" title="Mode de restitution demandé par ${escapeHtml(req.sender_pseudo)}">Demandé : ${propModeLabel}</span>
                  </label>
                  <div class="nmr-rest-group" style="display:flex; gap:3px;">
                    <button type="button" class="btn btn-xs nmr-btn-mode ${propMode === 'percentage' ? 'active' : ''}" id="btnReqModePct_${req.id}_${clKey}" title="Afficher uniquement les scores en % par thématique et sujet (sans révéler les réponses)" onclick="setReqClassMode(${req.id}, '${clArg}', 'percentage')">📊 %</button>
                    <button type="button" class="btn btn-xs nmr-btn-mode ${propMode === 'detail' ? 'active' : ''}" id="btnReqModeDet_${req.id}_${clKey}" title="Afficher le détail et la comparaison question par question" onclick="setReqClassMode(${req.id}, '${clArg}', 'detail')">🔍 Détail</button>
                  </div>
                </div>
                <div class="mrc-class-perms">
                  <label class="nmr-perm-pill nmr-perm-ai">
                    <input type="checkbox" id="reqAiClass_${req.id}_${clKey}" name="reqAiClass_${req.id}" value="${escapeHtml(clStr)}" ${aiDefaultChecked ? 'checked' : ''} onchange="syncReqGlobalAiState(${req.id})">
                    <span>🤖 Autoriser questions IA</span>
                    ${aiRequested ? '<span class="mrc-req-flag ai">Demandé</span>' : ''}
                  </label>
                  <label class="nmr-perm-pill nmr-perm-priv">
                    <input type="checkbox" id="reqPrivClass_${req.id}_${clKey}" name="reqPrivClass_${req.id}" value="${escapeHtml(clStr)}" ${privRequested ? 'checked' : ''}>
                    <span>🔓 Autoriser mes réponses privées</span>
                    ${privRequested ? '<span class="mrc-req-flag priv">⚠️ Demandé</span>' : ''}
                  </label>
                </div>
              </div>
            `;
          }).join('');
        } else {
          // Accord déjà conclu (ou refusé)
          const parsedValRest = parseRestitutionField(req.validated_restitution);
          const validatedRestObj = parsedValRest.obj;
          const defaultValMode = parsedValRest.defMode;
          const hasGranularValAi = Object.keys(valAiMap).length > 0;

          classesConfigHtml = validatedClasses.map(cl => {
            const valMode = validatedRestObj[String(cl)] || defaultValMode;
            const modeBadge = valMode === 'detail' 
              ? '<span class="smh-rest-badge detail" style="font-size:11px;">🔍 Détail</span>' 
              : '<span class="smh-rest-badge percentage" style="font-size:11px;">📊 %</span>';
            const aiOk = isAccepted
              ? (req.i_allow_ai !== false && (hasGranularValAi ? !!valAiMap[String(cl)] : true))
              : !!propAiMap[String(cl)];
            const privOk = isAccepted
              ? !!valPrivMap[String(cl)]
              : !!propPrivMap[String(cl)];
            const aiBadge = aiOk ? '<span class="mrc-perm-badge ai">🤖 IA</span>' : '';
            const privBadge = privOk ? '<span class="mrc-perm-badge priv">🔓 Privées</span>' : '';
            return `
              <span class="mrc-tag selected" style="display:inline-flex; align-items:center; gap:6px; margin-right:6px; margin-bottom:6px;">
                <span>${escapeHtml(formatMatchScopeLabel(cl))}</span>
                ${modeBadge}
                ${aiBadge}
                ${privBadge}
              </span>
            `;
          }).join('');
        }

        const distText = req.distance_km !== null 
          ? `🚗 ${req.distance_km} km (${req.sender_ville || '?'} ⇄ ${req.my_ville || '?'})`
          : `📍 ${req.sender_ville || 'Ville non renseignée'}`;

        return `
          <div class="match-request-card" id="matchReqCard_${req.id}">
            <div class="mrc-top">
              <div class="mrc-user-info">
                <div class="mrc-avatar">${renderAvatarInnerHtml(req.sender_pseudo, req.sender_avatar)}</div>
                <div class="mrc-meta">
                  <h4>${req.sender_pseudo} ${isCurrentAdmin() ? `<span class="tpc-aff-id">${formatAffId(req.sender_id)}</span>` : ''} ${getIaBadgeHtml((state.profiles || []).find(p => p.id === req.sender_id) || { pseudo: req.sender_pseudo }, true)}</h4>
                  <div class="mrc-subtext">${distText} &bull; Demande reçue le ${new Date(req.created_at).toLocaleDateString()}</div>
                </div>
              </div>
              <div>${statusLabel}</div>
            </div>

            <!-- Validation des classes et du mode de restitution individuel -->
            <div class="mrc-classes-scope" style="margin-top:14px;">
              <span class="mrc-scope-lbl" style="display:block; margin-bottom:8px;">
                ${isPending 
                  ? 'Catégories proposées (cochez les catégories autorisées et ajustez 📊 % ou 🔍 Détail pour chacune) :' 
                  : 'Périmètres de questionnaires validés :'}
              </span>
              <div class="mrc-classes-list-box" id="reqClassesBox_${req.id}">
                ${classesConfigHtml}
              </div>
            </div>

            ${isPending ? `
              <div class="mrc-actions-row" style="margin-top:14px;">
                <button class="btn btn-sm btn-outline" onclick="respondMatchRequestAction(${req.id}, 'declined')">
                  ❌ Décliner
                </button>
                <button class="btn btn-sm btn-gradient" onclick="respondMatchRequestAction(${req.id}, 'accepted')">
                  ✅ Valider le Match (avec ces réglages)
                </button>
              </div>
            ` : ''}

            ${isAccepted ? `
              <div style="margin-top:10px; padding:8px 12px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0; font-size:12px; color:var(--text-main);">
                  <input type="checkbox" ${req.i_allow_ai !== false ? 'checked' : ''} onchange="toggleMatchAiPermission(${req.id}, this.checked)" style="accent-color:#10b981;">
                  <span>🤖 Autoriser <strong>${escapeHtml(req.sender_pseudo)}</strong> à me poser des questions via IA</span>
                </label>
                ${req.partner_allows_ai !== false
                  ? `<span style="font-size:11.5px; color:#34d399;">✅ ${escapeHtml(req.sender_pseudo)} autorise vos questions IA</span>`
                  : `<span style="font-size:11.5px; color:#fbbf24;">🔒 ${escapeHtml(req.sender_pseudo)} n'autorise pas les questions IA</span>`}
              </div>
            ` : ''}

            ${isAccepted && req.affinity_result ? `
              <div class="mrc-actions-row" style="justify-content: space-between; align-items:center; margin-top:14px; flex-wrap:wrap; gap:8px;">
                <span style="font-size:13px; color:var(--accent-emerald); font-weight:700;">
                  🎉 Affinité calculée : ${req.affinity_result.score_global}%
                </span>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${req.partner_allows_ai !== false ? `
                    <button type="button" class="btn btn-sm btn-outline" style="border-color:rgba(16,185,129,0.45); color:#34d399;" onclick="focusSubscriberAiOnMatch(${req.id}, ${req.sender_id})">
                      💞 Poser des questions (Mes Affinités)
                    </button>
                  ` : ''}
                  <button class="btn btn-sm btn-primary" onclick="openMatchResultsModal(state.myAcceptedMatches.find(m => m.id === ${req.id})?.affinity_result || ${JSON.stringify(req.affinity_result).replace(/"/g, '&quot;')}, { title: 'Résultat du Match : ${escapeHtml(String(req.sender_pseudo || 'Vous')).replace(/'/g, "\\'")} ⇄ ${escapeHtml(String(req.receiver_pseudo || getActiveProfile()?.pseudo || 'Vous')).replace(/'/g, "\\'")}', subtitle: 'Accord bilatéral validé' })">
                    📊 Voir le rapport complet dans la fenêtre dédiée
                  </button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }
    // Si l'onglet Demandes Reçues n'a aucun match récent mais Demandes Envoyées oui, afficher directement Demandes Envoyées
    if (recSplit.latest.length === 0 && sentSplit.latest.length > 0 && !window._showReceivedMatchHistory) {
      const btnRec = document.getElementById('btnTabReceivedMatches') || document.getElementById('btnTabRequestsReceived');
      if (btnRec && btnRec.classList.contains('active')) {
        switchMatchSubTab('sent');
      }
    } else if (sentSplit.latest.length === 0 && recSplit.latest.length > 0 && !window._showSentMatchHistory) {
      const btnSent = document.getElementById('btnTabSentMatches') || document.getElementById('btnTabRequestsSent');
      if (btnSent && btnSent.classList.contains('active')) {
        switchMatchSubTab('received');
      }
    }
  }

  // 2. Demandes Envoyées
  if (sentList) {
    if (sent.length === 0) {
      sentList.innerHTML = '<div class="empty-requests-msg">📤 Vous n\'avez envoyé aucune demande de match.</div>';
    } else {
      const sentHistBtnHtml = sentSplit.history.length > 0
        ? `<div style="display:flex; justify-content:flex-end; margin-bottom:10px;">
            <button type="button" class="btn btn-xs btn-outline" onclick="toggleSentMatchHistory()">
              ${window._showSentMatchHistory ? '🔼 Masquer l’historique' : `📜 Historique (${sentSplit.history.length} ancien${sentSplit.history.length > 1 ? 's' : ''})`}
            </button>
          </div>`
        : '';
      sentList.innerHTML = sentHistBtnHtml + sentVisible.map(req => {
        const isPending = req.status === 'pending';
        const isAccepted = req.status === 'accepted';
        const isDeclined = req.status === 'declined';

        const statusLabel = isPending 
          ? '<span class="mrc-status-badge pending">⏳ En attente de validation</span>' 
          : (isAccepted 
              ? '<span class="mrc-status-badge accepted">✅ Accepté par le destinataire</span>' 
              : '<span class="mrc-status-badge declined">❌ Refusée</span>');

        const rawClassesToShow = isAccepted ? req.validated_classes : req.proposed_classes;
        const classesToShow = Array.isArray(rawClassesToShow) ? rawClassesToShow : [1, 2];
        const parsedSentRest = parseRestitutionField(isAccepted ? req.validated_restitution : req.proposed_restitution);
        const restObj = parsedSentRest.obj;
        const defaultMode = parsedSentRest.defMode;

        const sentAiMap = isAccepted
          ? ((typeof req.validated_ai_classes === 'object' && req.validated_ai_classes !== null) ? req.validated_ai_classes : {})
          : ((typeof req.proposed_ai_classes === 'object' && req.proposed_ai_classes !== null) ? req.proposed_ai_classes : {});
        const sentPrivMap = isAccepted
          ? ((typeof req.validated_private_classes === 'object' && req.validated_private_classes !== null) ? req.validated_private_classes : {})
          : ((typeof req.proposed_private_classes === 'object' && req.proposed_private_classes !== null) ? req.proposed_private_classes : {});
        const hasSentGranularAi = Object.keys(sentAiMap).length > 0;

        const classesHtml = (classesToShow || [1, 2]).map(cl => {
          const mode = restObj[String(cl)] || defaultMode;
          const modeBadge = mode === 'detail' 
            ? '<span class="smh-rest-badge detail" style="font-size:11px;">🔍 Détail</span>' 
            : '<span class="smh-rest-badge percentage" style="font-size:11px;">📊 %</span>';
          const aiAuthorized = isAccepted
            ? (req.partner_allows_ai !== false && (hasSentGranularAi ? !!sentAiMap[String(cl)] : true))
            : !!sentAiMap[String(cl)];
          const privAuthorized = !!sentPrivMap[String(cl)];
          const aiBadge = aiAuthorized ? `<span class="mrc-perm-badge ai">${isAccepted ? '🤖 IA' : '🤖 Questions IA'}</span>` : '';
          const privBadge = privAuthorized ? `<span class="mrc-perm-badge priv">${isAccepted ? '🔓 Privées' : '🔓 Voir réponses privées'}</span>` : '';
          return `
            <span class="mrc-tag ${isAccepted ? 'selected' : ''}" style="display:inline-flex; align-items:center; gap:6px; margin-right:6px; margin-bottom:6px;">
              <span>${escapeHtml(formatMatchScopeLabel(cl))}</span>
              ${modeBadge}
              ${aiBadge}
              ${privBadge}
            </span>
          `;
        }).join('');

        const distText = req.distance_km !== null 
          ? `🚗 ${req.distance_km} km (${req.my_ville || '?'} ⇄ ${req.receiver_ville || '?'})`
          : `📍 ${req.receiver_ville || 'Ville non renseignée'}`;

        return `
          <div class="match-request-card" id="matchReqSentCard_${req.id}">
            <div class="mrc-top">
              <div class="mrc-user-info">
                <div class="mrc-avatar">${renderAvatarInnerHtml(req.receiver_pseudo, req.receiver_avatar)}</div>
                <div class="mrc-meta">
                  <h4>${req.receiver_pseudo} ${isCurrentAdmin() ? `<span class="tpc-aff-id">${formatAffId(req.receiver_id)}</span>` : ''} ${getIaBadgeHtml((state.profiles || []).find(p => p.id === req.receiver_id) || { pseudo: req.receiver_pseudo }, true)}</h4>
                  <div class="mrc-subtext">${distText} &bull; Envoyée le ${new Date(req.created_at).toLocaleDateString()}</div>
                </div>
              </div>
              <div>${statusLabel}</div>
            </div>

            <div class="mrc-classes-scope" style="margin-top:12px;">
              <span class="mrc-scope-lbl">${isAccepted ? 'Périmètres validés d\'un commun accord :' : 'Périmètres de questions demandés :'}</span>
              <div class="mrc-classes-tags" style="margin-top:6px;">
                ${classesHtml}
              </div>
            </div>

            ${isAccepted ? `
              <div style="margin-top:10px; padding:8px 12px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0; font-size:12px; color:var(--text-main);">
                  <input type="checkbox" ${req.i_allow_ai !== false ? 'checked' : ''} onchange="toggleMatchAiPermission(${req.id}, this.checked)" style="accent-color:#10b981;">
                  <span>🤖 Autoriser <strong>${escapeHtml(req.receiver_pseudo)}</strong> à me poser des questions via IA</span>
                </label>
                ${req.partner_allows_ai !== false
                  ? `<span style="font-size:11.5px; color:#34d399;">✅ ${escapeHtml(req.receiver_pseudo)} autorise vos questions IA</span>`
                  : `<span style="font-size:11.5px; color:#fbbf24;">🔒 ${escapeHtml(req.receiver_pseudo)} n'autorise pas les questions IA</span>`}
              </div>
            ` : ''}

            ${isAccepted && req.affinity_result ? `
              <div class="mrc-actions-row" style="justify-content: space-between; align-items:center; margin-top:14px; flex-wrap:wrap; gap:8px;">
                <span style="font-size:13px; color:var(--accent-cyan); font-weight:700;">
                  🎉 Match Validé &bull; Score d'affinité : ${req.affinity_result.score_global}%
                </span>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${req.partner_allows_ai !== false ? `
                    <button type="button" class="btn btn-sm btn-outline" style="border-color:rgba(16,185,129,0.45); color:#34d399;" onclick="focusSubscriberAiOnMatch(${req.id}, ${req.receiver_id})">
                      💞 Poser des questions (Mes Affinités)
                    </button>
                  ` : ''}
                  <button class="btn btn-sm btn-gradient" onclick="openMatchResultsModal(state.myAcceptedMatches.find(m => m.id === ${req.id})?.affinity_result || ${JSON.stringify(req.affinity_result).replace(/"/g, '&quot;')}, { title: 'Résultat du Match : ${req.receiver_pseudo}', subtitle: 'Demande acceptée' })">
                    📊 Découvrir le rapport dans la fenêtre dédiée
                  </button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }
  }

  refreshSubscriberAiMatchSelector();
}

async function respondMatchRequestAction(requestId, action) {
  let validatedClasses = [1, 2];
  let validatedRestitution = {};
  let validatedAiClasses = {};
  let validatedPrivateClasses = {};

  if (action === 'accepted') {
    const cbs = Array.from(document.querySelectorAll(`input[name="reqClass_${requestId}"]`));
    const selected = cbs.filter(cb => cb.checked).map(cb => {
      const v = String(cb.value || '').trim();
      return v.includes(':') ? v : parseInt(v, 10);
    });
    if (selected.length === 0) {
      alert('Veuillez cocher au moins une catégorie de questions à inclure dans le calcul.');
      return;
    }
    validatedClasses = selected;

    // RÈGLE DEMANDÉE : Le niveau de restitution + droits IA / Privées par catégorie (ou couple Jeu:Catégorie)
    validatedClasses.forEach(cl => {
      const clStr = String(cl);
      const clKey = safeScopeKey(clStr);
      const btnDet = document.getElementById(`btnReqModeDet_${requestId}_${clKey}`);
      const isDet = btnDet && btnDet.classList.contains('active');
      validatedRestitution[clStr] = isDet ? 'detail' : 'percentage';

      const aiCb = document.getElementById(`reqAiClass_${requestId}_${clKey}`);
      const privCb = document.getElementById(`reqPrivClass_${requestId}_${clKey}`);
      validatedAiClasses[clStr] = !!(aiCb && aiCb.checked);
      validatedPrivateClasses[clStr] = !!(privCb && privCb.checked);
    });
  }

  try {
    const allowAiCb = document.getElementById(`reqAllowAi_${requestId}`);
    const hasAiChecks = Object.keys(validatedAiClasses).length > 0;
    const anyAiClassChecked = Object.values(validatedAiClasses).some(Boolean);
    const receiverAllowAi = allowAiCb
      ? (!!allowAiCb.checked && (!hasAiChecks || anyAiClassChecked))
      : (!hasAiChecks || anyAiClassChecked);
    const res = await fetch(`${API_BASE}/api/match-requests/${requestId}/respond`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        validated_classes: validatedClasses,
        validated_restitution: validatedRestitution,
        validated_ai_classes: validatedAiClasses,
        validated_private_classes: validatedPrivateClasses,
        receiver_allow_ai: receiverAllowAi
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la réponse');

    showToast(action === 'accepted' ? '🎉 Match validé avec succès ! Les résultats sont prêts.' : 'Demande déclinée.');
    await loadMatchRequests();
    renderMatchCandidates();
    refreshDashboardPendingHighlights();

    if (action === 'accepted' && data.affinity_result) {
      openMatchResultsModal(data.affinity_result, {
        title: '🎉 Match Réalisé d\'un Commun Accord',
        subtitle: 'Validation bilatérale des périmètres de calcul',
        restitutionMode: validatedRestitution
      });
    }
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

// ==========================================================================
// ESPACE SUPERVISEUR ADMINISTRATEUR DES MATCHS & MATCHS DISCRETS
// ==========================================================================

function populateAdminDiscreetProfileSelectors() {
  const p1Select = document.getElementById('selectAdminDiscreetP1');
  const p2Select = document.getElementById('selectAdminDiscreetP2');
  if (!p1Select || !p2Select) return;

  const profiles = state.profiles || [];
  // RÈGLE DEMANDÉE : Il peut demander un match entre deux abonnés ou invités sans que ceux-ci en soit informé
  const eligible = profiles.filter(p => p.role === 'subscriber' || p.role === 'guest');

  const optionsHtml = eligible.map(p => {
    const roleBadge = (p.role === 'subscriber' ? '⭐ Abonné' : '👤 Invité') + getRoleTextSuffix(p);
    const loc = p.habite_commune || p.ville || 'Localisation non renseignée';
    return `<option value="${p.id}">[${formatAffId(p.id)}] ${p.pseudo} (${roleBadge} &bull; ${loc})</option>`;
  }).join('');

  p1Select.innerHTML = `<option value="">-- Sélectionnez le premier membre --</option>` + optionsHtml;
  p2Select.innerHTML = `<option value="">-- Sélectionnez le second membre --</option>` + optionsHtml;

  // Pré-sélectionner Alyssa et AR30 si disponibles
  const ar30 = eligible.find(p => p.pseudo.toLowerCase() === 'ar30');
  const alyssa = eligible.find(p => p.pseudo.toLowerCase() === 'alyssa');
  if (ar30) p1Select.value = ar30.id;
  if (alyssa) p2Select.value = alyssa.id;
}

async function loadAdminSupervisionMatches() {
  if (!isCurrentAdmin()) return;

  const listEl = document.getElementById('adminSupervisionMatchesList');
  if (listEl) {
    listEl.innerHTML = `<div style="text-align:center; padding:25px; color:var(--text-dim);">⏳ Chargement de l'ensemble des matchs...</div>`;
  }

  try {
    const res = await fetch(`${API_BASE}/api/admin/subscriber-match-requests`);
    if (!res.ok) throw new Error('Impossible de charger les matchs');
    const data = await res.json();
    const reqs = data.requests || [];

    state.adminSupervisionMatches = reqs;

    // Compteurs
    const countAll = reqs.length;
    const countDiscreet = reqs.filter(r => r.is_admin_discreet === 1).length;
    const countSub = countAll - countDiscreet;

    const elCountAll = document.getElementById('adminSupervisionCountAll');
    const elCountDiscreet = document.getElementById('adminSupervisionCountDiscreet');
    const elCountSub = document.getElementById('adminSupervisionCountSubscriber');

    if (elCountAll) elCountAll.textContent = `${countAll}`;
    if (elCountDiscreet) elCountDiscreet.textContent = `${countDiscreet}`;
    if (elCountSub) elCountSub.textContent = `${countSub}`;

    filterAdminSupervisionMatches();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<div style="text-align:center; padding:20px; color:#ef4444;">Erreur lors du chargement : ${err.message}</div>`;
    }
  }
}

function filterAdminSupervisionMatches() {
  const filterVal = document.getElementById('selectAdminMatchFilter')?.value || 'ALL';
  const allMatches = state.adminSupervisionMatches || [];

  let filtered = allMatches;
  if (filterVal === 'discreet') {
    filtered = allMatches.filter(r => r.is_admin_discreet === 1);
  } else if (filterVal === 'accepted') {
    filtered = allMatches.filter(r => r.status === 'accepted');
  } else if (filterVal === 'pending') {
    filtered = allMatches.filter(r => r.status === 'pending');
  } else if (filterVal === 'declined') {
    filtered = allMatches.filter(r => r.status === 'declined');
  }

  renderAdminSupervisionTable(filtered);
}

function renderAdminSupervisionTable(matches) {
  const listEl = document.getElementById('adminSupervisionMatchesList');
  if (!listEl) return;

  if (!matches || matches.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:35px; background:rgba(255,255,255,0.02); border-radius:10px; border:1px dashed var(--border-color);">
        <div style="font-size:32px; margin-bottom:8px;">🔍</div>
        <strong style="color:var(--text-bright); font-size:14px;">Aucun match correspondant au filtre sélectionné</strong>
        <p style="font-size:12px; color:var(--text-dim); margin-top:4px;">Utilisez le lanceur discret ci-dessus pour réaliser une simulation immédiate.</p>
      </div>
    `;
    return;
  }

  const classeLabels = {
    1: 'C1', 2: 'C2', 3: 'C3', 4: 'C4', 5: 'C5', 9: 'C9'
  };

  listEl.innerHTML = matches.map(m => {
    const isDiscreet = (m.is_admin_discreet === 1);
    const dStr = m.created_at ? new Date(m.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'Date inconnue';

    // RÈGLE DEMANDÉE : Ce type de match doit être repérable dans la liste historique de l'administrateur
    let typeBadgeHtml = '';
    if (isDiscreet) {
      typeBadgeHtml = `
        <span class="role-badge badge-discreet" style="background: rgba(245, 158, 11, 0.2); border: 1px solid #f59e0b; color: #fbbf24; font-weight: 700; padding: 3px 8px; border-radius: 4px; font-size: 11px;">
          🕵️ Match discret Admin
        </span>
      `;
    } else {
      let statusBadge = '<span class="status-badge" style="background:rgba(245,158,11,0.15); color:#f59e0b; border:1px solid rgba(245,158,11,0.3); font-size:11px; padding:2px 7px; border-radius:4px;">⏳ En attente</span>';
      if (m.status === 'accepted') {
        statusBadge = '<span class="status-badge" style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:11px; padding:2px 7px; border-radius:4px;">✅ Validé</span>';
      } else if (m.status === 'declined') {
        statusBadge = '<span class="status-badge" style="background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.3); font-size:11px; padding:2px 7px; border-radius:4px;">❌ Refusé</span>';
      }
      typeBadgeHtml = `
        <span style="font-size:11px; color:var(--text-dim); margin-right:6px;">🤝 Demande abonnés</span>
        ${statusBadge}
      `;
    }

    const distInfo = (m.distance_km !== null && m.distance_km !== undefined) ? ` &bull; 🚗 ${m.distance_km} km` : '';
    const scoreVal = m.score_global ?? (m.affinity_result ? m.affinity_result.score_global : null);
    const scoreBadge = (scoreVal !== null) 
      ? `<span style="font-size:15px; font-weight:800; color:var(--accent-cyan);">${scoreVal}%</span>`
      : `<span style="font-size:12px; color:var(--text-dim);">Non calculé</span>`;

    const rowClass = isDiscreet ? 'admin-match-row is-discreet' : 'admin-match-row';
    const borderStyle = isDiscreet ? 'border: 1px solid rgba(245, 158, 11, 0.45); background: rgba(245, 158, 11, 0.03);' : 'border: 1px solid var(--border-color); background: rgba(255,255,255,0.02);';

    return `
      <div class="${rowClass}" style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-radius:8px; gap:12px; flex-wrap:wrap; ${borderStyle} cursor:pointer;" onclick="viewAdminSupervisionMatch(${m.id})">
        <!-- Date et Type -->
        <div style="min-width: 140px;">
          <div style="font-size:11.5px; color:var(--text-dim); font-weight:600;">📅 ${dStr}</div>
          <div style="margin-top:4px;">${typeBadgeHtml}</div>
        </div>

        <!-- Membres P1 ⇄ P2 -->
        <div style="flex:1; min-width:200px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong style="color:var(--text-bright); font-size:14px;">${m.sender_pseudo}</strong>
            <span style="font-size:11px; color:var(--text-dim);">(${formatAffId(m.sender_id)})</span>
            <span style="color:var(--accent-cyan); font-weight:bold;">⇄</span>
            <strong style="color:var(--text-bright); font-size:14px;">${m.receiver_pseudo}</strong>
            <span style="font-size:11px; color:var(--text-dim);">(${formatAffId(m.receiver_id)})</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-dim); margin-top:3px;">
            ${m.sender_ville || 'Ville non précisée'} ⇄ ${m.receiver_ville || 'Ville non précisée'}${distInfo}
          </div>
        </div>

        <!-- Score d'affinité -->
        <div style="text-align:center; min-width:80px;">
          <div style="font-size:11px; color:var(--text-dim); margin-bottom:2px;">Affinité</div>
          ${scoreBadge}
        </div>

        <!-- Actions -->
        <div style="display:flex; align-items:center; gap:8px;" onclick="event.stopPropagation();">
          <button type="button" class="btn btn-xs btn-outline" style="border-color:rgba(56,189,248,0.45); color:#7dd3fc;" onclick="focusAdminAiOnMatch(${m.id})" title="Simuler des questions IA sur ce couple de match">
            <span>🤖</span> IA
          </button>
          <button type="button" class="btn btn-xs btn-primary" onclick="viewAdminSupervisionMatch(${m.id})" title="Voir le rapport complet de ce match">
            <span>👁️</span> Détail
          </button>
          <button type="button" class="btn btn-xs btn-outline" onclick="deleteAdminSupervisionMatch(${m.id})" title="Supprimer ce match de la supervision" style="color:#ef4444; border-color:rgba(239,68,68,0.4);">
            🗑️
          </button>
        </div>
      </div>
    `;
  }).join('');
}

async function launchAdminDiscreetMatch() {
  const p1Id = parseInt(document.getElementById('selectAdminDiscreetP1')?.value, 10);
  const p2Id = parseInt(document.getElementById('selectAdminDiscreetP2')?.value, 10);

  if (!p1Id || !p2Id) {
    alert('Veuillez sélectionner deux membres pour exécuter la simulation discrète.');
    return;
  }
  if (p1Id === p2Id) {
    alert('Veuillez sélectionner deux membres différents.');
    return;
  }

  const btn = document.getElementById('btnAdminLaunchDiscreet');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>⏳</span> Simulation confidentielle en cours...';
  }

  try {
    const res = await fetch(`${API_BASE}/api/admin/discreet-match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile1_id: p1Id,
        profile2_id: p2Id,
        classes: [1, 2, 3, 4, 5, 9],
        restitution: 'detail'
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du calcul discret');

    showToast(`🕵️ Match discret calculé et enregistré avec succès (${data.affinity_result?.score_global ?? 0}% d'affinité) !`);
    await loadAdminSupervisionMatches();

    // RÈGLE DEMANDÉE : C'est un clic sur une ligne qui affiche une fenêtre spécifique avec les résultats
    const p1Pseudo = data.p1_pseudo || data.affinity_result?.profile1?.pseudo || state.profiles?.find(p => Number(p.id) === Number(p1Id))?.pseudo || 'Profil 1';
    const p2Pseudo = data.p2_pseudo || data.affinity_result?.profile2?.pseudo || state.profiles?.find(p => Number(p.id) === Number(p2Id))?.pseudo || 'Profil 2';
    openMatchResultsModal(data.affinity_result, {
      title: `🕵️ Match Discret : ${p1Pseudo} ⇄ ${p2Pseudo}`,
      subtitle: `Calcul confidentiel superviseur • Aucun membre n'en a été informé`,
      restitutionMode: 'detail',
      isDiscreet: true
    });
  } catch (err) {
    alert('Erreur : ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>🕵️</span> Calculer et enregistrer ce match discret';
    }
  }
}

async function viewAdminSupervisionMatch(matchId) {
  try {
    const match = (state.adminSupervisionMatches || []).find(m => m.id === matchId);
    if (!match) {
      alert("Enregistrement de ce match introuvable.");
      return;
    }

    const isDiscreet = (match.is_admin_discreet === 1);
    const title = isDiscreet 
      ? `🕵️ Match Discret : ${match.sender_pseudo} ⇄ ${match.receiver_pseudo}`
      : `Rapport de Match : ${match.sender_pseudo} ⇄ ${match.receiver_pseudo}`;
    const subtitle = isDiscreet
      ? `Simulation superviseur confidentielle &bull; Membres non informés`
      : `Demande de match bilatérale supervisée (${match.status})`;

    // RÈGLE DEMANDÉE : Par défaut un match discret a pour périmètre % et détail
    const restMode = isDiscreet ? 'detail' : (match.validated_restitution || 'percentage');

    if (match.affinity_result) {
      openMatchResultsModal(match.affinity_result, {
        matchDate: match.responded_at || match.created_at,
        restitutionMode: restMode,
        title,
        subtitle,
        isDiscreet
      });
    } else {
      // Calcul à la volée pour l'administrateur
      const res = await fetch(`${API_BASE}/api/affinity/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile1_id: match.sender_id,
          profile2_id: match.receiver_id,
          requester_id: state.realAdminId || 1
        })
      });
      const data = await res.json();
      if (res.ok) {
        openMatchResultsModal(data, {
          matchDate: match.created_at,
          restitutionMode: restMode,
          title,
          subtitle,
          isDiscreet
        });
      } else {
        alert("Impossible de calculer l'affinité : " + (data.message || data.error));
      }
    }
  } catch (err) {
    alert("Erreur lors de l'ouverture du match : " + err.message);
  }
}

async function deleteAdminSupervisionMatch(matchId) {
  if (!(await showAffinityConfirm("Voulez-vous vraiment supprimer cet enregistrement de match ?"))) return;

  try {
    const res = await fetch(`${API_BASE}/api/admin/subscriber-match-requests/${matchId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error("Erreur lors de la suppression");
    showToast("Match supprimé de la supervision.");
    await loadAdminSupervisionMatches();
  } catch (err) {
    alert("Erreur : " + err.message);
  }
}

// ==========================================
// MODULE IA AFFINITÉ (ABONNÉ & SIMULATEUR SUPERVISEUR)
// ==========================================
const affinityAiState = {
  subscriber: {
    mountId: 'subscriberAiChatMount',
    targetId: null,
    targetPseudo: '',
    matchId: null,
    scopeText: '',
    loading: false,
    messages: [],
    suggestions: []
  },
  admin: {
    mountId: 'adminAiChatMount',
    targetId: null,
    targetPseudo: '',
    partnerId: null,
    partnerPseudo: '',
    scopeText: '',
    loading: false,
    messages: [],
    suggestions: []
  }
};

function formatAiMarkdownSafe(rawText) {
  const safe = escapeHtml(String(rawText || ''));
  return safe
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

function describeAiScopeModes(classesRaw, restRaw, privateClassesRaw = null) {
  const allCls = classesRaw === 'ALL'
    ? [1, 2, 3, 4, 5, 9]
    : (Array.isArray(classesRaw) ? classesRaw.map(x => parseInt(x, 10)) : [1, 2]);
  const restObj = (typeof restRaw === 'object' && restRaw !== null) ? restRaw : {};
  const defMode = (typeof restRaw === 'string' && restRaw.toLowerCase() === 'detail') ? 'detail' : 'percentage';
  const privSet = new Set(Array.isArray(privateClassesRaw) ? privateClassesRaw.map(x => parseInt(x, 10)) : []);
  return allCls.map(cl => {
    const m = (restObj[String(cl)] || defMode).toLowerCase() === 'detail' ? 'Détail' : '%';
    const pTag = privSet.has(cl) ? ' + Privées' : '';
    return `C${cl} (${m}${pTag})`;
  }).join(', ');
}

function getDefaultAiSuggestions(ctxKey, pseudo) {
  const p = pseudo || 'ce membre';
  const hasComp = (ctxKey === 'subscriber' || Boolean(affinityAiState.admin.partnerId));
  const managed = Array.isArray(state.aiSuggestedQuestions) ? state.aiSuggestedQuestions : [];
  const active = managed.filter(item => {
    if (Number(item.is_active ?? 1) === 0) return false;
    if (Number(item.requires_comparison || 0) === 1 && !hasComp) return false;
    return Boolean(item.template && String(item.template).trim());
  });
  if (active.length > 0) {
    return active.map(item =>
      String(item.template)
        .replace(/\{membre\}/gi, p)
        .replace(/\{pseudo\}/gi, p)
    );
  }
  const base = [
    `Résume le profil et la personnalité de ${p}.`,
    `Qu'est-ce que ${p} adore ou n'aime pas dans ses goûts ?`,
    `Quels sont ses traits personnels (+ sur moi) et son mode de vie ?`
  ];
  if (hasComp) {
    base.unshift(`Quels sont nos points forts et zones de vigilance avec ${p} ?`);
  }
  return base.slice(0, 4);
}

function renderAffinityAiChat(ctxKey) {
  const st = affinityAiState[ctxKey];
  if (!st) return;
  const mount = document.getElementById(st.mountId);
  if (!mount) return;

  if (!st.targetId) {
    mount.innerHTML = `<div class="empty-requests-msg">Sélectionnez un membre pour démarrer l'exploration IA.</div>`;
    return;
  }

  const suggs = (st.suggestions && st.suggestions.length > 0)
    ? st.suggestions
    : getDefaultAiSuggestions(ctxKey, st.targetPseudo);
  st.suggestions = suggs;

  const suggOptionsHtml = suggs.map((q, idx) =>
    `<option value="${idx}">${escapeHtml(q)}</option>`
  ).join('');

  const msgsHtml = st.messages.length === 0
    ? `
      <div class="ai-qa-msg is-assistant">
        <div class="ai-qa-msg-meta">🤖 Assistant IA Affinity</div>
        <div>
          Posez une question sur <strong>${escapeHtml(st.targetPseudo)}</strong> (goûts, habitudes, envies, personnalité ou affinités).
          Les réponses s'appuient exclusivement sur ses réponses renseignées dans le périmètre affiché ci-dessus.
        </div>
      </div>
    `
    : st.messages.map((msg, msgIdx) => {
        if (msg.role === 'user') {
          return `
            <div class="ai-qa-msg is-user">
              <div class="ai-qa-msg-meta"><span>👤</span> Vous</div>
              <div>${escapeHtml(msg.text)}</div>
            </div>
          `;
        }
        const hasDetail = (Array.isArray(msg.detail_answered) && msg.detail_answered.length > 0)
          || (Array.isArray(msg.detail_unanswered) && msg.detail_unanswered.length > 0);
        const detailBtnHtml = hasDetail
          ? `
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">
              <button type="button" class="btn btn-xs btn-primary" onclick="openAiDetailModal('${ctxKey}', ${msgIdx})" title="Afficher le tableau comparatif détaillé des questions répondues et non répondues">
                🔍 Détail (répondues &amp; non répondues)
              </button>
            </div>
          `
          : '';
        const engineLbl = msg.engine_label || formatAiEngineLabel(msg.engine);
        return `
          <div class="ai-qa-msg is-assistant">
            <div class="ai-qa-msg-meta">
              <span>🤖 Réponse IA</span>
              <span class="ai-engine-pill" title="Intelligence artificielle utilisée pour générer cette réponse">🧠 ${escapeHtml(engineLbl)}</span>
            </div>
            <div>${formatAiMarkdownSafe(msg.text)}</div>
            ${detailBtnHtml}
          </div>
        `;
      }).join('');

  const inputId = `aiQaInput_${ctxKey}`;
  const activeEngineLabel = st.lastEngineLabel || state.configuredAiEngineLabel || 'Moteur IA local Affinity (analyse sémantique)';
  mount.innerHTML = `
    <div class="ai-qa-scope-bar">
      <span>🎯 Cible : <strong style="color:var(--text-bright);">${escapeHtml(st.targetPseudo)}</strong>${st.partnerPseudo ? ` &bull; Comparaison : <strong>${escapeHtml(st.partnerPseudo)}</strong>` : ''}</span>
      <span>📚 Périmètre : <strong>${escapeHtml(st.scopeText || 'Périmètre du match')}</strong> &bull; 🧠 IA : <strong style="color:#ddd6fe;">${escapeHtml(activeEngineLabel)}</strong></span>
    </div>
    <div class="ai-qa-suggestions-wrap">
      <div class="ai-qa-suggestions-header">
        <label for="aiQaSelectSuggestion_${ctxKey}" style="margin:0; cursor:pointer;">💡 Questions proposées (${suggs.length}) :</label>
        ${ctxKey === 'admin' ? `<button type="button" class="btn btn-xs btn-outline" onclick="document.getElementById('adminAiSuggestedQuestionsCard')?.scrollIntoView({behavior:'smooth', block:'center'})">⚙️ Gérer la liste</button>` : ''}
      </div>
      <div class="ai-qa-suggestions-select-row">
        <select id="aiQaSelectSuggestion_${ctxKey}" class="custom-select ai-qa-suggestion-select" onchange="onAiSuggestionSelectChange('${ctxKey}')" ${st.loading ? 'disabled' : ''}>
          <option value="">-- Sélectionnez une question proposée --</option>
          ${suggOptionsHtml}
        </select>
        <button type="button" class="btn btn-sm btn-primary" onclick="askSelectedAffinityAiSuggestion('${ctxKey}')" ${st.loading ? 'disabled' : ''}>
          Poser ➜
        </button>
      </div>
    </div>
    <div class="ai-qa-thread" id="aiQaThread_${ctxKey}">${msgsHtml}</div>
    <div class="ai-qa-input-row">
      <input type="text" id="${inputId}" class="ai-qa-input"
             placeholder="Échangez avec l'IA sur ${escapeHtml(st.targetPseudo)} (question, précision, relance...)"
             ${st.loading ? 'disabled' : ''}
             onkeydown="if(event.key==='Enter'){event.preventDefault(); sendAffinityAiQuestion('${ctxKey}');}">
      <button type="button" class="btn btn-sm btn-primary" onclick="sendAffinityAiQuestion('${ctxKey}')" ${st.loading ? 'disabled' : ''}>
        ${st.loading ? '⏳ Analyse...' : '🤖 Poser la question'}
      </button>
      ${st.messages.length > 0 ? `
        <button type="button" class="btn btn-sm btn-outline" onclick="clearAffinityAiThread('${ctxKey}')" title="Effacer l'historique de cette discussion">
          🧹 Effacer
        </button>
      ` : ''}
    </div>
  `;

  const threadEl = document.getElementById(`aiQaThread_${ctxKey}`);
  if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;
}

function clearAffinityAiThread(ctxKey) {
  const st = affinityAiState[ctxKey];
  if (!st) return;
  st.messages = [];
  renderAffinityAiChat(ctxKey);
}

function askAffinityAiSuggestion(ctxKey, idx) {
  const st = affinityAiState[ctxKey];
  if (!st || !st.suggestions || !st.suggestions[idx]) return;
  sendAffinityAiQuestion(ctxKey, st.suggestions[idx]);
}

function onAiSuggestionSelectChange(ctxKey) {
  const sel = document.getElementById(`aiQaSelectSuggestion_${ctxKey}`);
  const inp = document.getElementById(`aiQaInput_${ctxKey}`);
  const st = affinityAiState[ctxKey];
  if (!sel || !st || !st.suggestions) return;
  const idx = parseInt(sel.value, 10);
  if (!isNaN(idx) && st.suggestions[idx] && inp) {
    inp.value = st.suggestions[idx];
  }
}

function askSelectedAffinityAiSuggestion(ctxKey) {
  const sel = document.getElementById(`aiQaSelectSuggestion_${ctxKey}`);
  const st = affinityAiState[ctxKey];
  if (!sel || !st || !st.suggestions) return;
  const idx = parseInt(sel.value, 10);
  if (isNaN(idx) || !st.suggestions[idx]) {
    showToast('💡 Veuillez d\'abord choisir une question dans la liste.');
    sel.focus();
    return;
  }
  sendAffinityAiQuestion(ctxKey, st.suggestions[idx]);
}
window.onAiSuggestionSelectChange = onAiSuggestionSelectChange;
window.askSelectedAffinityAiSuggestion = askSelectedAffinityAiSuggestion;

let editingAiSuggestedId = null;

async function loadAiSuggestedQuestions(includeAll = false) {
  try {
    const q = includeAll ? '?all=1' : '';
    const res = await authFetch(`${API_BASE}/api/ai-suggested-questions${q}`);
    if (!res.ok) return;
    const data = await res.json();
    state.aiSuggestedQuestions = Array.isArray(data.items) ? data.items : [];
    // Rafraîchir les suggestions affichées dans Mes Affinités et le Simulateur
    if (affinityAiState.subscriber.targetId) {
      affinityAiState.subscriber.suggestions = [];
      renderAffinityAiChat('subscriber');
    }
    if (affinityAiState.admin.targetId) {
      affinityAiState.admin.suggestions = [];
      renderAffinityAiChat('admin');
    }
    if (includeAll || isCurrentAdmin()) {
      renderAdminAiSuggestedQuestions();
    }
  } catch (err) {
    console.warn('Erreur chargement questions IA proposées:', err);
  }
}
window.loadAiSuggestedQuestions = loadAiSuggestedQuestions;

function renderAdminAiSuggestedQuestions() {
  const listEl = document.getElementById('adminAiSuggestedQuestionsList');
  if (!listEl) return;
  const items = Array.isArray(state.aiSuggestedQuestions) ? state.aiSuggestedQuestions : [];

  if (items.length === 0) {
    listEl.innerHTML = `<div class="empty-state-mini" style="padding:18px;">Aucune question proposée configurée pour le moment.</div>`;
    return;
  }

  listEl.innerHTML = items.map((it, idx) => {
    const isAct = Number(it.is_active ?? 1) === 1;
    const isComp = Number(it.requires_comparison || 0) === 1;
    const isEditing = (editingAiSuggestedId === it.id);

    if (isEditing) {
      return `
        <div class="ai-sugg-admin-row" id="aiSuggAdminRow_${it.id}">
          <div style="display:flex; flex:1; min-width:240px; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="text" id="inputEditAiSugg_${it.id}" class="ai-qa-input" style="flex:1; min-width:220px;" value="${escapeHtml(it.template || '')}" onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditAiSuggestedQuestion(${it.id});}">
            <label style="display:flex; align-items:center; gap:5px; font-size:11.5px; color:var(--text-main); margin:0; cursor:pointer;">
              <input type="checkbox" id="chkEditAiSuggComp_${it.id}" ${isComp ? 'checked' : ''} style="accent-color:#38bdf8;">
              <span>Match uniquement</span>
            </label>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button type="button" class="btn btn-xs btn-primary" onclick="saveEditAiSuggestedQuestion(${it.id})">💾 Enregistrer</button>
            <button type="button" class="btn btn-xs btn-outline" onclick="cancelEditAiSuggestedQuestion()">Annuler</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="ai-sugg-admin-row ${isAct ? '' : 'is-inactive'}" id="aiSuggAdminRow_${it.id}">
        <div style="flex:1; min-width:240px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:11px; color:var(--text-dim); font-weight:700;">#${idx + 1}</span>
          <span style="font-size:13px; color:var(--text-bright); font-weight:600;">${escapeHtml(it.template || '')}</span>
          <span class="badge-soft" style="font-size:10.5px; padding:2px 7px; ${isComp ? 'background:rgba(168,85,247,0.16); color:#d8b4fe; border:1px solid rgba(168,85,247,0.35);' : 'background:rgba(56,189,248,0.12); color:#7dd3fc; border:1px solid rgba(56,189,248,0.3);'}">
            ${isComp ? '🤝 Comparaison / Match' : '🌐 Toujours visible'}
          </span>
          <span class="badge-soft" style="font-size:10.5px; padding:2px 7px; ${isAct ? 'background:rgba(16,185,129,0.15); color:#34d399;' : 'background:rgba(148,163,184,0.15); color:var(--text-dim);'}">
            ${isAct ? '✅ Active' : '⏸️ Masquée'}
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-outline" onclick="moveAdminAiSuggestedQuestion(${it.id}, -1)" ${idx === 0 ? 'disabled' : ''} title="Monter">⬆️</button>
          <button type="button" class="btn btn-xs btn-outline" onclick="moveAdminAiSuggestedQuestion(${it.id}, 1)" ${idx === items.length - 1 ? 'disabled' : ''} title="Descendre">⬇️</button>
          <button type="button" class="btn btn-xs btn-outline" onclick="toggleAdminAiSuggestedField(${it.id}, 'is_active', ${isAct ? 'false' : 'true'})" title="${isAct ? 'Masquer aux membres' : 'Rendre visible'}">${isAct ? '⏸️ Masquer' : '✅ Activer'}</button>
          <button type="button" class="btn btn-xs btn-outline" onclick="startEditAiSuggestedQuestion(${it.id})" title="Modifier le libellé">✏️ Modifier</button>
          <button type="button" class="btn btn-xs btn-outline" onclick="deleteAdminAiSuggestedQuestion(${it.id})" style="color:#f87171; border-color:rgba(239,68,68,0.35);" title="Supprimer cette question proposée">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

async function addAdminAiSuggestedQuestion() {
  const inp = document.getElementById('inputNewAiSuggestedQuestion');
  const chk = document.getElementById('chkNewAiSuggestedComp');
  const tpl = inp ? inp.value.trim() : '';
  if (!tpl) {
    showToast('⚠️ Veuillez saisir le libellé de la question proposée.');
    return;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-suggested-questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template: tpl,
        requires_comparison: Boolean(chk && chk.checked),
        is_active: true
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ajout');
    if (inp) inp.value = '';
    if (chk) chk.checked = false;
    showToast('💡 Question proposée ajoutée.');
    await loadAiSuggestedQuestions(true);
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

function startEditAiSuggestedQuestion(id) {
  editingAiSuggestedId = id;
  renderAdminAiSuggestedQuestions();
  setTimeout(() => document.getElementById(`inputEditAiSugg_${id}`)?.focus(), 40);
}

function cancelEditAiSuggestedQuestion() {
  editingAiSuggestedId = null;
  renderAdminAiSuggestedQuestions();
}

async function saveEditAiSuggestedQuestion(id) {
  const inp = document.getElementById(`inputEditAiSugg_${id}`);
  const chk = document.getElementById(`chkEditAiSuggComp_${id}`);
  const tpl = inp ? inp.value.trim() : '';
  if (!tpl) {
    showToast('⚠️ Le libellé ne peut pas être vide.');
    return;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-suggested-questions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template: tpl,
        requires_comparison: Boolean(chk && chk.checked)
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur modification');
    editingAiSuggestedId = null;
    showToast('✅ Question proposée mise à jour.');
    await loadAiSuggestedQuestions(true);
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

async function toggleAdminAiSuggestedField(id, field, val) {
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-suggested-questions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: val })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour');
    await loadAiSuggestedQuestions(true);
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

async function moveAdminAiSuggestedQuestion(id, delta) {
  const items = Array.isArray(state.aiSuggestedQuestions) ? [...state.aiSuggestedQuestions] : [];
  const idx = items.findIndex(x => x.id === id);
  const swapIdx = idx + delta;
  if (idx < 0 || swapIdx < 0 || swapIdx >= items.length) return;

  const curItem = items[idx];
  const otherItem = items[swapIdx];
  const curOrder = Number(curItem.sort_order ?? (idx + 1) * 10);
  const otherOrder = Number(otherItem.sort_order ?? (swapIdx + 1) * 10);
  const nextCurOrder = (curOrder === otherOrder) ? otherOrder + delta : otherOrder;
  const nextOtherOrder = curOrder;

  try {
    await Promise.all([
      authFetch(`${API_BASE}/api/admin/ai-suggested-questions/${curItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sort_order: nextCurOrder })
      }),
      authFetch(`${API_BASE}/api/admin/ai-suggested-questions/${otherItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sort_order: nextOtherOrder })
      })
    ]);
    await loadAiSuggestedQuestions(true);
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

async function deleteAdminAiSuggestedQuestion(id) {
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-suggested-questions/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur suppression');
    showToast('🗑️ Question proposée supprimée.');
    await loadAiSuggestedQuestions(true);
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

window.addAdminAiSuggestedQuestion = addAdminAiSuggestedQuestion;
window.startEditAiSuggestedQuestion = startEditAiSuggestedQuestion;
window.cancelEditAiSuggestedQuestion = cancelEditAiSuggestedQuestion;
window.saveEditAiSuggestedQuestion = saveEditAiSuggestedQuestion;
window.toggleAdminAiSuggestedField = toggleAdminAiSuggestedField;
window.moveAdminAiSuggestedQuestion = moveAdminAiSuggestedQuestion;
window.deleteAdminAiSuggestedQuestion = deleteAdminAiSuggestedQuestion;

function formatAiEngineLabel(engineCode) {
  if (!engineCode || engineCode === 'affinity-local') {
    return 'Moteur IA local Affinity (analyse sémantique)';
  }
  const s = String(engineCode);
  if (s.startsWith('gemini:')) return `Google Gemini (${s.slice(7)})`;
  if (s.startsWith('openai:')) return `OpenAI (${s.slice(7)})`;
  if (s.startsWith('anthropic:')) return `Anthropic Claude (${s.slice(10)})`;
  if (s.startsWith('mistral:')) return `Mistral AI (${s.slice(8)})`;
  if (s.startsWith('groq:')) return `Groq (${s.slice(5)})`;
  return s;
}

async function sendAffinityAiQuestion(ctxKey, forcedQuestion = null) {
  const st = affinityAiState[ctxKey];
  if (!st || st.loading) return;

  const inputEl = document.getElementById(`aiQaInput_${ctxKey}`);
  const questionText = (forcedQuestion !== null ? forcedQuestion : (inputEl ? inputEl.value : '')).trim();
  if (!questionText) {
    if (inputEl) inputEl.focus();
    return;
  }
  if (!st.targetId) {
    showToast('⚠️ Sélectionnez d\'abord un membre à analyser.');
    return;
  }

  // Conserver les 8 derniers messages pour assurer la continuité de l'échange avec l'IA
  const convHistory = st.messages.slice(-8).map(m => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    text: m.text || ''
  }));

  st.messages.push({ role: 'user', text: questionText });
  st.loading = true;
  if (inputEl) inputEl.value = '';
  renderAffinityAiChat(ctxKey);

  try {
    let payload;
    if (ctxKey === 'admin') {
      const scopeMode = document.getElementById('selectAdminAiScope')?.value || 'all_detail';
      let simClasses = 'ALL';
      let simRestitution = 'detail';
      if (scopeMode === 'c1_c2_detail') {
        simClasses = [1, 2];
        simRestitution = 'detail';
      } else if (scopeMode === 'all_pct') {
        simClasses = 'ALL';
        simRestitution = 'percentage';
      }
      payload = {
        admin_mode: true,
        target_id: st.targetId,
        partner_id: st.partnerId || null,
        classes: simClasses,
        restitution: simRestitution,
        question: questionText,
        history: convHistory
      };
    } else {
      payload = {
        admin_mode: false,
        viewer_id: state.activeProfileId,
        target_id: st.targetId,
        match_id: st.matchId || null,
        question: questionText,
        history: convHistory
      };
    }

    const res = await authFetch(`${API_BASE}/api/affinity/ai-ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Impossible de générer une réponse IA.');
    }

    if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
      st.suggestions = data.suggestions;
    }
    const usedEngine = data.engine || 'affinity-local';
    const usedEngineLabel = data.engine_label || formatAiEngineLabel(usedEngine);
    st.lastEngineLabel = usedEngineLabel;
    state.configuredAiEngineLabel = usedEngineLabel;

    st.messages.push({
      role: 'assistant',
      text: data.answer || 'Aucune réponse disponible.',
      references: data.references || [],
      unanswered_questions: data.unanswered_questions || [],
      detail_answered: data.detail_answered || [],
      detail_unanswered: data.detail_unanswered || [],
      detail_unanswered_total: data.detail_unanswered_total || 0,
      target_pseudo: data.target_pseudo || st.targetPseudo,
      comparator_pseudo: data.comparator_pseudo || st.partnerPseudo || 'Vous',
      engine: usedEngine,
      engine_label: usedEngineLabel
    });
    if (ctxKey === 'admin' && isCurrentAdmin()) {
      loadAdminAffinityExchanges(true);
    }
  } catch (err) {
    st.messages.push({
      role: 'assistant',
      text: `⚠️ Erreur : ${err.message}`,
      references: [],
      unanswered_questions: [],
      detail_answered: [],
      detail_unanswered: []
    });
  } finally {
    st.loading = false;
    renderAffinityAiChat(ctxKey);
    const nextInput = document.getElementById(`aiQaInput_${ctxKey}`);
    if (nextInput) nextInput.focus();
  }
}

function getAcceptedMatchesForSubscriberAi() {
  const myId = state.activeProfileId;
  const rawAccepted = Array.isArray(state.myAcceptedMatches) ? state.myAcceptedMatches : [];
  const allMatchReqs = [
    ...((state.matchRequests && Array.isArray(state.matchRequests.received)) ? state.matchRequests.received : []),
    ...((state.matchRequests && Array.isArray(state.matchRequests.sent)) ? state.matchRequests.sent : [])
  ];

  // Regrouper par membre partenaire afin de ne proposer qu'un seul élément par membre
  // (référence au dernier match demandé) tout en cumulant périmètres et autorisations de tous ses matchs acceptés.
  const byPartner = new Map();
  rawAccepted.forEach(m => {
    const amSender = Number(m.sender_id) === Number(myId);
    const partnerId = amSender ? Number(m.receiver_id) : Number(m.sender_id);
    const partnerPseudo = amSender ? (m.receiver_pseudo || `Membre #${partnerId}`) : (m.sender_pseudo || `Membre #${partnerId}`);
    if (!byPartner.has(partnerId)) {
      byPartner.set(partnerId, {
        partnerId,
        partnerPseudo,
        acceptedMatches: []
      });
    }
    byPartner.get(partnerId).acceptedMatches.push(m);
  });

  const results = [];
  byPartner.forEach(group => {
    const accepted = group.acceptedMatches.slice().sort((a, b) => {
      const da = String(a.created_at || a.responded_at || '');
      const db = String(b.created_at || b.responded_at || '');
      if (db !== da) return db.localeCompare(da);
      return Number(b.id) - Number(a.id);
    });
    const latestAccepted = accepted[0];
    if (!latestAccepted) return;

    // Identifier également le tout dernier match demandé avec ce partenaire (accepté, en attente ou décliné)
    const allPartnerReqs = allMatchReqs
      .filter(r => {
        const pid = Number(r.sender_id) === Number(myId) ? Number(r.receiver_id) : Number(r.sender_id);
        return pid === group.partnerId && !r.is_admin_discreet;
      })
      .sort((a, b) => {
        const da = String(a.created_at || a.responded_at || '');
        const db = String(b.created_at || b.responded_at || '');
        if (db !== da) return db.localeCompare(da);
        return Number(b.id) - Number(a.id);
      });
    const latestRequested = allPartnerReqs[0] || latestAccepted;

    // RÈGLE : prendre en compte UNIQUEMENT le match accepté le plus récent avec ce partenaire
    const mergedClassSet = new Set();
    const mergedRestitution = {};
    const mergedAiClassSet = new Set();
    const mergedPrivateClassSet = new Set();

    const _clInt = (x) => {
      const s = String(x).trim();
      return parseInt(s.includes(':') ? s.split(':').pop() : s, 10);
    };
    const m = latestAccepted;
    const cls = m.validated_classes === 'ALL'
      ? [1, 2, 3, 4, 5, 9]
      : (Array.isArray(m.validated_classes) ? [...new Set(m.validated_classes.map(_clInt).filter(n => !isNaN(n)))] : [1, 2]);
    const restObj = (typeof m.validated_restitution === 'object' && m.validated_restitution !== null) ? m.validated_restitution : {};
    const defMode = (typeof m.validated_restitution === 'string' && m.validated_restitution.toLowerCase() === 'detail') ? 'detail' : 'percentage';

    cls.forEach(cId => {
      mergedClassSet.add(cId);
      const clStr = String(cId);
      const matchedModes = Object.entries(restObj)
        .filter(([k]) => k === clStr || k.endsWith(`:${clStr}`))
        .map(([, v]) => String(v).toLowerCase());
      const mode = matchedModes.includes('detail') ? 'detail' : (matchedModes[0] === 'detail' ? 'detail' : defMode);
      mergedRestitution[clStr] = mode;
    });

    if (m.partner_allows_ai !== false) {
      const aiCls = (Array.isArray(m.partner_ai_classes) && m.partner_ai_classes.length > 0)
        ? m.partner_ai_classes
        : cls;
      aiCls.forEach(cId => mergedAiClassSet.add(_clInt(cId)));
    }

    if (Array.isArray(m.partner_private_classes)) {
      m.partner_private_classes.forEach(cId => mergedPrivateClassSet.add(_clInt(cId)));
    }

    const mergedAiClasses = Array.from(mergedAiClassSet).sort((a, b) => a - b);
    if (mergedAiClasses.length === 0) return;

    const mergedAllowedClasses = Array.from(mergedClassSet).sort((a, b) => a - b);
    const mergedPrivateClasses = Array.from(mergedPrivateClassSet).sort((a, b) => a - b);
    const scopeTxt = describeAiScopeModes(mergedAiClasses, mergedRestitution, mergedPrivateClasses);
    const score = latestAccepted.score_global ?? latestAccepted.affinity_result?.score_global ?? 0;

    results.push({
      match: latestAccepted,
      matchId: latestAccepted.id,
      latestRequestedMatch: latestRequested,
      acceptedMatches: accepted,
      allRequestsCount: allPartnerReqs.length || accepted.length,
      partnerId: group.partnerId,
      partnerPseudo: group.partnerPseudo,
      score,
      mergedAllowedClasses,
      mergedRestitution,
      mergedAiClasses,
      mergedPrivateClasses,
      scopeTxt
    });
  });

  // Trier par dernier match le plus récent en haut
  results.sort((a, b) => {
    const da = String(a.latestRequestedMatch?.created_at || a.match?.responded_at || '');
    const db = String(b.latestRequestedMatch?.created_at || b.match?.responded_at || '');
    if (db !== da) return db.localeCompare(da);
    return Number(b.matchId) - Number(a.matchId);
  });

  return results;
}

function renderSubscriberAiScopePanel(item) {
  const panel = document.getElementById('subscriberAiScopePanel');
  if (!panel) return;
  if (!item) {
    panel.style.display = 'none';
    panel.innerHTML = '';
    return;
  }

  const classeLabels = window.AFFINITY_CLASSE_LABELS || {
    1: '1 - Au quotidien',
    2: '2 - Personnelles',
    3: '3 - Intimes',
    4: '4 - Privées',
    5: '5 - A caractère sexuel',
    9: '9 - Interdits / Fantasmes'
  };
  const allClassIds = [1, 2, 3, 4, 5, 9];
  const allowedSet = new Set(item.mergedAllowedClasses || []);
  const aiSet = new Set(item.mergedAiClasses || []);
  const privSet = new Set(item.mergedPrivateClasses || []);
  const restObj = item.mergedRestitution || {};

  const refReq = item.latestRequestedMatch || item.match;
  const refStatusLbl = refReq.status === 'accepted'
    ? '✅ Accepté'
    : (refReq.status === 'pending' ? '⏳ Dernier demandé en attente' : '❌ Dernier décliné');
  const refDateStr = formatShortDateFr(refReq.created_at || refReq.responded_at);
  const accCount = item.acceptedMatches.length;

  const chipsHtml = allClassIds.map(cId => {
    const isAllowed = allowedSet.has(cId);
    const hasAi = aiSet.has(cId);
    const hasPriv = privSet.has(cId);
    const mode = (restObj[String(cId)] || 'percentage') === 'detail' ? 'detail' : 'percentage';

    return `
      <div class="sub-ai-scope-chip ${isAllowed ? 'is-allowed' : 'is-blocked'}">
        <div class="sub-ai-scope-chip-top">
          <span>${escapeHtml(classeLabels[cId] || `Catégorie ${cId}`)}</span>
          <span>${isAllowed ? '✅' : '🔒'}</span>
        </div>
        <div class="sub-ai-scope-chip-perms">
          ${isAllowed ? `
            <span class="sub-ai-perm-tag ${mode === 'detail' ? 'is-detail' : 'is-pct'}">${mode === 'detail' ? '🔍 Détail' : '📊 %'}</span>
            <span class="sub-ai-perm-tag ${hasAi ? 'is-ai' : 'is-locked'}">${hasAi ? '🤖 IA OK' : '🚫 Sans IA'}</span>
            <span class="sub-ai-perm-tag ${hasPriv ? 'is-priv' : 'is-locked'}">${hasPriv ? '🔓 Privées OK' : '🔒 Privées masquées'}</span>
          ` : `
            <span class="sub-ai-perm-tag is-locked">Hors accord de match</span>
          `}
        </div>
      </div>
    `;
  }).join('');

  panel.style.display = 'block';
  panel.innerHTML = `
    <div class="sub-ai-scope-header">
      <div class="sub-ai-scope-title">
        <span>🛡️ Périmètres &amp; autorisations cumulés avec <strong>${escapeHtml(item.partnerPseudo)}</strong></span>
        <span class="badge-soft" style="background:rgba(56,189,248,0.14); color:#7dd3fc; border:1px solid rgba(56,189,248,0.3); font-size:11px; padding:2px 8px;">
          ${accCount} match${accCount > 1 ? 's' : ''} pris en compte
        </span>
      </div>
      <div class="sub-ai-scope-meta">
        Référence dernier match demandé : <strong>${refStatusLbl}</strong>${refDateStr ? ` (${escapeHtml(refDateStr)})` : ''} &bull; Affinité : <strong>${item.score}%</strong>
      </div>
    </div>
    <div class="sub-ai-scope-grid">${chipsHtml}</div>
  `;
}

async function toggleMatchAiPermission(matchId, allowAi) {
  try {
    const res = await authFetch(`${API_BASE}/api/match-requests/${matchId}/ai-permission`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: state.activeProfileId,
        allow_ai: !!allowAi
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour autorisation IA');
    showToast(allowAi ? '🤖 Ce membre peut désormais vous poser des questions via IA.' : '🔒 Questions via IA désactivées pour ce membre.');
    await loadMatchRequests();
  } catch (err) {
    showToast('⚠️ ' + err.message);
  }
}

function toggleReceivedMatchHistory() {
  window._showReceivedMatchHistory = !window._showReceivedMatchHistory;
  if (state.matchRequests) renderMatchRequests(state.matchRequests);
}
function toggleSentMatchHistory() {
  window._showSentMatchHistory = !window._showSentMatchHistory;
  if (state.matchRequests) renderMatchRequests(state.matchRequests);
}
window.toggleReceivedMatchHistory = toggleReceivedMatchHistory;
window.toggleSentMatchHistory = toggleSentMatchHistory;

function refreshSubscriberAiMatchSelector(preferredMatchId = null) {
  const emptyEl = document.getElementById('subscriberAiEmptyState');
  const activeEl = document.getElementById('subscriberAiActiveArea');
  const selEl = document.getElementById('selectSubscriberAiMatch');
  const restrictedEl = document.getElementById('myAffinitiesRestrictedNotice');
  if (!emptyEl || !activeEl || !selEl) return;

  const myId = state.activeProfileId;
  const allAccepted = Array.isArray(state.myAcceptedMatches) ? state.myAcceptedMatches : [];
  const restrictedPartners = [...new Set(
    allAccepted
      .filter(m => m.partner_allows_ai === false)
      .map(m => Number(m.sender_id) === Number(myId) ? m.receiver_pseudo : m.sender_pseudo)
      .filter(Boolean)
  )];
  if (restrictedEl) {
    if (restrictedPartners.length > 0) {
      restrictedEl.style.display = 'block';
      restrictedEl.textContent = `🔒 Note : ${restrictedPartners.join(', ')} n'a pas activé l'autorisation de questions IA sur son match.`;
    } else {
      restrictedEl.style.display = 'none';
    }
  }

  const list = getAcceptedMatchesForSubscriberAi();
  if (list.length === 0) {
    emptyEl.style.display = 'block';
    activeEl.style.display = 'none';
    affinityAiState.subscriber.targetId = null;
    affinityAiState.subscriber.matchId = null;
    renderSubscriberAiScopePanel(null);
    return;
  }

  emptyEl.style.display = 'none';
  activeEl.style.display = 'block';

  const prevVal = preferredMatchId ? String(preferredMatchId) : selEl.value;
  selEl.innerHTML = list.map(item => {
    const refReq = item.latestRequestedMatch || item.match;
    const refDate = formatShortDateFr(refReq.created_at || refReq.responded_at);
    const idPrefix = isCurrentAdmin() ? ` (${formatAffId(item.partnerId)})` : '';
    const histInfo = item.acceptedMatches.length > 1 ? ` • ${item.acceptedMatches.length - 1} ancien${item.acceptedMatches.length > 2 ? 's' : ''}` : '';
    return `<option value="${item.matchId}" data-partner="${item.partnerId}">🤝 ${escapeHtml(item.partnerPseudo)}${idPrefix} • Dernier match (${refDate || 'récent'}) : ${item.score}%${histInfo}</option>`;
  }).join('');

  const matchFound = list.find(it =>
    String(it.matchId) === String(prevVal) ||
    it.acceptedMatches.some(m => String(m.id) === String(prevVal))
  ) || list[0];
  selEl.value = String(matchFound.matchId);
  onSubscriberAiMatchChange();
}

function onSubscriberAiMatchChange() {
  const selEl = document.getElementById('selectSubscriberAiMatch');
  if (!selEl) return;
  const chosenId = parseInt(selEl.value, 10);
  const item = getAcceptedMatchesForSubscriberAi().find(x => x.matchId === chosenId);
  if (!item) {
    renderSubscriberAiScopePanel(null);
    return;
  }

  const st = affinityAiState.subscriber;
  const changed = (st.matchId !== item.matchId || st.targetId !== item.partnerId);
  st.matchId = item.matchId;
  st.targetId = item.partnerId;
  st.targetPseudo = item.partnerPseudo;
  st.scopeText = item.scopeTxt;
  if (changed) {
    st.messages = [];
    st.suggestions = [];
  }
  renderSubscriberAiScopePanel(item);
  renderAffinityAiChat('subscriber');
}

function focusSubscriberAiOnMatch(matchId, partnerId) {
  switchTab('my-affinities');
  loadMatchRequests().then(() => {
    refreshSubscriberAiMatchSelector(matchId);
    const inp = document.getElementById('aiQaInput_subscriber');
    if (inp) setTimeout(() => inp.focus(), 250);
  });
}

function formatAiAnswerLinesHtml(linesArr, fallbackText = 'Non répondu') {
  const arr = (Array.isArray(linesArr) && linesArr.length > 0)
    ? linesArr
    : String(fallbackText || 'Non répondu').split(' ; ').filter(Boolean);
  if (arr.length === 0) return `<span style="color:var(--text-dim);">Non répondu</span>`;
  return `<div class="ai-answer-lines">${arr.map(line => {
    const idx = line.indexOf(' : ');
    if (idx > 0) {
      const lbl = line.slice(0, idx);
      const val = line.slice(idx + 3);
      return `<div class="ai-answer-line"><span class="ai-answer-line-lbl">${escapeHtml(lbl)} :</span> <span class="ai-answer-line-val">${escapeHtml(val)}</span></div>`;
    }
    return `<div class="ai-answer-line">${escapeHtml(line)}</div>`;
  }).join('')}</div>`;
}

const aiDetailModalState = {
  targetName: 'Membre',
  viewerName: 'Demandeur',
  answered: [],
  unanswered: [],
  totalUnans: 0,
  activeTab: 'answered'
};

function detectAiDetailRowType(row) {
  if (row && row.type) {
    return String(row.type).toUpperCase() === 'G' ? 'G' : 'MULTI';
  }
  const sample = String(row?.member_answer || '') + ' ' + String(row?.viewer_answer || '');
  if (sample.includes('Vécu (passé)') || sample.includes('Actuel (présent)')) return 'MULTI';
  return 'G';
}

function renderAiDetailModalContent({ targetName, viewerName, answered, unanswered, totalUnans }) {
  const modal = document.getElementById('modalAiDetail');
  if (!modal) return;

  const titleEl = document.getElementById('aiDetailModalTitle');
  const subEl = document.getElementById('aiDetailModalSubtitle');
  if (titleEl) titleEl.textContent = `Comparaison des réponses entre ${targetName} et ${viewerName}`;
  if (subEl) {
    subEl.textContent = '';
    subEl.style.display = 'none';
  }

  const ansArr = Array.isArray(answered) ? answered : [];
  const unansArr = Array.isArray(unanswered) ? unanswered : [];
  const totU = totalUnans || unansArr.length;

  aiDetailModalState.targetName = targetName;
  aiDetailModalState.viewerName = viewerName;
  aiDetailModalState.answered = ansArr;
  aiDetailModalState.unanswered = unansArr;
  aiDetailModalState.totalUnans = totU;

  const bAns = document.getElementById('badgeAiDetailAnsweredCount');
  const bUnans = document.getElementById('badgeAiDetailUnansweredCount');
  if (bAns) bAns.textContent = ansArr.length;
  if (bUnans) bUnans.textContent = totU;

  const selType = document.getElementById('selectAiDetailType');
  const selThema = document.getElementById('selectAiDetailThema');
  const searchEl = document.getElementById('inputAiDetailSearch');
  if (selType) selType.value = 'ALL';
  if (searchEl) searchEl.value = '';
  if (selThema) {
    const allThemas = [...new Set([...ansArr, ...unansArr].map(x => x.thematique).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    selThema.innerHTML = `<option value="ALL">Toutes les thématiques</option>` + allThemas.map(th => `<option value="${escapeHtml(th)}">${escapeHtml(th)}</option>`).join('');
    selThema.value = 'ALL';
  }

  switchAiDetailTab(ansArr.length > 0 ? 'answered' : 'unanswered');
  modal.style.display = 'flex';
}

function renderAiDetailTables() {
  const { targetName, viewerName, answered, unanswered, totalUnans, activeTab } = aiDetailModalState;
  const fType = document.getElementById('selectAiDetailType')?.value || 'ALL';
  const fThema = document.getElementById('selectAiDetailThema')?.value || 'ALL';
  const fSearch = (document.getElementById('inputAiDetailSearch')?.value || '').trim().toLowerCase();

  const matchesFilter = (row) => {
    if (fType !== 'ALL' && detectAiDetailRowType(row) !== fType) return false;
    if (fThema !== 'ALL' && (row.thematique || '') !== fThema) return false;
    if (fSearch) {
      const hay = `${row.texte || ''} ${row.thematique || ''} ${row.sujet || ''}`.toLowerCase();
      if (!hay.includes(fSearch)) return false;
    }
    return true;
  };

  const filteredAns = answered.filter(matchesFilter);
  const filteredUnans = unanswered.filter(matchesFilter);

  const countEl = document.getElementById('aiDetailFilterCount');
  if (countEl) {
    if (activeTab === 'answered') {
      countEl.textContent = `${filteredAns.length} / ${answered.length} question(s)`;
    } else {
      countEl.textContent = `${filteredUnans.length} / ${unanswered.length} question(s)`;
    }
  }

  const paneAns = document.getElementById('paneAiDetailAnswered');
  if (paneAns) {
    if (answered.length === 0) {
      paneAns.innerHTML = `<div class="empty-requests-msg">Aucune question répondue détaillée disponible dans ce périmètre pour cette requête.</div>`;
    } else if (filteredAns.length === 0) {
      paneAns.innerHTML = `<div class="empty-requests-msg">Aucune question répondue ne correspond aux filtres sélectionnés.</div>`;
    } else {
      paneAns.innerHTML = `
        <div class="ai-detail-table-wrap">
          <table class="ai-detail-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Réponse de ${escapeHtml(targetName)}</th>
                <th>Réponse de ${escapeHtml(viewerName)}</th>
                <th style="text-align:center;">Affinité</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAns.map(r => {
                const rType = detectAiDetailRowType(r);
                const typeBadge = rType === 'G'
                  ? `<span class="ai-detail-type-pill is-g">G</span>`
                  : `<span class="ai-detail-type-pill is-m">M</span>`;
                const memCell = r.member_is_private
                  ? `<span class="ai-private-badge">🔒 Privé</span>`
                  : `${formatAiAnswerLinesHtml(r.member_answer_lines, r.member_answer || 'Non renseigné')}${r.member_note ? `<div class="q-note-display">💬 ${escapeHtml(r.member_note)}</div>` : ''}`;
                const viewCell = formatAiAnswerLinesHtml(r.viewer_answer_lines, r.viewer_answer || 'Non répondu');
                const scCell = (r.compat_score !== null && r.compat_score !== undefined)
                  ? `<strong>${escapeHtml(String(r.compat_score))}%</strong>`
                  : `<span style="color:var(--text-dim);">—</span>`;
                return `
                  <tr>
                    <td>
                      <div style="font-weight:600; color:var(--text-bright);">${typeBadge}${escapeHtml(r.texte || '')}</div>
                      <div style="font-size:11px; color:var(--text-dim); margin-top:2px;">Classe ${escapeHtml(String(r.classe || ''))} • ${escapeHtml(r.thematique || '')} / ${escapeHtml(r.sujet || '')}</div>
                    </td>
                    <td>${memCell}</td>
                    <td>${viewCell}</td>
                    <td style="text-align:center; white-space:nowrap;">${scCell}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  const paneUnans = document.getElementById('paneAiDetailUnanswered');
  if (paneUnans) {
    if (unanswered.length === 0) {
      paneUnans.innerHTML = `<div class="empty-requests-msg">Aucune question en rapport non répondue n'a été relevée pour cette requête.</div>`;
    } else if (filteredUnans.length === 0) {
      paneUnans.innerHTML = `<div class="empty-requests-msg">Aucune question non répondue ne correspond aux filtres sélectionnés.</div>`;
    } else {
      const extraNote = totalUnans > unanswered.length
        ? `<div style="margin-top:10px; font-size:12px; color:var(--text-dim);">Affichage des ${unanswered.length} principales questions sur ${totalUnans} au total.</div>`
        : '';
      paneUnans.innerHTML = `
        <div class="ai-detail-table-wrap">
          <table class="ai-detail-table">
            <thead>
              <tr>
                <th>Question non répondue par ${escapeHtml(targetName)}</th>
                <th>Classe / Thématique</th>
                <th>Réponse de ${escapeHtml(viewerName)}</th>
              </tr>
            </thead>
            <tbody>
              ${filteredUnans.map(u => {
                const uType = detectAiDetailRowType(u);
                const typeBadge = uType === 'G'
                  ? `<span class="ai-detail-type-pill is-g">G</span>`
                  : `<span class="ai-detail-type-pill is-m">M</span>`;
                return `
                  <tr>
                    <td><strong>${typeBadge}${escapeHtml(u.texte || '')}</strong></td>
                    <td style="white-space:nowrap;">Classe ${escapeHtml(String(u.classe || ''))} • ${escapeHtml(u.thematique || '')}<br><span style="font-size:11px; color:var(--text-dim);">${escapeHtml(u.sujet || '')}</span></td>
                    <td>${formatAiAnswerLinesHtml(u.viewer_answer_lines, u.viewer_answer || 'Non répondu')}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${extraNote}
      `;
    }
  }
}

function openAiDetailModal(ctxKey, msgIdx) {
  const st = affinityAiState[ctxKey];
  if (!st || !st.messages || !st.messages[msgIdx]) return;
  const msg = st.messages[msgIdx];
  renderAiDetailModalContent({
    targetName: msg.target_pseudo || st.targetPseudo || 'Membre',
    viewerName: msg.comparator_pseudo || st.partnerPseudo || (getActiveProfile()?.pseudo || 'Demandeur'),
    answered: msg.detail_answered,
    unanswered: msg.detail_unanswered,
    totalUnans: msg.detail_unanswered_total
  });
}

function switchAiDetailTab(tabName) {
  aiDetailModalState.activeTab = tabName;
  const btnA = document.getElementById('btnAiDetailAnswered');
  const btnU = document.getElementById('btnAiDetailUnanswered');
  const paneA = document.getElementById('paneAiDetailAnswered');
  const paneU = document.getElementById('paneAiDetailUnanswered');
  const isA = (tabName === 'answered');
  btnA?.classList.toggle('active', isA);
  btnU?.classList.toggle('active', !isA);
  if (paneA) paneA.style.display = isA ? 'block' : 'none';
  if (paneU) paneU.style.display = !isA ? 'block' : 'none';
  renderAiDetailTables();
}

function closeAiDetailModal() {
  const modal = document.getElementById('modalAiDetail');
  if (modal) modal.style.display = 'none';
}

function populateAdminAiSelectors() {
  const selTarget = document.getElementById('selectAdminAiTarget');
  const selPartner = document.getElementById('selectAdminAiPartner');
  if (!selTarget || !selPartner) return;

  const prevT = selTarget.value;
  const prevP = selPartner.value;
  const eligible = (state.profiles || []).filter(p => p.role === 'subscriber' || p.role === 'guest');
  const optsHtml = eligible.map(p => {
    const roleBadge = (p.role === 'subscriber' ? '⭐ Abonné' : '👤 Invité') + getRoleTextSuffix(p);
    return `<option value="${p.id}">[${formatAffId(p.id)}] ${escapeHtml(p.pseudo)} (${roleBadge})</option>`;
  }).join('');

  selTarget.innerHTML = `<option value="">-- Sélectionner le membre à interroger --</option>` + optsHtml;
  selPartner.innerHTML = `<option value="">Aucun (analyse du membre seul)</option>` + optsHtml;

  if (prevT && eligible.some(p => String(p.id) === String(prevT))) {
    selTarget.value = prevT;
  } else {
    const alyssa = eligible.find(p => p.pseudo.toLowerCase() === 'alyssa') || eligible[0];
    if (alyssa) selTarget.value = String(alyssa.id);
  }

  if (prevP && eligible.some(p => String(p.id) === String(prevP))) {
    selPartner.value = prevP;
  } else {
    const ar30 = eligible.find(p => p.pseudo.toLowerCase() === 'ar30' && String(p.id) !== selTarget.value);
    if (ar30) selPartner.value = String(ar30.id);
  }

  onAdminAiSelectionChange();
}

function onAdminAiSelectionChange() {
  const selTarget = document.getElementById('selectAdminAiTarget');
  const selPartner = document.getElementById('selectAdminAiPartner');
  const selScope = document.getElementById('selectAdminAiScope');
  if (!selTarget) return;

  const tId = parseInt(selTarget.value, 10) || null;
  let pId = parseInt(selPartner?.value, 10) || null;
  if (pId && tId && pId === tId) {
    pId = null;
    if (selPartner) selPartner.value = '';
  }

  const profiles = state.profiles || [];
  const tProf = profiles.find(p => p.id === tId);
  const pProf = profiles.find(p => p.id === pId);
  const scopeVal = selScope?.value || 'all_detail';
  const scopeMap = {
    'all_detail': 'C1 à C9 (Détail Admin)',
    'c1_c2_detail': 'C1 & C2 simulées (Détail)',
    'all_pct': 'C1 à C9 simulées (% uniquement)'
  };

  const st = affinityAiState.admin;
  const changed = (st.targetId !== tId || st.partnerId !== pId || st.scopeText !== scopeMap[scopeVal]);
  st.targetId = tId;
  st.targetPseudo = tProf ? tProf.pseudo : '';
  st.partnerId = pId;
  st.partnerPseudo = pProf ? pProf.pseudo : '';
  st.scopeText = scopeMap[scopeVal] || 'C1 à C9 (Détail Admin)';
  if (changed) {
    st.messages = [];
    st.suggestions = [];
  }
  renderAffinityAiChat('admin');
}

function swapAdminAiSelection() {
  const selTarget = document.getElementById('selectAdminAiTarget');
  const selPartner = document.getElementById('selectAdminAiPartner');
  if (!selTarget || !selPartner) return;
  const t = selTarget.value;
  const p = selPartner.value;
  if (!p) return;
  selTarget.value = p;
  selPartner.value = t;
  onAdminAiSelectionChange();
}
window.swapAdminAiSelection = swapAdminAiSelection;

function focusAdminAiOnMatch(matchId) {
  const m = (state.adminSupervisionMatches || []).find(x => x.id === matchId);
  if (!m) return;
  switchTab('admin-affinity');
  const selTarget = document.getElementById('selectAdminAiTarget');
  const selPartner = document.getElementById('selectAdminAiPartner');
  if (selTarget) selTarget.value = String(m.receiver_id);
  if (selPartner) selPartner.value = String(m.sender_id);
  onAdminAiSelectionChange();
  const card = document.getElementById('adminAiSimulatorCard');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const inp = document.getElementById('aiQaInput_admin');
  if (inp) setTimeout(() => inp.focus(), 350);
}

// ==========================================
// JOURNAL HORODATÉ DES ÉCHANGES IA PAR MEMBRE (ADMIN)
// ==========================================
const adminExchangesState = {
  items: [],
  membersSummary: [],
  loading: false,
  searchTimer: null
};

function formatExchangeDateFr(rawTs) {
  if (!rawTs) return '—';
  const clean = String(rawTs).replace('T', ' ').slice(0, 19);
  const parts = clean.split(' ');
  const dParts = (parts[0] || '').split('-');
  if (dParts.length === 3) {
    return `${dParts[2]}/${dParts[1]}/${dParts[0]}${parts[1] ? ' à ' + parts[1] : ''}`;
  }
  return clean;
}

function populateAdminExchangesFilters() {
  const selMem = document.getElementById('selectAdminExchMember');
  const selPart = document.getElementById('selectAdminExchPartner');
  const selDir = document.getElementById('selectAdminExchDirection');
  if (!selMem || !selPart) return;

  const prevMem = selMem.value || 'ALL';
  const prevPart = selPart.value || 'ALL';

  const summaryMap = {};
  (adminExchangesState.membersSummary || []).forEach(ms => {
    summaryMap[String(ms.id)] = ms;
  });

  const eligible = (state.profiles || [])
    .filter(p => p.role === 'subscriber' || p.role === 'guest')
    .sort((a, b) => {
      const ca = summaryMap[String(a.id)]?.total_count || 0;
      const cb = summaryMap[String(b.id)]?.total_count || 0;
      if (cb !== ca) return cb - ca;
      return String(a.pseudo || '').localeCompare(String(b.pseudo || ''), 'fr');
    });

  const memOpts = eligible.map(p => {
    const cnt = summaryMap[String(p.id)]?.total_count || 0;
    const cntTag = cnt > 0 ? ` — ${cnt} échange(s)` : '';
    const iaTag = getRoleTextSuffix(p);
    return `<option value="${p.id}">[${formatAffId(p.id)}] ${escapeHtml(p.pseudo)}${iaTag}${cntTag}</option>`;
  }).join('');

  selMem.innerHTML = `<option value="ALL">Tous les membres (${eligible.length})</option>` + memOpts;
  selMem.value = (prevMem !== 'ALL' && eligible.some(p => String(p.id) === prevMem)) ? prevMem : 'ALL';

  const partnerOpts = eligible
    .filter(p => String(p.id) !== selMem.value)
    .map(p => `<option value="${p.id}">[${formatAffId(p.id)}] ${escapeHtml(p.pseudo)}${getRoleTextSuffix(p)}</option>`)
    .join('');

  selPart.innerHTML = `<option value="ALL">Tous les autres membres</option>` + partnerOpts;
  selPart.value = (prevPart !== 'ALL' && prevPart !== selMem.value && eligible.some(p => String(p.id) === prevPart))
    ? prevPart
    : 'ALL';

  if (selDir) {
    selDir.disabled = (selMem.value === 'ALL');
    if (selMem.value === 'ALL') selDir.value = 'all';
  }

  renderAdminExchMemberPills();
}

function renderAdminExchMemberPills() {
  const pillsEl = document.getElementById('adminExchMemberPills');
  const selMem = document.getElementById('selectAdminExchMember');
  if (!pillsEl || !selMem) return;

  const activeVal = selMem.value || 'ALL';
  const withExchanges = (adminExchangesState.membersSummary || []).filter(m => (m.total_count || 0) > 0);
  if (withExchanges.length === 0) {
    pillsEl.innerHTML = '';
    return;
  }

  const allPill = `
    <button type="button" class="admin-exch-member-pill ${activeVal === 'ALL' ? 'active' : ''}" onclick="selectAdminExchQuickMember('ALL')">
      🌐 Tous
    </button>
  `;
  const memPills = withExchanges.map(m => `
    <button type="button" class="admin-exch-member-pill ${String(m.id) === String(activeVal) ? 'active' : ''}"
            onclick="selectAdminExchQuickMember('${m.id}')"
            title="${m.asked_count || 0} posée(s) • ${m.received_count || 0} reçue(s)">
      <span>${isAiProfile(m) ? '🤖' : '👤'} ${escapeHtml(m.pseudo)}</span>
      <span class="badge-count">${m.total_count}</span>
    </button>
  `).join('');

  pillsEl.innerHTML = allPill + memPills;
}

function selectAdminExchQuickMember(memberId) {
  const selMem = document.getElementById('selectAdminExchMember');
  const selDir = document.getElementById('selectAdminExchDirection');
  if (selMem) selMem.value = String(memberId);
  if (selDir) {
    selDir.disabled = (String(memberId) === 'ALL');
    if (String(memberId) === 'ALL') selDir.value = 'all';
  }
  onAdminExchFilterChange(true);
}

function onAdminExchFilterChange(memberChanged = false) {
  if (memberChanged) {
    populateAdminExchangesFilters();
  }
  loadAdminAffinityExchanges();
}

function onAdminExchSearchInput() {
  if (adminExchangesState.searchTimer) clearTimeout(adminExchangesState.searchTimer);
  adminExchangesState.searchTimer = setTimeout(() => {
    loadAdminAffinityExchanges();
  }, 250);
}

function resetAdminExchangesFilters() {
  const selMem = document.getElementById('selectAdminExchMember');
  const selDir = document.getElementById('selectAdminExchDirection');
  const selPart = document.getElementById('selectAdminExchPartner');
  const selSrc = document.getElementById('selectAdminExchSource');
  const dFrom = document.getElementById('inputAdminExchDateFrom');
  const dTo = document.getElementById('inputAdminExchDateTo');
  const qInp = document.getElementById('inputAdminExchSearch');

  if (selMem) selMem.value = 'ALL';
  if (selDir) { selDir.value = 'all'; selDir.disabled = true; }
  if (selPart) selPart.value = 'ALL';
  if (selSrc) selSrc.value = 'all';
  if (dFrom) dFrom.value = '';
  if (dTo) dTo.value = '';
  if (qInp) qInp.value = '';

  populateAdminExchangesFilters();
  loadAdminAffinityExchanges();
}

async function loadAdminAffinityExchanges(quiet = false) {
  if (!isCurrentAdmin()) return;
  const listEl = document.getElementById('adminAffinityExchangesList');
  if (!listEl) return;

  const memberId = document.getElementById('selectAdminExchMember')?.value || 'ALL';
  const direction = document.getElementById('selectAdminExchDirection')?.value || 'all';
  const partnerId = document.getElementById('selectAdminExchPartner')?.value || 'ALL';
  const sourceType = document.getElementById('selectAdminExchSource')?.value || 'all';
  const dateFrom = document.getElementById('inputAdminExchDateFrom')?.value || '';
  const dateTo = document.getElementById('inputAdminExchDateTo')?.value || '';
  const qText = (document.getElementById('inputAdminExchSearch')?.value || '').trim();

  const params = new URLSearchParams();
  if (memberId && memberId !== 'ALL') params.set('member_id', memberId);
  if (direction && direction !== 'all') params.set('direction', direction);
  if (partnerId && partnerId !== 'ALL') params.set('partner_id', partnerId);
  if (sourceType && sourceType !== 'all') params.set('source_type', sourceType);
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  if (qText) params.set('q', qText);

  adminExchangesState.loading = true;
  if (!quiet && adminExchangesState.items.length === 0) {
    listEl.innerHTML = `<div class="empty-requests-msg">⏳ Chargement des échanges horodatés...</div>`;
  }

  try {
    const res = await authFetch(`${API_BASE}/api/admin/affinity/exchanges?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur chargement des échanges IA');

    adminExchangesState.items = Array.isArray(data.exchanges) ? data.exchanges : [];
    adminExchangesState.membersSummary = Array.isArray(data.members_summary) ? data.members_summary : [];
    populateAdminExchangesFilters();
    renderAdminAffinityExchanges();
  } catch (err) {
    listEl.innerHTML = `<div class="empty-requests-msg">⚠️ ${escapeHtml(err.message)}</div>`;
  } finally {
    adminExchangesState.loading = false;
  }
}

function renderAdminAffinityExchanges() {
  const listEl = document.getElementById('adminAffinityExchangesList');
  const statsEl = document.getElementById('adminExchStatsBar');
  if (!listEl) return;

  const items = adminExchangesState.items || [];
  const subCount = items.filter(e => !e.is_admin_sim).length;
  const simCount = items.filter(e => !!e.is_admin_sim).length;

  if (statsEl) {
    statsEl.innerHTML = `
      <span>💬 Total affiché : <strong style="color:var(--text-bright);">${items.length} échange(s)</strong></span>
      <span>💞 Abonnés (Mes Affinités) : <strong>${subCount}</strong> &bull; 🛡️ Simulations Admin : <strong>${simCount}</strong></span>
    `;
  }

  if (items.length === 0) {
    listEl.innerHTML = `
      <div class="empty-requests-msg">
        Aucun échange de question IA ne correspond aux filtres sélectionnés.<br>
        <span style="font-size:12px; color:var(--text-dim);">Chaque nouvelle question posée par un abonné dans « Mes Affinités » ou simulée ci-dessus est automatiquement horodatée et archivée ici.</span>
      </div>
    `;
    return;
  }

  listEl.innerHTML = items.map((ex, idx) => {
    const isSim = !!ex.is_admin_sim;
    const typeBadge = isSim
      ? `<span class="role-badge" style="background:rgba(56,189,248,0.16); border:1px solid rgba(56,189,248,0.4); color:#7dd3fc;">🛡️ Simulation Admin</span>`
      : `<span class="role-badge" style="background:rgba(236,72,153,0.16); border:1px solid rgba(236,72,153,0.4); color:#f9a8d4;">💞 Échange Abonné</span>`;
    const matchBadge = ex.match_id ? `<span class="badge-soft">Match #${ex.match_id}</span>` : '';
    const askerIaBadge = getIaBadgeHtml({ is_ai: ex.asker_is_ai, code_profil: ex.asker_code, pseudo: ex.asker_pseudo }, true);
    const targetIaBadge = getIaBadgeHtml({ is_ai: ex.target_is_ai, code_profil: ex.target_code, pseudo: ex.target_pseudo }, true);
    const askerLabel = (isSim && !ex.has_comparator)
      ? `<span class="badge-soft">👑 Superviseur (analyse seule)</span>`
      : `<button type="button" class="admin-exch-badge-link" onclick="selectAdminExchQuickMember('${ex.asker_id}')" title="Filtrer sur ce membre">👤 ${escapeHtml(ex.asker_pseudo || 'Membre #' + ex.asker_id)}</button>${askerIaBadge}`;
    const targetBtn = `<button type="button" class="admin-exch-badge-link" onclick="selectAdminExchQuickMember('${ex.target_id}')" title="Filtrer sur ce membre">🎯 ${escapeHtml(ex.target_pseudo || 'Membre #' + ex.target_id)}</button>${targetIaBadge}`;

    const hasDetail = (Array.isArray(ex.detail_answered) && ex.detail_answered.length > 0)
      || (Array.isArray(ex.detail_unanswered) && ex.detail_unanswered.length > 0);
    const detailBtn = hasDetail
      ? `
        <div style="display:flex; justify-content:flex-end; margin-top:4px;">
          <button type="button" class="btn btn-xs btn-primary" onclick="openAiExchangeDetailModal(${idx})">
            🔍 Détail (répondues &amp; non répondues)
          </button>
        </div>
      `
      : '';

    return `
      <div class="admin-exch-item ${isSim ? 'is-sim' : 'is-sub'}">
        <div class="admin-exch-item-header">
          <div class="admin-exch-pair">
            ${askerLabel}
            <span style="color:var(--text-dim);">➜</span>
            ${targetBtn}
            ${typeBadge}
            ${matchBadge}
          </div>
          <div class="admin-exch-meta-right">
            <span class="admin-exch-timestamp">🕒 ${escapeHtml(formatExchangeDateFr(ex.created_at))}</span>
          </div>
        </div>
        <div class="ai-qa-msg is-user" style="max-width:100%; align-self:stretch;">
          <div class="ai-qa-msg-meta"><span>❓</span> Question posée</div>
          <div>${escapeHtml(ex.question || '')}</div>
        </div>
        <div class="ai-qa-msg is-assistant" style="max-width:100%; align-self:stretch;">
          <div class="ai-qa-msg-meta">🤖 Réponse IA${ex.engine && ex.engine !== 'affinity-local' ? ` • ${escapeHtml(ex.engine)}` : ''}</div>
          <div>${formatAiMarkdownSafe(ex.answer || '')}</div>
        </div>
        ${detailBtn}
      </div>
    `;
  }).join('');
}

function openAiExchangeDetailModal(exIdx) {
  const ex = (adminExchangesState.items || [])[exIdx];
  if (!ex) return;
  renderAiDetailModalContent({
    targetName: ex.target_pseudo || `Membre #${ex.target_id}`,
    viewerName: ex.comparator_pseudo || ex.asker_pseudo || 'Demandeur',
    answered: ex.detail_answered,
    unanswered: ex.detail_unanswered,
    totalUnans: ex.detail_unanswered_total
  });
}

async function computeAffinityAction() {
  const p1Id = parseInt(document.getElementById('affProfile1')?.value, 10);
  const p2Id = parseInt(document.getElementById('affProfile2')?.value, 10);

  if (!p1Id || !p2Id) {
    alert('Veuillez sélectionner deux membres pour calculer leur affinité.');
    return;
  }

  if (p1Id === p2Id) {
    alert('Veuillez sélectionner deux profils différents pour comparer leurs affinités.');
    return;
  }

  const p1 = state.profiles.find(p => p.id === p1Id);
  const p2 = state.profiles.find(p => p.id === p2Id);
  if (p1?.role === 'admin' || p2?.role === 'admin') {
    alert('Un compte administrateur supervise le système et ne participe pas aux calculs de match.');
    return;
  }

  const alertBox = document.getElementById('affinityRuleAlert');
  const resultsCard = document.getElementById('affinityResultsContainer');

  try {
    const requesterId = state.realAdminId || (state.currentUser ? state.currentUser.id : state.activeProfileId);
    const res = await fetch(`${API_BASE}/api/affinity/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        profile1_id: p1Id, 
        profile2_id: p2Id,
        requester_id: requesterId,
        simulated_role: state.simulatedRole 
      })
    });
    const data = await res.json();

    if (!res.ok) {
      if (data.error === 'FICHE_MANQUANTE') {
        alertBox.style.display = 'flex';
        resultsCard.style.display = 'none';
        const elTitle = document.getElementById('affinityRuleAlertTitle');
        const elIcon = document.getElementById('affinityRuleAlertIcon');
        const elBtn = document.getElementById('btnFixCards');
        if (elTitle) elTitle.textContent = "Profil à compléter pour débloquer les calculs";
        if (elIcon) elIcon.textContent = "⚠️";
        if (elBtn) {
          elBtn.textContent = "Compléter le profil maintenant →";
          elBtn.onclick = () => switchTab('profiles');
        }
        document.getElementById('affinityRuleAlertText').textContent = data.message;
        return;
      }
      if (data.error === 'ACCES_RESTREINT') {
        alertBox.style.display = 'none';
        resultsCard.style.display = 'none';
        alert('🔒 Accès Restreint : ' + data.message);
        return;
      }
      throw new Error(data.message || data.error);
    }

    // Cas où les deux profils n'ont pas encore de questions communes répondues
    if (data.total_questions_communes === 0 || data.questions_evaluees === 0) {
      alertBox.style.display = 'flex';
      const elTitle = document.getElementById('affinityRuleAlertTitle');
      const elIcon = document.getElementById('affinityRuleAlertIcon');
      const elBtn = document.getElementById('btnFixCards');
      if (elTitle) elTitle.textContent = "Questionnaire : Aucune réponse commune pour le moment";
      if (elIcon) elIcon.textContent = "ℹ️";
      if (elBtn) {
        elBtn.textContent = "Répondre aux questionnaires →";
        elBtn.onclick = () => switchTab('questionnaire');
      }
      document.getElementById('affinityRuleAlertText').textContent = data.message || "Ces deux membres n'ont pas encore répondu à des questions de questionnaire en commun. Le diagnostic préalable d'identité physique (+ sur vous / + sur l'autre) ci-dessous est cependant d'ores et déjà calculé et disponible.";
    } else {
      alertBox.style.display = 'none';
    }

    // Afficher le rapport d'affinité et le diagnostic d'identité préalable
    resultsCard.style.display = 'flex';
    state.lastAffinityResult = data;
    renderAffinityResults(data);

    // Mettre à jour le Hero et la Smartwatch
    const p1Pseudo = data.profile1?.pseudo || 'Profil 1';
    const p2Pseudo = data.profile2?.pseudo || 'Profil 2';
    const heroRateEl = document.getElementById('heroMatchRate');
    if (heroRateEl) heroRateEl.textContent = `${data.score_global ?? 0}%`;
    document.getElementById('watchScore').textContent = `${data.score_global ?? 0}%`;
    const watchMatchDesc = document.getElementById('watchMatchDesc');
    if (watchMatchDesc) watchMatchDesc.textContent = `Match ${p1Pseudo} & ${p2Pseudo}`;

    // Rafraîchir l'historique du cockpit superviseur
    if (isCurrentAdmin()) {
      await loadAdminMatchHubData();
    }
  } catch (err) {
    alert('Erreur lors du calcul : ' + err.message);
  }
}

function renderAffinityResults(data, options = {}) {
  // 0. Diagnostic Préalable : Compatibilité Identité (Moi & L'Autre)
  renderIdentityPreCheckResults(data.identity_compatibility);

  // 1. Jauge Circulaire
  const score = data.score_global ?? 0;
  const circle = document.getElementById('gaugeScoreCircle');
  const valText = document.getElementById('gaugeValue');
  const verdict = document.getElementById('matchVerdict');

  valText.textContent = `${score}%`;

  // Animation périmètre SVG (circonférence = 2 * PI * 85 ~= 534)
  const offset = 534 - (534 * (score / 100));
  setTimeout(() => {
    if (circle) circle.style.strokeDashoffset = offset;
  }, 50);

  let verdictText = '';
  if (score >= 80) {
    verdictText = '✨ <strong>Connexion Élective Exceptionnelle</strong> : Forte convergence de valeurs et synergie relationnelle.';
  } else if (score >= 60) {
    verdictText = '🤝 <strong>Belle Complicité</strong> : De nombreux points d\'ancrage avec des complémentarités intéressantes.';
  } else {
    verdictText = '⚡ <strong>Personnalités Différentes</strong> : Diversité d\'opinions et de modes de vie nécessitant des compromis.';
  }

  // Ajout de la distance kilométrique si disponible
  if (data.distance_km !== undefined && data.distance_km !== null) {
    const v1 = data.profile1?.ville || data.profile1?.identite?.habite_commune || data.profile1?.identite?.ville || '?';
    const v2 = data.profile2?.ville || data.profile2?.identite?.habite_commune || data.profile2?.identite?.ville || '?';
    verdictText += `<div style="margin-top:10px; font-size:13px; color:var(--accent-cyan); font-weight:600;">🚗 Distance entre les deux profils : <strong>${data.distance_km} km</strong> (${v1} ⇄ ${v2})</div>`;
  }

  verdict.innerHTML = verdictText;

  // 2. Barres des 4 axes
  const setBar = (scoreVal, valId, barId) => {
    const elVal = document.getElementById(valId);
    const elBar = document.getElementById(barId);
    if (!elVal || !elBar) return;
    if (scoreVal !== null && scoreVal !== undefined) {
      elVal.textContent = `${scoreVal}%`;
      setTimeout(() => { elBar.style.width = `${scoreVal}%`; }, 100);
    } else {
      elVal.textContent = '--%';
      elBar.style.width = '0%';
    }
  };

  if (data.axes) {
    setBar(data.axes.G, 'scoreG', 'barG');
    setBar(data.axes.V, 'scoreV', 'barV');
    setBar(data.axes.A, 'scoreA', 'barA');
    setBar(data.axes.DP_synergy, 'scoreDP', 'barDP');
  } else {
    setBar(null, 'scoreG', 'barG');
    setBar(null, 'scoreV', 'barV');
    setBar(null, 'scoreA', 'barA');
    setBar(null, 'scoreDP', 'barDP');
  }

  // 3. Graphique Radar SVG interactif
  renderRadarChart(data.thematiques);

  // 4. Liste des incompatibilités (affichage de la question en mode Détail, ou regroupement par sujet en mode %)
  const rawMode = (options && options.restitutionMode) || data.validated_restitution || data.proposed_restitution || data.restitution_mode || 'percentage';
  const vigilanceList = document.getElementById('vigilanceList');
  const detailIdsSet = new Set((data.questions_details || []).map(q => Number(q.id)));

  const canShowQuestionText = (p) => {
    if (!p || !p.texte) return false;
    if (p.id && detailIdsSet.has(Number(p.id))) return true;
    if (typeof rawMode === 'string') return rawMode.toLowerCase() === 'detail';
    if (typeof rawMode === 'object' && rawMode !== null) {
      if (p.classe !== undefined && p.classe !== null) {
        const clStr = String(p.classe);
        if (String(rawMode[clStr] || '').toLowerCase() === 'detail') return true;
        return Object.entries(rawMode).some(([k, v]) => k.endsWith(`:${clStr}`) && String(v).toLowerCase() === 'detail');
      }
      return Object.values(rawMode).some(m => String(m).toLowerCase() === 'detail') && detailIdsSet.size > 0;
    }
    return false;
  };

  // Fallback client si un ancien match sauvegardé ne contient pas encore data.incompatibilites
  let incompatItems = Array.isArray(data.incompatibilites) ? data.incompatibilites : null;
  if (!incompatItems) {
    const p1Pseudo = data.profile1?.pseudo || 'Profil 1';
    const p2Pseudo = data.profile2?.pseudo || 'Profil 2';
    incompatItems = [];
    (data.questions_details || []).forEach(q => {
      if (q.p1_private_masked || q.p2_private_masked) return;
      const a1 = q.p1_answers || {};
      const a2 = q.p2_answers || {};
      let reason = null;
      if (q.type === 'G') {
        const v1 = Number(a1.G || 0);
        const v2 = Number(a2.G || 0);
        if ((v1 === 5 || v1 === 6) && (v2 === 1 || v2 === 4)) {
          reason = `${p1Pseudo} : ${getAffinityScaleInfo('G', v1).label} ⇄ ${p2Pseudo} : ${getAffinityScaleInfo('G', v2).label}`;
        } else if ((v2 === 5 || v2 === 6) && (v1 === 1 || v1 === 4)) {
          reason = `${p2Pseudo} : ${getAffinityScaleInfo('G', v2).label} ⇄ ${p1Pseudo} : ${getAffinityScaleInfo('G', v1).label}`;
        }
      } else {
        const v1a = Number(a1.A || 0), v2a = Number(a2.A || 0);
        const v1d = Number(a1.D || 0), v2d = Number(a2.D || 0);
        const v1p = Number(a1.P || 0), v2p = Number(a2.P || 0);
        if (v1p === 9 && v2d >= 4 && v2d <= 8) {
          reason = `${p1Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', 9, q).label} » ⇄ ${p2Pseudo} : ${getAffinityScaleInfo('D', v2d, q).label}`;
        } else if (v1p === 9 && v2a >= 3 && v2a <= 8) {
          reason = `${p1Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', 9, q).label} » ⇄ ${p2Pseudo} : Actuel « ${getAffinityScaleInfo('A', v2a, q).label} »`;
        } else if (v1d === 9 && v2p >= 4 && v2p <= 8) {
          reason = `${p1Pseudo} : Au futur « ${getAffinityScaleInfo('D', 9, q).label} » ⇄ ${p2Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', v2p, q).label} »`;
        } else if (v2p === 9 && v1d >= 4 && v1d <= 8) {
          reason = `${p2Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', 9, q).label} » ⇄ ${p1Pseudo} : ${getAffinityScaleInfo('D', v1d, q).label}`;
        } else if (v2p === 9 && v1a >= 3 && v1a <= 8) {
          reason = `${p2Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', 9, q).label} » ⇄ ${p1Pseudo} : Actuel « ${getAffinityScaleInfo('A', v1a, q).label} »`;
        } else if (v2d === 9 && v1p >= 4 && v1p <= 8) {
          reason = `${p2Pseudo} : Au futur « ${getAffinityScaleInfo('D', 9, q).label} » ⇄ ${p1Pseudo} : Chez l'autre « ${getAffinityScaleInfo('P', v1p, q).label} »`;
        }
      }
      if (reason) {
        incompatItems.push({
          id: q.id,
          classe: q.classe,
          thematique: q.thematique,
          sujet: q.sujet,
          texte: q.texte,
          score: q.score,
          reason
        });
      }
    });
  }

  if (incompatItems.length > 0) {
    const groupedIncomp = new Map();
    incompatItems.forEach(p => {
      const th = p.thematique || 'Général';
      const suj = p.sujet || 'Général';
      const showQ = canShowQuestionText(p);
      const key = showQ ? `Q::${p.id || p.texte}::${th}::${suj}` : `S::${th}::${suj}`;
      if (!groupedIncomp.has(key)) {
        groupedIncomp.set(key, {
          mainLabel: showQ ? p.texte : `${th} • ${suj}`,
          subLabel: showQ ? `${th} • ${suj}` : '',
          reason: showQ ? (p.reason || '') : '',
          score: Number(p.score) || 0,
          count: 1
        });
      } else {
        groupedIncomp.get(key).count += 1;
      }
    });
    vigilanceList.innerHTML = Array.from(groupedIncomp.values()).map(entry => {
      const countSuffix = entry.count > 1 ? ` (${entry.count} incompatibilités)` : '';
      return `
        <div class="point-item">
          <div class="point-label-block">
            <span class="point-main-label">${escapeHtml(entry.mainLabel)}${countSuffix}</span>
            ${entry.subLabel ? `<span class="point-sub-label">${escapeHtml(entry.subLabel)}</span>` : ''}
            ${entry.reason ? `<span class="point-incompat-reason">🚫 ${escapeHtml(entry.reason)}</span>` : ''}
          </div>
          <span class="point-score">${entry.count > 1 ? `${entry.count}` : `${entry.score}%`}</span>
        </div>
      `;
    }).join('');
  } else {
    vigilanceList.innerHTML = `<div class="empty-state-mini"><p>Aucune incompatibilité majeure (Déteste / Impossible vs Aimé) détectée. ✅</p></div>`;
  }

  // 5. Restitution : Pourcentages par Thématique & par Sujet
  const restBadge = document.getElementById('restitutionModeBadge');
  const questionsCount = (data.questions_details || []).length;

  let modeBadgeLabel = 'Mode Accordé : 📊 Pourcentage par thématique & sujet';
  if (typeof rawMode === 'object' && rawMode !== null) {
    const hasDet = Object.values(rawMode).some(m => m === 'detail');
    const hasPct = Object.values(rawMode).some(m => m === 'percentage');
    if (hasDet && hasPct) {
      modeBadgeLabel = 'Mode Accordé : 🔍 Détail par question & 📊 Pourcentage';
    } else if (hasDet) {
      modeBadgeLabel = 'Mode Accordé : 🔍 Détail question par question';
    } else {
      modeBadgeLabel = 'Mode Accordé : 📊 Pourcentage par thématique & sujet';
    }
  } else if (rawMode === 'detail' || questionsCount > 0) {
    modeBadgeLabel = 'Mode Accordé : 🔍 Détail question par question & 📊 Pourcentage';
  }

  if (restBadge) {
    restBadge.textContent = modeBadgeLabel;
  }

  renderThematiquesAndSujets(data, rawMode);

  // 6. Restitution : Comparaison Détaillée Question par Question
  renderQuestionsDetailSection(data, rawMode);
}

// Rendu des barres de progression en pourcentage par thématique et sujet
function renderThematiquesAndSujets(data, modeOverride) {
  const container = document.getElementById('themasSujetsList');
  if (!container) return;

  const thematiques = data.thematiques || {};
  const sujetsMap = data.sujets || {};
  const qDetails = Array.isArray(data.questions_details) ? data.questions_details : [];

  const entries = Object.entries(thematiques);
  if (entries.length === 0) {
    container.innerHTML = `<div style="padding:15px; color:var(--text-dim); font-size:12.5px; text-align:center;">Aucune donnée thématique à afficher.</div>`;
    return;
  }

  // Vérifier si l'autorisation "Détail" est active pour ce rapport
  const rawMode = (modeOverride !== undefined && modeOverride !== null) ? modeOverride : data.restitution_mode;
  const hasDetailAccess = qDetails.length > 0 && (
    typeof rawMode === 'string'
      ? rawMode.toLowerCase() === 'detail'
      : (rawMode && typeof rawMode === 'object'
          ? Object.values(rawMode).some(m => String(m).toLowerCase() === 'detail')
          : true)
  );

  container.innerHTML = entries.map(([thName, thScore]) => {
    const sujetsForTh = sujetsMap[thName] || {};
    const sujetsEntries = Object.entries(sujetsForTh);
    const thArg = encodeURIComponent(thName);
    const thHasQ = hasDetailAccess && qDetails.some(q => q.thematique === thName);

    const getScoreColor = (sc) => {
      if (sc >= 80) return 'var(--accent-teal)';
      if (sc >= 60) return 'var(--accent-cyan)';
      if (sc >= 40) return '#f59e0b';
      return '#ef4444';
    };

    const sujetsHtml = sujetsEntries.map(([sName, sScore]) => {
      const col = getScoreColor(sScore);
      const sArg = encodeURIComponent(sName);
      const sHasQ = hasDetailAccess && qDetails.some(q => q.thematique === thName && q.sujet === sName);
      const clickAttr = sHasQ
        ? `onclick="openDetailForAffinityGroup(decodeURIComponent('${thArg}'), decodeURIComponent('${sArg}'))" title="Cliquer pour voir le détail des questions/réponses de « ${escapeHtml(sName)} »" style="margin-top:7px; font-size:12px; cursor:pointer; padding:4px 6px; border-radius:6px; transition:background 0.15s;" onmouseover="this.style.background='rgba(56,189,248,0.09)'" onmouseout="this.style.background='transparent'"`
        : `style="margin-top:7px; font-size:12px;"`;
      return `
        <div class="sujet-progress-row" ${clickAttr}>
          <div style="display:flex; justify-content:space-between; margin-bottom:3px; gap:8px;">
            <span style="color:var(--text-main);">${escapeHtml(sName)}${sHasQ ? ' <span style="opacity:0.65; font-size:10.5px;">🔍</span>' : ''}</span>
            <strong style="color:${col};">${sScore}%</strong>
          </div>
          <div style="height:5px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden;">
            <div style="height:100%; width:${sScore}%; background:${col}; border-radius:3px; transition:width 0.6s ease;"></div>
          </div>
        </div>
      `;
    }).join('');

    const thClickAttr = thHasQ
      ? `onclick="openDetailForAffinityGroup(decodeURIComponent('${thArg}'), '')" title="Cliquer pour voir le détail des questions/réponses de « ${escapeHtml(thName)} »" style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.05); padding:4px 6px 8px 6px; border-radius:6px; cursor:pointer; transition:background 0.15s;" onmouseover="this.style.background='rgba(56,189,248,0.09)'" onmouseout="this.style.background='transparent'"`
      : `style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:8px;"`;

    return `
      <div class="thema-detail-card" style="background:rgba(255,255,255,0.03); border:1px solid var(--border-color); border-radius:10px; padding:14px; margin-bottom:12px;">
        <div ${thClickAttr}>
          <span style="font-weight:700; font-size:13.5px; color:var(--text-bright);">${escapeHtml(thName)}${thHasQ ? ' <span style="opacity:0.7; font-size:11px; font-weight:500;">🔍</span>' : ''}</span>
          <span class="badge-soft" style="font-weight:700; font-size:12.5px; color:${getScoreColor(thScore)};">${thScore}%</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:4px;">
          ${sujetsEntries.length > 0 ? sujetsHtml : `<span style="font-size:11.5px; color:var(--text-dim); font-style:italic;">Pas de sous-sujets individualisés</span>`}
        </div>
      </div>
    `;
  }).join('');
}

function openDetailForAffinityGroup(thName, sName = '') {
  const sec = document.getElementById('questionsDetailSection');
  if (!sec || sec.style.display === 'none') return;
  const selThema = document.getElementById('selectThemaQuestionDetail');
  const inpSearch = document.getElementById('inputSearchQuestionDetail');
  const selType = document.getElementById('selectTypeQuestionDetail');
  if (selThema && thName) selThema.value = thName;
  if (inpSearch) inpSearch.value = '';
  if (selType) selType.value = 'ALL';
  state.currentDetailSujetFilter = sName || '';
  filterQuestionsDetailView();
  sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.openDetailForAffinityGroup = openDetailForAffinityGroup;

// Rendu et filtrage de la section détaillée question par question
function renderQuestionsDetailSection(data, mode) {
  const sec = document.getElementById('questionsDetailSection');
  if (!sec) return;

  const questions = data.questions_details || [];
  let shouldShow = questions.length > 0;
  if (typeof mode === 'string' && mode.toLowerCase() === 'percentage') {
    shouldShow = false;
  } else if (typeof mode === 'object' && mode !== null) {
    shouldShow = Object.values(mode).some(m => String(m).toLowerCase() === 'detail') && questions.length > 0;
  }

  if (!shouldShow || questions.length === 0) {
    sec.style.display = 'none';
    return;
  }

  sec.style.display = 'block';
  state.currentQuestionsDetails = questions;
  state.currentQuestionsAffinityResult = data;
  state.currentDetailSujetFilter = '';

  // Remplir le sélecteur de thématiques
  const selectThema = document.getElementById('selectThemaQuestionDetail');
  if (selectThema) {
    const uniqueThemas = [...new Set(questions.map(q => q.thematique).filter(Boolean))].sort();
    selectThema.innerHTML = `<option value="ALL">Toutes les thématiques (${questions.length} questions)</option>` +
      uniqueThemas.map(th => `<option value="${th}">${th}</option>`).join('');
  }

  filterQuestionsDetailView();
}

function filterQuestionsDetailView() {
  const container = document.getElementById('questionsDetailList');
  if (!container) return;

  const questions = state.currentQuestionsDetails || [];
  const searchVal = (document.getElementById('inputSearchQuestionDetail')?.value || '').trim().toLowerCase();
  const selectedThema = document.getElementById('selectThemaQuestionDetail')?.value || 'ALL';
  const selectedType = document.getElementById('selectTypeQuestionDetail')?.value || 'ALL';
  const selectedSujet = state.currentDetailSujetFilter || '';

  const data = state.currentQuestionsAffinityResult || {};
  const p1Pseudo = data.profile1?.pseudo || 'Demandeur';
  const p2Pseudo = data.profile2?.pseudo || 'Partenaire';

  const filtered = questions.filter(q => {
    if (selectedThema !== 'ALL' && q.thematique !== selectedThema) return false;
    if (selectedSujet && q.sujet !== selectedSujet) return false;
    if (selectedType === 'G' && q.type !== 'G') return false;
    if (selectedType === 'MULTI' && q.type === 'G') return false;
    if (searchVal) {
      const matchText = (q.texte || '').toLowerCase();
      const matchSujet = (q.sujet || '').toLowerCase();
      const matchThema = (q.thematique || '').toLowerCase();
      if (!matchText.includes(searchVal) && !matchSujet.includes(searchVal) && !matchThema.includes(searchVal)) {
        return false;
      }
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-dim); font-size:13px;">Aucune question ne correspond à vos filtres de recherche.</div>`;
    return;
  }

  const formatAnswerText = (val, axis = '', isMaskedPrivate = false, isUnlockedPrivate = false, qObj = null) => {
    if (isMaskedPrivate) {
      return `<span class="ans-tag ans-priv">🔒 Privé</span>`;
    }
    if (val === undefined || val === null || val === 0) return `<span style="color:var(--text-dim); font-style:italic;">Non renseigné</span>`;
    const num = parseFloat(val);
    const privMark = isUnlockedPrivate ? ' <span title="Réponse privée autorisée" style="font-size:11px;">🔓</span>' : '';
    if (String(axis).toUpperCase() === 'G') {
      const decG = getAffinityScaleInfo('G', num, qObj);
      const cls = (num === 1 || num === 4) ? 'ans-high' : ((num === 3 || num === 7) ? 'ans-med' : (num === 2 ? 'ans-low' : 'ans-9'));
      return `<span class="ans-tag ${cls}">${num} : ${escapeHtml(decG.label)}${privMark}</span>`;
    }
    if (axis) {
      const decAx = getAffinityScaleInfo(axis, num, qObj);
      const axUp = String(axis).toUpperCase();
      let cls = 'ans-med';
      if (num === 9) cls = 'ans-9';
      else if (axUp === 'D' || axUp === 'P') cls = num >= 4 ? 'ans-high' : (num === 1 ? 'ans-low' : 'ans-med');
      else cls = num >= 4 ? 'ans-high' : (num >= 3 ? 'ans-med' : 'ans-low');
      return `<span class="ans-tag ${cls}">${num} : ${escapeHtml(decAx.label)}${privMark}</span>`;
    }
    if (num === 9) return `<span class="ans-tag ans-9">9 : Pas du tout / Jamais${privMark}</span>`;
    if (num >= 4) return `<span class="ans-tag ans-high">${num} : Très fort / Souvent${privMark}</span>`;
    if (num >= 3) return `<span class="ans-tag ans-med">${num} : Modéré / Régulier${privMark}</span>`;
    return `<span class="ans-tag ans-low">${num} : Faible / Rarement${privMark}</span>`;
  };

  container.innerHTML = filtered.map(q => {
    let scoreBadgeCls = 'b-high';
    if (q.score < 50) scoreBadgeCls = 'b-low';
    else if (q.score < 75) scoreBadgeCls = 'b-med';

    const p1Masked = !!q.p1_private_masked;
    const p2Masked = !!q.p2_private_masked;
    const p1UnlockedPriv = !!q.p1_is_private && !p1Masked;
    const p2UnlockedPriv = !!q.p2_is_private && !p2Masked;

    let answersComparisonHtml = '';

    if (q.type === 'G') {
      const p1Val = q.p1_answers?.G;
      const p2Val = q.p2_answers?.G;
      answersComparisonHtml = `
        <div class="q-answers-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:8px;">
          <div class="q-ans-box" style="padding:8px 10px; background:rgba(255,255,255,0.03); border-radius:6px; font-size:12px;">
            <div style="font-weight:700; color:var(--accent-teal); margin-bottom:2px;">${p1Pseudo} :</div>
            <div>${formatAnswerText(p1Val, 'G', p1Masked, p1UnlockedPriv, q)}</div>
          </div>
          <div class="q-ans-box" style="padding:8px 10px; background:rgba(255,255,255,0.03); border-radius:6px; font-size:12px;">
            <div style="font-weight:700; color:var(--accent-cyan); margin-bottom:2px;">${p2Pseudo} :</div>
            <div>${formatAnswerText(p2Val, 'G', p2Masked, p2UnlockedPriv, q)}</div>
          </div>
        </div>
      `;
    } else {
      // Axes actifs parmi V, A, D, P
      const activeAxes = resolveQuestionEnabledAxes(q);
      const axeTitles = { V: 'Au passé', A: 'Au présent', D: 'Au futur', P: 'Chez l\'autre' };
      const renderAxeRow = (label, axisKey, p1Val, p2Val, p1PrivFlag = p1Masked, p2PrivFlag = p2Masked) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:4px 0; border-bottom:1px solid rgba(255,255,255,0.04); font-size:12px;">
          <span style="color:var(--text-dim); min-width:95px;">${label} :</span>
          <div style="flex:1; display:flex; justify-content:space-around;">
            <div>${formatAnswerText(p1Val, axisKey, p1PrivFlag, p1UnlockedPriv, q)}</div>
            <div style="color:var(--text-dim);">&harr;</div>
            <div>${formatAnswerText(p2Val, axisKey, p2PrivFlag, p2UnlockedPriv, q)}</div>
          </div>
        </div>
      `;

      answersComparisonHtml = `
        <div style="margin-top:8px; background:rgba(255,255,255,0.02); border-radius:6px; padding:6px 10px;">
          <div style="display:flex; justify-content:space-around; font-size:11.5px; font-weight:700; margin-bottom:4px; padding-bottom:4px; border-bottom:1px solid rgba(255,255,255,0.08);">
            <span style="color:var(--accent-teal);">${p1Pseudo}</span>
            <span style="color:var(--accent-cyan);">${p2Pseudo}</span>
          </div>
          ${activeAxes.map(ax => renderAxeRow(axeTitles[ax] || ax, ax, q.p1_answers?.[ax], q.p2_answers?.[ax], p1Masked, p2Masked)).join('')}
        </div>
      `;
    }

    return `
      <div class="q-detail-card" style="background:rgba(255,255,255,0.03); border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:6px;">
          <div>
            <div style="font-size:11px; color:var(--text-dim); margin-bottom:4px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="badge-soft" style="font-size:10.5px; padding:1px 6px;">#${q.id}</span>
              <span class="badge-tag badge-pack" style="font-size:10px; padding:1px 6px;">🎮 ${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}</span>
              <span>&bull; ${escapeHtml(q.thematique)} &bull; ${escapeHtml(q.sujet)} &bull; Classe ${q.classe} (${q.type === 'G' ? 'Goûts' : (q.type === 'P' ? 'Sur Moi' : (q.type === 'T' ? 'Sur l\'Autre' : 'Multi-axes'))})</span>
            </div>
            <div style="font-size:13px; font-weight:600; color:var(--text-bright); line-height:1.4;">${escapeHtml(q.texte)}</div>
          </div>
          <div class="q-score-badge ${scoreBadgeCls}" style="flex-shrink:0; font-weight:700; font-size:13px; padding:4px 9px; border-radius:6px; background:rgba(255,255,255,0.08);">
            ${q.score}%
          </div>
        </div>
        ${answersComparisonHtml}
        ${(q.note_p1 || q.note_p2) ? `
          <div class="q-notes-comparison">
            ${q.note_p1 ? `<div class="q-note-display"><strong>${escapeHtml(p1Pseudo)} :</strong> 💬 ${escapeHtml(q.note_p1)}</div>` : ''}
            ${q.note_p2 ? `<div class="q-note-display"><strong>${escapeHtml(p2Pseudo)} :</strong> 💬 ${escapeHtml(q.note_p2)}</div>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

// Rendu du diagnostic préalable de compatibilité identité
function renderIdentityPreCheckResults(compat) {
  const card = document.getElementById('matchIdentityPreCheckCard');
  if (!card) return;
  if (!compat) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  const badgeEl = document.getElementById('matchIdentityPreCheckBadge');
  const subEl = document.getElementById('matchIdentityPreCheckSub');
  const bodyEl = document.getElementById('matchIdentityPreCheckBody');

  let badgeCls = 'compat-info';
  let badgeTxt = 'ℹ️ Non évalué';
  if (compat.compatibility_level === 'COMPATIBLE') {
    badgeCls = 'compat-ok';
    badgeTxt = 'Compatible ✅';
  } else if (compat.compatibility_level === 'PARTIEL') {
    badgeCls = 'compat-warn';
    badgeTxt = `Partiellement Compatible (${compat.compatibility_score}%) ⚠️`;
  } else if (compat.compatibility_level === 'INCOMPATIBLE') {
    badgeCls = 'compat-ko';
    badgeTxt = `Non Compatible (${compat.incompatible_count} divergence(s)) ❌`;
  }

  if (badgeEl) {
    badgeEl.className = `mipc-badge ${badgeCls}`;
    badgeEl.textContent = badgeTxt;
  }
  if (subEl) {
    subEl.textContent = compat.summary_text || "Concordance des caractéristiques déclarées avec les tolérances attendues";
  }

  if (bodyEl) {
    const p1Dir = compat.p1_towards_p2 || { evaluator: 'Vous', target: 'L\'autre', criteria: [] };
    const p2Dir = compat.p2_towards_p1 || { evaluator: 'L\'autre', target: 'Vous', criteria: [] };

    const renderSingleCritCard = (c) => {
      if (!c) {
        return `<div class="tic-crit-card crit-inconnu" style="opacity:0.45; display:flex; align-items:center; justify-content:center; height:100%; box-sizing:border-box;"><span style="font-size:11.5px; color:var(--text-dim); font-style:italic;">— Non applicable</span></div>`;
      }
      let cardCls = 'crit-inconnu';
      let bCls = 'b-neutral';
      if (c.status === 'compatible') {
        cardCls = 'crit-compatible';
        bCls = 'b-compat';
      } else if (c.status === 'incompatible') {
        cardCls = 'crit-incompatible';
        bCls = 'b-incompat';
      }
      return `
        <div class="tic-crit-card ${cardCls}" style="height:100%; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between;">
          <div class="tic-crit-top">
            <span class="tic-crit-name">${c.dimension}</span>
            <span class="tic-crit-badge ${bCls}">${c.badge}</span>
          </div>
          <div class="tic-crit-detail">${c.detail}</div>
        </div>
      `;
    };

    // Alignement ligne par ligne des attentes réciproques (même critère face à face)
    const p1List = Array.isArray(p1Dir.criteria) ? p1Dir.criteria : [];
    const p2List = Array.isArray(p2Dir.criteria) ? p2Dir.criteria : [];
    const p2ByDim = new Map();
    p2List.forEach(c => {
      const k = (c.dimension || '').trim().toLowerCase();
      if (!p2ByDim.has(k)) p2ByDim.set(k, []);
      p2ByDim.get(k).push(c);
    });
    const alignedRows = [];
    const usedP2 = new Set();
    p1List.forEach(c1 => {
      const k = (c1.dimension || '').trim().toLowerCase();
      const bucket = p2ByDim.get(k) || [];
      const match = bucket.find(x => !usedP2.has(x)) || null;
      if (match) usedP2.add(match);
      alignedRows.push({ left: c1, right: match });
    });
    p2List.forEach(c2 => {
      if (!usedP2.has(c2)) {
        alignedRows.push({ left: null, right: c2 });
      }
    });

    const alignedGridHtml = alignedRows.length === 0
      ? `<div style="grid-column: 1 / -1; font-size:12px; color:var(--text-dim); padding:10px; font-style:italic;">Aucune tolérance restrictive définie</div>`
      : alignedRows.map(row => `${renderSingleCritCard(row.left)}${renderSingleCritCard(row.right)}`).join('');

    bodyEl.innerHTML = `
      <div class="mipc-summary-row">
        <div class="mipc-summary-text">${compat.summary_text}</div>
        <div class="mipc-counts">
          <span class="mipc-stat-pill pill-ok">✓ ${compat.compatible_count || 0} compatible(s)</span>
          ${(compat.incompatible_count || 0) > 0 ? `<span class="mipc-stat-pill pill-ko">✗ ${compat.incompatible_count} hors tolérance</span>` : ''}
          ${(compat.unknown_count || 0) > 0 ? `<span class="mipc-stat-pill pill-neutral">? ${compat.unknown_count} non précisé(s)</span>` : ''}
        </div>
      </div>
      <div class="tic-columns-grid" style="display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 16px; align-items:stretch;">
        <div class="tic-col-title" style="margin:0;">👤 Attentes de ${p1Dir.evaluator} envers ${p1Dir.target}</div>
        <div class="tic-col-title" style="margin:0;">👥 Attentes de ${p2Dir.evaluator} envers ${p2Dir.target}</div>
        ${alignedGridHtml}
      </div>
    `;
  }
}

// Générateur de Radar Chart SVG vectoriel
function renderRadarChart(thematiques) {
  const container = document.getElementById('radarContainer');
  if (!container) return;

  const entries = Object.entries(thematiques || {});
  if (entries.length < 3) {
    container.innerHTML = `<p style="font-size:13px; color:var(--text-dim); text-align:center;">Répondez à au moins 3 thématiques communes pour visualiser le radar complet.</p>`;
    return;
  }

  const size = 260;
  const center = size / 2;
  const radius = 90;
  const total = entries.length;

  let gridPolygons = '';
  [0.25, 0.5, 0.75, 1.0].forEach(rRatio => {
    const points = [];
    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 / total) * i - Math.PI / 2;
      const x = center + Math.cos(angle) * (radius * rRatio);
      const y = center + Math.sin(angle) * (radius * rRatio);
      points.push(`${x},${y}`);
    }
    gridPolygons += `<polygon points="${points.join(' ')}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`;
  });

  // Points et polygone des valeurs
  const scorePoints = [];
  let labelsSvg = '';

  entries.forEach(([theme, score], i) => {
    const angle = (Math.PI * 2 / total) * i - Math.PI / 2;
    const rVal = radius * (score / 100.0);
    const x = center + Math.cos(angle) * rVal;
    const y = center + Math.sin(angle) * rVal;
    scorePoints.push(`${x},${y}`);

    // Libellés
    const lx = center + Math.cos(angle) * (radius + 22);
    const ly = center + Math.sin(angle) * (radius + 22);
    labelsSvg += `
      <text x="${lx}" y="${ly}" fill="#94A3B8" font-size="10" font-weight="600" text-anchor="middle" dominant-baseline="middle">
        ${theme} (${score}%)
      </text>
    `;
  });

  const svg = `
    <svg width="100%" style="max-width: 440px; height: auto; overflow: visible;" viewBox="-85 -15 430 290">
      <defs>
        <radialGradient id="radarFillGrad">
          <stop offset="0%" stop-color="#FF3366" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0.15"/>
        </radialGradient>
      </defs>
      ${gridPolygons}
      <polygon points="${scorePoints.join(' ')}" fill="url(#radarFillGrad)" stroke="#FF3366" stroke-width="2.5"/>
      ${labelsSvg}
    </svg>
  `;

  container.innerHTML = svg;
}

// ============================================================================
// BANQUE DE QUESTIONS : Présentation en cartes (Deck) & Filtres sur 1 seule ligne
// ============================================================================

function getBankFilterSpecs() {
  return [
    {
      key: 'pack',
      elId: 'bankFilterPack',
      allLabel: cnt => `Jeux (${cnt})`,
      getValue: q => String(q.pack_id || 1),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${(items[0] && items[0].pack_nom) || (state.packs.find(p => String(p.id) === String(k))?.nom) || `Jeu ${k}`} (${items.length})`
    },
    {
      key: 'classe',
      elId: 'bankFilterClasse',
      allLabel: cnt => `Catégories (${cnt})`,
      getValue: q => String(q.classe),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${window.AFFINITY_CLASSE_LABELS[k] || `Catégorie ${k}`} (${items.length})`
    },
    {
      key: 'type',
      elId: 'bankFilterType',
      allLabel: cnt => `Types (${cnt})`,
      getValue: q => normalizeQuestionTypeCode(q.type),
      sortKeys: keys => {
        const order = { M: 0, G: 1, P: 2, T: 3 };
        return keys.sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
      },
      getLabel: (k, items) => `${window.AFFINITY_TYPE_LABELS[k] || k} (${items.length})`
    },
    {
      key: 'thematique',
      elId: 'bankFilterThematique',
      allLabel: cnt => `Thématiques (${cnt})`,
      getValue: q => normalizeThematique(q.thematique),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: (k, items) => `${k} (${items.length})`
    },
    {
      key: 'sujet',
      elId: 'bankFilterSujet',
      allLabel: cnt => `Sujets (${cnt})`,
      getValue: q => String(q.sujet || '').trim(),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: (k, items) => `${k} (${items.length})`
    },
    {
      key: 'cible',
      elId: 'bankFilterCible',
      allLabel: cnt => `Cibles (${cnt})`,
      getValue: q => String(q.cible ?? 0),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: (k, items) => `${window.AFFINITY_CIBLE_LABELS[k] || `Cible ${k}`} (${items.length})`
    },
    {
      key: 'hierarchie',
      elId: 'bankFilterHierarchie',
      dynamic: false,
      match: (q, v) => {
        const isAttachedSub = Boolean(q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);
        return v === 'MAIN' ? !isAttachedSub : (v === 'SUB' ? isAttachedSub : true);
      },
      updateStaticOptions: (el, subPool) => {
        let mainCnt = 0; let subCnt = 0;
        subPool.forEach(q => {
          const isSub = Boolean(q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);
          if (isSub) subCnt++; else mainCnt++;
        });
        const oAll = el.querySelector('option[value="ALL"]');
        const oMain = el.querySelector('option[value="MAIN"]');
        const oSub = el.querySelector('option[value="SUB"]');
        if (oAll) oAll.textContent = `Hiérarchie (${subPool.length})`;
        if (oMain) oMain.textContent = `Principales uniquement (${mainCnt})`;
        if (oSub) oSub.textContent = `Attachées uniquement (${subCnt})`;
      }
    }
  ];
}

function populateBankFilters(changedKey = null) {
  const pool = Array.isArray(state.questions) ? state.questions : [];
  refreshCascadingFilters(pool, getBankFilterSpecs(), changedKey);
}

function updateBankSujetsDropdown() {
  populateBankFilters('thematique');
}

function onBankFilterChanged(changedKey = null) {
  populateBankFilters(changedKey);
  renderBankDeck();
}
window.onBankFilterChanged = onBankFilterChanged;

function onBankThematiqueChange() {
  onBankFilterChanged('thematique');
}
window.onBankThematiqueChange = onBankThematiqueChange;

// Gestion du pliage / dépliage des sous-questions dans la banque de questions
function toggleBankSubquestions(mainQId) {
  const wrap = document.getElementById(`bank-attached-subs-${mainQId}`);
  const btn = document.getElementById(`btn-toggle-subs-${mainQId}`);
  if (!wrap) return;

  const count = wrap.getAttribute('data-count') || '';
  const isHidden = (wrap.style.display === 'none');

  if (isHidden) {
    wrap.style.display = 'block';
    if (btn) {
      btn.innerHTML = `<span style="font-weight:bold; font-size:14px;">▼</span> Masquer questions attachées (${count})`;
      btn.style.background = 'rgba(56,189,248,0.15)';
    }
  } else {
    wrap.style.display = 'none';
    if (btn) {
      btn.innerHTML = `<span style="font-weight:bold; font-size:14px;">+</span> Voir questions attachées (${count})`;
      btn.style.background = 'transparent';
    }
  }
}
window.toggleBankSubquestions = toggleBankSubquestions;

// Carte sous-question (question attachée) dans le deck de la banque
function renderBankSubCard(sq) {
  const classeLabels = window.AFFINITY_CLASSE_LABELS;

  const isMulti = (sq.type === 'M' || sq.type === 'MULTI');
  const sqAxesStr = isMulti ? resolveQuestionEnabledAxes(sq).join('-') : 'V-A-D-P';
  const typeBadgeHtml = isMulti
    ? `<span class="badge-tag type" title="(V) Par le passé, l’avez-vous déjà fait ?&#10;(A) Aujourd’hui, le faites-vous ?&#10;(D) À l’avenir, en avez-vous envie ?&#10;(P) Si votre partenaire pratique ou aime cela :">Multi-Axes (${sqAxesStr})</span>`
    : (sq.type === 'G' 
        ? '<span class="badge-tag type">Goût (G)</span>' 
        : (sq.type === 'P'
            ? '<span class="badge-tag type" style="background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">Sur Moi (P)</span>'
            : (sq.type === 'T'
                ? '<span class="badge-tag type" style="background:rgba(236,72,153,0.18); color:#f472b6; border:1px solid rgba(236,72,153,0.35);">Sur l\'Autre (T)</span>'
                : '<span class="badge-tag type">Standard</span>')));

  const cibleBadgeHtml = sq.cible === 0 
    ? '<span class="badge-tag" style="background:rgba(148,163,184,0.15); color:#cbd5e1;">Mixte (0)</span>'
    : (sq.cible === 1 
        ? '<span class="badge-tag" style="background:rgba(56,189,248,0.15); color:#38bdf8;">Homme (1)</span>'
        : '<span class="badge-tag" style="background:rgba(236,72,153,0.15); color:#f472b6;">Femme (2)</span>');

  const parentObj = (state.questions || []).find(p => p.id === sq.n_quest_lie);
  const rawParentTxt = (parentObj && parentObj.texte) || sq.parent_texte || '';
  const shortParent = rawParentTxt.length > 42 ? `${rawParentTxt.slice(0, 42)}…` : rawParentTxt;
  const attachedBadgeHtml = sq.n_quest_lie && sq.n_quest_lie !== sq.id
    ? `<span class="badge-tag subquestion-tag" title="Question attachée à #${sq.n_quest_lie} : ${escapeHtml(rawParentTxt)}">↳ Attachée à #${sq.n_quest_lie}${shortParent ? ' • ' + escapeHtml(shortParent) : ''}</span>`
    : '';

  return `
    <div class="question-card is-subquestion" id="bank-qcard-${sq.id}">
      <div class="q-card-header">
        <div class="q-badge-group">
          <span class="badge-tag">#${sq.id} &bull; ${escapeHtml(sq.thematique || '')} &bull; ${escapeHtml(sq.sujet || '')}</span>
          <span class="badge-tag badge-pack">🎮 ${escapeHtml(sq.pack_nom || ('Jeu ' + (sq.pack_id || 2)))}</span>
          <span class="badge-tag classe">${classeLabels[sq.classe] || `Catégorie ${sq.classe}`}</span>
          ${typeBadgeHtml}
          ${cibleBadgeHtml}
          ${attachedBadgeHtml}
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${isCurrentAdmin() ? `
            <button class="btn btn-sm btn-outline" onclick="openAttachQuestionModal(${sq.id})" title="Changer la question parente ou détacher cette question" style="color: #c084fc; border-color: rgba(168,85,247,0.4); font-size: 11.5px; padding: 4px 9px;">
              🔗 Rattacher / Détacher
            </button>
            <button class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${sq.id})" title="Modifier cette question attachée" style="font-size: 11.5px; padding: 4px 9px;">
              ✏️ Modifier
            </button>
            <button class="btn btn-sm btn-outline" onclick="requestDeleteQuestion(${sq.id}, false)" title="Supprimer cette question attachée" style="background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.3); font-size: 11.5px; padding: 4px 9px;">
              🗑️
            </button>
          ` : ''}
        </div>
      </div>
      <div class="q-text" style="font-size: 15px; margin-bottom: 8px;">
        <span class="subquestion-indicator">↳</span> ${escapeHtml(sq.texte || '')}
      </div>
    </div>
  `;
}

function normalizeQuestionTypeCode(typeVal) {
  const raw = String(typeVal || '').trim().toUpperCase();
  return raw === 'MULTI' ? 'M' : raw;
}

// Rendu en Cartes de la Banque de Questions (Deck identique au Questionnaire)
function renderBankDeck() {
  const deck = document.getElementById('bankQuestionsDeck');
  if (!deck) return;

  try {
    // 7 Filtres sur une seule ligne : Jeu -> Thématique -> Classes -> Sujets -> Cible -> Type -> Hiérarchie
    const filterPack = document.getElementById('bankFilterPack')?.value || 'ALL';
    const filterThema = document.getElementById('bankFilterThematique')?.value || 'ALL';
    const filterClasse = document.getElementById('bankFilterClasse')?.value || 'ALL';
    const filterSujet = document.getElementById('bankFilterSujet')?.value || 'ALL';
    const filterCible = document.getElementById('bankFilterCible')?.value || 'ALL';
    const filterType = document.getElementById('bankFilterType')?.value || 'ALL';
    const filterHier = document.getElementById('bankFilterHierarchie')?.value || 'ALL';
    const bankSearchQuery = document.getElementById('bankFilterSearchInput')?.value || '';

    const questionsList = Array.isArray(state.questions) ? state.questions : [];

    const filtered = questionsList.filter(q => {
      if (bankSearchQuery.trim() && !matchesQuestionTextQuery(q, bankSearchQuery)) return false;
      // 0. Jeu / Pack
      if (filterPack !== 'ALL' && String(q.pack_id) !== String(filterPack)) return false;
      // 1. Thématique
      if (filterThema !== 'ALL' && normalizeThematique(q.thematique) !== String(filterThema)) return false;
      // 2. Classe
      if (filterClasse !== 'ALL' && String(q.classe) !== String(filterClasse)) return false;
      // 3. Sujet
      if (filterSujet !== 'ALL' && String(q.sujet) !== String(filterSujet)) return false;
      // 4. Cible
      if (filterCible !== 'ALL' && String(q.cible) !== String(filterCible)) return false;
      // 5. Type
      if (filterType !== 'ALL' && normalizeQuestionTypeCode(q.type) !== String(filterType)) return false;
      // 6. Hiérarchie (Questions principales vs Questions attachées)
      const isAttachedSub = Boolean(q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);
      if (filterHier === 'MAIN' && isAttachedSub) return false;
      if (filterHier === 'SUB' && !isAttachedSub) return false;

      return true;
    });

    const hasBankSelectionFilter = (
      filterPack !== 'ALL' || filterThema !== 'ALL' || filterClasse !== 'ALL' ||
      filterSujet !== 'ALL' || filterCible !== 'ALL' || filterType !== 'ALL' ||
      filterHier !== 'ALL' || Boolean(bankSearchQuery.trim())
    );
    updateFilterSelectionCountBadge('bankQuestionsCountBadge', filtered.length, questionsList.length, hasBankSelectionFilter);

    if (filtered.length === 0) {
      deck.innerHTML = `
        <div class="empty-state" style="padding: 40px 20px; text-align: center; background: var(--bg-card); border-radius: var(--radius-md); border: 1px dashed var(--border-subtle);">
          <span style="font-size: 36px; display: block; margin-bottom: 10px;">🔍</span>
          <h4 style="color: var(--text-main); margin-bottom: 6px;">Aucune question trouvée</h4>
          <p style="color: var(--text-dim); font-size: 13.5px;">Aucune question ne correspond aux critères sélectionnés.</p>
        </div>`;
      return;
    }

    const classeLabels = window.AFFINITY_CLASSE_LABELS;

    // Séparation des questions principales et des questions attachées
    const mainQuestions = filtered.filter(q => !q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || q.classe === 8);
    const subQuestions = filtered.filter(q => q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8);

    const renderedSubIds = new Set();
    let deckHtml = '';

    // Quel que soit le filtre sélectionné (y compris Jeu, Classe, Thématique, Sujet, Cible, Type ou Hiérarchie "Attachées uniquement"),
    // toujours afficher la question principale parente et matérialiser visuellement lorsqu'elle est hors critères de filtre.
    const treeMains = [...mainQuestions];
    if (filterHier !== 'MAIN' && subQuestions.length > 0) {
      const existingMainIds = new Set(treeMains.map(mq => mq.id));
      subQuestions.forEach(sq => {
        const pid = sq.n_quest_lie;
        if (!pid || existingMainIds.has(pid)) return;
        const parentObj = questionsList.find(item => item.id === pid);
        if (parentObj && Number(parentObj.classe) !== 8) {
          existingMainIds.add(pid);
          treeMains.push({ ...parentObj, _isOutsideFilterContext: true });
        }
      });
    }

    const noAttrFilter = (
      filterPack === 'ALL' && filterThema === 'ALL' && filterClasse === 'ALL' &&
      filterSujet === 'ALL' && filterCible === 'ALL' && filterType === 'ALL' &&
      !bankSearchQuery.trim()
    );

    treeMains.forEach(mainQ => {
      // Questions attachées à cette question principale
      const attachedSubs = subQuestions.filter(sq => sq.n_quest_lie === mainQ.id);
      const totalAttachedSubs = questionsList.filter(sq => sq.n_quest_lie === mainQ.id && sq.classe !== 8 && sq.id !== mainQ.id);
      const subsToDisplay = (filterHier === 'MAIN')
        ? []
        : (attachedSubs.length > 0
            ? attachedSubs
            : (noAttrFilter ? totalAttachedSubs : []));

      subsToDisplay.forEach(sq => renderedSubIds.add(sq.id));

      const isMulti = (mainQ.type === 'M' || mainQ.type === 'MULTI');
      const mainAxesStr = isMulti ? resolveQuestionEnabledAxes(mainQ).join('-') : 'V-A-D-P';
      const typeBadgeHtml = isMulti
        ? `<span class="badge-tag type" title="(V) Par le passé, l’avez-vous déjà fait ?&#10;(A) Aujourd’hui, le faites-vous ?&#10;(D) À l’avenir, en avez-vous envie ?&#10;(P) Si votre partenaire pratique ou aime cela :">Multi-Axes (${mainAxesStr})</span>`
        : (mainQ.type === 'G' 
            ? '<span class="badge-tag type">Goût (G)</span>' 
            : (mainQ.type === 'P'
                ? '<span class="badge-tag type" style="background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">Sur Moi (P)</span>'
                : (mainQ.type === 'T'
                    ? '<span class="badge-tag type" style="background:rgba(236,72,153,0.18); color:#f472b6; border:1px solid rgba(236,72,153,0.35);">Sur l\'Autre (T)</span>'
                    : '<span class="badge-tag type">Standard</span>')));

      const cibleBadgeHtml = mainQ.cible === 0 
        ? '<span class="badge-tag" style="background:rgba(148,163,184,0.15); color:#cbd5e1;">Mixte (0)</span>'
        : (mainQ.cible === 1 
            ? `<span class="badge-tag" style="background:rgba(56,189,248,0.15); color:#38bdf8;" title="${mainQ.type === 'T' ? 'Critère sur l’autre concernant un homme — affiché pour les femmes hétérosexuelles, hommes homosexuels et profils bisexuels' : 'Question concernant un homme'}">Homme (1)${mainQ.type === 'T' ? ' • F hétéro / H homo / Bi' : ''}</span>`
            : `<span class="badge-tag" style="background:rgba(236,72,153,0.15); color:#f472b6;" title="${mainQ.type === 'T' ? 'Critère sur l’autre concernant une femme — affiché pour les hommes hétérosexuels, femmes homosexuelles et profils bisexuels' : 'Question concernant une femme'}">Femme (2)${mainQ.type === 'T' ? ' • H hétéro / F homo / Bi' : ''}</span>`);

      const relRuleKey = getQuestionRelationRule(mainQ);
      const relRuleMeta = relRuleKey ? RELATION_RULE_BADGES[relRuleKey] : null;
      const relRuleBadgeHtml = relRuleMeta
        ? `<span class="badge-tag" style="background:rgba(168,85,247,0.18); color:#d8b4fe; border:1px solid rgba(168,85,247,0.35);" title="${escapeHtml(relRuleMeta.title)}">🎯 ${escapeHtml(relRuleMeta.label)}</span>`
        : '';

      const hasSubs = (subsToDisplay.length > 0);
      const totalChildrenCount = totalAttachedSubs.length;
      const canAttachAsSub = (!hasSubs && totalChildrenCount === 0 && Number(mainQ.classe) !== 8 && Number(mainQ.id) !== 0);
      const parentCountBadge = totalChildrenCount > 0
        ? `<span class="badge-tag parent-tag" title="Question principale regroupant ${totalChildrenCount} question(s) attachée(s)">📂 Question principale (${totalChildrenCount})</span>`
        : '';

      const isOutsideFilter = Boolean(mainQ._isOutsideFilterContext);
      const contextPackBadge = isOutsideFilter
        ? `<span class="badge-outside-filter" title="Question mère affichée hors critères de filtre pour conserver l'arborescence de ses questions attachées">🔍 Hors filtre (question parente)</span>`
        : '';

      deckHtml += `
        <div class="question-card ${isOutsideFilter ? 'is-outside-filter-parent' : ''}" id="bank-qcard-${mainQ.id}">
          <div class="q-card-header" style="flex-wrap: wrap; gap: 10px; align-items: center;">
            <div class="q-badge-group" style="flex: 1 1 360px;">
              <span class="badge-tag">#${mainQ.id} &bull; ${escapeHtml(mainQ.thematique || '')} &bull; ${escapeHtml(mainQ.sujet || '')}</span>
              <span class="badge-tag badge-pack">🎮 ${escapeHtml(mainQ.pack_nom || ('Jeu ' + (mainQ.pack_id || 1)))}</span>
              <span class="badge-tag classe">${classeLabels[mainQ.classe] || `Catégorie ${mainQ.classe}`}</span>
              ${typeBadgeHtml}
              ${cibleBadgeHtml}
              ${relRuleBadgeHtml}
              ${parentCountBadge}
              ${contextPackBadge}
            </div>
            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              ${isCurrentAdmin() ? `
                ${hasSubs ? `
                  <button class="btn btn-sm btn-outline btn-toggle-subs" onclick="toggleBankSubquestions(${mainQ.id})" id="btn-toggle-subs-${mainQ.id}" title="Afficher ou masquer les questions attachées" style="color: #38bdf8; border-color: rgba(56,189,248,0.4); font-size: 12px; font-weight: 600; padding: 5px 11px; display: inline-flex; align-items: center; gap: 5px;">
                    <span style="font-weight:bold; font-size:14px;">▼</span> Questions attachées (${subsToDisplay.length})
                  </button>
                  <button class="btn btn-sm btn-outline" onclick="openAddAttachedQuestionModal(${mainQ.id})" title="Créer une nouvelle question attachée à cette question" style="color: #38bdf8; border-color: rgba(56,189,248,0.4); font-size: 12px; font-weight: 600; padding: 5px 10px; display: inline-flex; align-items: center; gap: 3px;">
                    <span>+</span>
                  </button>
                ` : `
                  ${canAttachAsSub ? `
                    <button class="btn btn-sm btn-outline" onclick="openAttachQuestionModal(${mainQ.id})" title="Attacher cette question principale à une autre question existante (rechercher par les premières lettres)" style="color: #c084fc; border-color: rgba(168,85,247,0.45); font-size: 12px; font-weight: 600; padding: 5px 10px; display: inline-flex; align-items: center; gap: 4px;">
                      <span>🔗</span> Rattacher à...
                    </button>
                  ` : ''}
                  ${Number(mainQ.classe) !== 8 && Number(mainQ.id) !== 0 ? `
                    <button class="btn btn-sm btn-outline" onclick="openAddAttachedQuestionModal(${mainQ.id})" title="Créer une question attachée à cette question" style="color: #38bdf8; border-color: rgba(56,189,248,0.4); font-size: 12px; font-weight: 600; padding: 5px 11px; display: inline-flex; align-items: center; gap: 4px;">
                      <span style="font-weight:bold; font-size:14px;">+</span> Question attachée
                    </button>
                  ` : ''}
                `}
                <button class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${mainQ.id})" title="Modifier cette question" style="font-size: 12px; padding: 5px 10px;">
                  ✏️ Modifier
                </button>
                <button class="btn btn-sm btn-outline" onclick="requestDeleteQuestion(${mainQ.id}, false)" title="Supprimer cette question" style="background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.3); font-size: 12px; padding: 5px 9px;">
                  🗑️
                </button>
              ` : `<span style="font-size: 11px; color: var(--text-dim); padding: 4px 8px;">Lecture</span>`}
            </div>
          </div>
          <div class="q-text">${escapeHtml(mainQ.texte || '')}</div>
        </div>
      `;

      // Affichage direct de la liste des questions attachées
      if (hasSubs) {
        deckHtml += `
          <div class="q-attached-subquestions-wrap bank-attached-subs" id="bank-attached-subs-${mainQ.id}" data-count="${subsToDisplay.length}" style="display: block;">
            <div class="q-attached-header">
              <div class="q-attached-title">
                <span style="font-size:14px;">📎</span>
                <strong>${subsToDisplay.length} question${subsToDisplay.length > 1 ? 's' : ''} attachée${subsToDisplay.length > 1 ? 's' : ''}</strong>
                <span style="opacity:0.75; font-size:11px;">(rattachée${subsToDisplay.length > 1 ? 's' : ''} à la question #${mainQ.id})</span>
              </div>
              ${isCurrentAdmin() ? `
                <button class="btn btn-sm btn-outline bank-btn-add-sub" onclick="openAddAttachedQuestionModal(${mainQ.id})" title="Ajouter une autre question attachée à #${mainQ.id}">
                  <span style="font-weight:bold; font-size:13px;">+</span> Ajouter question attachée
                </button>
              ` : ''}
            </div>
            <div class="q-attached-list">
              ${subsToDisplay.map(sq => renderBankSubCard(sq)).join('')}
            </div>
          </div>
        `;
      }
    });

    // Questions attachées orphelines éventuelles (dont la question mère a été filtrée)
    const orphanSubs = subQuestions.filter(sq => !renderedSubIds.has(sq.id));
    if (orphanSubs.length > 0) {
      deckHtml += orphanSubs.map(sq => renderBankSubCard(sq)).join('');
    }

    deck.innerHTML = deckHtml;
  } catch (err) {
    console.error('Erreur lors du rendu du deck de la banque de questions:', err);
    deck.innerHTML = `
      <div class="alert-box alert-danger" style="margin: 20px 0; padding: 16px;">
        ⚠️ Une erreur est survenue lors de l'affichage des questions : ${escapeHtml(err.message || String(err))}
      </div>`;
  }
}
function renderQuestionsTable() {
  renderBankDeck();
}
window.renderBankDeck = renderBankDeck;
window.renderQuestionsTable = renderQuestionsTable;

function resetBankFilters() {
  ['bankFilterStatus', 'bankFilterPack', 'bankFilterClasse', 'bankFilterType', 'bankFilterThematique', 'bankFilterSujet', 'bankFilterCible', 'bankFilterHierarchie'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = 'ALL';
  });
  const bSearchInp = document.getElementById('bankFilterSearchInput');
  if (bSearchInp) bSearchInp.value = '';
  const bSearchWrap = document.getElementById('bankSearchBarWrap');
  if (bSearchWrap) bSearchWrap.style.display = 'none';
  updateQuestionSearchBtnState('bank');
  populateBankFilters(null);
  renderBankDeck();
}
window.resetBankFilters = resetBankFilters;

// ==========================================================================
// RATTACHEMENT D'UNE QUESTION PRINCIPALE EXISTANTE À UNE AUTRE QUESTION
// (RECHERCHE PAR SAISIE DES PREMIÈRES LETTRES)
// ==========================================================================

let attachModalState = {
  sourceQid: null,
  selectedParentId: 0
};

function normalizeQuestionSearchStr(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function searchCandidateParentQuestions(query, excludeQid = null, limit = 30) {
  const normQuery = normalizeQuestionSearchStr(query);
  const rawList = Array.isArray(state.questions) ? state.questions : [];
  const candidates = rawList.filter(q => {
    if (!q || q.id === 0) return false;
    if (excludeQid !== null && Number(q.id) === Number(excludeQid)) return false;
    if (Number(q.classe) === 8 || q.type === 'P' || q.type === 'T') return false;
    // Seules les questions principales autonomes peuvent recevoir une question attachée
    if (q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id) return false;
    return true;
  });

  if (!normQuery) {
    return candidates.slice(0, limit);
  }

  const queryCleanId = normQuery.replace(/^#/, '');
  const scored = [];
  candidates.forEach(q => {
    const normText = normalizeQuestionSearchStr(q.texte);
    const normMeta = normalizeQuestionSearchStr(`${q.thematique || ''} ${q.sujet || ''}`);
    const idStr = String(q.id);
    let rank = 999;

    if (normText.startsWith(normQuery)) {
      rank = 1; // Priorité absolue : commence exactement par les lettres saisies
    } else if (normText.includes(` ${normQuery}`) || normText.includes(`'${normQuery}`) || normText.includes(`-${normQuery}`)) {
      rank = 2; // Mot commençant par les lettres saisies
    } else if (idStr.startsWith(queryCleanId) && /^\d+$/.test(queryCleanId)) {
      rank = 2;
    } else if (normText.includes(normQuery)) {
      rank = 3; // Contient la suite de lettres dans l'intitulé
    } else if (normMeta.includes(normQuery)) {
      rank = 4; // Correspondance sur thématique / sujet
    }

    if (rank < 999) {
      scored.push({ q, rank });
    }
  });

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return (a.q.texte || '').localeCompare(b.q.texte || '');
  });

  return scored.slice(0, limit).map(s => s.q);
}

function highlightPrefixMatchHtml(text, query) {
  const safeText = escapeHtml(text || '');
  const rawQuery = String(query || '').trim();
  if (!rawQuery) return safeText;
  const escapedRe = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  try {
    const re = new RegExp(`(${escapedRe})`, 'gi');
    return safeText.replace(re, '<span class="parent-match-hl">$1</span>');
  } catch (e) {
    return safeText;
  }
}

function openAttachQuestionModal(qid) {
  const q = (state.questions || []).find(item => Number(item.id) === Number(qid));
  if (!q) return;

  const hasChildren = (state.questions || []).some(sq => Number(sq.n_quest_lie) === Number(qid) && Number(sq.id) !== Number(qid));
  if (hasChildren) {
    showToast('⚠️ Cette question possède déjà des questions attachées : détachez-les d’abord.');
    return;
  }

  attachModalState.sourceQid = q.id;
  attachModalState.selectedParentId = (q.n_quest_lie && q.n_quest_lie !== q.id) ? q.n_quest_lie : 0;

  document.getElementById('attachModalQBadge').textContent = `#${q.id}`;
  document.getElementById('attachModalSourceText').textContent = q.texte || `Question #${q.id}`;

  const curInfo = document.getElementById('attachModalCurrentInfo');
  const btnDetach = document.getElementById('btnConfirmDetachParent');
  const btnConfirm = document.getElementById('btnConfirmAttachParent');
  const selBadge = document.getElementById('attachParentSelectedBadge');

  if (attachModalState.selectedParentId > 0) {
    const curParent = (state.questions || []).find(p => Number(p.id) === Number(attachModalState.selectedParentId));
    if (curInfo) {
      curInfo.style.display = 'flex';
      curInfo.innerHTML = `<span>Actuellement attachée à <strong>#${attachModalState.selectedParentId}</strong> : ${escapeHtml(curParent ? curParent.texte : '')}</span><button type="button" class="btn btn-xs btn-outline" onclick="detachQuestionFromModal()" style="color:#f87171; border-color:rgba(248,113,113,0.45); white-space:nowrap;">🔓 Détacher maintenant</button>`;
    }
    if (btnDetach) btnDetach.style.display = 'inline-flex';
    if (selBadge) {
      selBadge.style.display = 'inline-flex';
      selBadge.textContent = `Cible actuelle : #${attachModalState.selectedParentId}`;
    }
    if (btnConfirm) btnConfirm.disabled = false;
  } else {
    if (curInfo) curInfo.style.display = 'none';
    if (btnDetach) btnDetach.style.display = 'none';
    if (selBadge) selBadge.style.display = 'none';
    if (btnConfirm) btnConfirm.disabled = true;
  }

  const searchInp = document.getElementById('attachParentSearchInput');
  if (searchInp) searchInp.value = '';

  filterAttachParentModalList();
  document.getElementById('modalAttachQuestionParent').style.display = 'flex';
  if (searchInp) setTimeout(() => searchInp.focus(), 50);
}
window.openAttachQuestionModal = openAttachQuestionModal;

function filterAttachParentModalList() {
  const listEl = document.getElementById('attachParentResultsList');
  const countEl = document.getElementById('attachParentResultsCount');
  const searchInp = document.getElementById('attachParentSearchInput');
  if (!listEl) return;

  const query = searchInp ? searchInp.value : '';
  const matches = searchCandidateParentQuestions(query, attachModalState.sourceQid, 35);

  if (countEl) {
    countEl.textContent = query.trim()
      ? `${matches.length} question(s) principale(s) trouvée(s) pour « ${query.trim()} »`
      : `Saisissez les premières lettres ci-dessus (${matches.length} premières questions principales affichées)`;
  }

  if (matches.length === 0) {
    listEl.innerHTML = `<div style="padding: 14px; text-align: center; color: var(--text-dim); font-size: 12.5px;">Aucune question principale trouvée pour « ${escapeHtml(query)} ».</div>`;
    return;
  }

  listEl.innerHTML = matches.map(p => {
    const isSel = Number(attachModalState.selectedParentId) === Number(p.id);
    return `
      <button type="button" class="parent-result-item ${isSel ? 'selected' : ''}" onclick="selectAttachParentCandidate(${p.id})">
        <div class="parent-result-meta">
          <span class="badge-tag" style="font-size:10.5px; padding:1px 6px;">#${p.id}</span>
          <span>🎮 ${escapeHtml(p.pack_nom || ('Jeu ' + (p.pack_id || 1)))}</span>
          <span>&bull; ${escapeHtml(p.thematique || '')} &bull; ${escapeHtml(p.sujet || '')}</span>
        </div>
        <div class="parent-result-text">${highlightPrefixMatchHtml(p.texte || '', query)}</div>
      </button>
    `;
  }).join('');
}
window.filterAttachParentModalList = filterAttachParentModalList;

function selectAttachParentCandidate(parentId) {
  attachModalState.selectedParentId = Number(parentId);
  const selBadge = document.getElementById('attachParentSelectedBadge');
  const btnConfirm = document.getElementById('btnConfirmAttachParent');
  if (selBadge) {
    selBadge.style.display = 'inline-flex';
    selBadge.textContent = `Cible choisie : #${parentId}`;
  }
  if (btnConfirm) btnConfirm.disabled = false;
  filterAttachParentModalList();
}
window.selectAttachParentCandidate = selectAttachParentCandidate;

async function submitQuestionAttachment(qid, parentId) {
  const res = await fetch(`${API_BASE}/api/questions/${qid}/attach`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ n_quest_lie: Number(parentId) || 0 })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erreur lors du rattachement');
  }
  showToast(data.message || 'Rattachement mis à jour !');
  closeModals();
  await loadQuestions();
  renderQuestionsTable();
  renderQuestionsDeck();
}

async function confirmAttachQuestionToParent() {
  if (!attachModalState.sourceQid || !attachModalState.selectedParentId) return;
  try {
    await submitQuestionAttachment(attachModalState.sourceQid, attachModalState.selectedParentId);
  } catch (err) {
    alert(err.message);
  }
}
window.confirmAttachQuestionToParent = confirmAttachQuestionToParent;

async function detachQuestionFromModal() {
  if (!attachModalState.sourceQid) return;
  try {
    await submitQuestionAttachment(attachModalState.sourceQid, 0);
  } catch (err) {
    alert(err.message);
  }
}
window.detachQuestionFromModal = detachQuestionFromModal;

function updateEditQParentUi(currentQid = null, hasAttachedChildren = false) {
  const hiddenLie = document.getElementById('editQNQuestLie');
  const statusEl = document.getElementById('editQParentCurrentStatus');
  const btnDetach = document.getElementById('btnEditQDetachParent');
  const searchWrap = document.getElementById('editQParentSearchWrap');
  const searchInp = document.getElementById('editQParentSearchInput');
  const resultsEl = document.getElementById('editQParentResultsList');
  const parentId = hiddenLie ? parseInt(hiddenLie.value || '0', 10) : 0;

  if (hasAttachedChildren) {
    if (statusEl) statusEl.innerHTML = `<span style="color:#38bdf8;">📂 Cette question est une <strong>question principale</strong> qui possède déjà des questions attachées.</span>`;
    if (btnDetach) btnDetach.style.display = 'none';
    if (searchWrap) searchWrap.style.display = 'none';
    return;
  }

  if (searchWrap) searchWrap.style.display = 'block';
  if (parentId > 0 && parentId !== currentQid) {
    const parentObj = (state.questions || []).find(p => Number(p.id) === Number(parentId));
    const packTxt = parentObj ? (parentObj.pack_nom || `Jeu ${parentObj.pack_id || 1}`) : '';
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#34d399;">↳ Attachée à <strong>#${parentId}</strong> (${escapeHtml(packTxt)}) : ${escapeHtml(parentObj ? parentObj.texte : '')}</span>`;
    }
    if (btnDetach) btnDetach.style.display = 'inline-flex';
  } else {
    if (statusEl) statusEl.textContent = 'Question principale autonome (aucun rattachement — vous pouvez la rattacher ci-dessous)';
    if (btnDetach) btnDetach.style.display = 'none';
  }
  if (searchInp && !searchInp.value) {
    if (resultsEl) resultsEl.style.display = 'none';
  }
}

function onEditQParentSearchInput() {
  const searchInp = document.getElementById('editQParentSearchInput');
  const resultsEl = document.getElementById('editQParentResultsList');
  const curIdRaw = document.getElementById('editQId')?.value;
  const curId = curIdRaw ? parseInt(curIdRaw, 10) : null;
  if (!resultsEl) return;

  const query = searchInp ? searchInp.value : '';
  const matches = searchCandidateParentQuestions(query, curId, 20);
  resultsEl.style.display = 'flex';
  if (matches.length === 0) {
    resultsEl.innerHTML = `<div style="padding:10px; text-align:center; color:var(--text-dim); font-size:12px;">Aucune question principale trouvée pour « ${escapeHtml(query)} ».</div>`;
    return;
  }

  const curLie = parseInt(document.getElementById('editQNQuestLie')?.value || '0', 10);
  resultsEl.innerHTML = matches.map(p => `
    <button type="button" class="parent-result-item ${curLie === p.id ? 'selected' : ''}" onclick="selectEditQParentCandidate(${p.id})">
      <div class="parent-result-meta">
        <span class="badge-tag" style="font-size:10px; padding:1px 5px;">#${p.id}</span>
        <span>🎮 ${escapeHtml(p.pack_nom || ('Jeu ' + (p.pack_id || 1)))}</span>
        <span>&bull; ${escapeHtml(p.thematique || '')}</span>
      </div>
      <div class="parent-result-text">${highlightPrefixMatchHtml(p.texte || '', query)}</div>
    </button>
  `).join('');
}
window.onEditQParentSearchInput = onEditQParentSearchInput;

function selectEditQParentCandidate(parentId) {
  const hiddenLie = document.getElementById('editQNQuestLie');
  const resultsEl = document.getElementById('editQParentResultsList');
  const searchInp = document.getElementById('editQParentSearchInput');
  const curIdRaw = document.getElementById('editQId')?.value;
  const curId = curIdRaw ? parseInt(curIdRaw, 10) : null;
  if (hiddenLie) hiddenLie.value = String(parentId);
  const packSel = document.getElementById('editQPack');
  const classeVal = parseInt(document.getElementById('editQClasse')?.value || '1', 10);
  if (packSel && parentId > 0 && classeVal !== 8 && Array.from(packSel.options).some(o => o.value === '2')) {
    packSel.value = '2';
  }
  if (searchInp) searchInp.value = '';
  if (resultsEl) resultsEl.style.display = 'none';
  updateEditQParentUi(curId, false);
}
window.selectEditQParentCandidate = selectEditQParentCandidate;

function detachEditQParent() {
  const hiddenLie = document.getElementById('editQNQuestLie');
  const curIdRaw = document.getElementById('editQId')?.value;
  const curId = curIdRaw ? parseInt(curIdRaw, 10) : null;
  if (hiddenLie) hiddenLie.value = '0';
  const packSel = document.getElementById('editQPack');
  if (packSel && !curIdRaw && packSel.value === '2') {
    packSel.value = '1';
  }
  updateEditQParentUi(curId, false);
}
window.detachEditQParent = detachEditQParent;

function populateModalPacks(selectedPackId = 1) {
  const packSel = document.getElementById('editQPack');
  if (!packSel) return;
  const packsList = (Array.isArray(state.packs) && state.packs.length > 0)
    ? state.packs
    : [
        { id: 1, nom: 'Jeu 1' },
        { id: 2, nom: 'Jeu 2' },
        { id: 3, nom: 'Jeu 3' }
      ];
  packSel.innerHTML = packsList
    .map(pk => `<option value="${pk.id}">${escapeHtml(pk.nom || ('Jeu ' + pk.id))}</option>`)
    .join('');
  const targetVal = String(selectedPackId || 1);
  packSel.value = Array.from(packSel.options).some(o => o.value === targetVal)
    ? targetVal
    : (packsList[0] ? String(packsList[0].id) : '1');
}

function populateModalThematiques(selectedThema = 'Identité', selectedSujet = 'Identité') {
  const themaSel = document.getElementById('editQThematiqueSelect');
  if (!themaSel) return;

  const thematiques = Array.from(new Set(state.questions.map(q => normalizeThematique(q.thematique)).filter(Boolean))).sort();
  if (!thematiques.includes('Identité')) thematiques.unshift('Identité');

  let optsHtml = thematiques.map(th => `<option value="${escapeHtml(th)}">${escapeHtml(th)}</option>`).join('');
  optsHtml += `<option value="__NEW__">+ Autre thématique (saisie libre)...</option>`;
  themaSel.innerHTML = optsHtml;

  const customThemaInput = document.getElementById('editQThematiqueCustom');
  if (selectedThema && thematiques.includes(selectedThema)) {
    themaSel.value = selectedThema;
    if (customThemaInput) customThemaInput.style.display = 'none';
    document.getElementById('editQThematique').value = selectedThema;
  } else if (selectedThema) {
    themaSel.value = '__NEW__';
    if (customThemaInput) {
      customThemaInput.style.display = 'block';
      customThemaInput.value = selectedThema;
    }
    document.getElementById('editQThematique').value = selectedThema;
  } else {
    themaSel.value = thematiques[0] || 'Identité';
    if (customThemaInput) customThemaInput.style.display = 'none';
    document.getElementById('editQThematique').value = themaSel.value;
  }

  updateModalSujetsDropdown(selectedSujet);
}

function updateModalSujetsDropdown(selectedSujet = null) {
  const themaSel = document.getElementById('editQThematiqueSelect');
  const sujetSel = document.getElementById('editQSujetSelect');
  const customSujetInput = document.getElementById('editQSujetCustom');
  if (!sujetSel) return;

  const curThema = themaSel ? themaSel.value : 'Identité';
  if (curThema === '__NEW__') {
    sujetSel.style.display = 'none';
    if (customSujetInput) {
      customSujetInput.style.display = 'block';
      customSujetInput.value = selectedSujet || '';
    }
    document.getElementById('editQSujet').value = customSujetInput ? customSujetInput.value : '';
    return;
  }

  sujetSel.style.display = 'block';
  const filtered = state.questions.filter(q => normalizeThematique(q.thematique) === curThema);
  const sujets = Array.from(new Set(filtered.map(q => q.sujet).filter(Boolean))).sort();
  if (curThema === 'Identité' && !sujets.includes('Identité')) sujets.unshift('Identité');

  let optsHtml = sujets.map(s => `<option value="${s}">${s}</option>`).join('');
  optsHtml += `<option value="__NEW__">+ Autre sujet (saisie libre)...</option>`;
  sujetSel.innerHTML = optsHtml;

  if (selectedSujet && sujets.includes(selectedSujet)) {
    sujetSel.value = selectedSujet;
    if (customSujetInput) customSujetInput.style.display = 'none';
    document.getElementById('editQSujet').value = selectedSujet;
  } else if (selectedSujet) {
    sujetSel.value = '__NEW__';
    if (customSujetInput) {
      customSujetInput.style.display = 'block';
      customSujetInput.value = selectedSujet;
    }
    document.getElementById('editQSujet').value = selectedSujet;
  } else {
    sujetSel.value = sujets[0] || (curThema === 'Identité' ? 'Identité' : '');
    if (customSujetInput) customSujetInput.style.display = 'none';
    document.getElementById('editQSujet').value = sujetSel.value;
  }
}

function onEditQThematiqueSelectChange() {
  const themaSel = document.getElementById('editQThematiqueSelect');
  const customThemaInput = document.getElementById('editQThematiqueCustom');
  const isCustom = (themaSel.value === '__NEW__');
  if (customThemaInput) customThemaInput.style.display = isCustom ? 'block' : 'none';

  if (!isCustom) {
    document.getElementById('editQThematique').value = themaSel.value;
    if (themaSel.value === 'Identité') {
      document.getElementById('editQClasse').value = '8';
      const curType = document.getElementById('editQType').value;
      if (curType !== 'P' && curType !== 'T') {
        document.getElementById('editQType').value = 'P';
      }
    }
  } else {
    document.getElementById('editQThematique').value = customThemaInput ? customThemaInput.value.trim() : '';
  }

  updateModalSujetsDropdown(themaSel.value === 'Identité' ? 'Identité' : null);
  toggleConfigReponsesSection();
}

function onEditQSujetSelectChange() {
  const sujetSel = document.getElementById('editQSujetSelect');
  const customSujetInput = document.getElementById('editQSujetCustom');
  const isCustom = (sujetSel.value === '__NEW__');
  if (customSujetInput) customSujetInput.style.display = isCustom ? 'block' : 'none';

  if (!isCustom) {
    document.getElementById('editQSujet').value = sujetSel.value;
  } else {
    document.getElementById('editQSujet').value = customSujetInput ? customSujetInput.value.trim() : '';
  }
  updateEditQMultiAxesPreview();
}

function openAddAttachedQuestionModal(parentQid) {
  openAddQuestionModal();
  const parent = state.questions.find(q => q.id === parentQid);
  if (!parent) return;

  document.getElementById('editQModalTitle').textContent = `Ajouter une question attachée à la question #${parentQid}`;
  document.getElementById('editQIdBadge').textContent = `Attachée à #${parentQid}`;

  const hiddenLie = document.getElementById('editQNQuestLie');
  if (hiddenLie) hiddenLie.value = String(parentQid);
  const searchParentInp = document.getElementById('editQParentSearchInput');
  if (searchParentInp) searchParentInp.value = '';
  updateEditQParentUi(null, false);

  // Masquer la liste des questions attachées puisqu'on est en train d'en créer une
  const boxAttached = document.getElementById('boxEditQAttachedList');
  if (boxAttached) boxAttached.style.display = 'none';

  // Hériter thématique, sujet, classe et cible de la question mère
  populateModalThematiques(parent.thematique, parent.sujet);
  if (parent.classe !== undefined) {
    document.getElementById('editQClasse').value = String(parent.classe);
  }
  if (parent.cible !== undefined) {
    document.getElementById('editQCible').value = String(parent.cible);
  }
  if (parent.type) {
    document.getElementById('editQType').value = (parent.type === 'MULTI' ? 'M' : parent.type);
  }
  populateModalPacks(Number(parent.classe) === 8 ? (parent.pack_id || 1) : 2);
  toggleConfigReponsesSection();

  const inputTexte = document.getElementById('editQTexte');
  if (inputTexte) {
    inputTexte.value = '';
    inputTexte.placeholder = `Question attachée à : "${(parent.texte || '').substring(0, 60)}..."`;
    inputTexte.focus();
  }
}
window.openAddAttachedQuestionModal = openAddAttachedQuestionModal;

function openAddQuestionModal() {
  document.getElementById('editQId').value = '';
  document.getElementById('editQModalTitle').textContent = 'Créer une nouvelle question';
  document.getElementById('editQIdBadge').textContent = 'Nouveau';

  // N_QUEST_LIE par défaut à 0 (question autonome)
  const hiddenLie = document.getElementById('editQNQuestLie');
  if (hiddenLie) hiddenLie.value = '0';
  const searchParentInp = document.getElementById('editQParentSearchInput');
  if (searchParentInp) searchParentInp.value = '';
  updateEditQParentUi(null, false);

  // Masquer la liste des questions attachées en création
  const boxAttached = document.getElementById('boxEditQAttachedList');
  if (boxAttached) boxAttached.style.display = 'none';

  // Initialisation par défaut
  populateModalPacks(1);
  populateModalThematiques('Identité', 'Identité');
  document.getElementById('editQClasse').value = '8';
  document.getElementById('editQType').value = 'P';
  document.getElementById('editQCible').value = '0';
  const newRelSel = document.getElementById('editQRelationRule');
  if (newRelSel) newRelSel.value = '';
  syncEditQPublicConcernedUI(0, '');
  document.getElementById('editQTexte').value = '';

  // Configuration des réponses
  const scaleProfSel = document.getElementById('editQScaleProfile');
  if (scaleProfSel) scaleProfSel.value = 'auto';
  ['V', 'A', 'D', 'P'].forEach(ax => {
    const chk = document.getElementById(`chkAxis${ax}`);
    if (chk) {
      chk.checked = true;
      chk.disabled = false;
      delete chk.dataset.restoreOnMixte;
    }
  });
  document.getElementById('modeReponseSelect').checked = true;
  document.getElementById('modeReponseNumeric').checked = false;
  document.getElementById('cfgSelectOptions').value = '';
  document.getElementById('cfgNumericUnit').value = '';
  document.getElementById('cfgNumericMin').value = '';
  document.getElementById('cfgNumericMax').value = '';
  document.getElementById('cfgNumericStep').value = '1';

  switchReponseMode('select');
  toggleConfigReponsesSection();

  const delBtn = document.getElementById('btnDeleteQuestion');
  if (delBtn) delBtn.style.display = 'none';

  const submitBtn = document.getElementById('btnSubmitQuestionForm');
  if (submitBtn) submitBtn.textContent = 'Créer la question';

  document.getElementById('modalEditQuestion').style.display = 'flex';
}
window.openAddQuestionModal = openAddQuestionModal;

function onEditQPublicConcernedChange() {
  const pubSel = document.getElementById('editQPublicConcerned');
  const cibleInp = document.getElementById('editQCible');
  const ruleInp = document.getElementById('editQRelationRule');
  if (!pubSel || !cibleInp || !ruleInp) return;
  const val = String(pubSel.value || 'cible:0');
  if (val.startsWith('rule:')) {
    const rule = val.slice(5);
    cibleInp.value = '0';
    ruleInp.value = rule;
  } else {
    const c = val.startsWith('cible:') ? val.slice(6) : '0';
    cibleInp.value = c;
    ruleInp.value = '';
  }
  toggleConfigReponsesSection();
}
window.onEditQPublicConcernedChange = onEditQPublicConcernedChange;

function syncEditQPublicConcernedUI(cibleVal, ruleVal) {
  const pubSel = document.getElementById('editQPublicConcerned');
  if (!pubSel) return;
  if (ruleVal) {
    pubSel.value = `rule:${ruleVal}`;
  } else {
    pubSel.value = `cible:${String(cibleVal ?? 0)}`;
  }
}

function openEditQuestionModal(qid) {
  const q = state.questions.find(item => item.id === qid) || (state.pendingQuestions || []).find(item => item.id === qid);
  if (!q) return;

  document.getElementById('editQId').value = q.id;
  document.getElementById('editQModalTitle').textContent = 'Modifier la question';
  document.getElementById('editQIdBadge').textContent = `#${q.id}`;

  const hiddenLie = document.getElementById('editQNQuestLie');
  if (hiddenLie) hiddenLie.value = String(q.n_quest_lie || 0);

  // Affichage dynamique de la liste des questions attachées à cette question
  const boxAttached = document.getElementById('boxEditQAttachedList');
  const countAttached = document.getElementById('countEditQAttached');
  const listAttached = document.getElementById('listEditQAttachedItems');
  const btnAddAttached = document.getElementById('btnModalAddAttached');

  const attachedList = getAttachedQuestionsForParent(q.id);
  editQInitialGroupState = {
    qid: Number(q.id),
    thematique: normalizeThematique(q.thematique) || '',
    sujet: String(q.sujet || '').trim(),
    classe: Number(q.classe ?? 1),
    cible: Number(q.cible ?? 0)
  };
  const searchParentInp = document.getElementById('editQParentSearchInput');
  if (searchParentInp) searchParentInp.value = '';
  updateEditQParentUi(q.id, attachedList.length > 0);

  if (boxAttached) {
    boxAttached.style.display = 'block';
    if (countAttached) countAttached.textContent = attachedList.length;
    if (btnAddAttached) {
      btnAddAttached.onclick = () => openAddAttachedQuestionModal(q.id);
    }
    if (listAttached) {
      if (attachedList.length === 0) {
        listAttached.innerHTML = `<div style="font-size: 12px; color: var(--text-dim); font-style: italic; padding: 4px 0;">Aucune question attachée pour le moment.</div>`;
      } else {
        listAttached.innerHTML = attachedList.map(sq => `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; background: rgba(255,255,255,0.03); border: 1px solid var(--border-subtle); border-radius: 6px; padding: 6px 10px; font-size: 12.5px;">
            <div style="display: flex; align-items: center; gap: 8px; overflow: hidden;">
              <span class="badge-tag" style="font-size: 11px; padding: 2px 6px;">#${sq.id}</span>
              <span style="color: #cbd5e1; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; max-width: 330px;">${escapeHtml(sq.texte || '')}</span>
            </div>
            <button type="button" class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${sq.id})" style="font-size: 11px; padding: 2px 7px; white-space: nowrap;">
              ✏️ Modifier
            </button>
          </div>
        `).join('');
      }
    }
  }

  populateModalPacks(q.pack_id || 1);
  populateModalThematiques(q.thematique, q.sujet);

  document.getElementById('editQClasse').value = q.classe ?? 1;
  document.getElementById('editQType').value = (q.type === 'MULTI' ? 'M' : (q.type || 'M'));
  document.getElementById('editQCible').value = q.cible ?? 0;
  document.getElementById('editQTexte').value = q.texte;

  // Configuration des réponses si existante
  let cfg = null;
  if (q.config_reponses) {
    try {
      cfg = typeof q.config_reponses === 'string' ? JSON.parse(q.config_reponses) : q.config_reponses;
    } catch (e) {
      console.warn("Erreur parsing config_reponses:", e);
    }
  }

  // Hydratation du profil d'échelle et des axes actifs pour type M
  const editRelSel = document.getElementById('editQRelationRule');
  const relRuleHydrated = (cfg && cfg.relation_rule) ? String(cfg.relation_rule) : '';
  if (editRelSel) {
    editRelSel.value = relRuleHydrated;
  }
  syncEditQPublicConcernedUI(q.cible ?? 0, relRuleHydrated);
  const scaleProfSel = document.getElementById('editQScaleProfile');
  if (scaleProfSel) {
    scaleProfSel.value = (cfg && cfg.scale_profile) ? cfg.scale_profile : 'auto';
  }
  const activeAxesSet = new Set(
    (cfg && Array.isArray(cfg.enabled_axes) && cfg.enabled_axes.length > 0)
      ? cfg.enabled_axes.map(x => String(x).toUpperCase())
      : ['V', 'A', 'D', 'P']
  );
  ['V', 'A', 'D', 'P'].forEach(ax => {
    const chk = document.getElementById(`chkAxis${ax}`);
    if (chk) {
      chk.disabled = false;
      delete chk.dataset.restoreOnMixte;
      chk.checked = activeAxesSet.has(ax);
    }
  });

  if (cfg && cfg.mode === 'numeric') {
    document.getElementById('modeReponseNumeric').checked = true;
    document.getElementById('modeReponseSelect').checked = false;
    document.getElementById('cfgNumericUnit').value = cfg.unit || '';
    document.getElementById('cfgNumericMin').value = cfg.min ?? '';
    document.getElementById('cfgNumericMax').value = cfg.max ?? '';
    document.getElementById('cfgNumericStep').value = cfg.step ?? '1';
    document.getElementById('cfgSelectOptions').value = '';
    switchReponseMode('numeric');
  } else {
    document.getElementById('modeReponseSelect').checked = true;
    document.getElementById('modeReponseNumeric').checked = false;
    const opts = (cfg && Array.isArray(cfg.options)) ? cfg.options.join('\n') : '';
    document.getElementById('cfgSelectOptions').value = opts;
    document.getElementById('cfgNumericUnit').value = '';
    document.getElementById('cfgNumericMin').value = '';
    document.getElementById('cfgNumericMax').value = '';
    document.getElementById('cfgNumericStep').value = '1';
    switchReponseMode('select');
  }

  toggleConfigReponsesSection();

  const delBtn = document.getElementById('btnDeleteQuestion');
  if (delBtn) delBtn.style.display = 'inline-flex';

  const submitBtn = document.getElementById('btnSubmitQuestionForm');
  if (submitBtn) submitBtn.textContent = 'Enregistrer les modifications';

  document.getElementById('modalEditQuestion').style.display = 'flex';
}
window.openEditQuestionModal = openEditQuestionModal;

function toggleConfigReponsesSection() {
  const tp = document.getElementById('editQType').value;
  let cl = parseInt(document.getElementById('editQClasse').value, 10);
  const secRep = document.getElementById('sectionConfigReponses');
  const boxMulti = document.getElementById('boxConfigMultiAxes');
  const boxIdentity = document.getElementById('boxConfigIdentityAnswers');
  const iconId = document.getElementById('configIdentityIcon');
  const titleId = document.getElementById('configIdentityTitle');
  const lblNum = document.getElementById('labelModeNumeric');
  const lblSel = document.getElementById('labelModeSelect');
  const hintT = document.getElementById('hintModeSelectT');
  const hintCibleT = document.getElementById('hintCibleTypeT');
  if (hintCibleT) hintCibleT.style.display = (tp === 'T') ? 'block' : 'none';

  // Cohérence entre le type et la classe
  if (tp === 'P' || tp === 'T') {
    document.getElementById('editQClasse').value = '8';
    cl = 8;
    const themaSel = document.getElementById('editQThematiqueSelect');
    if (themaSel && themaSel.value !== 'Identité' && themaSel.value !== '__NEW__') {
      themaSel.value = 'Identité';
      onEditQThematiqueSelectChange();
    }
  } else if (cl === 8 && (tp === 'M' || tp === 'G')) {
    document.getElementById('editQClasse').value = '1';
    cl = 1;
  }

  // Configuration adaptative selon le type : P/T (Identité), M (Multi-Axes : profil + axes actifs), G (masqué)
  if (tp === 'P') {
    if (secRep) secRep.style.display = 'block';
    if (boxMulti) boxMulti.style.display = 'none';
    if (boxIdentity) boxIdentity.style.display = 'block';
    if (iconId) iconId.textContent = '👤';
    if (titleId) titleId.textContent = 'Gestion des Réponses Précises : Type P (+ sur moi)';
    if (lblNum) lblNum.textContent = 'Valeur numérique exacte';
    if (lblSel) lblSel.textContent = 'Liste de choix fermée';
    if (hintT) hintT.style.display = 'none';
  } else if (tp === 'T') {
    if (secRep) secRep.style.display = 'block';
    if (boxMulti) boxMulti.style.display = 'none';
    if (boxIdentity) boxIdentity.style.display = 'block';
    if (iconId) iconId.textContent = '👥';
    if (titleId) titleId.textContent = 'Gestion des Réponses Tolérances : Type T (+ sur l\'autre)';
    if (lblNum) lblNum.textContent = 'Plage de tolérance (Min/Max)';
    if (lblSel) lblSel.textContent = 'Options multiples à cocher';
    if (hintT) hintT.style.display = 'block';
  } else if (tp === 'M' || tp === 'MULTI') {
    if (secRep) secRep.style.display = 'block';
    if (boxIdentity) boxIdentity.style.display = 'none';
    if (boxMulti) boxMulti.style.display = 'block';
    const cibleVal = parseInt(document.getElementById('editQCible')?.value || '0', 10);
    const chkP = document.getElementById('chkAxisP');
    const lblP = document.getElementById('lblChkAxisP');
    const hintP = document.getElementById('hintAxisPCible');
    if (cibleVal === 1 || cibleVal === 2) {
      if (chkP) {
        if (chkP.checked) chkP.dataset.restoreOnMixte = '1';
        chkP.checked = false;
        chkP.disabled = true;
      }
      if (lblP) {
        lblP.style.opacity = '0.45';
        lblP.style.cursor = 'not-allowed';
      }
      if (hintP) hintP.style.display = 'block';
    } else {
      if (chkP) {
        chkP.disabled = false;
        if (chkP.dataset.restoreOnMixte === '1') {
          chkP.checked = true;
          delete chkP.dataset.restoreOnMixte;
        }
      }
      if (lblP) {
        lblP.style.opacity = '';
        lblP.style.cursor = 'pointer';
      }
      if (hintP) hintP.style.display = 'none';
    }
    updateEditQMultiAxesPreview();
  } else {
    // Type G : aucun bloc affiché
    if (secRep) secRep.style.display = 'none';
    if (boxMulti) boxMulti.style.display = 'none';
    if (boxIdentity) boxIdentity.style.display = 'none';
  }
}
window.toggleConfigReponsesSection = toggleConfigReponsesSection;

function onEditQMultiAxesChanged(changedCheckbox = null) {
  const checkedBoxes = ['V', 'A', 'D', 'P'].filter(ax => document.getElementById(`chkAxis${ax}`)?.checked);
  if (checkedBoxes.length === 0 && changedCheckbox) {
    changedCheckbox.checked = true;
    showToast('Au moins un axe doit rester actif pour une question Multi-Axes.');
  }
  updateEditQMultiAxesPreview();
}
window.onEditQMultiAxesChanged = onEditQMultiAxesChanged;

function updateEditQMultiAxesPreview() {
  const hintEl = document.getElementById('editQScaleResolvedHint');
  const prevEl = document.getElementById('editQScalePreview');
  if (!hintEl && !prevEl) return;

  const selProfile = document.getElementById('editQScaleProfile')?.value || 'auto';
  const sjSel = document.getElementById('editQSujetSelect');
  const sujetVal = (sjSel && (sjSel.style.display === 'none' || sjSel.value === '__NEW__'))
    ? (document.getElementById('editQSujetCustom')?.value || '').trim()
    : (sjSel ? sjSel.value : (document.getElementById('editQSujet')?.value || '').trim());

  const resolvedKey = resolveQuestionScaleProfile({
    sujet: sujetVal,
    config_reponses: selProfile !== 'auto' ? { scale_profile: selProfile } : null
  });
  const prof = window.AFFINITY_MULTI_SCALE_PROFILES[resolvedKey] || window.AFFINITY_MULTI_SCALE_PROFILES.pratique;
  const activeAxes = ['V', 'A', 'D', 'P'].filter(ax => document.getElementById(`chkAxis${ax}`)?.checked);

  if (hintEl) {
    hintEl.textContent = selProfile === 'auto'
      ? `Auto (${sujetVal || 'sujet'}) → ${prof.label}`
      : `Forcé → ${prof.label}`;
  }
  if (prevEl) {
    const axisTitles = { V: 'Au passé (V)', A: 'Au présent (A)', D: 'Au futur (D)', P: 'Chez l\'autre (P)' };
    prevEl.innerHTML = activeAxes.map(ax => {
      const items = (prof[ax] || []).map(it => `<span style="opacity:0.9;">${it.val}: ${escapeHtml(it.label)}</span>`).join(' &bull; ');
      return `<div><strong style="color:var(--accent-cyan);">${axisTitles[ax]} :</strong> ${items}</div>`;
    }).join('');
  }
}
window.updateEditQMultiAxesPreview = updateEditQMultiAxesPreview;

function switchReponseMode(mode) {
  const numBox = document.getElementById('configModeNumeric');
  const selBox = document.getElementById('configModeSelect');
  if (numBox && selBox) {
    if (mode === 'numeric') {
      numBox.style.display = 'block';
      selBox.style.display = 'none';
    } else {
      numBox.style.display = 'none';
      selBox.style.display = 'block';
    }
  }
}

window.onEditQThematiqueSelectChange = onEditQThematiqueSelectChange;
window.onEditQSujetSelectChange = onEditQSujetSelectChange;

// Statistiques
async function loadStats() {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    const data = await res.json();
    state.stats = data;
    updateStatsDisplay();
    updateIdentityCompletionBadge();
  } catch (err) {
    console.error(err);
  }
}

function updateStatsDisplay() {
  const pCount = document.getElementById('statProfilesCount');
  const qCount = document.getElementById('statQuestionsCount');
  const aCount = document.getElementById('statAnswersCount');
  const cCount = document.getElementById('statCardsCount');

  if (pCount) pCount.textContent = state.profiles.length;
  if (qCount) qCount.textContent = state.questions.length;
  if (aCount) aCount.textContent = state.stats.answers_count || 0;
  if (cCount) {
    const ready = state.profiles.filter(p => p.has_identity).length;
    cCount.textContent = ready;
  }
}

// Live Clock pour la Montre
function startLiveClock() {
  setInterval(() => {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    const el = document.getElementById('watchClock');
    if (el) el.textContent = `${h}:${m}`;
  }, 1000);
}

function updateDevicesPreview() {
  const active = state.profiles.find(p => p.id === state.activeProfileId);
  const nameEl = document.getElementById('phoneActiveName');
  if (nameEl && active) {
    nameEl.textContent = active.pseudo;
  }
}

function triggerPhoneSync() {
  showToast('📱 Synchronisation Mobile & Windows effectuée avec succès !');
}

// Toast
function showToast(message) {
  const toast = document.getElementById('toastNotification');
  if (!toast) return;
  toast.innerHTML = `<span>✨</span> ${message}`;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}


// ============================================================================
// GESTION DE L'ESPACE D'ARBITRAGE DU JEU 3 (PROPOSITIONS EN ATTENTE)
// ============================================================================

async function switchBankView(view, options = {}) {
  state.bankView = view || 'active';
  if (!options.skipHistory) {
    syncBrowserHistory('questions-bank', state.bankView, options.replaceHistory ? 'replace' : 'push');
  }
  const activeContainer = document.getElementById('bankViewActiveContainer');
  const arbitrageContainer = document.getElementById('bankViewArbitrageContainer');
  const statsContainer = document.getElementById('bankViewStatsContainer');
  const btnActive = document.getElementById('btnViewBankActive');
  const btnArbitrage = document.getElementById('btnViewBankArbitrage');
  const btnStats = document.getElementById('btnViewBankStats');

  // Réinitialisation de base des styles de boutons
  [btnActive, btnArbitrage, btnStats].forEach(b => {
    if (b) {
      b.classList.remove('active');
      b.style.background = 'transparent';
      b.style.borderColor = 'transparent';
      b.style.color = 'var(--text-muted)';
    }
  });

  if (view === 'active') {
    if (activeContainer) activeContainer.style.display = '';
    if (arbitrageContainer) arbitrageContainer.style.display = 'none';
    if (statsContainer) statsContainer.style.display = 'none';
    if (btnActive) {
      btnActive.classList.add('active');
      btnActive.style.background = 'rgba(56,189,248,0.12)';
      btnActive.style.borderColor = 'rgba(56,189,248,0.3)';
      btnActive.style.color = 'var(--text-main)';
    }
    if (btnArbitrage) {
      btnArbitrage.style.background = 'rgba(245,158,11,0.08)';
      btnArbitrage.style.borderColor = 'rgba(245,158,11,0.3)';
      btnArbitrage.style.color = '#f59e0b';
    }
    if (btnStats) {
      btnStats.style.background = 'rgba(168,85,247,0.08)';
      btnStats.style.borderColor = 'rgba(168,85,247,0.3)';
      btnStats.style.color = '#c084fc';
    }
    await loadQuestions();
    resetBankFilters();
  } else if (view === 'arbitrage') {
    if (activeContainer) activeContainer.style.display = 'none';
    if (arbitrageContainer) arbitrageContainer.style.display = 'block';
    if (statsContainer) statsContainer.style.display = 'none';
    if (btnArbitrage) {
      btnArbitrage.classList.add('active');
      btnArbitrage.style.background = 'rgba(245,158,11,0.2)';
      btnArbitrage.style.borderColor = '#f59e0b';
      btnArbitrage.style.color = '#fbbf24';
    }
    if (btnStats) {
      btnStats.style.background = 'rgba(168,85,247,0.08)';
      btnStats.style.borderColor = 'rgba(168,85,247,0.3)';
      btnStats.style.color = '#c084fc';
    }
    // Par défaut afficher toutes les questions à arbitrer sans filtre résiduel
    const s = document.getElementById('pendingSearchInput');
    if (s) s.value = '';
    const fc = document.getElementById('pendingFilterClasse');
    if (fc) fc.value = 'ALL';
    const ft = document.getElementById('pendingFilterType');
    if (ft) ft.value = 'ALL';
    const fcb = document.getElementById('pendingFilterCible');
    if (fcb) fcb.value = 'ALL';

    await loadPendingQuestions();
  } else if (view === 'stats') {
    if (activeContainer) activeContainer.style.display = 'none';
    if (arbitrageContainer) arbitrageContainer.style.display = 'none';
    if (statsContainer) statsContainer.style.display = 'block';
    if (btnStats) {
      btnStats.classList.add('active');
      btnStats.style.background = 'rgba(168,85,247,0.22)';
      btnStats.style.borderColor = '#a855f7';
      btnStats.style.color = '#e9d5ff';
    }
    if (btnArbitrage) {
      btnArbitrage.style.background = 'rgba(245,158,11,0.08)';
      btnArbitrage.style.borderColor = 'rgba(245,158,11,0.3)';
      btnArbitrage.style.color = '#f59e0b';
    }
    if (!state.questions || state.questions.length === 0) {
      await loadQuestions();
    }
    if (typeof isRealAdmin === 'function' && isRealAdmin()) {
      await loadPendingQuestions();
    }
    renderBankStatistics();
  }
}
window.switchBankView = switchBankView;

// ============================================================================
// STATISTIQUES GLOBALES DE LA BANQUE DE QUESTIONS
// ============================================================================

function renderBankStatistics() {
  const questions = Array.isArray(state.questions) ? state.questions : [];
  const totalQ = questions.length;

  // 1. Définition des Packs
  const packsDef = (state.packs && state.packs.length > 0)
    ? state.packs
    : [
        { id: 1, nom: 'Jeu 1 (Questionnaire initial)' },
        { id: 2, nom: 'Jeu 2 (Approfondissement)' },
        { id: 3, nom: 'Jeu 3 (Questions abonnés)' }
      ];

  // 2. Définition des Classes de sensibilité
  const classeLabels = window.AFFINITY_CLASSE_LABELS;

  const classeColors = {
    0: '#94a3b8',
    1: '#38bdf8',
    2: '#818cf8',
    3: '#f472b6',
    4: '#c084fc',
    5: '#fb7185',
    8: '#34d399',
    9: '#fbbf24'
  };

  // 3. Définition des Cibles
  const cibleLabels = {
    0: { label: 'Mixte (0 - Tous genres)', color: '#38bdf8', icon: '👥' },
    1: { label: 'Hommes uniquement (1)', color: '#60a5fa', icon: '👨' },
    2: { label: 'Femmes uniquement (2)', color: '#f472b6', icon: '👩' }
  };

  // 4. Calcul par Thématique et Sujet
  const themasMap = {};
  const allSujetsMap = {};

  questions.forEach(q => {
    const th = normalizeThematique(q.thematique) || 'Non définie';
    const sj = String(q.sujet || 'Général').trim();

    if (!themasMap[th]) {
      themasMap[th] = { count: 0, sujets: new Set() };
    }
    themasMap[th].count++;
    themasMap[th].sujets.add(sj);

    const sKey = `${th}:::${sj}`;
    if (!allSujetsMap[sKey]) {
      allSujetsMap[sKey] = { thema: th, sujet: sj, count: 0 };
    }
    allSujetsMap[sKey].count++;
  });

  const sortedThemas = Object.keys(themasMap).sort((a, b) => themasMap[b].count - themasMap[a].count);
  const allSujetsList = Object.values(allSujetsMap).sort((a, b) => {
    if (a.thema !== b.thema) return a.thema.localeCompare(b.thema);
    return b.count - a.count;
  });

  // Mise à jour des compteurs en en-tête
  const statTotalCatalog = document.getElementById('statTotalCatalog');
  if (statTotalCatalog) statTotalCatalog.textContent = totalQ;

  const statTotalPacks = document.getElementById('statTotalPacks');
  if (statTotalPacks) statTotalPacks.textContent = packsDef.length;

  const statTotalThemas = document.getElementById('statTotalThemas');
  if (statTotalThemas) statTotalThemas.textContent = sortedThemas.length;

  const statTotalSujets = document.getElementById('statTotalSujets');
  if (statTotalSujets) statTotalSujets.textContent = allSujetsList.length;

  const badgeBankStatsCount = document.getElementById('badgeBankStatsCount');
  if (badgeBankStatsCount) badgeBankStatsCount.textContent = `${totalQ} Qs`;

  const statBadgePacksTotal = document.getElementById('statBadgePacksTotal');
  if (statBadgePacksTotal) statBadgePacksTotal.textContent = `${packsDef.length} jeux`;

  const statBadgeThemasTotal = document.getElementById('statBadgeThemasTotal');
  if (statBadgeThemasTotal) statBadgeThemasTotal.textContent = `${sortedThemas.length} thématiques`;

  const attachedQs = questions.filter(q => Boolean(q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8));
  const mainQsCount = totalQ - attachedQs.length;
  const attachedQsCount = attachedQs.length;

  const statTotalAttached = document.getElementById('statTotalAttached');
  if (statTotalAttached) statTotalAttached.textContent = attachedQsCount;

  const statBadgeSujetsDetailTotal = document.getElementById('statBadgeSujetsDetailTotal');
  if (statBadgeSujetsDetailTotal) statBadgeSujetsDetailTotal.textContent = `${allSujetsList.length} sujets`;

  const buildBankStatRow = (titleHtml, count, denom, color, onclickJs, titleAttr = 'Cliquer pour afficher ces questions dans la banque') => {
    const pct = denom > 0 ? ((count / denom) * 100).toFixed(1) : '0.0';
    return `
      <div class="stat-row-item" ${onclickJs ? `onclick="${onclickJs}" title="${escapeHtml(titleAttr)}"` : ''}>
        <div class="stat-row-header">
          <span class="stat-row-title">${titleHtml}</span>
          <span class="stat-row-count" style="color:${color};">
            ${count} <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${pct}%)</span>
          </span>
        </div>
        <div class="stat-progress-track">
          <div class="stat-progress-fill" style="width: ${pct}%; background: ${color};"></div>
        </div>
      </div>
    `;
  };

  // -------------------------------------------------------------
  // A. Bloc 1 : Répartition par Jeu (Pack)
  // -------------------------------------------------------------
  const statListPacks = document.getElementById('statListPacks');
  if (statListPacks) {
    const packColors = ['#38bdf8', '#a855f7', '#f59e0b', '#10b981'];
    let packsHtml = '';

    packsDef.forEach((pk, idx) => {
      const count = questions.filter(q => Number(q.pack_id) === Number(pk.id)).length;
      const pct = totalQ > 0 ? ((count / totalQ) * 100).toFixed(1) : 0;
      const color = packColors[idx % packColors.length];

      packsHtml += `
        <div class="stat-row-item" onclick="filterBankFromStats('pack', '${pk.id}', '${escapeHtml(pk.nom)}')" title="Cliquer pour afficher ces questions dans la banque">
          <div class="stat-row-header">
            <span class="stat-row-title">
              <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${color};"></span>
              ${escapeHtml(pk.nom)}
            </span>
            <span class="stat-row-count" style="color:${color};">
              ${count} <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${pct}%)</span>
            </span>
          </div>
          <div class="stat-progress-track">
            <div class="stat-progress-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>
      `;
    });
    statListPacks.innerHTML = packsHtml;
  }

  // -------------------------------------------------------------
  // B. Bloc 2 : Répartition par Catégorie de Sensibilité (0 à 9)
  // -------------------------------------------------------------
  const statListClasses = document.getElementById('statListClasses');
  if (statListClasses) {
    let classesHtml = '';
    const classKeys = [1, 2, 3, 4, 5, 8, 9, 0];
    let activeClassesCount = 0;

    classKeys.forEach(c => {
      const count = questions.filter(q => Number(q.classe) === Number(c)).length;
      if (count > 0 || c === 0) {
        if (count > 0) activeClassesCount++;
        const pct = totalQ > 0 ? ((count / totalQ) * 100).toFixed(1) : 0;
        const color = classeColors[c] || '#cbd5e1';
        const label = classeLabels[c] || `Catégorie ${c}`;

        classesHtml += `
          <div class="stat-row-item" onclick="filterBankFromStats('classe', '${c}', '${escapeHtml(label)}')" title="Cliquer pour afficher ces questions dans la banque">
            <div class="stat-row-header">
              <span class="stat-row-title">
                <span class="badge-tag classe" style="font-size:10.5px; padding:2px 7px;">${c}</span>
                ${escapeHtml(label)}
              </span>
              <span class="stat-row-count" style="color:${color};">
                ${count} <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${pct}%)</span>
              </span>
            </div>
            <div class="stat-progress-track">
              <div class="stat-progress-fill" style="width: ${pct}%; background: ${color};"></div>
            </div>
          </div>
        `;
      }
    });

    const statBadgeClassesTotal = document.getElementById('statBadgeClassesTotal');
    if (statBadgeClassesTotal) statBadgeClassesTotal.textContent = `${activeClassesCount} actives`;

    statListClasses.innerHTML = classesHtml;
  }

  // -------------------------------------------------------------
  // C. Bloc 3 : Répartition par Cible
  // -------------------------------------------------------------
  const statListCibles = document.getElementById('statListCibles');
  if (statListCibles) {
    let ciblesHtml = '';
    [0, 1, 2].forEach(cib => {
      const count = questions.filter(q => Number(q.cible) === Number(cib)).length;
      const pct = totalQ > 0 ? ((count / totalQ) * 100).toFixed(1) : 0;
      const meta = cibleLabels[cib] || { label: `Cible ${cib}`, color: '#cbd5e1', icon: '❓' };

      ciblesHtml += `
        <div class="stat-row-item" onclick="filterBankFromStats('cible', '${cib}', '${escapeHtml(meta.label)}')" title="Cliquer pour afficher ces questions dans la banque">
          <div class="stat-row-header">
            <span class="stat-row-title">
              <span>${meta.icon}</span>
              ${escapeHtml(meta.label)}
            </span>
            <span class="stat-row-count" style="color:${meta.color};">
              ${count} <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${pct}%)</span>
            </span>
          </div>
          <div class="stat-progress-track">
            <div class="stat-progress-fill" style="width: ${pct}%; background: ${meta.color};"></div>
          </div>
        </div>
      `;
    });
    statListCibles.innerHTML = ciblesHtml;
  }

  // -------------------------------------------------------------
  // D. Bloc 4 : Répartition par Thématique
  // -------------------------------------------------------------
  const statListThematiques = document.getElementById('statListThematiques');
  if (statListThematiques) {
    let themasHtml = '';
    const themaColorPalette = ['#a855f7', '#38bdf8', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e'];

    sortedThemas.forEach((th, idx) => {
      const data = themasMap[th];
      const pct = totalQ > 0 ? ((data.count / totalQ) * 100).toFixed(1) : 0;
      const color = themaColorPalette[idx % themaColorPalette.length];
      const sujetsCount = data.sujets.size;

      themasHtml += `
        <div class="stat-row-item" onclick="filterBankFromStats('thematique', '${escapeHtml(th)}', '${escapeHtml(th)}')" title="Cliquer pour afficher cette thématique dans la banque">
          <div class="stat-row-header">
            <span class="stat-row-title">
              <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${color};"></span>
              ${escapeHtml(th)}
              <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${sujetsCount} sujet${sujetsCount > 1 ? 's' : ''})</span>
            </span>
            <span class="stat-row-count" style="color:${color};">
              ${data.count} <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${pct}%)</span>
            </span>
          </div>
          <div class="stat-progress-track">
            <div class="stat-progress-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>
      `;
    });
    statListThematiques.innerHTML = themasHtml;
  }

  // -------------------------------------------------------------
  // E. Bloc 5 : Répartition par Type de Question (M, G, P, T)
  // -------------------------------------------------------------
  const statListTypes = document.getElementById('statListTypes');
  if (statListTypes) {
    const typeDefs = [
      { code: 'M', label: 'M - Multi-Axes (V-A-D-P)', color: '#a855f7' },
      { code: 'G', label: 'G - Goût Unique', color: '#38bdf8' },
      { code: 'P', label: 'P - Sur Moi (Personnelles)', color: '#10b981' },
      { code: 'T', label: 'T - Sur l\'Autre (Tolérance)', color: '#f59e0b' }
    ];
    let activeTypesCount = 0;
    const typesHtml = typeDefs.map(td => {
      const count = questions.filter(q => normalizeQuestionTypeCode(q.type) === td.code).length;
      if (count > 0) activeTypesCount++;
      return buildBankStatRow(
        `<span class="badge-tag" style="font-size:10.5px; padding:2px 7px; border-color:${td.color}55; color:${td.color};">${td.code}</span> ${escapeHtml(td.label)}`,
        count,
        totalQ,
        td.color,
        `filterBankFromStats('type', '${td.code}', '${escapeHtml(td.label)}')`
      );
    }).join('');
    statListTypes.innerHTML = typesHtml;
    const badgeTypes = document.getElementById('statBadgeTypesTotal');
    if (badgeTypes) badgeTypes.textContent = `${activeTypesCount} actif${activeTypesCount > 1 ? 's' : ''}`;
  }

  // -------------------------------------------------------------
  // F. Bloc 6 : Répartition par Niveau Hiérarchique (Principales / Attachées)
  // -------------------------------------------------------------
  const statListHierarchie = document.getElementById('statListHierarchie');
  if (statListHierarchie) {
    const hierDefs = [
      { key: 'MAIN', label: 'Questions principales', color: '#38bdf8', count: mainQsCount, icon: '📌' },
      { key: 'SUB', label: 'Questions attachées', color: '#c084fc', count: attachedQsCount, icon: '↳' }
    ];
    statListHierarchie.innerHTML = hierDefs.map(hd => buildBankStatRow(
      `<span>${hd.icon}</span> ${escapeHtml(hd.label)}`,
      hd.count,
      totalQ,
      hd.color,
      `filterBankFromStats('hierarchie', '${hd.key}', '${escapeHtml(hd.label)}')`
    )).join('');
    const badgeHier = document.getElementById('statBadgeHierarchieTotal');
    if (badgeHier) badgeHier.textContent = `${mainQsCount} princ. / ${attachedQsCount} attach.`;
  }

  // -------------------------------------------------------------
  // G. Bloc 7 : Répartition par Statut de Validation
  // -------------------------------------------------------------
  const statListStatuts = document.getElementById('statListStatuts');
  if (statListStatuts) {
    const canAdmin = typeof isRealAdmin === 'function' && isRealAdmin();
    const pendingCount = Array.isArray(state.pendingQuestions) ? state.pendingQuestions.length : 0;
    const totalWithPending = totalQ + (canAdmin ? pendingCount : 0);
    const statutsRows = [
      buildBankStatRow(
        `<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#10b981;"></span> Validées (Banque active)`,
        totalQ,
        totalWithPending,
        '#10b981',
        `switchBankView('active')`,
        'Cliquer pour ouvrir la banque active'
      )
    ];
    if (canAdmin) {
      statutsRows.push(buildBankStatRow(
        `<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#f59e0b;"></span> En attente d'arbitrage`,
        pendingCount,
        totalWithPending,
        '#f59e0b',
        `switchBankView('arbitrage')`,
        'Cliquer pour ouvrir l\'espace d\'arbitrage'
      ));
    }
    statListStatuts.innerHTML = statutsRows.join('');
    const badgeStatuts = document.getElementById('statBadgeStatutsTotal');
    if (badgeStatuts) {
      badgeStatuts.textContent = canAdmin
        ? `${totalQ} validées • ${pendingCount} en attente`
        : `${totalQ} validées`;
    }
  }

  // -------------------------------------------------------------
  // H. Bloc 8 : Répertoire des Sujets & Volumes de Questions
  // -------------------------------------------------------------
  renderStatsSujetsTable(allSujetsList, totalQ);
}
window.renderBankStatistics = renderBankStatistics;

function renderStatsSujetsTable(sujetsList, totalQ) {
  const tbody = document.getElementById('statSujetsTableBody');
  if (!tbody) return;

  if (!sujetsList || sujetsList.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center; padding:24px; color:var(--text-dim);">
          Aucun sujet répertorié dans la banque.
        </td>
      </tr>
    `;
    return;
  }

  let tableHtml = '';
  sujetsList.forEach(item => {
    const pct = totalQ > 0 ? ((item.count / totalQ) * 100).toFixed(1) : 0;
    tableHtml += `
      <tr class="stat-table-tr" data-thema="${escapeHtml(item.thema.toLowerCase())}" data-sujet="${escapeHtml(item.sujet.toLowerCase())}" style="border-bottom: 1px solid rgba(255,255,255,0.04);">
        <td style="padding: 10px 14px; font-weight: 600; color: var(--text-bright);">
          <span style="color: var(--accent-cyan); margin-right: 6px;">📂</span> ${escapeHtml(item.thema)}
        </td>
        <td style="padding: 10px 14px; color: var(--text-main);">
          ${escapeHtml(item.sujet)}
        </td>
        <td style="padding: 10px 14px; text-align: center; font-weight: 700; color: var(--text-bright);">
          <span class="badge-soft" style="font-size: 12px; padding: 3px 10px; background: rgba(56,189,248,0.15); color: #38bdf8;">
            ${item.count} question${item.count > 1 ? 's' : ''}
          </span>
        </td>
        <td style="padding: 10px 14px; text-align: center;">
          <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
            <div style="width: 70px; height: 6px; background: rgba(255,255,255,0.08); border-radius: 3px; overflow: hidden;">
              <div style="width: ${pct}%; height: 100%; background: #a855f7; border-radius: 3px;"></div>
            </div>
            <span style="font-size: 11.5px; color: var(--text-muted); min-width: 36px; text-align: right;">${pct}%</span>
          </div>
        </td>
        <td style="padding: 10px 14px; text-align: right;">
          <button class="btn btn-outline btn-sm" onclick="filterBankFromStats('sujet', '${escapeHtml(item.sujet)}', '${escapeHtml(item.thema)}')" title="Filtrer la banque sur ce sujet" style="font-size: 11.5px; padding: 4px 10px;">
            🔍 Filtrer
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = tableHtml;
}

// Recherche textuelle dynamique dans le tableau des sujets
function filterStatsSujetsTable() {
  const input = document.getElementById('statSujetSearchInput');
  if (!input) return;
  const q = input.value.toLowerCase().trim();
  const rows = document.querySelectorAll('#statSujetsTableBody .stat-table-tr');

  let visibleCount = 0;
  rows.forEach(r => {
    const th = r.getAttribute('data-thema') || '';
    const sj = r.getAttribute('data-sujet') || '';
    const match = !q || th.includes(q) || sj.includes(q);
    r.style.display = match ? '' : 'none';
    if (match) visibleCount++;
  });

  const badge = document.getElementById('statBadgeSujetsDetailTotal');
  if (badge) {
    badge.textContent = `${visibleCount} affiché${visibleCount > 1 ? 's' : ''}`;
  }
}
window.filterStatsSujetsTable = filterStatsSujetsTable;

// Bascule et filtrage immédiat de la banque de questions depuis une statistique cliquée
async function filterBankFromStats(filterType, filterValue, extraVal = null) {
  await switchBankView('active');
  resetBankFilters();

  if (filterType === 'pack') {
    const packSel = document.getElementById('bankFilterPack');
    if (packSel) packSel.value = filterValue;
    showToast(`Filtre appliqué : Jeu ${extraVal || filterValue}`);
  } else if (filterType === 'classe') {
    const classeSel = document.getElementById('bankFilterClasse');
    if (classeSel) classeSel.value = filterValue;
    showToast(`Filtre appliqué : ${extraVal || 'Catégorie ' + filterValue}`);
  } else if (filterType === 'cible') {
    const cibleSel = document.getElementById('bankFilterCible');
    if (cibleSel) cibleSel.value = filterValue;
    showToast(`Filtre appliqué : Cible ${extraVal || filterValue}`);
  } else if (filterType === 'type') {
    const typeSel = document.getElementById('bankFilterType');
    if (typeSel) typeSel.value = filterValue;
    showToast(`Filtre appliqué : Type ${extraVal || filterValue}`);
  } else if (filterType === 'hierarchie') {
    const hierSel = document.getElementById('bankFilterHierarchie');
    if (hierSel) hierSel.value = filterValue;
    showToast(`Filtre appliqué : ${extraVal || filterValue}`);
  } else if (filterType === 'thematique') {
    const themaSel = document.getElementById('bankFilterThematique');
    if (themaSel) {
      themaSel.value = filterValue;
    }
    showToast(`Filtre appliqué : Thématique ${filterValue}`);
  } else if (filterType === 'sujet') {
    if (extraVal) {
      const themaSel = document.getElementById('bankFilterThematique');
      if (themaSel) {
        themaSel.value = extraVal;
        populateBankFilters('thematique');
      }
    }
    const sujetSel = document.getElementById('bankFilterSujet');
    if (sujetSel) sujetSel.value = filterValue;
    showToast(`Filtre appliqué : Sujet ${filterValue}`);
  }

  populateBankFilters(filterType);
  renderBankDeck();

  // Scroll fluide vers la barre de filtres de la banque
  const filtersRow = document.querySelector('#bankViewActiveContainer .bank-filters-single-row');
  if (filtersRow) {
    filtersRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
window.filterBankFromStats = filterBankFromStats;

function getPendingFilterSpecs() {
  return [
    {
      key: 'thematique',
      elId: 'pendingFilterThematique',
      allLabel: cnt => `Toutes les thématiques (${cnt})`,
      getValue: q => normalizeThematique(q.thematique),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: k => k
    },
    {
      key: 'classe',
      elId: 'pendingFilterClasse',
      allLabel: cnt => `Toutes les catégories (${cnt})`,
      getValue: q => String(q.classe),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: k => window.AFFINITY_CLASSE_LABELS[k] || `Catégorie ${k}`
    },
    {
      key: 'sujet',
      elId: 'pendingFilterSujet',
      allLabel: cnt => `Tous les sujets (${cnt})`,
      getValue: q => String(q.sujet || '').trim(),
      sortKeys: keys => keys.sort((a, b) => a.localeCompare(b, 'fr')),
      getLabel: k => k
    },
    {
      key: 'cible',
      elId: 'pendingFilterCible',
      allLabel: cnt => `Toutes les cibles (${cnt})`,
      getValue: q => String(q.cible ?? 0),
      sortKeys: keys => keys.sort((a, b) => Number(a) - Number(b)),
      getLabel: k => window.AFFINITY_CIBLE_LABELS[k] || `Cible ${k}`
    },
    {
      key: 'type',
      elId: 'pendingFilterType',
      allLabel: cnt => `Tous les types (${cnt})`,
      getValue: q => normalizeQuestionTypeCode(q.type),
      sortKeys: keys => {
        const order = { M: 0, G: 1, P: 2, T: 3 };
        return keys.sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
      },
      getLabel: k => window.AFFINITY_TYPE_LABELS[k] || k
    }
  ];
}

function resetPendingFilters() {
  const s = document.getElementById('pendingSearchInput');
  if (s) s.value = '';
  ['pendingFilterThematique', 'pendingFilterClasse', 'pendingFilterSujet', 'pendingFilterCible', 'pendingFilterType'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = 'ALL';
  });
  populatePendingFilters(null);
  renderPendingQuestionsTable();
}
window.resetPendingFilters = resetPendingFilters;

function populatePendingFilters(changedKey = null) {
  const pool = Array.isArray(state.pendingQuestions) ? state.pendingQuestions : [];
  refreshCascadingFilters(pool, getPendingFilterSpecs(), changedKey);
}

function updatePendingSujetsDropdown() {
  populatePendingFilters('thematique');
}

function onPendingFilterChanged(changedKey = null) {
  populatePendingFilters(changedKey);
  renderPendingQuestionsTable();
}
window.onPendingFilterChanged = onPendingFilterChanged;

function onPendingThematiqueChange() {
  onPendingFilterChanged('thematique');
}
window.onPendingThematiqueChange = onPendingThematiqueChange;

async function loadPendingQuestions() {
  try {
    const res = await fetch(`${API_BASE}/api/admin/questions/pending`);
    if (!res.ok) return;
    const data = await res.json();
    state.pendingQuestions = (data.pending_questions || data.questions || []).map(q => {
      if (q.thematique) q.thematique = normalizeThematique(q.thematique);
      return q;
    });

    // Mise à jour des KPI et badges
    const badgePending = document.getElementById('badgePendingQuestionsCount');
    if (badgePending) {
      badgePending.textContent = `${data.total} en attente`;
      if (data.total === 0) {
        badgePending.style.background = 'rgba(16,185,129,0.2)';
        badgePending.style.color = '#34d399';
        badgePending.style.borderColor = 'rgba(16,185,129,0.3)';
        badgePending.textContent = '✅ À jour (0)';
      } else {
        badgePending.style.background = 'rgba(245,158,11,0.25)';
        badgePending.style.color = '#fbbf24';
        badgePending.style.borderColor = 'rgba(245,158,11,0.4)';
      }
    }

    const kpiContainer = document.getElementById('kpiArbitrageContainer');
    if (kpiContainer) {
      const counts = data.counts_by_class || {};
      const classeNames = window.AFFINITY_CLASSE_LABELS;
      let kpiHtml = `
        <div style="background: rgba(245,158,11,0.15); border: 1px solid rgba(245,158,11,0.3); border-radius: var(--radius-sm); padding: 10px 14px; text-align: center; min-width: 90px;">
          <div style="font-size: 20px; font-weight: 800; color: #fbbf24;" id="kpiPendingTotal">${data.total}</div>
          <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">Total en attente</div>
        </div>
      `;
      for (const [cl, cnt] of Object.entries(counts)) {
        kpiHtml += `
          <div style="background: rgba(139,92,246,0.15); border: 1px solid rgba(139,92,246,0.3); border-radius: var(--radius-sm); padding: 10px 14px; text-align: center; min-width: 90px;">
            <div style="font-size: 20px; font-weight: 800; color: #c084fc;">${cnt}</div>
            <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">${classeNames[cl] || 'Catégorie ' + cl}</div>
          </div>
        `;
      }
      kpiContainer.innerHTML = kpiHtml;
    }

    const btnBatchAll = document.getElementById('btnBatchValidateAll');
    if (btnBatchAll) btnBatchAll.textContent = `🌟 Tout valider (${data.total} questions)`;

    populatePendingFilters();
    renderPendingQuestionsTable();
  } catch (err) {
    console.error("Erreur chargement questions en attente:", err);
  }
}

function renderPendingQuestionsTable() {
  const deck = document.getElementById('pendingQuestionsDeck');
  const tbody = document.getElementById('pendingQuestionsTableBody');
  if (!deck && !tbody) return;

  const searchTerm = (document.getElementById('pendingSearchInput')?.value || '').toLowerCase().trim();
  const filterThema = document.getElementById('pendingFilterThematique')?.value || 'ALL';
  const filterSujet = document.getElementById('pendingFilterSujet')?.value || 'ALL';
  const filterClasse = document.getElementById('pendingFilterClasse')?.value || 'ALL';
  const filterType = document.getElementById('pendingFilterType')?.value || 'ALL';
  const filterCible = document.getElementById('pendingFilterCible')?.value || 'ALL';

  const filtered = (state.pendingQuestions || []).filter(q => {
    if (filterThema !== 'ALL' && normalizeThematique(q.thematique) !== filterThema) return false;
    if (filterSujet !== 'ALL' && String(q.sujet) !== String(filterSujet)) return false;
    if (filterClasse !== 'ALL' && String(q.classe) !== String(filterClasse)) return false;
    if (filterType !== 'ALL' && normalizeQuestionTypeCode(q.type) !== normalizeQuestionTypeCode(filterType)) return false;
    if (filterCible !== 'ALL' && String(q.cible) !== String(filterCible)) return false;
    if (searchTerm) {
      const matchText = (q.texte || '').toLowerCase().includes(searchTerm);
      const matchSujet = (q.sujet || '').toLowerCase().includes(searchTerm);
      const matchThema = (q.thematique || '').toLowerCase().includes(searchTerm);
      const matchId = String(q.id).includes(searchTerm);
      if (!matchText && !matchSujet && !matchThema && !matchId) return false;
    }
    return true;
  });

  const countBadge = document.getElementById('pendingFilteredCountBadge');
  if (countBadge) {
    countBadge.textContent = `${filtered.length} proposition${filtered.length > 1 ? 's' : ''}`;
  }

  if (filtered.length === 0) {
    const emptyMsg = state.pendingQuestions.length === 0
      ? '🎉 <strong>Toutes les propositions ont été arbitrées !</strong><br><span style="font-size:12.5px; opacity:0.8;">Aucune question en attente de révision. Elles sont désormais actives dans la banque officielle.</span>'
      : '🔍 Aucune proposition ne correspond aux filtres sélectionnés.';
    if (deck) {
      deck.innerHTML = `
        <div class="empty-state" style="padding: 40px 20px; text-align: center; background: var(--bg-card); border-radius: var(--radius-md); border: 1px dashed var(--border-subtle);">
          <span style="font-size: 36px; display: block; margin-bottom: 10px;">⚖️</span>
          <h4 style="color: var(--text-main); margin-bottom: 6px;">Aucune proposition</h4>
          <p style="color: var(--text-dim); font-size: 13.5px;">${emptyMsg}</p>
        </div>`;
    }
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 48px 16px; color: var(--text-dim); font-size: 14.5px;">${emptyMsg}</td></tr>`;
    }
    return;
  }

  const classeLabels = window.AFFINITY_CLASSE_LABELS;

  const buildPendingBadges = (q, extraBadgeHtml = '', isValidatedRef = false) => {
    const isMulti = (q.type === 'M' || q.type === 'MULTI');
    const qAxesStr = isMulti ? resolveQuestionEnabledAxes(q).join('-') : 'V-A-D-P';
    const typeBadgeHtml = isMulti
      ? `<span class="badge-tag type" title="(V) Par le passé, l’avez-vous déjà fait ?&#10;(A) Aujourd’hui, le faites-vous ?&#10;(D) À l’avenir, en avez-vous envie ?&#10;(P) Si votre partenaire pratique ou aime cela :">Multi-Axes (${qAxesStr})</span>`
      : (q.type === 'P'
          ? '<span class="badge-tag type" style="background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.35);">Sur Moi (P)</span>'
          : (q.type === 'T'
              ? '<span class="badge-tag type" style="background:rgba(236,72,153,0.18); color:#f472b6; border:1px solid rgba(236,72,153,0.35);">Sur l\'Autre (T)</span>'
              : '<span class="badge-tag type">Goût (G)</span>'));

    const cibleBadgeHtml = q.cible === 0
      ? '<span class="badge-tag" style="background:rgba(148,163,184,0.15); color:#cbd5e1;">Mixte (0)</span>'
      : (q.cible === 1
          ? '<span class="badge-tag" style="background:rgba(56,189,248,0.15); color:#38bdf8;">Homme (1)</span>'
          : '<span class="badge-tag" style="background:rgba(236,72,153,0.15); color:#f472b6;">Femme (2)</span>');

    const sujetLabel = (q.n_sujet !== undefined && q.n_sujet !== null && q.n_sujet > 0)
      ? `#${q.n_sujet} &bull; ${escapeHtml(q.sujet || '')}`
      : escapeHtml(q.sujet || '');

    const statusBadge = isValidatedRef
      ? `<span class="badge-soft" style="background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.35); font-size: 11px; padding: 3px 8px; font-weight: 600;">✅ Validée</span>`
      : `<span class="badge-soft" style="background: rgba(245,158,11,0.18); color: #fbbf24; border: 1px solid rgba(245,158,11,0.4); font-size: 11px; padding: 3px 8px; font-weight: 600;">⏳ En attente</span>`;

    return `
      <span class="badge-tag">#${q.id} &bull; ${escapeHtml(q.thematique || '')} &bull; ${sujetLabel}</span>
      <span class="badge-tag badge-pack">🎮 ${escapeHtml(q.pack_nom || ('Jeu ' + (q.pack_id || 1)))}</span>
      <span class="badge-tag classe">${classeLabels[q.classe] || 'Catégorie ' + q.classe}</span>
      ${typeBadgeHtml}
      ${cibleBadgeHtml}
      ${extraBadgeHtml}
      ${statusBadge}
    `;
  };

  const renderPendingSubCard = (sq) => {
    const parentObj = (state.pendingQuestions || []).find(p => p.id === sq.n_quest_lie)
      || (state.questions || []).find(p => p.id === sq.n_quest_lie);
    const rawParentTxt = (parentObj && parentObj.texte) || sq.parent_texte || '';
    const shortParent = rawParentTxt.length > 42 ? `${rawParentTxt.slice(0, 42)}…` : rawParentTxt;
    const attachedBadgeHtml = sq.n_quest_lie && sq.n_quest_lie !== sq.id
      ? `<span class="badge-tag subquestion-tag" title="Question attachée à #${sq.n_quest_lie} : ${escapeHtml(rawParentTxt)}">↳ Attachée à #${sq.n_quest_lie}${shortParent ? ' • ' + escapeHtml(shortParent) : ''}</span>`
      : '';

    return `
      <div class="question-card is-subquestion" id="pending-qcard-${sq.id}">
        <div class="q-card-header" style="flex-wrap: wrap; gap: 10px; align-items: center;">
          <div class="q-badge-group" style="flex: 1 1 320px;">
            ${buildPendingBadges(sq, attachedBadgeHtml)}
          </div>
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; flex-shrink: 0;">
            <select id="select-pack-${sq.id}" class="custom-select" style="width: auto; min-width: 78px; max-width: 100px; padding: 4px 8px; font-size: 11.5px; font-weight: 600; background: rgba(255,255,255,0.06);" title="Choisir le Jeu auquel affecter la question">
              <option value="1" ${sq.pack_id === 1 ? 'selected' : ''}>Jeu 1</option>
              <option value="2" ${sq.pack_id === 2 ? 'selected' : ''}>Jeu 2</option>
              <option value="3" ${sq.pack_id === 3 ? 'selected' : ''}>Jeu 3</option>
            </select>
            <button class="btn btn-sm" onclick="validatePendingQuestion(${sq.id}, false)" style="background: #10b981; color: #fff; border: none; padding: 4px 10px; font-weight: 600; cursor: pointer; border-radius: 6px; font-size: 11.5px; display: inline-flex; align-items: center; gap: 4px;" title="Valider cette question dans le jeu sélectionné">
              ✅ Valider
            </button>
            <button class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${sq.id})" style="padding: 4px 8px; font-size: 11.5px; border-radius: 6px;" title="Modifier le libellé, le sujet ou la cible avant validation">
              ✏️ Modifier
            </button>
            <button class="btn btn-sm btn-outline" onclick="deletePendingQuestion(${sq.id})" style="background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.3); padding: 4px 8px; font-size: 11.5px; cursor: pointer; border-radius: 6px;" title="Supprimer définitivement cette proposition">
              🗑️ Supprimer
            </button>
          </div>
        </div>
        <div class="q-text" style="font-size: 15px; margin-bottom: 6px;">
          <span class="subquestion-indicator">↳</span> ${escapeHtml(sq.texte || '')}
        </div>
      </div>
    `;
  };

  if (deck) {
    const mainPending = filtered.filter(q => !q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || Number(q.classe) === 8);
    const subPending = filtered.filter(q => q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && Number(q.classe) !== 8);
    const renderedSubIds = new Set();
    let html = '';

    // Toujours afficher la question mère (en attente hors filtre ou déjà validée en banque) si des questions attachées en attente lui sont liées
    const treeMainsPending = [...mainPending];
    if (subPending.length > 0) {
      const existingMainIds = new Set(treeMainsPending.map(mq => mq.id));
      const allPending = Array.isArray(state.pendingQuestions) ? state.pendingQuestions : [];
      const allValidated = Array.isArray(state.questions) ? state.questions : [];
      subPending.forEach(sq => {
        const pid = sq.n_quest_lie;
        if (!pid || existingMainIds.has(pid)) return;
        const parentPending = allPending.find(p => p.id === pid);
        const parentValidated = !parentPending ? allValidated.find(p => p.id === pid) : null;
        if (parentPending && Number(parentPending.classe) !== 8) {
          existingMainIds.add(pid);
          treeMainsPending.push({ ...parentPending, _isOutsideFilter: true, _isValidatedRef: false });
        } else if (parentValidated && Number(parentValidated.classe) !== 8) {
          existingMainIds.add(pid);
          treeMainsPending.push({ ...parentValidated, _isOutsideFilter: true, _isValidatedRef: true });
        }
      });
    }

    treeMainsPending.forEach(q => {
      const attachedSubs = subPending.filter(sq => sq.n_quest_lie === q.id);
      attachedSubs.forEach(sq => renderedSubIds.add(sq.id));
      const hasSubs = attachedSubs.length > 0;
      const isOutsideFilter = Boolean(q._isOutsideFilter);
      const isValidatedRef = Boolean(q._isValidatedRef);

      const parentCountBadge = hasSubs
        ? `<span class="badge-tag parent-tag" title="Question principale regroupant ${attachedSubs.length} question(s) attachée(s)">📂 Question principale (${attachedSubs.length})</span>`
        : '';
      const outsideBadge = isValidatedRef
        ? `<span class="badge-outside-filter is-ref" title="Question mère déjà validée en banque et affichée ici comme référence pour ses questions attachées en attente">📚 Question mère validée (référence)</span>`
        : (isOutsideFilter
            ? `<span class="badge-outside-filter" title="Question mère en attente affichée hors critères de filtre pour conserver l'arborescence">🔍 Hors filtre (question parente)</span>`
            : '');
      const cardClass = `question-card${isOutsideFilter ? ' is-outside-filter-parent' : ''}${isValidatedRef ? ' is-validated-ref' : ''}`;

      html += `
        <div class="${cardClass}" id="pending-qcard-${q.id}">
          <div class="q-card-header" style="flex-wrap: wrap; gap: 10px; align-items: center;">
            <div class="q-badge-group" style="flex: 1 1 360px;">
              ${buildPendingBadges(q, `${parentCountBadge}${outsideBadge}`, isValidatedRef)}
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; flex-shrink: 0;">
              ${hasSubs ? `
                <button class="btn btn-sm btn-outline btn-toggle-subs" onclick="togglePendingSubquestions(${q.id})" id="btn-toggle-pending-subs-${q.id}" title="Afficher ou masquer les questions attachées" style="color: #38bdf8; border-color: rgba(56,189,248,0.4); font-size: 12px; font-weight: 600; padding: 5px 10px; display: inline-flex; align-items: center; gap: 5px;">
                  <span style="font-weight:bold; font-size:14px;">▼</span> Questions attachées (${attachedSubs.length})
                </button>
              ` : ''}
              ${isValidatedRef ? `
                <button class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${q.id})" style="padding: 5px 9px; font-size: 12px; border-radius: 6px;" title="Modifier cette question validée en référence">
                  ✏️ Modifier
                </button>
              ` : `
                <select id="select-pack-${q.id}" class="custom-select" style="width: auto; min-width: 82px; max-width: 104px; padding: 5px 8px; font-size: 11.5px; font-weight: 600; background: rgba(255,255,255,0.06);" title="Choisir le Jeu auquel affecter la question">
                  <option value="1" ${q.pack_id === 1 ? 'selected' : ''}>Jeu 1</option>
                  <option value="2" ${q.pack_id === 2 ? 'selected' : ''}>Jeu 2</option>
                  <option value="3" ${q.pack_id === 3 ? 'selected' : ''}>Jeu 3</option>
                </select>
                ${hasSubs ? `
                  <button class="btn btn-sm" onclick="validatePendingQuestion(${q.id}, true)" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #fff; border: none; padding: 5px 12px; font-weight: 600; cursor: pointer; border-radius: 6px; font-size: 12px; display: inline-flex; align-items: center; gap: 4px;" title="Valider cette question principale et ses ${attachedSubs.length} questions attachées dans le jeu sélectionné">
                    ✅ Valider le groupe (${attachedSubs.length + 1})
                  </button>
                ` : `
                  <button class="btn btn-sm" onclick="validatePendingQuestion(${q.id}, false)" style="background: #10b981; color: #fff; border: none; padding: 5px 12px; font-weight: 600; cursor: pointer; border-radius: 6px; font-size: 12px; display: inline-flex; align-items: center; gap: 4px;" title="Valider dans le jeu sélectionné">
                    ✅ Valider
                  </button>
                `}
                <button class="btn btn-sm btn-outline" onclick="openEditQuestionModal(${q.id})" style="padding: 5px 9px; font-size: 12px; border-radius: 6px;" title="Modifier le libellé, le sujet ou la cible avant validation">
                  ✏️ Modifier
                </button>
                <button class="btn btn-sm btn-outline" onclick="deletePendingQuestion(${q.id})" style="background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.3); padding: 5px 9px; font-size: 12px; cursor: pointer; border-radius: 6px;" title="Supprimer définitivement cette proposition">
                  🗑️ Supprimer
                </button>
              `}
            </div>
          </div>
          <div class="q-text">${escapeHtml(q.texte || '')}</div>
        </div>
      `;

      if (hasSubs) {
        html += `
          <div class="q-attached-subquestions-wrap bank-attached-subs" id="pending-attached-subs-${q.id}" data-count="${attachedSubs.length}" style="display: block;">
            <div class="q-attached-header">
              <div class="q-attached-title">
                <span style="font-size:14px;">📎</span>
                <strong>${attachedSubs.length} question${attachedSubs.length > 1 ? 's' : ''} attachée${attachedSubs.length > 1 ? 's' : ''}</strong>
                <span style="opacity:0.75; font-size:11px;">(rattachée${attachedSubs.length > 1 ? 's' : ''} à la question #${q.id})</span>
              </div>
            </div>
            <div class="q-attached-list">
              ${attachedSubs.map(sq => renderPendingSubCard(sq)).join('')}
            </div>
          </div>
        `;
      }
    });

    const orphanSubs = subPending.filter(sq => !renderedSubIds.has(sq.id));
    if (orphanSubs.length > 0) {
      html += orphanSubs.map(sq => renderPendingSubCard(sq)).join('');
    }

    deck.innerHTML = html;
  }
}

function togglePendingSubquestions(mainQId) {
  const wrap = document.getElementById(`pending-attached-subs-${mainQId}`);
  const btn = document.getElementById(`btn-toggle-pending-subs-${mainQId}`);
  if (!wrap) return;
  const count = wrap.getAttribute('data-count') || '';
  const isHidden = (wrap.style.display === 'none');
  if (isHidden) {
    wrap.style.display = 'block';
    if (btn) {
      btn.innerHTML = `<span style="font-weight:bold; font-size:14px;">▼</span> Masquer questions attachées (${count})`;
      btn.style.background = 'rgba(56,189,248,0.15)';
    }
  } else {
    wrap.style.display = 'none';
    if (btn) {
      btn.innerHTML = `<span style="font-weight:bold; font-size:14px;">+</span> Voir questions attachées (${count})`;
      btn.style.background = 'transparent';
    }
  }
}
window.togglePendingSubquestions = togglePendingSubquestions;

async function validatePendingQuestion(qid, includeAttached = false) {
  const packSelect = document.getElementById(`select-pack-${qid}`);
  const packId = packSelect ? parseInt(packSelect.value, 10) : 3;
  try {
    const res = await fetch(`${API_BASE}/api/admin/questions/${qid}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pack_id: packId, include_attached: !!includeAttached })
    });
    if (!res.ok) throw new Error('Erreur lors de la validation de la question');
    const data = await res.json();
    const totalCount = data.count || 1;
    showToast(totalCount > 1
      ? `✅ Question #${qid} et ses ${totalCount - 1} questions attachées validées dans le Jeu ${packId} !`
      : `✅ Question #${qid} validée et affectée au Jeu ${packId} !`
    );
    await loadPendingQuestions();
    await loadQuestions();
  } catch (err) {
    alert(err.message);
  }
}

let editQInitialGroupState = null;
let editGroupPropagateState = null;

function detectEditQGroupChanges(initialGrp, nextData) {
  if (!initialGrp || !nextData) return [];
  const changed = [];
  const nextThema = normalizeThematique(nextData.thematique) || String(nextData.thematique || '').trim();
  if (String(initialGrp.thematique || '').trim() !== nextThema) changed.push('thematique');
  if (String(initialGrp.sujet || '').trim() !== String(nextData.sujet || '').trim()) changed.push('sujet');
  if (Number(initialGrp.classe) !== Number(nextData.classe)) changed.push('classe');
  if (Number(initialGrp.cible) !== Number(nextData.cible)) changed.push('cible');
  return changed;
}

function formatGroupFieldChangeLabel(field, initialGrp, nextData) {
  const cibleMap = window.AFFINITY_CIBLE_LABELS;
  const classeMap = window.AFFINITY_CLASSE_LABELS;
  if (field === 'thematique') {
    return `• <strong>Thématique</strong> : ${escapeHtml(initialGrp.thematique || '-')} → ${escapeHtml(nextData.thematique || '-')}`;
  }
  if (field === 'sujet') {
    return `• <strong>Sujet</strong> : ${escapeHtml(initialGrp.sujet || '-')} → ${escapeHtml(nextData.sujet || '-')}`;
  }
  if (field === 'classe') {
    return `• <strong>Classe</strong> : ${escapeHtml(classeMap[initialGrp.classe] || String(initialGrp.classe))} → ${escapeHtml(classeMap[nextData.classe] || String(nextData.classe))}`;
  }
  if (field === 'cible') {
    return `• <strong>Cible</strong> : ${escapeHtml(cibleMap[initialGrp.cible] || String(initialGrp.cible))} → ${escapeHtml(cibleMap[nextData.cible] || String(nextData.cible))}`;
  }
  return '';
}

function openEditGroupPropagateModal(pendingSave) {
  editGroupPropagateState = pendingSave;
  const { qid, qData, changedFields, attachedChildren } = pendingSave;

  const badgeEl = document.getElementById('editPropModalBadge');
  const srcEl = document.getElementById('editPropSourceText');
  const changesEl = document.getElementById('editPropChangesSummary');
  const sumEl = document.getElementById('editPropAttachedSummary');
  const prevEl = document.getElementById('editPropAttachedPreview');
  const c1Sub = document.getElementById('editPropChoice1Sub');
  const c2Sub = document.getElementById('editPropChoice2Sub');
  const modal = document.getElementById('modalEditGroupPropagateConfirm');

  if (badgeEl) badgeEl.textContent = `#${qid}`;
  if (srcEl) srcEl.textContent = qData.texte || `Question #${qid}`;
  if (changesEl) {
    changesEl.innerHTML = changedFields
      .map(f => formatGroupFieldChangeLabel(f, editQInitialGroupState, qData))
      .filter(Boolean)
      .join('<br>');
  }
  if (sumEl) {
    sumEl.textContent = `📎 ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} rattachée${attachedChildren.length > 1 ? 's' : ''} associée${attachedChildren.length > 1 ? 's' : ''}`;
  }
  if (prevEl) {
    const sample = attachedChildren.slice(0, 5).map(sq => `#${sq.id} ${sq.texte}`).join(' • ');
    const more = attachedChildren.length > 5 ? ` … (+${attachedChildren.length - 5} autre${attachedChildren.length - 5 > 1 ? 's' : ''})` : '';
    prevEl.textContent = sample + more;
  }
  if (c1Sub) {
    c1Sub.textContent = `Met à jour uniquement cette question principale #${qid} ; les ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} rattachée${attachedChildren.length > 1 ? 's' : ''} conservent leurs regroupements actuels.`;
  }
  if (c2Sub) {
    c2Sub.textContent = `Applique également les regroupements modifiés aux ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} rattachée${attachedChildren.length > 1 ? 's' : ''}.`;
  }
  if (modal) modal.style.display = 'flex';
}

function closeEditGroupPropagateModal() {
  const modal = document.getElementById('modalEditGroupPropagateConfirm');
  if (modal) modal.style.display = 'none';
  editGroupPropagateState = null;
}

async function saveEditedQuestionRequest(url, method, qData, isNew, qid) {
  const btnSubmit = document.getElementById('btnSubmitQuestionForm');
  const prevBtnText = btnSubmit ? btnSubmit.textContent : '';
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = '⏳ Enregistrement...';
  }
  try {
    const fetcher = typeof authFetch === 'function' ? authFetch : fetch;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timerId = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
    let res;
    try {
      res = await fetcher(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(qData),
        signal: ctrl ? ctrl.signal : undefined
      });
    } finally {
      if (timerId) clearTimeout(timerId);
    }
    const resJson = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(resJson.error || (isNew ? 'Erreur lors de la création de la question' : 'Erreur lors de la modification de la question'));

    const savedId = isNew ? resJson.id : qid;
    const updAttached = Number(resJson.updated_attached_count || 0);

    // Mise à jour immédiate en mémoire pour un ressenti instantané
    if (!isNew && Array.isArray(state.questions)) {
      const idx = state.questions.findIndex(q => Number(q.id) === Number(qid));
      if (idx !== -1) {
        state.questions[idx] = Object.assign({}, state.questions[idx], {
          thematique: qData.thematique,
          sujet: qData.sujet,
          classe: qData.classe,
          type: qData.type,
          cible: qData.cible,
          texte: qData.texte,
          n_quest_lie: qData.n_quest_lie,
          pack_id: qData.pack_id,
          config_reponses: qData.config_reponses
        });
      }
    }

    // Fermeture immédiate de la modale + réactivation du bouton avant tout rendu lourd
    closeEditGroupPropagateModal();
    closeModals();
    editQInitialGroupState = null;

    if (isNew) {
      showToast(`Question #${savedId} créée avec succès !`, 'success');
    } else if (updAttached > 0) {
      showToast(`Question #${qid} et ses ${updAttached} question${updAttached > 1 ? 's' : ''} rattachée${updAttached > 1 ? 's' : ''} modifiées avec succès !`, 'success');
    } else {
      showToast(`Question #${qid} modifiée avec succès !`, 'success');
    }

    // Rafraîchissement différé non bloquant pour laisser le navigateur repeindre immédiatement la fermeture
    setTimeout(async () => {
      try { await loadQuestions(); } catch (e) { console.warn('loadQuestions:', e); }
      try { await loadPendingQuestions(); } catch (e) { console.warn('loadPendingQuestions:', e); }
      try { renderQuestionsTable(); } catch (e) { console.warn('renderQuestionsTable:', e); }
      try { renderQuestionsDeck(); } catch (e) { console.warn('renderQuestionsDeck:', e); }
      if (state.activeProfileId) {
        try { await loadIdentityAnswers(state.activeProfileId); } catch (e) { console.warn('loadIdentityAnswers:', e); }
      }
    }, 30);
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = prevBtnText || 'Enregistrer les modifications';
    }
  }
}

async function confirmSaveEditQuestionWithPropagation(propagateAttached) {
  if (!editGroupPropagateState) return;
  const { url, method, qid, qData, changedFields } = editGroupPropagateState;
  const payload = {
    ...qData,
    propagate_attached: !!propagateAttached,
    propagate_fields: propagateAttached ? changedFields : []
  };
  try {
    await saveEditedQuestionRequest(url, method, payload, false, qid);
  } catch (err) {
    alert(err.message);
  }
}

window.closeEditGroupPropagateModal = closeEditGroupPropagateModal;
window.confirmSaveEditQuestionWithPropagation = confirmSaveEditQuestionWithPropagation;

let deleteQuestionModalState = {
  qid: null,
  fromEditModal: false
};

function getAttachedQuestionsForParent(parentId) {
  const all = [...(state.questions || []), ...(state.pendingQuestions || [])];
  const byId = new Map();
  all.forEach(item => {
    if (!item || item.id === undefined) return;
    if (!byId.has(item.id)) byId.set(item.id, item);
  });
  return Array.from(byId.values()).filter(item =>
    Number(item.n_quest_lie) === Number(parentId)
    && Number(item.id) !== Number(parentId)
    && Number(item.classe) !== 8
  );
}

function findQuestionByIdAnywhere(qid) {
  return (state.questions || []).find(item => Number(item.id) === Number(qid))
    || (state.pendingQuestions || []).find(item => Number(item.id) === Number(qid))
    || null;
}

function closeDeleteQuestionModal() {
  const modal = document.getElementById('modalDeleteQuestionConfirm');
  if (modal) modal.style.display = 'none';
  deleteQuestionModalState.qid = null;
}

async function executeDeleteQuestion(qid, attachedMode = 'detach_promote', closeEditToo = false) {
  try {
    const res = await fetch(`${API_BASE}/api/questions/${qid}?attached_mode=${encodeURIComponent(attachedMode)}`, {
      method: 'DELETE'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la suppression');

    closeDeleteQuestionModal();
    if (closeEditToo) closeModals();

    if (attachedMode === 'delete_all' && (data.deleted_count || 1) > 1) {
      showToast(`🗑️ Question #${qid} et ses ${data.deleted_count - 1} question(s) attachée(s) supprimées.`);
    } else if ((data.promoted_count || 0) > 0) {
      showToast(`🗑️ Question #${qid} supprimée ; ${data.promoted_count} question(s) attachée(s) devenue(s) principale(s).`);
    } else {
      showToast(`🗑️ Question #${qid} supprimée.`);
    }

    await loadQuestions();
    await loadPendingQuestions();
    renderQuestionsTable();
    renderQuestionsDeck();
  } catch (err) {
    alert(err.message);
  }
}

async function requestDeleteQuestion(qid, fromEditModal = false) {
  if (!qid) return;
  const attachedChildren = getAttachedQuestionsForParent(qid);

  if (attachedChildren.length === 0) {
    if (await showAffinityConfirm(`Confirmez-vous la suppression définitive de la question #${qid} ?`)) {
      await executeDeleteQuestion(qid, 'detach_promote', fromEditModal);
    }
    return;
  }

  deleteQuestionModalState.qid = Number(qid);
  deleteQuestionModalState.fromEditModal = !!fromEditModal;

  const qObj = findQuestionByIdAnywhere(qid);
  const badgeEl = document.getElementById('delQModalBadge');
  const txtEl = document.getElementById('delQModalSourceText');
  const sumEl = document.getElementById('delQModalAttachedSummary');
  const prevEl = document.getElementById('delQModalAttachedPreview');
  const sub1El = document.getElementById('delQChoice1Sub');
  const sub2El = document.getElementById('delQChoice2Sub');
  const modal = document.getElementById('modalDeleteQuestionConfirm');

  if (badgeEl) badgeEl.textContent = `#${qid}`;
  if (txtEl) txtEl.textContent = qObj ? (qObj.texte || `Question #${qid}`) : `Question #${qid}`;
  if (sumEl) {
    sumEl.textContent = `📎 ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} attachée${attachedChildren.length > 1 ? 's' : ''} associée${attachedChildren.length > 1 ? 's' : ''}`;
  }
  if (prevEl) {
    const sample = attachedChildren.slice(0, 5).map(sq => `#${sq.id} ${sq.texte}`).join(' • ');
    const more = attachedChildren.length > 5 ? ` … (+${attachedChildren.length - 5} autre${attachedChildren.length - 5 > 1 ? 's' : ''})` : '';
    prevEl.textContent = sample + more;
  }
  if (sub1El) {
    sub1El.textContent = `Supprime définitivement cette question et ses ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} attachée${attachedChildren.length > 1 ? 's' : ''} (ainsi que leurs réponses).`;
  }
  if (sub2El) {
    sub2El.textContent = `Supprime uniquement cette question ; les ${attachedChildren.length} question${attachedChildren.length > 1 ? 's' : ''} attachée${attachedChildren.length > 1 ? 's' : ''} deviennent des questions principales.`;
  }
  if (modal) modal.style.display = 'flex';
}

async function confirmDeleteQuestionWithChoice(attachedMode) {
  const qid = deleteQuestionModalState.qid;
  if (!qid) return;
  await executeDeleteQuestion(qid, attachedMode, true);
}

window.requestDeleteQuestion = requestDeleteQuestion;
window.closeDeleteQuestionModal = closeDeleteQuestionModal;
window.confirmDeleteQuestionWithChoice = confirmDeleteQuestionWithChoice;

async function deletePendingQuestion(qid) {
  await requestDeleteQuestion(qid, false);
}

async function handleBatchValidation(action) {
  const batchPackSelect = document.getElementById('selectBatchTargetPack');
  const targetPack = batchPackSelect ? parseInt(batchPackSelect.value, 10) : 3;

  let confirmMsg = `Confirmez-vous la validation de l'ensemble des ${state.pendingQuestions.length} questions en attente dans le Jeu ${targetPack} ?`;
  if (!(await showAffinityConfirm(confirmMsg))) return;

  try {
    const res = await fetch(`${API_BASE}/api/admin/questions/validate-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'all', pack_id: targetPack })
    });
    if (!res.ok) throw new Error('Erreur lors de la validation par lot');
    const data = await res.json();
    const countVal = (data.count !== undefined) ? data.count : (data.validated_count || 0);
    showToast(`🎉 ${countVal} question(s) validée(s) et activée(s) avec succès !`);
    await loadPendingQuestions();
    await loadQuestions();
  } catch (err) {
    alert(err.message);
  }
}

// Exposition globale sur window pour accessibilité universelle
window.openIdentityDeck = openIdentityDeck;
window.switchIdentityDeckTab = switchIdentityDeckTab;
window.renderIdentityDeckQuestions = renderIdentityDeckQuestions;
window.handleSelfAnswerChange = handleSelfAnswerChange;
window.handlePartnerIndifferentToggle = handlePartnerIndifferentToggle;
window.handlePartnerRangeChange = handlePartnerRangeChange;
window.handlePartnerCheckChange = handlePartnerCheckChange;
window.openProfileCockpitDirect = openProfileCockpitDirect;
window.exitToProfilesList = exitToProfilesList;
window.copyMyAffId = copyMyAffId;
window.closeModals = closeModals;
window.openAddQuestionModal = openAddQuestionModal;
window.openEditQuestionModal = openEditQuestionModal;
window.toggleConfigReponsesSection = toggleConfigReponsesSection;
window.switchReponseMode = switchReponseMode;
window.onEditQThematiqueSelectChange = onEditQThematiqueSelectChange;
window.onEditQSujetSelectChange = onEditQSujetSelectChange;


window.switchBankView = switchBankView;
window.loadPendingQuestions = loadPendingQuestions;
window.renderPendingQuestionsTable = renderPendingQuestionsTable;
window.validatePendingQuestion = validatePendingQuestion;
window.deletePendingQuestion = deletePendingQuestion;
window.handleBatchValidation = handleBatchValidation;
window.resetPendingFilters = resetPendingFilters;
window.renderQuestionsDeck = renderQuestionsDeck;
window.renderBankDeck = renderBankDeck;
window.renderQuestionsTable = renderBankDeck;
window.toggleBankSubquestions = toggleBankSubquestions;
window.resetBankFilters = resetBankFilters;
window.revertToAdmin = revertToAdmin;
window.openProfileCompletenessModal = openProfileCompletenessModal;
window.openAddAttachedQuestionModal = openAddAttachedQuestionModal;
window.onQThematiqueChange = onQThematiqueChange;
window.onPendingThematiqueChange = onPendingThematiqueChange;
window.updateQuestionnaireSujetsDropdown = updateQuestionnaireSujetsDropdown;
window.updatePendingSujetsDropdown = updatePendingSujetsDropdown;

// Sauvegardes de sécurité locales
async function triggerManualLocalBackup() {
  const btn = event?.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/api/admin/backup`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      showToast("💾 " + (data.message || "Sauvegarde créée !"));
      await loadAdminBackupStatus();
    } else {
      alert("Erreur : " + (data.error || "Impossible d'effectuer la sauvegarde."));
    }
  } catch (err) {
    alert("Erreur lors de la sauvegarde : " + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadAdminBackupStatus() {
  const infoEl = document.getElementById('adminBackupStatusInfo');
  if (!infoEl) return;
  try {
    const res = await fetch(`${API_BASE}/api/admin/backups`);
    if (!res.ok) return;
    const data = await res.json();
    const list = data.backups || [];
    if (list.length > 0) {
      const latest = list[0];
      const sizeKo = Math.round(latest.size_bytes / 1024);
      infoEl.innerHTML = `Dernière sauvegarde locale sécurisée : <strong>${latest.filename}</strong> (${sizeKo} Ko, le ${latest.created_at}) &bull; Total en réserve : <strong>${list.length}</strong> copie(s)`;
    } else {
      infoEl.innerHTML = `Aucune copie horodatée trouvée dans le dossier <code>backups/</code>. Cliquez sur le bouton pour créer votre première copie de sécurité.`;
    }
  } catch (err) {
    console.warn("Impossible de charger le statut des sauvegardes :", err);
  }
}

window.triggerManualLocalBackup = triggerManualLocalBackup;
window.loadAdminBackupStatus = loadAdminBackupStatus;

// ==========================================================================
// HISTORIQUE COMPLET DES RÉPONSES ET MODIFICATIONS UTILISATEURS (ADMIN AUDIT)
// ==========================================================================

async function loadAdminActivityHistory() {
  const tbody = document.getElementById('adminUserActionsTableBody');
  if (!tbody) return;

  try {
    const params = new URLSearchParams();
    if (uahState.pseudo && uahState.pseudo !== 'all') {
      params.append('pseudo', uahState.pseudo);
    }
    if (uahState.category && uahState.category !== 'all') {
      params.append('category', uahState.category);
    }
    if (uahState.actionType && uahState.actionType !== 'all') {
      params.append('action_type', uahState.actionType);
    }
    if (uahState.dateFrom) {
      params.append('date_from', uahState.dateFrom);
    }
    if (uahState.dateTo) {
      params.append('date_to', uahState.dateTo);
    }
    if (uahState.search && uahState.search.trim()) {
      params.append('search', uahState.search.trim());
    }

    const offset = (uahState.page - 1) * uahState.pageSize;
    params.append('limit', uahState.pageSize);
    params.append('offset', offset);

    const res = await fetch(`${API_BASE}/api/admin/user-actions-history?${params.toString()}`);
    if (!res.ok) {
      console.warn("Erreur chargement historique :", res.status);
      return;
    }
    const data = await res.json();
    currentUahItems = data.items || [];
    uahState.totalFiltered = data.filtered_count || 0;
    uahState.totalPages = Math.max(1, Math.ceil(uahState.totalFiltered / uahState.pageSize));

    // Mise à jour des cartes de métriques
    const stats = data.stats || {};
    const elRep = document.getElementById('uahStatReponses');
    const elMod = document.getElementById('uahStatModifs');
    const elUsr = document.getElementById('uahStatUsers');
    const elFlt = document.getElementById('uahStatFiltered');
    if (elRep) elRep.textContent = stats.total_reponses ?? 0;
    if (elMod) elMod.textContent = stats.total_modifications ?? 0;
    if (elUsr) elUsr.textContent = stats.active_users_count ?? (data.users ? data.users.length : 0);
    if (elFlt) elFlt.textContent = `${data.filtered_count || 0} / ${data.total_count || 0}`;

    // Peupler le menu déroulant des pseudos
    populateUahPseudoDropdown(data.users || []);

    // Affichage des lignes dans le tableau
    renderAdminActivityHistory(currentUahItems, offset);

  } catch (err) {
    console.error("Échec du chargement de l'historique d'audit :", err);
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#EF4444;">Erreur lors du chargement de l'historique : ${err.message}</td></tr>`;
  }
}

function populateUahPseudoDropdown(users) {
  const select = document.getElementById('uahFilterPseudo');
  if (!select) return;

  const currentVal = uahState.pseudo;
  const optionsHtml = ['<option value="all">Tous les membres</option>'];

  users.forEach(u => {
    const code = u.code_profil ? ` (${u.code_profil})` : '';
    const isSelected = (u.pseudo === currentVal) ? 'selected' : '';
    optionsHtml.push(`<option value="${escapeHtml(u.pseudo)}" ${isSelected}>${escapeHtml(u.pseudo)}${code} [${u.actions_count || 0}]</option>`);
  });

  select.innerHTML = optionsHtml.join('');
  if (currentVal && select.querySelector(`option[value="${CSS.escape(currentVal)}"]`)) {
    select.value = currentVal;
  }
}

// ==========================================================================
// NAVIGATION PAR SOUS-ONGLETS DE LA CONSOLE D'ADMINISTRATION
// ==========================================================================
function switchAdminSubTab(subTabName, options = {}) {
  state.adminSubTab = subTabName;
  if (!options.skipHistory) {
    syncBrowserHistory('admin', subTabName, options.replaceHistory ? 'replace' : 'push');
  }

  // Activer le bouton de navigation sélectionné
  document.querySelectorAll('.admin-subnav-btn').forEach(btn => {
    if (btn.getAttribute('data-subtab') === subTabName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Afficher le sous-panneau correspondant et masquer les autres
  const panes = {
    'users': document.getElementById('adminSubpaneUsers'),
    'requests': document.getElementById('adminSubpaneRequests'),
    'history': document.getElementById('adminSubpaneHistory'),
    'backups': document.getElementById('adminSubpaneBackups'),
    'ai': document.getElementById('adminSubpaneAi'),
    'roles': document.getElementById('adminSubpaneRoles')
  };

  Object.entries(panes).forEach(([key, pane]) => {
    if (!pane) return;
    if (key === subTabName) {
      pane.style.display = 'block';
    } else {
      pane.style.display = 'none';
    }
  });

  // Chargements contextuels selon l'onglet activé
  if (subTabName === 'users') {
    renderAdminUsersTable();
  } else if (subTabName === 'requests') {
    loadAdminAccessRequests();
  } else if (subTabName === 'history') {
    loadAdminActivityHistory();
  } else if (subTabName === 'backups') {
    loadAdminBackupStatus();
  } else if (subTabName === 'ai') {
    loadAdminSecuritySettings();
    loadAdminAiConfig();
  }
}
window.switchAdminSubTab = switchAdminSubTab;

// ==========================================================================
// PARAMÈTRES DE SÉCURITÉ & SESSION (ADMINISTRATION)
// ==========================================================================
async function loadAdminSecuritySettings() {
  const input = document.getElementById('inputAdminInactivityMinutes');
  const banner = document.getElementById('adminSecurityStatusBanner');
  if (!input || !banner) return;
  try {
    const res = await authFetch(`${API_BASE}/api/admin/security-settings`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de charger les paramètres de sécurité');
    const mins = typeof data.inactivity_timeout_minutes === 'number' ? data.inactivity_timeout_minutes : 10;
    input.value = mins;
    applyInactivityConfig(data);
    if (mins === 0) {
      banner.innerHTML = `<span style="color:#f59e0b; font-weight:700;">⚪ Désactivée</span> — Aucune déconnexion automatique pour inactivité n'est appliquée en production.`;
    } else if (data.is_production) {
      banner.innerHTML = `<span style="color:#10b981; font-weight:700;">🟢 Active en production</span> — Déconnexion automatique après <strong>${mins} minute${mins > 1 ? 's' : ''}</strong> d'inactivité.`;
    } else {
      banner.innerHTML = `<span style="color:#60a5fa; font-weight:700;">ℹ️ Environnement ${escapeHtml(data.env || 'local')}</span> — Réglage enregistré à <strong>${mins} minute${mins > 1 ? 's' : ''}</strong> (s'applique automatiquement en <strong>production</strong>).`;
    }
  } catch (err) {
    banner.innerHTML = `<span style="color:#ef4444;">Erreur : ${escapeHtml(err.message)}</span>`;
  }
}

async function saveAdminSecuritySettings() {
  const input = document.getElementById('inputAdminInactivityMinutes');
  if (!input) return;
  const val = parseInt(input.value, 10);
  if (Number.isNaN(val) || val < 0 || val > 1440) {
    showToast("Veuillez saisir un nombre entier entre 0 et 1440 minutes.", 'error');
    return;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/admin/security-settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inactivity_timeout_minutes: val }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec de la sauvegarde');
    applyInactivityConfig(data);
    showToast(val > 0 ? `Déconnexion automatique réglée sur ${val} minute${val > 1 ? 's' : ''} (production).` : 'Déconnexion automatique désactivée.', 'success');
    await loadAdminSecuritySettings();
  } catch (err) {
    showToast(err.message || 'Erreur lors de la sauvegarde.', 'error');
  }
}
window.loadAdminSecuritySettings = loadAdminSecuritySettings;
window.saveAdminSecuritySettings = saveAdminSecuritySettings;

// ==========================================================================
// CONFIGURATION DES FOURNISSEURS IA (ADMINISTRATION & RENDER)
// ==========================================================================
async function loadAdminAiConfig() {
  const banner = document.getElementById('adminAiActiveBanner');
  const container = document.getElementById('adminAiProvidersContainer');
  const selEl = document.getElementById('selectAdminAiProvider');
  if (!banner || !container) return;

  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-config`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de charger la configuration IA');

    state.adminAiConfig = data;
    state.configuredAiEngineLabel = data.active_engine_label || state.configuredAiEngineLabel;
    if (selEl) selEl.value = data.ai_provider || 'auto';

    const srcLabels = {
      database: 'Base persistante (paramètre Administrateur)',
      env: 'Variable d\'environnement serveur (Render / OS)',
      default: 'Moteur local par défaut',
      fallback: 'Repli automatique vers local (clé manquante)'
    };
    const envBadge = data.env === 'production' ? 'Production (Render)' : (data.env === 'test' ? 'Test (Render)' : 'Local');
    banner.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <strong>🧠 IA actuellement active :</strong> <span style="color:#6ee7b7; font-weight:700;">${escapeHtml(data.active_engine_label)}</span>
          <div style="font-size:11.5px; color:var(--text-dim); margin-top:3px;">
            Source : ${escapeHtml(srcLabels[data.active_source] || data.active_source)} &bull; Environnement : <strong>${escapeHtml(envBadge)}</strong>
          </div>
        </div>
        <span class="role-badge ${data.active_provider === 'affinity-local' ? 'subscriber' : 'admin'}">${escapeHtml(data.active_engine)}</span>
      </div>
    `;

    renderAdminAiProvidersGrid(data.providers || [], data.ai_provider || 'auto', data.active_provider);
  } catch (err) {
    banner.innerHTML = `<span style="color:#fca5a5;">⚠️ ${escapeHtml(err.message)}</span>`;
  }
}

function renderAdminAiProvidersGrid(providers, selectedProvider, activeProvider) {
  const container = document.getElementById('adminAiProvidersContainer');
  if (!container) return;

  container.innerHTML = providers.map(p => {
    const isSel = (selectedProvider === p.id) || (selectedProvider === 'auto' && activeProvider === p.id);
    const modelsOptions = (p.models || []).map(m =>
      `<option value="${escapeHtml(m)}" ${m === p.current_model ? 'selected' : ''}>${escapeHtml(m)}</option>`
    ).join('');
    const customModelVal = (p.models || []).includes(p.current_model) ? '' : (p.current_model || '');

    let keyStatusHtml = '<span style="color:#6ee7b7;">✅ Aucune clé requise</span>';
    if (p.requires_key) {
      if (p.has_db_key) {
        keyStatusHtml = `<span style="color:#6ee7b7;">✅ Clé enregistrée en base (${escapeHtml(p.masked_db_key)})</span>`;
      } else if (p.has_env_key) {
        keyStatusHtml = `<span style="color:#7dd3fc;">🌐 Clé fournie par variable d'environnement <code>${escapeHtml(p.env_var_name)}</code> (${escapeHtml(p.masked_env_key)})</span>`;
      } else {
        keyStatusHtml = `<span style="color:#fbbf24;">⚠️ Aucune clé configurée (ou variable <code>${escapeHtml(p.env_var_name)}</code> absente)</span>`;
      }
    }

    return `
      <div class="admin-ai-provider-card ${isSel ? 'is-selected' : ''}" data-provider="${escapeHtml(p.id)}">
        <div class="admin-ai-provider-head">
          <div>
            <strong style="color:var(--text-bright); font-size:13.5px;">${escapeHtml(p.label)}</strong>
            <div style="font-size:11.5px; color:var(--text-dim); margin-top:2px;">${escapeHtml(p.description || '')}</div>
          </div>
          ${activeProvider === p.id ? '<span class="mrc-req-flag ai">Actif</span>' : ''}
        </div>

        ${p.requires_key ? `
          <div>
            <label class="admin-ai-field-label" for="adminAiModelSel_${p.id}">Modèle :</label>
            <select id="adminAiModelSel_${p.id}" class="select-compact" style="width:100%; font-size:12px;">
              ${modelsOptions}
            </select>
            <input type="text" id="adminAiModelCustom_${p.id}" class="select-compact"
                   placeholder="Ou nom de modèle personnalisé (optionnel)"
                   value="${escapeHtml(customModelVal)}"
                   style="width:100%; margin-top:5px; font-size:11.5px;">
          </div>

          <div>
            <label class="admin-ai-field-label" for="adminAiKey_${p.id}">Clé API (${escapeHtml(p.env_var_name)}) :</label>
            <div class="admin-ai-key-row">
              <input type="password" id="adminAiKey_${p.id}" class="select-compact" autocomplete="new-password"
                     placeholder="${p.has_db_key ? 'Laisser vide pour conserver la clé enregistrée' : 'Collez votre clé API ici...'}"
                     style="flex:1; font-size:12px;">
              <button type="button" class="btn btn-xs btn-outline" onclick="toggleAdminAiKeyVisibility('${p.id}')" title="Afficher / masquer la saisie">👁️</button>
              ${p.has_db_key ? `<button type="button" class="btn btn-xs btn-danger-outline" onclick="clearAdminAiKey('${p.id}')" title="Supprimer la clé enregistrée en base">🗑️</button>` : ''}
            </div>
            <div class="admin-ai-key-status">${keyStatusHtml}</div>
          </div>
        ` : `
          <div style="font-size:12px; color:var(--text-dim); padding:6px 0;">
            Fonctionne hors ligne sans clé externe et respecte strictement les filtres et le mode confidentiel.
          </div>
        `}

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:auto;">
          <button type="button" class="btn btn-xs btn-outline" onclick="testAdminAiConfig('${p.id}')">🧪 Tester</button>
          <button type="button" class="btn btn-xs btn-primary" onclick="selectAndSaveAdminAiProvider('${p.id}')">✅ Activer</button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleAdminAiKeyVisibility(providerId) {
  const inp = document.getElementById(`adminAiKey_${providerId}`);
  if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

function onAdminAiProviderChange() {
  const selEl = document.getElementById('selectAdminAiProvider');
  if (!selEl || !state.adminAiConfig) return;
  renderAdminAiProvidersGrid(state.adminAiConfig.providers || [], selEl.value, state.adminAiConfig.active_provider);
}

function collectAdminAiFormPayload(overrideProvider = null) {
  const selEl = document.getElementById('selectAdminAiProvider');
  const aiProvider = overrideProvider || (selEl ? selEl.value : 'auto');
  const models = {};
  const apiKeys = {};
  const providers = (state.adminAiConfig && state.adminAiConfig.providers) || [];

  providers.forEach(p => {
    if (!p.requires_key) return;
    const customEl = document.getElementById(`adminAiModelCustom_${p.id}`);
    const selModEl = document.getElementById(`adminAiModelSel_${p.id}`);
    const chosenModel = (customEl && customEl.value.trim()) ? customEl.value.trim() : (selModEl ? selModEl.value : p.default_model);
    if (chosenModel) models[p.id] = chosenModel;

    const keyEl = document.getElementById(`adminAiKey_${p.id}`);
    if (keyEl && keyEl.value.trim()) {
      apiKeys[p.id] = keyEl.value.trim();
    }
  });

  return { ai_provider: aiProvider, models, api_keys: apiKeys };
}

async function saveAdminAiConfig(overrideProvider = null) {
  const payload = collectAdminAiFormPayload(overrideProvider);
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la sauvegarde');

    state.configuredAiEngineLabel = data.active_engine_label;
    showToast(`🤖 Configuration enregistrée : ${data.active_engine_label}`);
    await loadAdminAiConfig();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

function selectAndSaveAdminAiProvider(providerId) {
  const selEl = document.getElementById('selectAdminAiProvider');
  if (selEl) selEl.value = providerId;
  saveAdminAiConfig(providerId);
}

async function clearAdminAiKey(providerId) {
  if (!(await showAffinityConfirm(`Supprimer la clé API enregistrée en base pour « ${providerId} » ?`))) return;
  try {
    const payload = collectAdminAiFormPayload();
    payload.clear_keys = [providerId];
    delete payload.api_keys[providerId];
    const res = await authFetch(`${API_BASE}/api/admin/ai-config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur suppression clé');
    showToast('🗑️ Clé API supprimée de la base.');
    await loadAdminAiConfig();
  } catch (err) {
    alert('Erreur : ' + err.message);
  }
}

async function testAdminAiConfig(forcedProvider = null) {
  const outEl = document.getElementById('adminAiTestOutput');
  const selEl = document.getElementById('selectAdminAiProvider');
  const prov = forcedProvider || (selEl ? selEl.value : 'auto');
  const customEl = document.getElementById(`adminAiModelCustom_${prov}`);
  const selModEl = document.getElementById(`adminAiModelSel_${prov}`);
  const keyEl = document.getElementById(`adminAiKey_${prov}`);
  const model = (customEl && customEl.value.trim()) ? customEl.value.trim() : (selModEl ? selModEl.value : '');
  const apiKey = keyEl ? keyEl.value.trim() : '';

  if (outEl) {
    outEl.style.display = 'block';
    outEl.innerHTML = `<div class="admin-ai-test-result">⏳ Test de connexion en cours pour <strong>${escapeHtml(prov)}</strong>...</div>`;
  }
  try {
    const res = await authFetch(`${API_BASE}/api/admin/ai-config/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: prov, model, api_key: apiKey })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Échec du test IA');
    }
    if (outEl) {
      outEl.innerHTML = `
        <div class="admin-ai-test-result is-ok">
          <strong>✅ Connexion réussie : ${escapeHtml(data.engine_label)}</strong> (${data.latency_ms} ms)<br>
          <span style="opacity:0.95;">Réponse test : « ${escapeHtml(data.sample_reply || '')} »</span>
        </div>
      `;
    }
  } catch (err) {
    if (outEl) {
      outEl.innerHTML = `
        <div class="admin-ai-test-result is-err">
          <strong>❌ Échec du test (${escapeHtml(prov)}) :</strong> ${escapeHtml(err.message)}
        </div>
      `;
    }
  }
}

window.loadAdminAiConfig = loadAdminAiConfig;
window.onAdminAiProviderChange = onAdminAiProviderChange;
window.saveAdminAiConfig = saveAdminAiConfig;
window.selectAndSaveAdminAiProvider = selectAndSaveAdminAiProvider;
window.clearAdminAiKey = clearAdminAiKey;
window.toggleAdminAiKeyVisibility = toggleAdminAiKeyVisibility;
window.testAdminAiConfig = testAdminAiConfig;

// ==========================================================================
// RÉFÉRENTIEL DES CODES, PROFILS & ÉCHELLES DE RÉPONSE D'AFFINITY
// ==========================================================================
window.AFFINITY_MULTI_SCALE_PROFILES = {
  pratique: {
    label: 'Pratique / Activité / Plaisir',
    V: [
      { val: 1, label: 'Peu', meaning: 'Pratique occasionnelle ou minime' },
      { val: 2, label: 'Régulièrement', meaning: 'Pratique périodique et habituelle' },
      { val: 3, label: 'Souvent', meaning: 'Fait partie intégrante des habitudes régulières' },
      { val: 4, label: 'Très souvent', meaning: 'Très ancré dans le quotidien' },
      { val: 5, label: 'Accro', meaning: 'Passion dévorante et omniprésente' },
      { val: 9, label: 'Jamais', meaning: 'Code d\'absence totale : Jamais expérimenté ni pratiqué' }
    ],
    A: [
      { val: 1, label: 'Peu', meaning: 'Pratique occasionnelle ou minime' },
      { val: 2, label: 'Régulièrement', meaning: 'Pratique périodique et habituelle' },
      { val: 3, label: 'Souvent', meaning: 'Fait partie intégrante des habitudes régulières' },
      { val: 4, label: 'Très souvent', meaning: 'Très ancré dans le quotidien' },
      { val: 5, label: 'Accro', meaning: 'Passion dévorante et omniprésente' },
      { val: 9, label: 'Jamais', meaning: 'Code d\'absence totale : Jamais expérimenté ni pratiqué' }
    ],
    D: [
      { val: 1, label: 'Me gêne', meaning: 'Réticence ou inconfort face à ce sujet' },
      { val: 2, label: 'Pour faire plaisir', meaning: 'Accepté par bienveillance pour faire plaisir à l\'autre' },
      { val: 3, label: 'Ne me gêne pas', meaning: 'Tolérance totale et indifférence bienveillante' },
      { val: 4, label: 'J\'en ai envie', meaning: 'Désir réel de découverte ou de pratique partagée' },
      { val: 5, label: 'Indispensable', meaning: 'Condition essentielle et indispensable à l\'avenir' },
      { val: 9, label: 'Impossible', meaning: 'Code rédhibitoire : Refus absolu et non négociable' }
    ],
    P: [
      { val: 1, label: 'Me gêne', meaning: 'Réticence si l\'autre le souhaite ou le pratique' },
      { val: 2, label: 'J\'accepte pour lui/elle', meaning: 'Ouverture par compromis ou bienveillance' },
      { val: 3, label: 'Peu m\'importe', meaning: 'Aucune gêne ni attente particulière chez l\'autre' },
      { val: 4, label: 'J\'aimerais qu\'il/elle aime', meaning: 'Souhait positif de partage avec l\'autre' },
      { val: 5, label: 'Obligatoire', meaning: 'Condition essentielle et indispensable chez l\'autre' },
      { val: 9, label: 'Rédhibitoire', meaning: 'Code rédhibitoire : Refus absolu chez l\'autre' }
    ]
  },
  comportement: {
    label: 'Comportement / Caractère / Quotidien',
    V: [
      { val: 1, label: 'Rarement', meaning: 'Comportement très occasionnel par le passé' },
      { val: 2, label: 'Parfois', meaning: 'Comportement ponctuel selon les situations' },
      { val: 3, label: 'Régulièrement', meaning: 'Trait présent de manière régulière' },
      { val: 4, label: 'Souvent', meaning: 'Comportement fréquent et marqué' },
      { val: 5, label: 'Toujours', meaning: 'Trait constant et profondément ancré' },
      { val: 9, label: 'Jamais', meaning: 'Comportement totalement absent' }
    ],
    A: [
      { val: 1, label: 'Rarement', meaning: 'Comportement très occasionnel aujourd\'hui' },
      { val: 2, label: 'Parfois', meaning: 'Comportement ponctuel selon les situations' },
      { val: 3, label: 'Régulièrement', meaning: 'Trait présent de manière régulière' },
      { val: 4, label: 'Souvent', meaning: 'Comportement fréquent et marqué' },
      { val: 5, label: 'Toujours', meaning: 'Trait constant au quotidien' },
      { val: 9, label: 'Jamais', meaning: 'Comportement totalement absent' }
    ],
    D: [
      { val: 1, label: 'Je veux l\'éviter', meaning: 'Souhaite limiter ou éviter cette attitude à l\'avenir' },
      { val: 2, label: 'Je peux faire un effort', meaning: 'Prêt(e) à s\'adapter avec effort à l\'avenir' },
      { val: 3, label: 'Peu importe', meaning: 'Neutralité sur l\'évolution future' },
      { val: 4, label: 'Je le souhaite', meaning: 'Attitude souhaitée pour l\'avenir' },
      { val: 5, label: 'Indispensable pour moi', meaning: 'Attente personnelle prioritaire' },
      { val: 9, label: 'Hors de question', meaning: 'Exclusion catégorique pour l\'avenir' }
    ],
    P: [
      { val: 1, label: 'Me dérange', meaning: 'Trait qui suscite une gêne chez l\'autre' },
      { val: 2, label: 'Je peux m\'y adapter', meaning: 'Tolérable avec un effort d\'adaptation' },
      { val: 3, label: 'Ça ne me dérange pas', meaning: 'Ni gênant ni requis chez le partenaire' },
      { val: 4, label: 'C\'est un atout', meaning: 'Qualité ou habitude appréciée chez l\'autre' },
      { val: 5, label: 'Indispensable', meaning: 'Attente forte et indispensable chez l\'autre' },
      { val: 9, label: 'Inacceptable', meaning: 'Code rédhibitoire : incompatible avec la relation' }
    ]
  },
  valeurs: {
    label: 'Valeurs & Couple',
    V: [
      { val: 1, label: 'Très peu', meaning: 'Importance très faible par le passé' },
      { val: 2, label: 'Modéré', meaning: 'Importance modérée' },
      { val: 3, label: 'Important', meaning: 'Repère important dans votre parcours' },
      { val: 4, label: 'Très important', meaning: 'Valeur très structurante' },
      { val: 5, label: 'Fondamental', meaning: 'Pilier essentiel de votre fonctionnement' },
      { val: 9, label: 'Aucune', meaning: 'Aucune importance ni attachement' }
    ],
    A: [
      { val: 1, label: 'Très peu', meaning: 'Importance très faible aujourd\'hui' },
      { val: 2, label: 'Modéré', meaning: 'Importance modérée' },
      { val: 3, label: 'Important', meaning: 'Repère important aujourd\'hui' },
      { val: 4, label: 'Très important', meaning: 'Valeur très structurante' },
      { val: 5, label: 'Fondamental', meaning: 'Pilier essentiel de votre vie actuelle' },
      { val: 9, label: 'Aucune', meaning: 'Aucune importance ni attachement' }
    ],
    D: [
      { val: 1, label: 'Je m\'en éloigne', meaning: 'Souhaite prendre de la distance avec cette valeur' },
      { val: 2, label: 'Secondaire', meaning: 'Point secondaire pour l\'avenir' },
      { val: 3, label: 'Neutre', meaning: 'Position neutre pour la suite' },
      { val: 4, label: 'Important pour moi', meaning: 'Valeur à cultiver dans votre avenir' },
      { val: 5, label: 'Essentiel', meaning: 'Valeur non négociable pour votre projet de vie' },
      { val: 9, label: 'Rejet total', meaning: 'Rejet complet pour votre avenir' }
    ],
    P: [
      { val: 1, label: 'Me gêne', meaning: 'Une divergence ou ce point chez l\'autre gêne' },
      { val: 2, label: 'J\'accepte la différence', meaning: 'Ouverture à la différence sans blocage' },
      { val: 3, label: 'Peu importe', meaning: 'Indifférence sur ce point chez l\'autre' },
      { val: 4, label: 'Souhaitable', meaning: 'Convergence souhaitée avec le partenaire' },
      { val: 5, label: 'Indispensable', meaning: 'Convergence indispensable chez l\'autre' },
      { val: 9, label: 'Incompatible', meaning: 'Code rédhibitoire : divergence impossible' }
    ]
  },
  partenaire: {
    label: 'Attirance / Critères partenaire',
    V: [
      { val: 1, label: 'Rarement', meaning: 'Cas rare dans votre vécu passé' },
      { val: 2, label: 'Parfois', meaning: 'Cas occasionnel dans votre parcours' },
      { val: 3, label: 'Régulièrement', meaning: 'Fréquent dans votre parcours' },
      { val: 4, label: 'Souvent', meaning: 'Préférence souvent vécue' },
      { val: 5, label: 'Exclusivement', meaning: 'Uniquement ce profil par le passé' },
      { val: 9, label: 'Jamais', meaning: 'Jamais vécu par le passé' }
    ],
    A: [
      { val: 1, label: 'Rarement', meaning: 'Cas rare dans vos envies actuelles' },
      { val: 2, label: 'Parfois', meaning: 'Possible selon la rencontre' },
      { val: 3, label: 'Régulièrement', meaning: 'Ouverture régulière' },
      { val: 4, label: 'Souvent', meaning: 'Préférence marquée actuellement' },
      { val: 5, label: 'Exclusivement', meaning: 'Critère exclusif actuellement' },
      { val: 9, label: 'Jamais', meaning: 'Jamais envisagé actuellement' }
    ],
    D: [
      { val: 1, label: 'Pas attiré(e)', meaning: 'Faible attirance pour cette situation' },
      { val: 2, label: 'Pourquoi pas', meaning: 'Ouverture selon l\'alchimie' },
      { val: 3, label: 'Sans importance', meaning: 'Critère neutre' },
      { val: 4, label: 'Attiré(e)', meaning: 'Véritable attirance' },
      { val: 5, label: 'Indispensable', meaning: 'Condition indispensable recherchée' },
      { val: 9, label: 'Exclu', meaning: 'Critère d\'exclusion formel' }
    ],
    P: [
      { val: 1, label: 'Pas attiré(e)', meaning: 'Faible attirance chez le partenaire' },
      { val: 2, label: 'Pourquoi pas', meaning: 'Accepté selon l\'affinité globale' },
      { val: 3, label: 'Sans importance', meaning: 'Sans importance chez le partenaire' },
      { val: 4, label: 'Attiré(e)', meaning: 'Qualité recherchée chez le partenaire' },
      { val: 5, label: 'Indispensable', meaning: 'Condition indispensable chez le partenaire' },
      { val: 9, label: 'Exclu', meaning: 'Critère rédhibitoire chez le partenaire' }
    ]
  }
};

window.AFFINITY_SUBJECT_SCALE_PROFILE_MAP = {
  'Partenaires': 'partenaire',
  'Vie de couple & Relations': 'valeurs',
  'Caractère & Émotions': 'comportement',
  'Argent & Finances': 'comportement',
  'Tâches domestiques': 'comportement',
  'Style de vie & Quotidien': 'comportement',
  'Vestimentaire': 'comportement'
};

function parseQuestionConfig(cfgRaw) {
  if (!cfgRaw) return {};
  if (typeof cfgRaw === 'object') return cfgRaw;
  if (typeof cfgRaw === 'string') {
    try {
      const p = JSON.parse(cfgRaw);
      return (p && typeof p === 'object') ? p : {};
    } catch (e) {
      return {};
    }
  }
  return {};
}

function resolveQuestionScaleProfile(qOrProfile) {
  if (!qOrProfile) return 'pratique';
  if (typeof qOrProfile === 'string') {
    return window.AFFINITY_MULTI_SCALE_PROFILES[qOrProfile]
      ? qOrProfile
      : (window.AFFINITY_SUBJECT_SCALE_PROFILE_MAP[qOrProfile.trim()] || 'pratique');
  }
  if (typeof qOrProfile === 'object') {
    const cfg = parseQuestionConfig(qOrProfile.config_reponses);
    const exp = String(cfg.scale_profile || qOrProfile.scale_profile || qOrProfile.effective_scale_profile || 'auto').trim().toLowerCase();
    if (exp && exp !== 'auto' && window.AFFINITY_MULTI_SCALE_PROFILES[exp]) {
      return exp;
    }
    const sj = String(qOrProfile.sujet || '').trim();
    if (sj && window.AFFINITY_SUBJECT_SCALE_PROFILE_MAP[sj]) {
      return window.AFFINITY_SUBJECT_SCALE_PROFILE_MAP[sj];
    }
  }
  return 'pratique';
}

function resolveQuestionEnabledAxes(qObj, profileOverride = null) {
  if (!qObj || typeof qObj !== 'object') return ['V', 'A', 'D', 'P'];
  const qType = String(qObj.type || 'M').toUpperCase();
  if (qType === 'G') return ['G'];
  if (qType === 'P' || qType === 'T') return [];
  const qCible = Number(qObj.cible || 0);
  let includePForGendered = false;
  if (qCible === 1 || qCible === 2) {
    const prof = profileOverride || (typeof getActiveProfile === 'function' ? getActiveProfile() : null);
    const orientRaw = (prof?.orientation_sexuelle || document.getElementById('ckpSelectOrientation')?.value || '').trim().toLowerCase();
    const profSexe = Number(prof?.sexe ?? 0);
    if (orientRaw.startsWith('bi')) {
      includePForGendered = true;
    } else if (orientRaw.startsWith('homo')) {
      includePForGendered = (profSexe === 0 || profSexe === qCible);
    }
  }
  const cfg = parseQuestionConfig(qObj.config_reponses);
  const scaleProf = (typeof resolveQuestionScaleProfile === 'function')
    ? resolveQuestionScaleProfile(qObj)
    : ((cfg && cfg.scale_profile) ? cfg.scale_profile : '');
  // Sur les questions "Attirance / Critères partenaire", l'axe (P) est redondant avec (D)
  const isPartnerCriteria = (scaleProf === 'partenaire');
  const rawAllowedOrder = (qCible === 1 || qCible === 2)
    ? (includePForGendered ? ['V', 'A', 'D', 'P'] : ['V', 'A', 'D'])
    : ['V', 'A', 'D', 'P'];
  const allowedOrder = isPartnerCriteria ? rawAllowedOrder.filter(ax => ax !== 'P') : rawAllowedOrder;
  const raw = Array.isArray(cfg.enabled_axes) && cfg.enabled_axes.length > 0
    ? cfg.enabled_axes
    : null;
  if (raw) {
    const wanted = new Set(raw.map(x => String(x).toUpperCase()));
    if (includePForGendered && !isPartnerCriteria) wanted.add('P');
    const valid = allowedOrder.filter(ax => wanted.has(ax));
    if (valid.length > 0) return valid;
  }
  return allowedOrder;
}

function getQuestionAxisScales(qOrProfile, axis) {
  const ax = String(axis || '').toUpperCase();
  if (ax === 'G') {
    return [
      { val: 1, label: 'J’aime' },
      { val: 2, label: 'Je n’aime pas' },
      { val: 3, label: 'Sans plus' },
      { val: 4, label: 'J’adore' },
      { val: 5, label: 'Je déteste' },
      { val: 6, label: 'Allergique' },
      { val: 7, label: 'Inconnu' }
    ];
  }
  const profKey = resolveQuestionScaleProfile(qOrProfile);
  const prof = window.AFFINITY_MULTI_SCALE_PROFILES[profKey] || window.AFFINITY_MULTI_SCALE_PROFILES.pratique;
  return prof[ax] || window.AFFINITY_MULTI_SCALE_PROFILES.pratique[ax] || [];
}

function getAffinityScaleInfo(axis, val, qOrProfile = null) {
  const v = parseInt(val, 10);
  if (isNaN(v)) return { label: String(val), code: val, isExclusion: false, meaning: '' };

  const ax = (axis || '').toUpperCase();

  // Axes Multi-Axes (V, A, D, P) avec profil contextuel
  if (ax === 'V' || ax === 'A' || ax === 'D' || ax === 'P') {
    if (v === 0) return { label: 'Non renseigné', code: 0, isExclusion: false, meaning: 'Non renseigné' };
    const scales = getQuestionAxisScales(qOrProfile, ax);
    const found = scales.find(s => s.val === v);
    if (found) {
      return { label: found.label, code: v, isExclusion: v === 9, meaning: found.meaning || '' };
    }
    if (ax === 'V' || ax === 'A') {
      if (v === 6) return { label: 'Forte intensité', code: 6, isExclusion: false, meaning: 'Pratique très soutenue' };
      if (v === 7) return { label: 'Intensif', code: 7, isExclusion: false, meaning: 'Niveau d\'intensité élevé' };
      if (v === 8) return { label: 'Quasi-permanent', code: 8, isExclusion: false, meaning: 'Au cœur du mode de vie' };
      return { label: `Niveau ${v}`, code: v, isExclusion: false, meaning: `Degré d'intensité ${v}` };
    }
    if (v === 6) return { label: 'Très souhaité', code: 6, isExclusion: false, meaning: 'Forte attente d\'épanouissement partagé' };
    if (v === 7) return { label: 'Prioritaire', code: 7, isExclusion: false, meaning: 'Critère majeur de compatibilité relationnelle' };
    if (v === 8) return { label: 'Essentiel', code: 8, isExclusion: false, meaning: 'Quasi-indispensable à la relation' };
    return { label: `Niveau ${v}`, code: v, isExclusion: false, meaning: `Degré d'orientation ${v}` };
  }

  // 3. Axe G (Goûts & Appétence) : Appréciation
  if (ax === 'G') {
    switch (v) {
      case 1: return { label: 'J’aime', code: 1, isExclusion: false, meaning: 'Appréciation positive' };
      case 2: return { label: 'Je n’aime pas', code: 2, isExclusion: false, meaning: 'Aversion modérée' };
      case 3: return { label: 'Sans plus', code: 3, isExclusion: false, meaning: 'Avis neutre ou tiède' };
      case 4: return { label: 'J’adore', code: 4, isExclusion: false, meaning: 'Forte appétence / coup de cœur' };
      case 5: return { label: 'Je déteste', code: 5, isExclusion: true, meaning: 'Forte aversion' };
      case 6: return { label: 'Allergique', code: 6, isExclusion: true, meaning: 'Contrainte allergique / exclusion' };
      case 7: return { label: 'Inconnu', code: 7, isExclusion: false, meaning: 'Élément inconnu ou jamais goûté' };
      case 0: return { label: 'Non renseigné', code: 0, isExclusion: false, meaning: 'Non renseigné' };
      default: return { label: `Choix ${v}`, code: v, isExclusion: false, meaning: `Réponse goût ${v}` };
    }
  }

  return { label: String(v), code: v, isExclusion: false, meaning: '' };
}

// ==========================================================================
// GESTION & FORMATAGE EXPLICITE DES AXES DE NOTATION DES QUIZ STANDARD
// ==========================================================================
function extractUahAxes(item) {
  let axes = null;
  let oldAxes = null;
  let changes = null;
  let nature = item.nature || (item.action_category === 'modification' ? 'Modification' : '1ère saisie');
  let sujet = '';

  if (item.details_json) {
    try {
      const parsed = typeof item.details_json === 'string' ? JSON.parse(item.details_json) : item.details_json;
      if (parsed) {
        if (parsed.nature) {
          nature = parsed.nature;
        }
        if (parsed.axes && typeof parsed.axes === 'object') {
          axes = parsed.axes;
        }
        if (parsed.old_axes && typeof parsed.old_axes === 'object') {
          oldAxes = parsed.old_axes;
        }
        if (parsed.changes && typeof parsed.changes === 'object') {
          changes = parsed.changes;
        }
        if (parsed.sujet) {
          sujet = parsed.sujet;
        }
      }
    } catch (e) {
      // Ignorer l'erreur de parse éventuelle
    }
  }

  const isModification = (nature === 'Modification' || item.action_category === 'modification');

  // Tenter l'extraction par expressions régulières si axes non trouvés dans le JSON
  if (!axes) {
    const rawStr = `${item.summary || ''} ${item.details_json || ''}`;
    const parsedAxes = {};
    
    // Format A=5, D=4, P=3, V=3, G=7 ou A: 5, D: 4
    const matches = rawStr.matchAll(/([VADPG])\s*[:=]\s*(\d+)/gi);
    for (const m of matches) {
      parsedAxes[m[1].toUpperCase()] = parseInt(m[2], 10);
    }
    
    // Format textuel explicite "Vécu = Souvent (3)" ou "Vécu : 3" ou "Vécu = Intensif (7)"
    const mVecu = rawStr.match(/v[ée]cu[^·]*?\((\d+)\)/i) || rawStr.match(/v[ée]cu[^\d(]*[=(:\s]+(\d+)/i);
    if (mVecu) parsedAxes['V'] = parseInt(mVecu[1], 10);
    
    const mActuel = rawStr.match(/actuel[^·]*?\((\d+)\)/i) || rawStr.match(/actuel[^\d(]*[=(:\s]+(\d+)/i);
    if (mActuel) parsedAxes['A'] = parseInt(mActuel[1], 10);
    
    const mDesire = rawStr.match(/d[ée]sir[ée][^·]*?\((\d+)\)/i) || rawStr.match(/d[ée]sir[ée][^\d(]*[=(:\s]+(\d+)/i);
    if (mDesire) parsedAxes['D'] = parseInt(mDesire[1], 10);
    
    const mAttendu = rawStr.match(/attendu[^·]*?\((\d+)\)/i) || rawStr.match(/attendu[^\d(]*[=(:\s]+(\d+)/i);
    if (mAttendu) parsedAxes['P'] = parseInt(mAttendu[1], 10);
    
    const mGout = rawStr.match(/go[ûu]t[^·]*?\((\d+)\)/i) || rawStr.match(/go[ûu]t[^\d(]*[=(:\s]+(\d+)/i);
    if (mGout) parsedAxes['G'] = parseInt(mGout[1], 10);

    if (Object.keys(parsedAxes).length > 0) {
      axes = parsedAxes;
    }
  }

  // Si c'est une modification et que changes n'est pas encore rempli, chercher dans le summary (ex: "Vécu : Peu (1) ➔ Souvent (3)")
  if (isModification && !changes && item.summary && item.summary.includes('➔')) {
    changes = {};
    const arrowMatches = item.summary.matchAll(/([VADPG]|v[ée]cu|actuel|d[ée]sir[ée]|attendu|go[ûu]t)[^:=(]*[:=]\s*.*?\((\d+)\)\s*➔\s*.*?\((\d+)\)/gi);
    for (const am of arrowMatches) {
      const axisName = am[1].toUpperCase();
      let key = 'V';
      if (axisName.startsWith('A') && !axisName.startsWith('ATT')) key = 'A';
      else if (axisName.startsWith('D')) key = 'D';
      else if (axisName.startsWith('P') || axisName.startsWith('ATT')) key = 'P';
      else if (axisName.startsWith('G')) key = 'G';
      const oVal = parseInt(am[2], 10);
      const nVal = parseInt(am[3], 10);
      changes[key] = { old: oVal, new: nVal };
      if (!axes) axes = {};
      axes[key] = nVal;
    }
  }

  // Extraire le sujet depuis summary s'il est au format "Question #X (Sujet) :"
  if (!sujet && item.summary) {
    const sMatch = item.summary.match(/\(([^)]+)\)\s*:/);
    if (sMatch) {
      sujet = sMatch[1];
    }
  }

  return { axes, oldAxes, changes, isModification, nature, sujet };
}

function formatUahActionSummary(item) {
  if (item.action_type === 'QUESTION_ANSWER') {
    const { axes, changes, isModification, sujet } = extractUahAxes(item);
    if (axes && Object.keys(axes).length > 0) {
      const axisConfigs = [
        { key: 'V', name: 'Vécu', pillClass: 'pill-v' },
        { key: 'A', name: 'Actuel', pillClass: 'pill-a' },
        { key: 'D', name: 'Désiré', pillClass: 'pill-d' },
        { key: 'P', name: 'Attendu autre', pillClass: 'pill-p' },
        { key: 'G', name: 'Goût', pillClass: 'pill-g' }
      ];

      let pills = [];
      const qRef = (state.questions || []).find(qq => Number(qq.id) === Number(item.target_id)) || null;
      axisConfigs.forEach(ac => {
        if (axes[ac.key] !== undefined) {
          const val = axes[ac.key];
          const info = getAffinityScaleInfo(ac.key, val, qRef);
          const pillExtraClass = info.isExclusion ? ' pill-exclusion' : '';

          // Vérifier si cet axe a été modifié
          const axisChange = (isModification && changes && changes[ac.key]) ? changes[ac.key] : null;

          if (axisChange && axisChange.old !== undefined && axisChange.old !== null && axisChange.old !== val) {
            const oldVal = axisChange.old;
            const oldInfo = getAffinityScaleInfo(ac.key, oldVal, qRef);
            const tooltip = `${ac.name} modifié : ${oldInfo.label} (${oldVal}) ➔ ${info.label} (${val}) - ${info.meaning}`;
            pills.push(`
              <span class="uah-axis-pill ${ac.pillClass} pill-modified${pillExtraClass}" title="${escapeHtml(tooltip)}">
                <span class="axis-name">${escapeHtml(ac.name)}</span>
                <span class="axis-score uah-diff-score">
                  <span class="uah-old-score" title="Ancienne valeur : ${escapeHtml(oldInfo.label)}">${escapeHtml(oldInfo.label)} (${oldVal})</span>
                  <span class="uah-arrow">➔</span>
                  <span class="uah-new-score" title="Nouvelle valeur : ${escapeHtml(info.label)}">${escapeHtml(info.label)} (${val})</span>
                </span>
              </span>
            `);
          } else {
            const tooltip = `${ac.name} : ${info.label} (${val}) - ${info.meaning}`;
            pills.push(`
              <span class="uah-axis-pill ${ac.pillClass}${pillExtraClass}" title="${escapeHtml(tooltip)}">
                <span class="axis-name">${escapeHtml(ac.name)}</span>
                <span class="axis-score">${escapeHtml(info.label)} (${val})</span>
              </span>
            `);
          }
        }
      });

      return `
        <div class="uah-axes-summary-wrap">
          ${sujet ? `<div class="uah-axes-subject-tag" title="Thématique : ${escapeHtml(sujet)}"><span>📂</span> ${escapeHtml(sujet)}</div>` : ''}
          <div class="uah-axes-pills-row">
            ${pills.join('')}
          </div>
        </div>
      `;
    }
  }

  // Formatage pour les fiches d'identité, banque de questions et modifications textuelles
  const summary = item.summary || '-';
  if (item.action_type === 'QUESTION_BANK_DELETE') {
    let restoredHtml = '';
    try {
      const det = item.details_json ? JSON.parse(item.details_json) : null;
      if (det && det.restored) {
        restoredHtml = ` <span class="uah-restored-pill" title="Restaurée par ${escapeHtml(det.restored_by || 'admin')}">✅ Restaurée</span>`;
      }
    } catch (e) {}
    return `
      <div class="uah-summary-text" title="${escapeHtml(summary)}">
        ${escapeHtml(summary)}${restoredHtml}
      </div>
    `;
  }
  if (item.action_type === 'IDENTITY_CARD_UPDATE' && summary.includes('➔')) {
    // Mise en valeur des flèches d'évolution
    const formatted = escapeHtml(summary).replace(/➔/g, '<span style="color:#fbbf24; font-weight:800; padding:0 3px;">➔</span>');
    return `
      <div class="uah-summary-text" title="${escapeHtml(summary)}">
        ${formatted}
      </div>
    `;
  }

  return `
    <div class="uah-summary-text" title="${escapeHtml(summary)}">
      ${escapeHtml(summary)}
    </div>
  `;
}

function formatUahDateTime(rawDate) {
  if (!rawDate) return '-';
  const txt = String(rawDate).trim();
  const isoCandidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(txt)
    ? txt.replace(' ', 'T') + 'Z'
    : txt;
  const d = new Date(isoCandidate);
  if (!isNaN(d.getTime())) {
    return d.toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
  return txt;
}

function renderAdminActivityHistory(items, offset) {
  const tbody = document.getElementById('adminUserActionsTableBody');
  if (!tbody) return;

  if (!items || items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:32px 16px; color:var(--text-dim);">
          <div style="font-size:24px; margin-bottom:8px;">🔍</div>
          <div>Aucune action utilisateur ne correspond aux critères de filtre sélectionnés.</div>
          <button class="btn btn-xs btn-outline" onclick="resetUahFilters()" style="margin-top:10px;">Réinitialiser les filtres</button>
        </td>
      </tr>
    `;
    updateUahPaginationBar(0, 0, 0);
    return;
  }

  tbody.innerHTML = items.map(item => {
    // Formatage de la date en heure locale précise
    const dateStr = formatUahDateTime(item.created_at);

    // Avatar et Membre
    const pseudo = item.pseudo || `Profil #${item.profile_id}`;
    const initial = (pseudo.charAt(0) || 'U').toUpperCase();
    const roleBadge = getRoleBadgesHtml(item, { compact: true });

    // Nature de l'action : Connexion, 1ère saisie ou Modification
    const isConnection = (item.action_category === 'connexion' || item.action_type === 'USER_LOGIN' || item.nature === 'Connexion');
    const isFirstEntry = !isConnection && (item.nature === '1ère saisie' || (!item.nature && item.action_category === 'reponse'));
    const natureBadge = isConnection
      ? '<span class="uah-badge connexion" title="Connexion au compte membre">🔐 Connexion</span>'
      : (isFirstEntry
          ? '<span class="uah-badge first-entry" title="Première saisie de cette réponse">✨ 1ère saisie</span>'
          : '<span class="uah-badge modification" title="Modification d\'une valeur préexistante">🔄 Modification</span>');

    // Type d'action
    let typeClass = 'uah-type-tag';
    let typeLabel = item.action_type || 'AUTRE';
    if (item.action_type === 'USER_LOGIN') {
      typeClass += ' user-login';
      typeLabel = 'Connexion';
    } else if (item.action_type === 'QUESTION_ANSWER') {
      typeClass += ' question-answer';
      typeLabel = 'Quiz standard';
    } else if (item.action_type === 'IDENTITY_SELF') {
      typeClass += ' identity-self';
      typeLabel = '+ sur vous';
    } else if (item.action_type === 'IDENTITY_PARTNER') {
      typeClass += ' identity-partner';
      typeLabel = '+ sur l\'autre';
    } else if (item.action_type === 'IDENTITY_CARD_UPDATE') {
      typeClass += ' card-update';
      typeLabel = 'Fiche Identité';
    } else if (item.action_type === 'PASSWORD_CHANGE') {
      typeClass += ' password';
      typeLabel = 'Mot de passe';
    } else if (item.action_type === 'ACCESS_REQUEST') {
      typeClass += ' question-answer';
      typeLabel = 'Demande Accès';
    } else if (item.action_type === 'MATCH_REQUEST') {
      typeClass += ' identity-partner';
      typeLabel = 'Demande Match';
    } else if (item.action_type === 'QUESTION_BANK_CREATE') {
      typeClass += ' question-bank';
      typeLabel = 'Création Q.';
    } else if (item.action_type === 'QUESTION_BANK_UPDATE') {
      typeClass += ' card-update';
      typeLabel = 'Modif. Q.';
    } else if (item.action_type === 'QUESTION_BANK_ATTACH') {
      typeClass += ' question-answer';
      typeLabel = 'Rattachement Q.';
    } else if (item.action_type === 'QUESTION_BANK_VALIDATE') {
      typeClass += ' question-bank';
      typeLabel = 'Arbitrage Q.';
    } else if (item.action_type === 'QUESTION_BANK_DELETE') {
      typeClass += ' question-delete';
      typeLabel = 'Suppr. Q.';
    } else if (item.action_type === 'QUESTION_BANK_RESTORE') {
      typeClass += ' question-restore';
      typeLabel = 'Restauration Q.';
    }

    let undoBtnHtml = '';
    if (item.action_type === 'QUESTION_BANK_DELETE') {
      try {
        const det = item.details_json ? JSON.parse(item.details_json) : null;
        const canUndo = det && !det.restored && Array.isArray(det.deleted_questions) && det.deleted_questions.length > 0;
        if (canUndo) {
          undoBtnHtml = `
            <button class="btn btn-xs btn-undo-uah" onclick="undoQuestionDeleteFromHistory(${item.id})" title="Annuler cette suppression et restaurer les questions/réponses">
              <span>↩️</span> Annuler
            </button>
          `;
        }
      } catch (e) {}
    }

    const targetLabel = item.target_label || (item.target_id ? `Question #${item.target_id}` : '-');

    return `
      <tr>
        <td>
          <span class="uah-date-text">${escapeHtml(dateStr)}</span>
        </td>
        <td>
          <div class="uah-user-cell">
            <div class="uah-user-avatar">${escapeHtml(initial)}</div>
            <div class="uah-user-info">
              <div class="uah-user-pseudo">
                <span>${escapeHtml(pseudo)}</span>
                ${roleBadge}
              </div>
              <div class="uah-user-code">${escapeHtml(item.code_profil || `ID #${item.profile_id}`)}</div>
            </div>
          </div>
        </td>
        <td>${natureBadge}</td>
        <td><span class="${typeClass}">${escapeHtml(typeLabel)}</span></td>
        <td>
          <div style="font-size:12.5px; color:var(--text-bright); max-width:220px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(targetLabel)}">
            ${escapeHtml(targetLabel)}
          </div>
        </td>
        <td>
          ${formatUahActionSummary(item)}
        </td>
        <td style="text-align:right;">
          <div style="display:flex; align-items:center; justify-content:flex-end; gap:5px;">
            ${undoBtnHtml}
            <button class="btn btn-xs btn-outline" onclick="openUahDetailsModal(${item.id})" title="Voir les détails complets">
              <span>👁️</span>
            </button>
            <button class="btn btn-xs btn-danger-outline" onclick="deleteSingleUahAction(${item.id})" title="Supprimer cette action du journal d'audit">
              <span>🗑️</span>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  const startIdx = offset + 1;
  const endIdx = Math.min(offset + items.length, uahState.totalFiltered);
  updateUahPaginationBar(startIdx, endIdx, uahState.totalFiltered);
}

function updateUahPaginationBar(startIdx, endIdx, total) {
  const infoEl = document.getElementById('uahPaginationInfo');
  const prevBtn = document.getElementById('btnUahPrevPage');
  const nextBtn = document.getElementById('btnUahNextPage');
  const indicator = document.getElementById('uahPageIndicator');

  if (infoEl) {
    if (total === 0) {
      infoEl.textContent = "Aucune action trouvée";
    } else {
      infoEl.textContent = `Affichage de ${startIdx} à ${endIdx} sur ${total} action(s) filtrée(s)`;
    }
  }

  if (indicator) {
    indicator.textContent = `Page ${uahState.page} / ${uahState.totalPages}`;
  }

  if (prevBtn) {
    prevBtn.disabled = (uahState.page <= 1);
  }
  if (nextBtn) {
    nextBtn.disabled = (uahState.page >= uahState.totalPages);
  }
}

function changeUahPage(delta) {
  const newPage = uahState.page + delta;
  if (newPage >= 1 && newPage <= uahState.totalPages) {
    uahState.page = newPage;
    loadAdminActivityHistory();
  }
}

function updateUahResponsesQuickBtn() {
  const btn = document.getElementById('btnUahResponsesOnly');
  if (btn) {
    btn.classList.toggle('active', uahState.actionType === 'ALL_ANSWERS');
  }
  const btnConn = document.getElementById('btnUahConnectionsOnly');
  if (btnConn) {
    btnConn.classList.toggle('active', uahState.actionType === 'USER_LOGIN');
  }
}

function filterUahResponsesOnly() {
  const typeSelect = document.getElementById('uahFilterActionType');
  const nextVal = uahState.actionType === 'ALL_ANSWERS' ? 'all' : 'ALL_ANSWERS';
  uahState.actionType = nextVal;
  if (typeSelect) typeSelect.value = nextVal;
  updateUahResponsesQuickBtn();
  uahState.page = 1;
  loadAdminActivityHistory();
}

function filterUahConnectionsOnly() {
  const typeSelect = document.getElementById('uahFilterActionType');
  const catSelect = document.getElementById('uahFilterCategory');
  const nextVal = uahState.actionType === 'USER_LOGIN' ? 'all' : 'USER_LOGIN';
  uahState.actionType = nextVal;
  if (nextVal === 'USER_LOGIN') {
    uahState.category = 'all';
    if (catSelect) catSelect.value = 'all';
  }
  if (typeSelect) typeSelect.value = nextVal;
  updateUahResponsesQuickBtn();
  uahState.page = 1;
  loadAdminActivityHistory();
}
window.filterUahConnectionsOnly = filterUahConnectionsOnly;

function openMemberAnswersHistory(pseudo) {
  if (!pseudo) return;
  switchTab('admin');
  if (typeof switchAdminSubTab === 'function') {
    switchAdminSubTab('history');
  }
  uahState.pseudo = pseudo;
  uahState.actionType = 'ALL_ANSWERS';
  uahState.page = 1;
  const pseudoSelect = document.getElementById('uahFilterPseudo');
  const typeSelect = document.getElementById('uahFilterActionType');
  if (pseudoSelect) pseudoSelect.value = pseudo;
  if (typeSelect) typeSelect.value = 'ALL_ANSWERS';
  updateUahResponsesQuickBtn();
  loadAdminActivityHistory();
}

function applyHistoryFilters() {
  const pseudoSelect = document.getElementById('uahFilterPseudo');
  const catSelect = document.getElementById('uahFilterCategory');
  const typeSelect = document.getElementById('uahFilterActionType');
  const searchInput = document.getElementById('uahFilterSearch');
  const dateFromInput = document.getElementById('uahFilterDateFrom');
  const dateToInput = document.getElementById('uahFilterDateTo');

  if (pseudoSelect) uahState.pseudo = pseudoSelect.value;
  if (catSelect) uahState.category = catSelect.value;
  if (typeSelect) uahState.actionType = typeSelect.value;
  if (searchInput) uahState.search = searchInput.value;
  if (dateFromInput) uahState.dateFrom = dateFromInput.value;
  if (dateToInput) uahState.dateTo = dateToInput.value;

  updateUahResponsesQuickBtn();
  uahState.page = 1;
  loadAdminActivityHistory();
}

function onUahDateInputChanged() {
  // Désactiver les boutons de raccourcis si l'utilisateur entre une date manuelle
  setActiveUahPeriodButton(null);
  applyHistoryFilters();
}

function setUahPeriodShortcut(shortcut) {
  uahState.periodShortcut = shortcut;
  setActiveUahPeriodButton(shortcut);

  const now = new Date();
  const dateToEl = document.getElementById('uahFilterDateTo');
  const dateFromEl = document.getElementById('uahFilterDateFrom');

  const formatYmd = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  if (shortcut === 'today') {
    const todayStr = formatYmd(now);
    uahState.dateFrom = todayStr;
    uahState.dateTo = todayStr;
  } else if (shortcut === '7d') {
    const past = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    uahState.dateFrom = formatYmd(past);
    uahState.dateTo = formatYmd(now);
  } else if (shortcut === '30d') {
    const past = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
    uahState.dateFrom = formatYmd(past);
    uahState.dateTo = formatYmd(now);
  } else {
    // all
    uahState.dateFrom = '';
    uahState.dateTo = '';
  }

  if (dateFromEl) dateFromEl.value = uahState.dateFrom;
  if (dateToEl) dateToEl.value = uahState.dateTo;

  applyHistoryFilters();
}

function setActiveUahPeriodButton(shortcut) {
  ['btnUahToday', 'btnUah7d', 'btnUah30d', 'btnUahAll'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.classList.remove('active');
  });
  if (shortcut === 'today') document.getElementById('btnUahToday')?.classList.add('active');
  else if (shortcut === '7d') document.getElementById('btnUah7d')?.classList.add('active');
  else if (shortcut === '30d') document.getElementById('btnUah30d')?.classList.add('active');
  else if (shortcut === 'all') document.getElementById('btnUahAll')?.classList.add('active');
}

function debounceUahSearch() {
  clearTimeout(uahSearchDebounceTimer);
  uahSearchDebounceTimer = setTimeout(() => {
    applyHistoryFilters();
  }, 350);
}

function resetUahFilters() {
  uahState.pseudo = 'all';
  uahState.category = 'all';
  uahState.actionType = 'all';
  uahState.dateFrom = '';
  uahState.dateTo = '';
  uahState.periodShortcut = 'all';
  uahState.search = '';
  uahState.page = 1;

  const pseudoSelect = document.getElementById('uahFilterPseudo');
  const catSelect = document.getElementById('uahFilterCategory');
  const typeSelect = document.getElementById('uahFilterActionType');
  const searchInput = document.getElementById('uahFilterSearch');
  const dateFromInput = document.getElementById('uahFilterDateFrom');
  const dateToInput = document.getElementById('uahFilterDateTo');

  if (pseudoSelect) pseudoSelect.value = 'all';
  if (catSelect) catSelect.value = 'all';
  if (typeSelect) typeSelect.value = 'all';
  if (searchInput) searchInput.value = '';
  if (dateFromInput) dateFromInput.value = '';
  if (dateToInput) dateToInput.value = '';

  updateUahResponsesQuickBtn();
  setActiveUahPeriodButton('all');
  loadAdminActivityHistory();
}

function openUahDetailsModal(itemId) {
  const item = currentUahItems.find(it => it.id === itemId);
  if (!item) return;

  uahState.selectedActionId = itemId;
  const modal = document.getElementById('modalUahDetails');
  if (!modal) return;

  const formattedDate = formatUahDateTime(item.created_at);
  document.getElementById('uahModalTitle').textContent = `Détail de l'Action #${item.id}`;
  document.getElementById('uahModalSubtitle').textContent = `Type : ${item.action_type || 'Général'} • Enregistré le ${formattedDate}`;

  document.getElementById('uahModalDate').textContent = formattedDate;
  document.getElementById('uahModalUser').textContent = `${item.pseudo || 'Inconnu'} (${item.code_profil || `ID ${item.profile_id}`})`;
  
  // Nature de l'action
  const isFirst = (item.nature === '1ère saisie' || (!item.nature && item.action_category === 'reponse'));
  document.getElementById('uahModalCategory').innerHTML = isFirst
    ? '<span class="uah-badge first-entry">✨ 1ère saisie</span>'
    : '<span class="uah-badge modification">🔄 Modification</span>';

  document.getElementById('uahModalType').textContent = item.action_type || '-';

  document.getElementById('uahModalTargetLabel').textContent = item.target_label || (item.target_id ? `Question #${item.target_id}` : '-');
  document.getElementById('uahModalSummary').textContent = item.summary || '-';

  // Section de notation visuelle des axes (Quiz standard)
  const axesBox = document.getElementById('uahModalAxesContainer');
  const axesGrid = document.getElementById('uahModalAxesGrid');
  if (axesBox && axesGrid) {
    const { axes, changes, isModification } = extractUahAxes(item);
    if (axes && Object.keys(axes).length > 0) {
      const order = [
        { key: 'V', name: 'Vécu (Passé)', class: 'card-v', fill: 'fill-v', desc: 'Situation passée et expérience accumulée' },
        { key: 'A', name: 'Actuel (Présent)', class: 'card-a', fill: 'fill-a', desc: 'Situation actuelle vécue au quotidien' },
        { key: 'D', name: 'Désiré (Souhait)', class: 'card-d', fill: 'fill-d', desc: 'Aspiration, envie de changement et d\'évolution future' },
        { key: 'P', name: 'Attendu chez l\'autre', class: 'card-p', fill: 'fill-p', desc: 'Attente et critère recherché chez le partenaire' },
        { key: 'G', name: 'Goût / Intérêt', class: 'card-g', fill: 'fill-g', desc: 'Appétence, affinité et intérêt personnel' }
      ];

      let cardsHtml = '';
      const qRefModal = (state.questions || []).find(qq => Number(qq.id) === Number(item.target_id)) || null;
      order.forEach(cfg => {
        if (axes[cfg.key] !== undefined) {
          const val = axes[cfg.key];
          const info = getAffinityScaleInfo(cfg.key, val, qRefModal);

          let pct = 0;
          let barFill = cfg.fill;
          if (info.isExclusion) {
            pct = 100;
            barFill = 'fill-exclusion';
          } else if (val <= 5) {
            pct = Math.max(15, Math.round((val / 5) * 100));
          } else {
            pct = Math.max(15, Math.round((val / 9) * 100));
          }

          const badgeCardClass = info.isExclusion ? 'badge-exclusion' : '';
          const scoreBadge = info.isExclusion
            ? `<span class="axis-code-pill exclusion">🚫 ${escapeHtml(info.label)} <small>(Code 9)</small></span>`
            : `<span class="axis-code-pill">${escapeHtml(info.label)} <small>(Code ${val})</small></span>`;

          // Détecter si cet axe a subi une modification
          const axisChange = (isModification && changes && changes[cfg.key] && changes[cfg.key].old !== undefined && changes[cfg.key].old !== null && changes[cfg.key].old !== val)
            ? changes[cfg.key]
            : null;

          if (axisChange) {
            const oldVal = axisChange.old;
            const oldInfo = getAffinityScaleInfo(cfg.key, oldVal, qRefModal);
            cardsHtml += `
              <div class="uah-axis-modal-card ${cfg.class} ${badgeCardClass}">
                <div class="uah-axis-card-top">
                  <span class="uah-axis-card-label">
                    ${escapeHtml(cfg.name)}
                    <span class="axis-mod-tag">MODIFIÉ</span>
                  </span>
                  <span class="uah-axis-card-score">${scoreBadge}</span>
                </div>
                <div class="uah-modal-diff-compare">
                  <div class="diff-step old">
                    <span class="diff-step-title">Ancienne valeur :</span>
                    <span class="diff-step-score">${escapeHtml(oldInfo.label)} (Code ${oldVal})</span>
                    <span class="diff-step-desc">${escapeHtml(oldInfo.meaning)}</span>
                  </div>
                  <div class="diff-step-arrow">➔</div>
                  <div class="diff-step new">
                    <span class="diff-step-title">Nouvelle valeur :</span>
                    <span class="diff-step-score">${escapeHtml(info.label)} (Code ${val})</span>
                    <span class="diff-step-desc">${escapeHtml(info.meaning)}</span>
                  </div>
                </div>
                <div class="uah-axis-bar-track">
                  <div class="uah-axis-bar-fill ${barFill}" style="width: ${pct}%;"></div>
                </div>
              </div>
            `;
          } else {
            const unchangedNotice = (isModification) ? '<small style="color:var(--text-dim); margin-left:5px; font-weight:normal;">(inchangé)</small>' : '';
            cardsHtml += `
              <div class="uah-axis-modal-card ${cfg.class} ${badgeCardClass}">
                <div class="uah-axis-card-top">
                  <span class="uah-axis-card-label">${escapeHtml(cfg.name)}${unchangedNotice}</span>
                  <span class="uah-axis-card-score">${scoreBadge}</span>
                </div>
                <div class="uah-axis-bar-track">
                  <div class="uah-axis-bar-fill ${barFill}" style="width: ${pct}%;"></div>
                </div>
                <div class="uah-axis-card-desc">
                  <strong style="color:var(--text-bright);">${escapeHtml(info.label)} (Code ${val}) :</strong> ${escapeHtml(info.meaning)}
                </div>
              </div>
            `;
          }
        }
      });

      axesGrid.innerHTML = cardsHtml;
      axesBox.style.display = 'block';
    } else {
      axesBox.style.display = 'none';
      axesGrid.innerHTML = '';
    }
  }

  // Formatage du JSON et bouton Annuler suppression si applicable
  const undoModalBtn = document.getElementById('btnUahUndoDeleteInModal');
  if (undoModalBtn) {
    let showUndo = false;
    if (item.action_type === 'QUESTION_BANK_DELETE' && item.details_json) {
      try {
        const det = JSON.parse(item.details_json);
        showUndo = Boolean(det && !det.restored && Array.isArray(det.deleted_questions) && det.deleted_questions.length > 0);
      } catch (e) {}
    }
    undoModalBtn.style.display = showUndo ? 'inline-flex' : 'none';
  }

  const jsonEl = document.getElementById('uahModalJson');
  if (jsonEl) {
    if (item.details_json) {
      try {
        const parsed = JSON.parse(item.details_json);
        jsonEl.textContent = JSON.stringify(parsed, null, 2);
      } catch (e) {
        jsonEl.textContent = item.details_json;
      }
    } else {
      jsonEl.textContent = "(Aucun détail technique supplémentaire)";
    }
  }

  modal.style.display = 'flex';
}

function closeUahDetailsModal() {
  const modal = document.getElementById('modalUahDetails');
  if (modal) modal.style.display = 'none';
}

function exportAdminHistoryCsv() {
  const params = new URLSearchParams();
  if (uahState.pseudo && uahState.pseudo !== 'all') {
    params.append('pseudo', uahState.pseudo);
  }
  if (uahState.category && uahState.category !== 'all') {
    params.append('category', uahState.category);
  }
  if (uahState.actionType && uahState.actionType !== 'all') {
    params.append('action_type', uahState.actionType);
  }
  if (uahState.dateFrom) {
    params.append('date_from', uahState.dateFrom);
  }
  if (uahState.dateTo) {
    params.append('date_to', uahState.dateTo);
  }
  if (uahState.search && uahState.search.trim()) {
    params.append('search', uahState.search.trim());
  }

  const exportUrl = `${API_BASE}/api/admin/user-actions-history/export?${params.toString()}`;
  window.open(exportUrl, '_blank');
}

// ==========================================================================
// SUPPRESSION & PURGE DU JOURNAL D'AUDIT / HISTORIQUE UTILISATEURS
// ==========================================================================
let uahPurgeState = {
  mode: 'older_than_days',
  matchingCount: 0,
  isExecuting: false
};

function deleteCurrentUahActionFromModal() {
  if (!uahState.selectedActionId) return;
  const idToDelete = uahState.selectedActionId;
  closeUahDetailsModal();
  deleteSingleUahAction(idToDelete);
}

async function undoQuestionDeleteFromHistory(actionId) {
  if (!actionId) return;
  const item = (currentUahItems || []).find(it => it.id === actionId);
  const label = item ? (item.target_label || item.summary || `#${actionId}`) : `#${actionId}`;
  let qCount = 1;
  try {
    const det = item && item.details_json ? JSON.parse(item.details_json) : null;
    if (det && Array.isArray(det.deleted_questions) && det.deleted_questions.length > 0) {
      qCount = det.deleted_questions.length;
    }
  } catch (e) {}

  const confirmed = await showAffinityConfirm(
    `Annuler cette suppression et restaurer ${qCount} question(s) dans la banque de questions ?\n\n« ${label} »\n\nLes éventuelles réponses sauvegardées et liens de rattachement seront également rétablis.`
  );
  if (!confirmed) return;

  try {
    const res = await authFetch(`${API_BASE}/api/admin/user-actions-history/${actionId}/undo-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`↩️ ${data.message || 'Suppression annulée avec succès.'}`);
      await loadAdminActivityHistory();
      if (typeof loadQuestions === 'function') {
        try { await loadQuestions(); } catch (e) {}
      }
    } else {
      alert(`Impossible d'annuler la suppression : ${data.error || 'Erreur inconnue'}`);
    }
  } catch (err) {
    console.error('Erreur annulation suppression question :', err);
    alert(`Erreur réseau lors de l'annulation : ${err.message}`);
  }
}

function undoCurrentUahDeleteFromModal() {
  if (!uahState.selectedActionId) return;
  const idToRestore = uahState.selectedActionId;
  closeUahDetailsModal();
  undoQuestionDeleteFromHistory(idToRestore);
}

async function deleteSingleUahAction(actionId) {
  if (!actionId) return;
  const item = (currentUahItems || []).find(it => it.id === actionId);
  const label = item ? (item.summary || item.target_label || `#${actionId}`) : `#${actionId}`;

  const confirmed = await showAffinityConfirm(`Supprimer définitivement cette entrée du journal d'audit ?\n\n« ${label} »`);
  if (!confirmed) return;

  try {
    const res = await authFetch(`${API_BASE}/api/admin/user-actions-history/${actionId}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast("🗑️ Entrée supprimée de l'historique.");
      loadAdminActivityHistory();
    } else {
      alert(`Erreur lors de la suppression : ${data.error || 'Échec de la requête'}`);
    }
  } catch (err) {
    console.error("Erreur suppression entrée audit :", err);
    alert(`Erreur réseau lors de la suppression : ${err.message}`);
  }
}

function openUahPurgeModal() {
  const modal = document.getElementById('modalPurgeUah');
  if (!modal) {
    console.error("Modal #modalPurgeUah introuvable dans le DOM.");
    return;
  }

  // 1. Afficher immédiatement la boîte de dialogue
  modal.style.display = 'flex';

  try {
    // 2. Peupler le sélecteur d'utilisateurs dans la modale de purge à partir du menu principal
    const userSelect = document.getElementById('uahPurgeUserSelect');
    const mainFilterSelect = document.getElementById('uahFilterPseudo');
    if (userSelect && mainFilterSelect) {
      userSelect.innerHTML = mainFilterSelect.innerHTML;
      if (userSelect.options.length > 0 && userSelect.options[0].value === 'all') {
        userSelect.options[0].textContent = "-- Choisissez un membre --";
      }
      // Sélectionner le membre actif si déjà filtré
      if (window.uahState && uahState.pseudo && uahState.pseudo !== 'all') {
        userSelect.value = uahState.pseudo;
      }
    }

    // 3. Initialiser la date par défaut pour date_before (il y a 30 jours)
    const dateBeforeInput = document.getElementById('uahPurgeDateBeforeInput');
    if (dateBeforeInput && !dateBeforeInput.value) {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      dateBeforeInput.value = d.toISOString().split('T')[0];
    }

    // 4. Réinitialiser la confirmation explicite
    const confirmInput = document.getElementById('inputUahPurgeConfirm');
    if (confirmInput) confirmInput.value = '';

    // 5. Sélectionner le mode initial et calculer l'estimation
    selectUahPurgeMode((window.uahPurgeState && uahPurgeState.mode) || 'older_than_days');
  } catch (err) {
    console.error("Erreur lors de l'initialisation de la modale de purge :", err);
  }
}

function closeUahPurgeModal() {
  const modal = document.getElementById('modalPurgeUah');
  if (modal) modal.style.display = 'none';
}

function selectUahPurgeMode(mode) {
  uahPurgeState.mode = mode;

  const cards = [
    { mode: 'older_than_days', cardId: 'optCardOlderThan', extraId: 'extraOlderThan' },
    { mode: 'date_before', cardId: 'optCardDateBefore', extraId: 'extraDateBefore' },
    { mode: 'filtered', cardId: 'optCardFiltered', extraId: null },
    { mode: 'pseudo', cardId: 'optCardUser', extraId: 'extraUser' },
    { mode: 'all', cardId: 'optCardAll', extraId: null }
  ];

  cards.forEach(c => {
    const cardEl = document.getElementById(c.cardId);
    if (cardEl) {
      if (c.mode === mode) {
        cardEl.classList.add('active');
        const radio = cardEl.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      } else {
        cardEl.classList.remove('active');
      }
    }
    if (c.extraId) {
      const extraEl = document.getElementById(c.extraId);
      if (extraEl) {
        extraEl.style.display = (c.mode === mode) ? 'flex' : 'none';
      }
    }
  });

  // Description spécifique pour le mode filtré
  const filteredDesc = document.getElementById('uahPurgeFilteredDesc');
  if (filteredDesc) {
    const filtersActive = [];
    if (uahState.pseudo && uahState.pseudo !== 'all') filtersActive.push(`Membre: ${uahState.pseudo}`);
    if (uahState.category && uahState.category !== 'all') filtersActive.push(`Nature: ${uahState.category}`);
    if (uahState.dateFrom) filtersActive.push(`Du: ${uahState.dateFrom}`);
    if (uahState.dateTo) filtersActive.push(`Au: ${uahState.dateTo}`);
    if (uahState.search) filtersActive.push(`Recherche: "${uahState.search}"`);

    if (filtersActive.length > 0) {
      filteredDesc.innerHTML = `Supprime les entrées correspondant aux filtres actifs : <strong>${escapeHtml(filtersActive.join(' | '))}</strong>.`;
    } else {
      filteredDesc.textContent = "Aucun filtre actif : ce mode ciblera l'ensemble de l'historique.";
    }
  }

  updateUahPurgeEstimate();
}

function getUahPurgePayload(dryRun = false) {
  const mode = uahPurgeState.mode || 'older_than_days';
  const chkBackup = document.getElementById('chkUahPurgeBackup');
  const createBackup = chkBackup ? chkBackup.checked : true;

  const payload = {
    mode: mode,
    dry_run: dryRun,
    create_backup: createBackup
  };

  if (mode === 'older_than_days') {
    const select = document.getElementById('uahPurgeDaysSelect');
    payload.days = select ? parseInt(select.value, 10) : 30;
  } else if (mode === 'date_before') {
    const input = document.getElementById('uahPurgeDateBeforeInput');
    payload.date_before = input ? input.value : '';
  } else if (mode === 'pseudo') {
    const select = document.getElementById('uahPurgeUserSelect');
    payload.pseudo = select ? select.value : '';
  } else if (mode === 'filtered') {
    if (uahState.pseudo && uahState.pseudo !== 'all') payload.pseudo = uahState.pseudo;
    if (uahState.category && uahState.category !== 'all') payload.category = uahState.category;
    if (uahState.dateFrom) payload.date_from = uahState.dateFrom;
    if (uahState.dateTo) payload.date_to = uahState.dateTo;
    if (uahState.search) payload.search = uahState.search;
  }

  return payload;
}

async function updateUahPurgeEstimate() {
  const countEl = document.getElementById('uahPurgeEstimateCount');
  const detailsEl = document.getElementById('uahPurgeEstimateDetails');
  const confirmBox = document.getElementById('uahPurgeConfirmField');
  const execBtn = document.getElementById('btnConfirmExecutePurge');

  if (countEl) countEl.textContent = 'Calcul en cours...';

  try {
    const payload = getUahPurgePayload(true); // dry_run: true
    const res = await authFetch(`${API_BASE}/api/admin/user-actions-history/purge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      if (countEl) countEl.textContent = 'Erreur d\'estimation';
      return;
    }

    const data = await res.json();
    uahPurgeState.matchingCount = data.matching_count ?? 0;

    if (countEl) {
      countEl.textContent = `${uahPurgeState.matchingCount} enregistrement(s)`;
    }

    if (detailsEl) {
      if (uahPurgeState.matchingCount === 0) {
        detailsEl.textContent = "Aucune entrée ne correspond à ce critère de purge.";
      } else {
        detailsEl.textContent = `${uahPurgeState.matchingCount} action(s) d'audit seront définitivement supprimée(s).`;
      }
    }

    // Sécurité : saisie obligatoire de 'PURGER' pour suppression totale ou volume >= 100
    const requiresExplicitText = (uahPurgeState.mode === 'all' || uahPurgeState.matchingCount >= 100);
    if (confirmBox) {
      confirmBox.style.display = requiresExplicitText ? 'block' : 'none';
    }

    checkUahPurgeConfirmInput();

  } catch (err) {
    console.error("Erreur estimation purge :", err);
    if (countEl) countEl.textContent = 'Indisponible';
  }
}

function checkUahPurgeConfirmInput() {
  const confirmBox = document.getElementById('uahPurgeConfirmField');
  const confirmInput = document.getElementById('inputUahPurgeConfirm');
  const execBtn = document.getElementById('btnConfirmExecutePurge');
  if (!execBtn) return;

  const requiresExplicitText = (confirmBox && confirmBox.style.display !== 'none');
  const count = uahPurgeState.matchingCount ?? 0;

  if (count === 0) {
    execBtn.disabled = true;
    execBtn.style.opacity = '0.5';
    execBtn.style.cursor = 'not-allowed';
    return;
  }

  if (requiresExplicitText) {
    const val = (confirmInput ? confirmInput.value : '').trim().toUpperCase();
    if (val === 'PURGER') {
      execBtn.disabled = false;
      execBtn.style.opacity = '1';
      execBtn.style.cursor = 'pointer';
    } else {
      execBtn.disabled = true;
      execBtn.style.opacity = '0.5';
      execBtn.style.cursor = 'not-allowed';
    }
  } else {
    execBtn.disabled = false;
    execBtn.style.opacity = '1';
    execBtn.style.cursor = 'pointer';
  }
}

async function confirmExecuteUahPurge() {
  if (uahPurgeState.isExecuting) return;
  const count = uahPurgeState.matchingCount ?? 0;
  if (count === 0) {
    alert("Aucun enregistrement ne correspond aux critères sélectionnés.");
    return;
  }

  const confirmBox = document.getElementById('uahPurgeConfirmField');
  const confirmInput = document.getElementById('inputUahPurgeConfirm');
  const requiresExplicitText = (confirmBox && confirmBox.style.display !== 'none');

  if (requiresExplicitText) {
    const val = (confirmInput ? confirmInput.value : '').trim().toUpperCase();
    if (val !== 'PURGER') {
      alert("Veuillez saisir le mot « PURGER » pour déverrouiller la confirmation.");
      if (confirmInput) confirmInput.focus();
      return;
    }
  }

  const confirmed = await showAffinityConfirm(`⚠️ ATTENTION : Vous allez définitivement supprimer ${count} enregistrement(s) du journal d'audit.\n\nConfirmez-vous cette purge ?`);
  if (!confirmed) return;

  const execBtn = document.getElementById('btnConfirmExecutePurge');
  const originalBtnHtml = execBtn ? execBtn.innerHTML : '';
  if (execBtn) {
    execBtn.disabled = true;
    execBtn.innerHTML = '<span>⏳</span> Purge en cours...';
  }
  uahPurgeState.isExecuting = true;

  try {
    const payload = getUahPurgePayload(false); // dry_run: false
    const res = await authFetch(`${API_BASE}/api/admin/user-actions-history/purge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (res.ok && data.success) {
      closeUahPurgeModal();
      let msg = `🗑️ Purge réussie : ${data.deleted_count} entrée(s) supprimée(s).`;
      if (data.backup_file) {
        msg += ` (Sauvegarde créée : ${data.backup_file})`;
      }
      showToast(msg);
      loadAdminActivityHistory();
    } else {
      alert(`Erreur lors de la purge : ${data.error || 'Échec de l\'opération'}`);
    }
  } catch (err) {
    console.error("Erreur exécution purge :", err);
    alert(`Erreur réseau lors de la purge : ${err.message}`);
  } finally {
    uahPurgeState.isExecuting = false;
    if (execBtn) {
      execBtn.disabled = false;
      execBtn.innerHTML = originalBtnHtml;
    }
  }
}

// Exportation des fonctions globales
window.loadAdminActivityHistory = loadAdminActivityHistory;
window.applyHistoryFilters = applyHistoryFilters;
window.onUahDateInputChanged = onUahDateInputChanged;
window.setUahPeriodShortcut = setUahPeriodShortcut;
window.debounceUahSearch = debounceUahSearch;
window.resetUahFilters = resetUahFilters;
window.changeUahPage = changeUahPage;
window.openUahDetailsModal = openUahDetailsModal;
window.closeUahDetailsModal = closeUahDetailsModal;
window.exportAdminHistoryCsv = exportAdminHistoryCsv;
window.deleteSingleUahAction = deleteSingleUahAction;
window.deleteCurrentUahActionFromModal = deleteCurrentUahActionFromModal;
window.undoQuestionDeleteFromHistory = undoQuestionDeleteFromHistory;
window.undoCurrentUahDeleteFromModal = undoCurrentUahDeleteFromModal;
window.openUahPurgeModal = openUahPurgeModal;
window.closeUahPurgeModal = closeUahPurgeModal;
window.selectUahPurgeMode = selectUahPurgeMode;
window.updateUahPurgeEstimate = updateUahPurgeEstimate;
window.checkUahPurgeConfirmInput = checkUahPurgeConfirmInput;
window.confirmExecuteUahPurge = confirmExecuteUahPurge;

// ==========================================================================
// PERSONNAGE VIRTUEL FÉMININ : AVATAR "CLIO" (QUESTIONNAIRE & VOIX)
// ==========================================================================

const CLIO_SCALES_G = [
  { val: 1, label: 'J’aime' },
  { val: 2, label: 'Je n’aime pas' },
  { val: 3, label: 'Sans plus' },
  { val: 4, label: 'J’adore' },
  { val: 5, label: 'Je déteste' },
  { val: 6, label: 'Allergique' },
  { val: 7, label: 'Inconnu' }
];

const CLIO_SCALES_VA = [
  { val: 1, label: 'Peu' },
  { val: 2, label: 'Régulièrement' },
  { val: 3, label: 'Souvent' },
  { val: 4, label: 'Très souvent' },
  { val: 5, label: 'Accro' },
  { val: 9, label: 'Jamais' }
];

const CLIO_SCALES_DP = [
  { val: 1, label: 'Me gêne' },
  { val: 2, label: 'Faire plaisir' },
  { val: 3, label: 'Ne gêne pas' },
  { val: 4, label: "J'en ai envie" },
  { val: 5, label: 'Obligatoire' },
  { val: 9, label: 'Impossible' }
];

const CLIO_AXIS_DESCRIPTIONS = {
  G: { tag: 'G • Goûts', prompt: 'Quel est votre degré de goût ou d’affinité sur ce sujet ?' },
  V: { tag: 'V • Vécu (Passé)', prompt: 'Quel a été votre vécu passé sur ce point ?' },
  A: { tag: 'A • Actuel (Présent)', prompt: 'Actuellement, à quelle fréquence cela fait-il partie de votre vie ?' },
  D: { tag: 'D • Découverte / Futur', prompt: 'Souhaitez-vous découvrir ou poursuivre cela à l’avenir ?' },
  P: { tag: 'P • Partage (L’autre)', prompt: 'Quelle importance accordez-vous à le partager avec l’autre ?' }
};

const clioState = {
  enabled: false,
  voiceEnabled: true,
  autoNext: false, // Par défaut : Clio dit si c'est OK et demande avant de passer à la question suivante
  unansweredOnly: true,
  autoListen: true,
  preferredVoiceURI: '',
  isOpen: false,
  minimized: false,
  expanded: false,
  awaitingNextConfirmation: false,
  mode: 'questionnaire', // 'questionnaire' | 'identity-self' | 'identity-partner'
  steps: [],
  currentIndex: 0,
  answeredInSession: 0,
  isListening: false,
  recognition: null,
  autoAdvanceTimer: null,
  speakFallbackTimer: null,
  countdownTimer: null,
  promptStartedAt: 0,
  adminTargetProfileId: null // null = mode démo sans écriture en base
};

function getClioStorageKey(profileId) {
  return `affinity_clio_prefs_${profileId || 'default'}`;
}

function loadClioPreferencesForProfile(profileId) {
  const pid = profileId || state.activeProfileId || 'default';
  try {
    const raw = localStorage.getItem(getClioStorageKey(pid));
    if (raw) {
      const parsed = JSON.parse(raw);
      clioState.enabled = !!parsed.enabled;
      clioState.voiceEnabled = parsed.voiceEnabled !== undefined ? !!parsed.voiceEnabled : true;
      clioState.autoNext = parsed.prefsVersion >= 3 && parsed.autoNext !== undefined ? !!parsed.autoNext : false;
      clioState.unansweredOnly = parsed.unansweredOnly !== undefined ? !!parsed.unansweredOnly : true;
      clioState.autoListen = parsed.autoListen !== undefined ? !!parsed.autoListen : true;
      clioState.preferredVoiceURI = parsed.preferredVoiceURI || '';
    } else {
      clioState.enabled = false;
      clioState.voiceEnabled = true;
      clioState.autoNext = false;
      clioState.unansweredOnly = true;
      clioState.autoListen = true;
      clioState.preferredVoiceURI = '';
    }
  } catch (e) {
    clioState.enabled = false;
  }

  // Si on change de profil et que l'option est désactivée, fermer le dock proprement
  if (!clioState.enabled && clioState.isOpen) {
    closeClioDock(false);
  }
  syncClioOptionUi();
}

function saveClioPreferences() {
  const pid = state.activeProfileId || 'default';
  try {
    localStorage.setItem(getClioStorageKey(pid), JSON.stringify({
      prefsVersion: 3,
      enabled: clioState.enabled,
      voiceEnabled: clioState.voiceEnabled,
      autoNext: clioState.autoNext,
      unansweredOnly: clioState.unansweredOnly,
      autoListen: clioState.autoListen,
      preferredVoiceURI: clioState.preferredVoiceURI
    }));
  } catch (e) {
    console.warn('Impossible de sauvegarder les préférences Clio :', e);
  }
}

function syncClioOptionUi() {
  const curProf = getActiveProfile();
  const isAdmin = !!(curProf && curProf.role === 'admin');

  const sidebarToggle = document.getElementById('sidebarToggleClioAvatar');
  const sidebarRow = document.getElementById('apClioToggleRow');
  const sidebarStatus = document.getElementById('sidebarClioStatus');
  const btnSidebarOpen = document.getElementById('btnSidebarOpenClio');

  const qToggle = document.getElementById('qToggleClioAvatar');
  const qPill = document.getElementById('qClioOptionPill');
  const qStatus = document.getElementById('qClioStatusLabel');
  const btnOpen = document.getElementById('btnOpenClioWidget');
  const btnIdLaunch = document.getElementById('btnLaunchClioIdentity');

  const quickUnans = document.getElementById('clioQuickUnanswered');
  const quickAuto = document.getElementById('clioQuickAutoNext');
  const quickListen = document.getElementById('clioQuickAutoListen');
  const btnVoiceToggle = document.getElementById('btnClioVoiceToggle');

  if (sidebarToggle) sidebarToggle.checked = clioState.enabled;
  if (sidebarRow) sidebarRow.classList.toggle('active', clioState.enabled);
  if (sidebarStatus) sidebarStatus.textContent = clioState.enabled ? 'Activé' : 'Désactivé';
  if (btnSidebarOpen) btnSidebarOpen.style.display = clioState.enabled ? 'inline-flex' : 'none';

  if (qToggle) qToggle.checked = clioState.enabled;
  if (qPill) {
    qPill.classList.toggle('active', clioState.enabled);
    qPill.style.display = 'flex';
  }
  if (qStatus) qStatus.textContent = clioState.enabled ? 'Activé' : 'Désactivé';
  if (btnOpen) btnOpen.style.display = clioState.enabled ? 'inline-flex' : 'none';
  if (btnIdLaunch) btnIdLaunch.style.display = (clioState.enabled && !isAdmin) ? 'inline-flex' : 'none';

  if (quickUnans) quickUnans.checked = clioState.unansweredOnly;
  if (quickAuto) quickAuto.checked = clioState.autoNext;
  if (quickListen) quickListen.checked = clioState.autoListen;
  if (btnVoiceToggle) {
    btnVoiceToggle.textContent = clioState.voiceEnabled ? '🔊' : '🔇';
    btnVoiceToggle.title = clioState.voiceEnabled ? "Couper le son de l'Assistant" : "Activer le son de l'Assistant";
  }
  populateClioVoicesDropdown();
  syncClioAvatarWithVoice();
}

function onClioOptionToggle(checked) {
  clioState.enabled = !!checked;
  saveClioPreferences();
  syncClioOptionUi();

  if (clioState.enabled) {
    const idModal = document.getElementById('modalIdentityDeck');
    const qTab = document.getElementById('tab-questionnaire');
    if (idModal && idModal.style.display === 'flex') {
      const mode = state.identityDeckMode === 'partner' ? 'identity-partner' : 'identity-self';
      openClioAssistant(mode);
    } else if (qTab && qTab.classList.contains('active')) {
      openClioAssistant('questionnaire');
    } else {
      openClioAssistant('questionnaire');
      showToast('🎭 Option « Assistant » activée !');
    }
  } else {
    closeClioDock(true);
    showToast('Option « Assistant » désactivée.');
  }
}

function onClioQuickFilterChange(checked) {
  clioState.unansweredOnly = !!checked;
  saveClioPreferences();
  syncClioOptionUi();
  clioRestartSession();
}

function onClioQuickAutoNextChange(checked) {
  clioState.autoNext = !!checked;
  saveClioPreferences();
  syncClioOptionUi();
}

function onClioQuickAutoListenChange(checked) {
  clioState.autoListen = !!checked;
  saveClioPreferences();
  syncClioOptionUi();
  if (!clioState.autoListen) {
    cancelClioAutoListenCountdown();
  }
}

function onClioVoiceSelectChange(voiceUri) {
  clioState.preferredVoiceURI = voiceUri || '';
  saveClioPreferences();
  syncClioAvatarWithVoice();
  if (clioState.voiceEnabled && clioState.isOpen) {
    clioSpeakCurrentPrompt();
  }
}

function launchClioForIdentityDeck() {
  const mode = state.identityDeckMode === 'partner' ? 'identity-partner' : 'identity-self';
  openClioAssistant(mode);
}

function buildClioSteps(mode) {
  const steps = [];

  if (mode === 'apropos-pourquoi') {
    const paraEls = Array.from(document.querySelectorAll('#apropos-pourquoi .old-book-paragraph'));
    paraEls.forEach((el, idx) => {
      const cleanText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!cleanText) return;
      steps.push({
        kind: 'reading',
        elementId: el.id || `oldBookP${idx}`,
        paragraphIndex: idx,
        texte: cleanText
      });
    });
    return steps;
  }

  if (mode === 'questionnaire') {
    const eligible = getActiveProfileEligibleQuestions();
    const packFilter = document.getElementById('qFilterPack')?.value || 'ALL';
    const classeFilter = document.getElementById('qFilterClasse')?.value || 'ALL';
    const typeFilter = document.getElementById('qFilterType')?.value || 'ALL';
    const themaFilter = document.getElementById('qFilterThematique')?.value || 'ALL';
    const sujetFilter = document.getElementById('qFilterSujet')?.value || 'ALL';
    const cibleFilter = document.getElementById('qFilterCible')?.value || 'ALL';
    const hierarchieFilter = document.getElementById('qFilterHierarchie')?.value || 'ALL';

    const filtered = eligible.filter(q => {
      if (packFilter !== 'ALL' && String(q.pack_id) !== String(packFilter)) return false;
      if (classeFilter !== 'ALL' && String(q.classe) !== String(classeFilter)) return false;
      if (typeFilter !== 'ALL' && normalizeQuestionTypeCode(q.type) !== typeFilter) return false;
      if (themaFilter !== 'ALL' && normalizeThematique(q.thematique) !== themaFilter) return false;
      if (sujetFilter !== 'ALL' && String(q.sujet) !== String(sujetFilter)) return false;
      if (cibleFilter !== 'ALL' && String(q.cible) !== String(cibleFilter)) return false;
      if (hierarchieFilter === 'MAIN') {
        if (q.n_quest_lie && q.n_quest_lie !== 0 && q.n_quest_lie !== q.id && q.classe !== 8) return false;
      } else if (hierarchieFilter === 'SUB') {
        if (!q.n_quest_lie || q.n_quest_lie === 0 || q.n_quest_lie === q.id || q.classe === 8) return false;
      }
      return true;
    });

    filtered.forEach(q => {
      const isMulti = (q.type === 'M' || q.type === 'MULTI');
      if (!isMulti) {
        const curVal = state.answersMap[`${q.id}_G`] || 0;
        if (clioState.unansweredOnly && curVal) return;
        steps.push({
          kind: 'questionnaire',
          question: q,
          axis: 'G',
          scales: CLIO_SCALES_G
        });
      } else {
        const enabledAxes = resolveQuestionEnabledAxes(q);
        enabledAxes.forEach(axKey => {
          const curVal = state.answersMap[`${q.id}_${axKey}`] || 0;
          if (clioState.unansweredOnly && curVal) return;
          steps.push({
            kind: 'questionnaire',
            question: q,
            axis: axKey,
            scales: getQuestionAxisScales(q, axKey)
          });
        });
      }
    });
  } else if (mode === 'identity-self') {
    const questions = (state.identityQuestionsSelf && state.identityQuestionsSelf.length > 0)
      ? state.identityQuestionsSelf
      : (state.identityQuestions || []);
    const selfAns = state.identityAnswersSelf || {};
    questions.forEach(q => {
      const a = selfAns[q.id] || selfAns[String(q.id)] || {};
      const hasAns = (a.valeur_num !== null && a.valeur_num !== undefined) || (a.valeur_text && a.valeur_text.trim().length > 0);
      if (clioState.unansweredOnly && hasAns) return;
      steps.push({ kind: 'identity-self', question: q });
    });
  } else if (mode === 'identity-partner') {
    const questions = (state.identityQuestionsPartner && state.identityQuestionsPartner.length > 0)
      ? state.identityQuestionsPartner
      : (state.identityQuestions || []);
    const partnerAns = state.identityAnswersPartner || {};
    questions.forEach(q => {
      const p = partnerAns[q.id] || partnerAns[String(q.id)] || {};
      const isIndiff = !!p.indifferent;
      const opts = Array.isArray(p.options) ? p.options : [];
      const hasAns = isIndiff || (q.kind === 'numeric' ? (p.min_val !== null && p.max_val !== null) : opts.length > 0);
      if (clioState.unansweredOnly && hasAns) return;
      steps.push({ kind: 'identity-partner', question: q });
    });
  }

  return steps;
}

function openClioAssistant(mode = 'questionnaire') {
  if (mode !== 'apropos-pourquoi' && !state.activeProfileId) {
    showToast('⚠️ Sélectionnez d’abord un profil pour utiliser Assistant.');
    return;
  }

  if (mode !== 'apropos-pourquoi') {
    clearOldBookReadingHighlight();
    updateAProposReadBtnUi(false);
  } else {
    clioState.voiceEnabled = true;
    updateAProposReadBtnUi(true);
  }

  clioState.enabled = true;
  clioState.mode = mode;
  clioState.isOpen = true;
  clioState.minimized = false;
  clioState.answeredInSession = 0;
  saveClioPreferences();
  syncClioOptionUi();
  if (mode === 'apropos-pourquoi') {
    updateAProposReadBtnUi(true);
  }

  // Barre cible membre si Admin (par défaut sur le profil actif pour permettre à l'Admin de répondre pour lui-même comme un abonné)
  const adminBar = document.getElementById('clioAdminTargetBar');
  const adminSel = document.getElementById('clioAdminTargetProfile');
  if (adminBar && adminSel) {
    if (isCurrentAdmin() && mode === 'questionnaire') {
      const curProf = getActiveProfile();
      const members = (state.profiles || []).filter(p => p.role !== 'admin');
      if (!clioState.adminTargetProfileId && curProf) {
        clioState.adminTargetProfileId = curProf.id;
      }
      const adminSelfOpt = curProf && curProf.role === 'admin'
        ? `<option value="${curProf.id}" ${String(clioState.adminTargetProfileId) === String(curProf.id) ? 'selected' : ''}>👑 Enregistrer pour moi : ${escapeHtml(curProf.pseudo)} (Admin)</option>`
        : '';
      adminSel.innerHTML = adminSelfOpt +
        members.map(p => `<option value="${p.id}" ${String(clioState.adminTargetProfileId) === String(p.id) ? 'selected' : ''}>Enregistrer pour : ${escapeHtml(p.pseudo)} (${formatAffId(p.id)})</option>`).join('') +
        `<option value="">Mode démonstration (sans enregistrement)</option>`;
      adminBar.style.display = 'flex';
    } else {
      adminBar.style.display = 'none';
    }
  }

  const dock = document.getElementById('clioAvatarDock');
  const card = document.getElementById('clioCard');
  const pill = document.getElementById('clioMinimizedPill');
  if (dock) dock.style.display = 'block';
  if (card) card.style.display = 'flex';
  if (pill) pill.style.display = 'none';

  startClioAvatarAnimation();
  clioRestartSession();
}

function onClioAdminTargetChange(val) {
  clioState.adminTargetProfileId = val ? parseInt(val, 10) : null;
}

function clioRestartSession() {
  clearTimeout(clioState.autoAdvanceTimer);
  cancelClioAutoListenCountdown();
  stopClioSpeaking();
  stopClioMic();

  clioState.steps = buildClioSteps(clioState.mode);
  clioState.currentIndex = 0;
  renderClioCurrentStep(true);
}

function closeClioDock(stopAudio = true) {
  clearTimeout(clioState.autoAdvanceTimer);
  cancelClioAutoListenCountdown();
  if (stopAudio) {
    stopClioSpeaking();
    stopClioMic();
  }
  stopClioAvatarAnimation();
  const wasReadingMode = clioState.mode === 'apropos-pourquoi';
  clioState.isOpen = false;
  const dock = document.getElementById('clioAvatarDock');
  if (dock) dock.style.display = 'none';
  clearClioCardHighlight();
  if (wasReadingMode) {
    clearOldBookReadingHighlight();
    updateAProposReadBtnUi(false);
  }
}

function toggleClioMinimize(minimize) {
  clioState.minimized = !!minimize;
  const card = document.getElementById('clioCard');
  const pill = document.getElementById('clioMinimizedPill');
  if (card) card.style.display = clioState.minimized ? 'none' : 'flex';
  if (pill) pill.style.display = clioState.minimized ? 'flex' : 'none';
  if (clioState.minimized) {
    cancelClioAutoListenCountdown();
    stopClioSpeaking();
    stopClioMic();
    stopClioAvatarAnimation();
    const minSub = document.getElementById('clioMinSub');
    if (minSub) {
      const total = clioState.steps.length;
      minSub.textContent = total > 0
        ? `Question ${Math.min(clioState.currentIndex + 1, total)} / ${total}`
        : 'Session terminée';
    }
  } else if (clioState.isOpen) {
    startClioAvatarAnimation();
  }
}

function toggleClioExpandedMode() {
  clioState.expanded = !clioState.expanded;
  const card = document.getElementById('clioCard');
  if (card) card.classList.toggle('expanded', clioState.expanded);
}

function toggleClioVoice() {
  clioState.voiceEnabled = !clioState.voiceEnabled;
  saveClioPreferences();
  syncClioOptionUi();
  if (!clioState.voiceEnabled) {
    stopClioSpeaking();
    showToast('🔇 Son coupé.');
  } else {
    showToast('🔊 Son activé.');
    clioSpeakCurrentPrompt();
  }
}

function setClioVisualState(mode, labelText) {
  const card = document.getElementById('clioCard');
  const label = document.getElementById('clioStateLabel');
  if (card) {
    card.classList.remove('state-idle', 'state-speaking', 'state-listening', 'state-saved');
    card.classList.add(`state-${mode}`);
  }
  if (label) label.textContent = labelText || 'Prête';

  clioAnimState.mode = mode || 'idle';
  if (mode === 'saved') {
    clioAnimState.nodUntil = performance.now() + 720;
  }
  if (mode !== 'listening') {
    clioAnimState.micRms = 0;
  }
}

function handleClioImageError(imgEl) {
  if (imgEl) imgEl.style.display = 'none';
  const cv = document.getElementById('clioAnimatedCanvas');
  if (cv) cv.style.display = 'none';
  const fb = document.getElementById('clioSvgFallback');
  if (fb) fb.style.display = 'block';
}

function clearClioCardHighlight() {
  document.querySelectorAll('.clio-focused-card').forEach(el => el.classList.remove('clio-focused-card'));
}

function highlightCorrespondingQuestionCard(qid) {
  clearClioCardHighlight();
  const card = document.getElementById(`qcard-${qid}`)
    || document.getElementById(`card_id_q_${qid}`)
    || document.getElementById(`card_partner_q_${qid}`);
  if (card) {
    card.classList.add('clio-focused-card');
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function renderClioCurrentStep(shouldSpeak = true) {
  const chipProg = document.getElementById('clioChipProgress');
  const chipTheme = document.getElementById('clioChipTheme');
  const chipAxis = document.getElementById('clioChipAxis');
  const greetEl = document.getElementById('clioGreetingLine');
  const qTextEl = document.getElementById('clioQuestionText');
  const hintEl = document.getElementById('clioAxisHint');
  const ansArea = document.getElementById('clioAnswersArea');
  const saveEl = document.getElementById('clioSaveStatus');
  const btnPrev = document.getElementById('btnClioPrev');
  const btnNext = document.getElementById('btnClioNext');
  const btnMic = document.getElementById('btnClioMic');
  const quickOpts = document.querySelector('.clio-quick-opts');
  const isReadingMode = clioState.mode === 'apropos-pourquoi';

  if (btnMic) btnMic.style.display = isReadingMode ? 'none' : 'inline-flex';
  if (quickOpts) quickOpts.style.display = isReadingMode ? 'none' : 'flex';
  if (btnNext) {
    btnNext.innerHTML = isReadingMode ? '⏭️ Suivant' : '⏭️ Passer';
    btnNext.title = isReadingMode ? 'Paragraphe suivant' : 'Passer à la question suivante';
  }
  if (btnPrev) {
    btnPrev.title = isReadingMode ? 'Paragraphe précédent' : 'Question précédente';
  }
  if (isReadingMode) {
    setClioListeningIndicator('hidden');
  }

  if (saveEl) saveEl.style.display = 'none';
  clioState.awaitingNextConfirmation = false;
  cancelClioAutoListenCountdown();
  stopClioMic();
  const textRow = document.getElementById('clioTextInputRow');
  const textInp = document.getElementById('clioTextAnswerInput');
  if (textInp) {
    textInp.value = '';
    textInp.placeholder = 'Répondre par chiffre (1 à 6) ou par texte...';
  }
  if (!ansArea || !qTextEl) return;

  const total = clioState.steps.length;
  const curProf = getActiveProfile();
  const pseudo = curProf ? curProf.pseudo : 'vous';

  if (total === 0) {
    if (isReadingMode) {
      clearOldBookReadingHighlight();
      updateAProposReadBtnUi(false);
    }
    if (chipProg) chipProg.textContent = '0 / 0';
    if (chipTheme) chipTheme.textContent = isReadingMode ? 'Le pourquoi' : (clioState.mode === 'questionnaire' ? 'Questionnaires' : 'Identité');
    if (chipAxis) chipAxis.style.display = 'none';
    if (greetEl) greetEl.textContent = `Bravo ${pseudo} !`;
    qTextEl.textContent = isReadingMode
      ? 'Aucun paragraphe disponible à lire.'
      : (clioState.unansweredOnly
        ? 'Toutes les questions correspondant à vos filtres actuels ont déjà une réponse !'
        : 'Aucune question disponible dans ce filtre.');
    if (hintEl) hintEl.style.display = 'none';
    ansArea.classList.add('single-col');
    ansArea.innerHTML = isReadingMode
      ? `<button type="button" class="clio-answer-btn" onclick="stopAProposAssistantReading(true)"><span>⏹️ Fermer l'Assistant</span></button>`
      : `
      <button type="button" class="clio-answer-btn" onclick="onClioQuickFilterChange(false)">
        <span>🔁 Revoir toutes les questions (y compris déjà répondues)</span>
      </button>
    `;
    if (btnPrev) btnPrev.disabled = true;
    if (btnNext) btnNext.disabled = true;
    if (textRow) textRow.style.display = 'none';
    setClioVisualState('idle', 'À jour');
    if (shouldSpeak && clioState.voiceEnabled && !isReadingMode) {
      speakAsClio(`Bravo ${pseudo} ! Toutes les questions de cette sélection ont déjà reçu une réponse.`);
    }
    return;
  }

  if (clioState.currentIndex >= total) {
    if (isReadingMode) {
      clearOldBookReadingHighlight();
      updateAProposReadBtnUi(false);
      if (chipProg) chipProg.textContent = `${total} / ${total}`;
      if (chipTheme) chipTheme.textContent = 'Le pourquoi • Livre';
      if (chipAxis) chipAxis.style.display = 'none';
      if (greetEl) greetEl.textContent = 'Lecture terminée — Le pourquoi';
      qTextEl.textContent = 'Vous venez d’écouter l’ensemble du texte « Le pourquoi » d’Affinity.';
      if (hintEl) hintEl.style.display = 'none';
      ansArea.classList.add('single-col');
      ansArea.innerHTML = `
        <button type="button" class="clio-answer-btn" onclick="clioRestartSession(); updateAProposReadBtnUi(true);">
          <span>🔄 Relire depuis le début</span>
        </button>
        <button type="button" class="clio-answer-btn" onclick="stopAProposAssistantReading(true)">
          <span>⏹️ Fermer l'Assistant</span>
        </button>
      `;
      if (btnPrev) btnPrev.disabled = false;
      if (btnNext) btnNext.disabled = true;
      if (textRow) textRow.style.display = 'none';
      setClioVisualState('saved', 'Lecture terminée');
      return;
    }

    if (chipProg) chipProg.textContent = `${total} / ${total}`;
    if (chipAxis) chipAxis.style.display = 'none';
    if (greetEl) greetEl.textContent = `Session terminée avec succès, ${pseudo} !`;
    qTextEl.textContent = `Vous venez d'enregistrer ${clioState.answeredInSession} réponse${clioState.answeredInSession > 1 ? 's' : ''} ensemble. Souhaitez-vous continuer ?`;
    if (hintEl) hintEl.style.display = 'none';
    ansArea.classList.add('single-col');
    ansArea.innerHTML = `
      <button type="button" class="clio-answer-btn" onclick="clioRestartSession()">
        <span>🔄 Recommencer / Vérifier les questions restantes</span>
      </button>
      <button type="button" class="clio-answer-btn" onclick="switchTab('affinity'); closeClioDock(true);">
        <span>🔮 Découvrir mes affinités maintenant</span>
      </button>
    `;
    if (btnPrev) btnPrev.disabled = false;
    if (btnNext) btnNext.disabled = true;
    if (textRow) textRow.style.display = 'none';
    setClioVisualState('saved', 'Terminé');
    if (shouldSpeak && clioState.voiceEnabled) {
      speakAsClio(`Bravo ${pseudo}, nous avons terminé cette série de questions !`);
    }
    return;
  }

  const step = clioState.steps[clioState.currentIndex];
  if (btnPrev) btnPrev.disabled = clioState.currentIndex <= 0;
  if (btnNext) btnNext.disabled = false;
  if (textRow) textRow.style.display = isReadingMode ? 'none' : 'flex';
  if (textInp) {
    const maxNumChoice = (step && Array.isArray(step.scales) && step.scales.length > 0) ? step.scales.length : 6;
    textInp.placeholder = `Répondre par chiffre (1 à ${maxNumChoice}) ou par texte...`;
  }

  if (chipProg) chipProg.textContent = `${clioState.currentIndex + 1} / ${total}`;

  if (step.kind === 'reading') {
    updateAProposReadBtnUi(true);
    clearClioCardHighlight();
    if (chipTheme) chipTheme.textContent = 'Le pourquoi • Livre';
    if (chipAxis) {
      chipAxis.textContent = 'Chapitre I';
      chipAxis.style.display = 'inline-block';
    }
    if (greetEl) greetEl.textContent = `Lecture à voix haute — Paragraphe ${clioState.currentIndex + 1} / ${total}`;
    qTextEl.textContent = step.texte || '';
    if (hintEl) {
      hintEl.textContent = 'Écoutez la lecture ou utilisez Préc., Relire, Suivant ou Arrêter.';
      hintEl.style.display = 'block';
    }
    ansArea.classList.add('single-col');
    ansArea.innerHTML = `
      <button type="button" class="clio-answer-btn" onclick="stopAProposAssistantReading(true)">
        <span>⏹️ Arrêter la lecture</span>
      </button>
      <button type="button" class="clio-answer-btn" onclick="clioRestartSession()">
        <span>🔄 Relire depuis le début</span>
      </button>
    `;
    clearOldBookReadingHighlight();
    const activePara = document.getElementById(step.elementId);
    if (activePara) {
      activePara.classList.add('old-book-para-active');
      activePara.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (shouldSpeak) clioSpeakCurrentPrompt();
    return;
  }

  const q = step.question || {};
  if (chipTheme) {
    const themeLabel = [normalizeThematique(q.thematique), q.sujet].filter(Boolean).join(' • ');
    chipTheme.textContent = themeLabel || 'Question';
  }

  highlightCorrespondingQuestionCard(q.id);

  if (step.kind === 'questionnaire') {
    const axInfo = CLIO_AXIS_DESCRIPTIONS[step.axis] || { tag: step.axis, prompt: '' };
    if (chipAxis) {
      chipAxis.textContent = axInfo.tag;
      chipAxis.style.display = 'inline-block';
    }
    if (greetEl) {
      greetEl.textContent = clioState.currentIndex === 0
        ? `Enchantée ${pseudo} ! Je commence par cette question :`
        : `Question #${q.id} — Dites-moi ou choisissez votre réponse :`;
    }
    qTextEl.textContent = q.texte || '';
    if (hintEl) {
      hintEl.textContent = axInfo.prompt;
      hintEl.style.display = 'block';
    }

    const currentVal = state.answersMap[`${q.id}_${step.axis}`] || 0;
    ansArea.classList.remove('single-col');
    ansArea.innerHTML = step.scales.map((s, idx) => `
      <button type="button" class="clio-answer-btn ${currentVal === s.val ? 'selected' : ''}"
              onclick="clioSubmitQuestionnaireAnswerByIndex(${idx})">
        <span>${escapeHtml(s.label)}</span>
        <span class="clio-answer-key">${idx + 1}</span>
      </button>
    `).join('');

    if (shouldSpeak) {
      clioSpeakCurrentPrompt();
    }
  } else if (step.kind === 'identity-self') {
    if (chipAxis) {
      chipAxis.textContent = '+ sur moi';
      chipAxis.style.display = 'inline-block';
    }
    if (greetEl) greetEl.textContent = `${pseudo}, précisons votre profil :`;
    qTextEl.textContent = q.texte || '';
    if (hintEl) hintEl.style.display = 'none';

    const a = (state.identityAnswersSelf && (state.identityAnswersSelf[q.id] || state.identityAnswersSelf[String(q.id)])) || {};
    if (q.kind === 'numeric') {
      const minV = (q.min !== undefined && q.min !== null) ? q.min : 0;
      const maxV = (q.max !== undefined && q.max !== null) ? q.max : 100;
      const stepV = q.step || 1;
      ansArea.classList.add('single-col');
      ansArea.innerHTML = `
        <div class="clio-identity-input-box">
          <div class="clio-identity-row">
            <input type="number" id="clioIdentityNumInput" value="${a.valeur_num ?? ''}" min="${minV}" max="${maxV}" step="${stepV}" placeholder="Valeur (${minV}-${maxV})">
            <span style="font-size:12px; color:var(--text-muted);">${escapeHtml(q.unit || '')}</span>
            <button type="button" class="btn btn-sm btn-primary" onclick="clioSubmitIdentitySelfNumeric(${q.id})">Enregistrer</button>
          </div>
        </div>
      `;
    } else {
      const opts = Array.isArray(q.options) ? q.options : [];
      ansArea.classList.toggle('single-col', opts.length <= 3);
      ansArea.innerHTML = opts.map((opt, idx) => `
        <button type="button" class="clio-answer-btn ${a.valeur_text === opt ? 'selected' : ''}"
                onclick="clioSubmitIdentitySelfOptionByIndex(${idx})">
          <span>${escapeHtml(opt)}</span>
          <span class="clio-answer-key">${idx + 1}</span>
        </button>
      `).join('');
    }
    if (shouldSpeak) clioSpeakCurrentPrompt();
  } else if (step.kind === 'identity-partner') {
    if (chipAxis) {
      chipAxis.textContent = "+ sur l'autre";
      chipAxis.style.display = 'inline-block';
    }
    if (greetEl) greetEl.textContent = `${pseudo}, quels sont vos critères chez l'autre ?`;
    qTextEl.textContent = q.texte || '';
    if (hintEl) {
      hintEl.textContent = 'Choisissez « Ouvert(e) à tout » ou vos tolérances.';
      hintEl.style.display = 'block';
    }

    const p = (state.identityAnswersPartner && (state.identityAnswersPartner[q.id] || state.identityAnswersPartner[String(q.id)])) || {};
    ansArea.classList.add('single-col');
    if (q.kind === 'numeric') {
      const minB = (q.min !== undefined && q.min !== null) ? q.min : 0;
      const maxB = (q.max !== undefined && q.max !== null) ? q.max : 100;
      const curMin = (p.min_val !== null && p.min_val !== undefined) ? p.min_val : minB;
      const curMax = (p.max_val !== null && p.max_val !== undefined) ? p.max_val : maxB;
      ansArea.innerHTML = `
        <div class="clio-identity-input-box">
          <div class="clio-identity-row">
            <input type="number" id="clioPartnerMinInput" value="${curMin}" min="${minB}" max="${maxB}" placeholder="Min">
            <span>à</span>
            <input type="number" id="clioPartnerMaxInput" value="${curMax}" min="${minB}" max="${maxB}" placeholder="Max">
            <span style="font-size:12px; color:var(--text-muted);">${escapeHtml(q.unit || '')}</span>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-xs btn-primary" style="flex:1;" onclick="clioSubmitIdentityPartnerNumeric(${q.id}, false)">Enregistrer plage</button>
            <button type="button" class="btn btn-xs btn-outline" onclick="clioSubmitIdentityPartnerNumeric(${q.id}, true)">Ouvert(e) à tout</button>
          </div>
        </div>
      `;
    } else {
      const opts = Array.isArray(q.options) ? q.options : [];
      const selectedOpts = Array.isArray(p.options) ? p.options : [];
      ansArea.innerHTML = `
        <div class="clio-identity-input-box">
          <div style="display:flex; flex-wrap:wrap; gap:6px;" id="clioPartnerOptsWrap">
            ${opts.map(opt => `
              <label class="id-checkbox-pill ${!p.indifferent && selectedOpts.includes(opt) ? 'checked' : ''}" style="font-size:11.5px; padding:5px 9px;">
                <input type="checkbox" value="${escapeHtml(opt)}" ${!p.indifferent && selectedOpts.includes(opt) ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked', this.checked)">
                <span>${escapeHtml(opt)}</span>
              </label>
            `).join('')}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-xs btn-primary" style="flex:1;" onclick="clioSubmitIdentityPartnerOptions(${q.id}, false)">Enregistrer sélection</button>
            <button type="button" class="btn btn-xs btn-outline" onclick="clioSubmitIdentityPartnerOptions(${q.id}, true)">Ouvert(e) à tout</button>
          </div>
        </div>
      `;
    }
    if (shouldSpeak) clioSpeakCurrentPrompt();
  }
}

function clioSubmitQuestionnaireAnswerByIndex(idx) {
  const step = clioState.steps[clioState.currentIndex];
  if (!step || !step.scales || !step.scales[idx]) return;
  const chosen = step.scales[idx];
  return clioSubmitQuestionnaireAnswer(step.question.id, step.axis, chosen.val, chosen.label);
}

function clioSubmitIdentitySelfOptionByIndex(idx) {
  const step = clioState.steps[clioState.currentIndex];
  if (!step || !step.question || !Array.isArray(step.question.options)) return;
  const optValue = step.question.options[idx];
  if (optValue === undefined) return;
  return clioSubmitIdentitySelfOption(step.question.id, optValue);
}

async function clioSubmitQuestionnaireAnswer(questionId, axis, value, labelText) {
  clearTimeout(clioState.autoAdvanceTimer);
  cancelClioAutoListenCountdown();
  stopClioMic(false);
  const curProf = getActiveProfile();
  let statusMsg = `✅ Réponse enregistrée (« ${labelText} » • axe ${axis})`;
  let spokenMsg = `Réponse enregistrée.`;

  if (curProf && curProf.role === 'admin') {
    if (clioState.adminTargetProfileId && String(clioState.adminTargetProfileId) !== String(curProf.id)) {
      const targetProf = (state.profiles || []).find(p => p.id === clioState.adminTargetProfileId);
      const res = await fetch(`${API_BASE}/api/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: clioState.adminTargetProfileId,
          source: 'voix',
          answers: [{ question_id: questionId, axis, value }]
        })
      });
      if (!res.ok) {
        setClioListeningIndicator('state-retry', '❌ Erreur lors de l’enregistrement en base');
        showToast('⚠️ Erreur lors de l’enregistrement pour le membre sélectionné.');
        return;
      }
      const pseudoTarget = targetProf ? targetProf.pseudo : 'le membre';
      statusMsg = `✅ Réponse enregistrée : « ${labelText} » (pour ${pseudoTarget} • axe ${axis})`;
      spokenMsg = `Réponse enregistrée.`;
      loadStats();
      loadProfiles();
    } else if (clioState.adminTargetProfileId && String(clioState.adminTargetProfileId) === String(curProf.id)) {
      const savedOk = await recordAnswer(questionId, axis, value, 'voix');
      if (!savedOk) {
        setClioListeningIndicator('state-retry', '❌ Échec de l’enregistrement en base de données');
        return;
      }
      statusMsg = `✅ Réponse enregistrée : « ${labelText} » (axe ${axis})`;
    } else {
      statusMsg = `🎭 Mode démo : « ${labelText} » (sélectionnez un profil dans « Cible » pour enregistrer en base)`;
      spokenMsg = `Réponse prise en compte en mode démonstration.`;
    }
  } else {
    const savedOk = await recordAnswer(questionId, axis, value, 'voix');
    if (!savedOk) {
      setClioListeningIndicator('state-retry', '❌ Échec de l’enregistrement en base de données');
      return;
    }
    statusMsg = `✅ Réponse enregistrée : « ${labelText} » (axe ${axis})`;
  }

  clioState.answeredInSession += 1;

  // Met à jour la surbrillance sur le bouton choisi
  document.querySelectorAll('#clioAnswersArea .clio-answer-btn').forEach(btn => {
    const spanTxt = btn.querySelector('span')?.textContent;
    btn.classList.toggle('selected', spanTxt === labelText);
  });

  clioNotifySaved(statusMsg, spokenMsg, labelText);
}

async function clioSubmitIdentitySelfNumeric(qid) {
  const inp = document.getElementById('clioIdentityNumInput');
  const val = inp && inp.value !== '' ? parseFloat(inp.value) : null;
  if (val === null || isNaN(val)) {
    showToast('⚠️ Veuillez saisir une valeur numérique.');
    return;
  }
  const curProf = getActiveProfile();
  if (!curProf) return;

  const res = await fetch(`${API_BASE}/api/profiles/${curProf.id}/identity-answers/self`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question_id: qid, valeur_num: val, valeur_text: null, source: 'voix' })
  });
  const data = await res.json();
  if (data.ok) {
    if (!state.identityAnswersSelf) state.identityAnswersSelf = {};
    state.identityAnswersSelf[qid] = { valeur_num: val, valeur_text: null };
    state.selfCompletionPct = data.self_completion_pct;
    updateIdentityCompletionBadge();
    renderIdentityDeckQuestions();
    clioState.answeredInSession += 1;
    clioNotifySaved(`✅ Réponse enregistrée (${val})`, 'Réponse enregistrée.');
  }
}

async function clioSubmitIdentitySelfOption(qid, optValue) {
  const curProf = getActiveProfile();
  if (!curProf) return;

  const res = await fetch(`${API_BASE}/api/profiles/${curProf.id}/identity-answers/self`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question_id: qid, valeur_num: null, valeur_text: optValue, source: 'voix' })
  });
  const data = await res.json();
  if (data.ok) {
    if (!state.identityAnswersSelf) state.identityAnswersSelf = {};
    state.identityAnswersSelf[qid] = { valeur_num: null, valeur_text: optValue };
    state.selfCompletionPct = data.self_completion_pct;
    updateIdentityCompletionBadge();
    renderIdentityDeckQuestions();
    clioState.answeredInSession += 1;
    clioNotifySaved(`✅ Réponse enregistrée (« ${optValue} »)`, 'Réponse enregistrée.');
  }
}

async function clioSubmitIdentityPartnerNumeric(qid, indifferent) {
  const minInp = document.getElementById('clioPartnerMinInput');
  const maxInp = document.getElementById('clioPartnerMaxInput');
  const minV = minInp && minInp.value !== '' ? parseFloat(minInp.value) : null;
  const maxV = maxInp && maxInp.value !== '' ? parseFloat(maxInp.value) : null;
  await savePartnerAnswer(qid, minV, maxV, [], !!indifferent, 'voix');
  renderIdentityDeckQuestions();
  clioState.answeredInSession += 1;
  clioNotifySaved(indifferent ? '✅ Réponse enregistrée (Ouvert(e) à tout)' : `✅ Réponse enregistrée (${minV}–${maxV})`, 'Réponse enregistrée.');
}

async function clioSubmitIdentityPartnerOptions(qid, indifferent) {
  let options = [];
  if (!indifferent) {
    const boxes = document.querySelectorAll('#clioPartnerOptsWrap input[type="checkbox"]:checked');
    options = Array.from(boxes).map(b => b.value);
    if (options.length === 0) {
      showToast('⚠️ Cochez au moins une option ou cliquez sur Ouvert(e) à tout.');
      return;
    }
  }
  await savePartnerAnswer(qid, null, null, options, !!indifferent, 'voix');
  renderIdentityDeckQuestions();
  clioState.answeredInSession += 1;
  clioNotifySaved(indifferent ? '✅ Réponse enregistrée (Ouvert(e) à tout)' : `✅ Réponse enregistrée (${options.length} option(s))`, 'Réponse enregistrée.');
}

function clioNotifySaved(message, spokenConfirmation = '', chosenSummary = '') {
  const saveEl = document.getElementById('clioSaveStatus');
  if (saveEl) {
    saveEl.textContent = message;
    saveEl.style.display = 'block';
  }
  setClioVisualState('saved', 'Réponse enregistrée');
  setClioListeningIndicator('state-received', message);

  if (clioState.autoNext) {
    clioState.awaitingNextConfirmation = false;
    clioState.autoAdvanceTimer = setTimeout(() => {
      clioState.currentIndex += 1;
      renderClioCurrentStep(true);
    }, 850);
    return;
  }

  // Demande explicite avant de passer à la question suivante
  clioState.awaitingNextConfirmation = true;
  const greetEl = document.getElementById('clioGreetingLine');
  const ansArea = document.getElementById('clioAnswersArea');
  const textInp = document.getElementById('clioTextAnswerInput');
  if (textInp) {
    textInp.placeholder = 'Tapez « oui » (suivant) ou « modifier »...';
  }
  if (greetEl) {
    greetEl.textContent = 'Réponse enregistrée. Voulez-vous passer à la question suivante ?';
  }
  if (ansArea) {
    ansArea.classList.add('single-col');
    const summaryLine = chosenSummary
      ? `<div class="clio-confirm-next-title">✅ Réponse enregistrée : « ${escapeHtml(chosenSummary)} »</div>`
      : `<div class="clio-confirm-next-title">✅ Réponse enregistrée</div>`;
    ansArea.innerHTML = `
      <div class="clio-confirm-next-box">
        ${summaryLine}
        <div class="clio-confirm-next-sub">Voulez-vous passer à la question suivante ? (Dites « Oui » / « Suivant » ou cliquez)</div>
        <div class="clio-confirm-next-actions">
          <button type="button" class="btn btn-sm btn-primary" id="btnClioConfirmNext" onclick="clioConfirmNextStep()">
            <span>➡️</span> Oui, question suivante
          </button>
          <button type="button" class="btn btn-sm btn-outline" id="btnClioStayModify" onclick="clioStayAndModifyAnswer()">
            <span>🔄</span> Modifier
          </button>
        </div>
      </div>
    `;
  }

  const askNextSentence = `${spokenConfirmation || 'Réponse enregistrée.'} Voulez-vous passer à la question suivante ?`;
  if (clioState.voiceEnabled && 'speechSynthesis' in window) {
    speakAsClio(askNextSentence, () => {
      if (clioState.awaitingNextConfirmation && clioState.autoListen) {
        triggerClioImmediateListen(150);
      }
    });
  } else if (clioState.autoListen) {
    triggerClioImmediateListen(250);
  }
}

function clioConfirmNextStep() {
  clearTimeout(clioState.autoAdvanceTimer);
  cancelClioAutoListenCountdown();
  stopClioSpeaking();
  stopClioMic(true);
  clioState.awaitingNextConfirmation = false;
  if (clioState.currentIndex < clioState.steps.length) {
    clioState.currentIndex += 1;
    renderClioCurrentStep(true);
  }
}

function clioStayAndModifyAnswer() {
  clearTimeout(clioState.autoAdvanceTimer);
  cancelClioAutoListenCountdown();
  stopClioSpeaking();
  stopClioMic(true);
  clioState.awaitingNextConfirmation = false;
  renderClioCurrentStep(false);
}

function clioNextStep() {
  clearTimeout(clioState.autoAdvanceTimer);
  stopClioSpeaking();
  if (clioState.currentIndex < clioState.steps.length) {
    clioState.currentIndex += 1;
    renderClioCurrentStep(true);
  }
}

function clioPrevStep() {
  clearTimeout(clioState.autoAdvanceTimer);
  stopClioSpeaking();
  if (clioState.currentIndex > 0) {
    clioState.currentIndex -= 1;
    renderClioCurrentStep(true);
  }
}

const CLIO_MALE_VOICE_HINTS = [
  'paul', 'henri', 'remi', 'rémi', 'alain', 'thomas', 'claude', 'jerome', 'jérôme',
  'antoine', 'nicolas', 'daniel', 'gerard', 'gérard', 'mathieu', 'sylvain',
  'jeremy', 'jérémy', 'vivien', 'bernard', 'georges', 'benoit', 'benoît',
  'lucas', 'hugo', 'guillaume', 'maxime', 'olivier', 'vincent', 'marc',
  'louis', 'pierre', 'jean', 'arnaud', 'sebastien', 'sébastien', 'patrick',
  'david', 'laurent', 'thierry', 'xavier', 'male', 'homme', 'masculin'
];

function isMaleFrenchVoiceName(name) {
  const lower = String(name || '').toLowerCase();
  if (!lower) return false;
  return CLIO_MALE_VOICE_HINTS.some(h => lower.includes(h));
}

function detectClioVoiceGender(voiceOrUri) {
  if (!voiceOrUri) {
    const active = getClioFrenchFemaleVoice();
    return (active && isMaleFrenchVoiceName(`${active.name} ${active.voiceURI}`)) ? 'male' : 'female';
  }
  if (typeof voiceOrUri === 'object') {
    return isMaleFrenchVoiceName(`${voiceOrUri.name || ''} ${voiceOrUri.voiceURI || ''}`) ? 'male' : 'female';
  }
  const uriStr = String(voiceOrUri);
  if ('speechSynthesis' in window) {
    const matched = (window.speechSynthesis.getVoices() || []).find(v => v.voiceURI === uriStr || v.name === uriStr);
    if (matched) {
      return isMaleFrenchVoiceName(`${matched.name} ${matched.voiceURI}`) ? 'male' : 'female';
    }
  }
  return isMaleFrenchVoiceName(uriStr) ? 'male' : 'female';
}

const CLIO_AVATAR_PROFILES = {
  female: {
    src: 'assets/avatar-clio.png?v=4',
    alt: 'Avatar Assistant Féminin',
    eyes: [
      { cx: 0.405, cy: 0.402, rx: 0.049, ry: 0.022, irisR: 0.021 },
      { cx: 0.592, cy: 0.401, rx: 0.049, ry: 0.022, irisR: 0.021 }
    ],
    blinkEyes: [
      { cx: 0.405, cy: 0.405, rx: 0.035, ry: 0.0115, skinTop: 'rgba(128, 92, 78, 0.96)', skinMid: 'rgba(164, 122, 104, 0.98)', skinBot: 'rgba(104, 72, 60, 0.96)' },
      { cx: 0.592, cy: 0.404, rx: 0.035, ry: 0.0115, skinTop: 'rgba(128, 92, 78, 0.96)', skinMid: 'rgba(164, 122, 104, 0.98)', skinBot: 'rgba(104, 72, 60, 0.96)' }
    ],
    brows: [
      { cx: 0.402, cy: 0.348, rx: 0.068, ry: 0.024 },
      { cx: 0.598, cy: 0.347, rx: 0.068, ry: 0.024 }
    ],
    mouth: { mCx: 0.500, mCy: 0.582, mRx: 0.052, patchCy: 0.616, patchRx: 0.076, patchRy: 0.058, patchTopY: 0.589 }
  },
  male: {
    src: 'assets/avatar-homme.png?v=1',
    alt: 'Avatar Assistant Masculin',
    eyes: [
      { cx: 0.409, cy: 0.404, rx: 0.046, ry: 0.019, irisR: 0.018 },
      { cx: 0.585, cy: 0.404, rx: 0.046, ry: 0.019, irisR: 0.018 }
    ],
    blinkEyes: [
      { cx: 0.409, cy: 0.406, rx: 0.036, ry: 0.0110, skinTop: 'rgba(138, 98, 82, 0.96)', skinMid: 'rgba(176, 132, 112, 0.98)', skinBot: 'rgba(112, 78, 66, 0.96)' },
      { cx: 0.585, cy: 0.406, rx: 0.036, ry: 0.0110, skinTop: 'rgba(138, 98, 82, 0.96)', skinMid: 'rgba(176, 132, 112, 0.98)', skinBot: 'rgba(112, 78, 66, 0.96)' }
    ],
    brows: [
      { cx: 0.402, cy: 0.365, rx: 0.068, ry: 0.022 },
      { cx: 0.592, cy: 0.365, rx: 0.068, ry: 0.022 }
    ],
    mouth: { mCx: 0.500, mCy: 0.582, mRx: 0.056, patchCy: 0.615, patchRx: 0.078, patchRy: 0.058, patchTopY: 0.587 }
  }
};

function applyClioAvatarGender(gender) {
  const normGender = (gender === 'male') ? 'male' : 'female';
  const cfg = CLIO_AVATAR_PROFILES[normGender] || CLIO_AVATAR_PROFILES.female;

  clioAnimState.avatarGender = normGender;
  clioAnimState.patchCanvas = null;
  clioAnimState.patchCtx = null;
  clioAnimState.irisPatchCanvas = null;
  clioAnimState.irisPatchCtx = null;
  clioAnimState.browPatchCanvas = null;
  clioAnimState.browPatchCtx = null;

  const mainImg = document.getElementById('clioPortraitImg');
  if (mainImg) {
    const currentSrcAttr = mainImg.getAttribute('src') || '';
    if (currentSrcAttr !== cfg.src) {
      mainImg.onload = () => {
        mainImg.style.display = 'block';
        const svgFb = document.getElementById('clioSvgFallback');
        if (svgFb) svgFb.style.display = 'none';
        renderClioAvatarFrame(performance.now());
      };
      mainImg.src = cfg.src;
      mainImg.alt = cfg.alt;
    } else if (mainImg.complete && mainImg.naturalWidth > 0) {
      renderClioAvatarFrame(performance.now());
    }
  }

  document.querySelectorAll('img.ap-clio-avatar, img.clio-mini-thumb, img.clio-pill-avatar, img.clio-min-avatar').forEach(thumb => {
    if ((thumb.getAttribute('src') || '') !== cfg.src) {
      thumb.src = cfg.src;
      thumb.alt = 'Assistant';
    }
  });
}
window.applyClioAvatarGender = applyClioAvatarGender;

function syncClioAvatarWithVoice() {
  const sel = document.getElementById('clioVoiceSelect');
  const selVal = (sel && sel.value) ? sel.value : '';
  const targetVoice = clioState.preferredVoiceURI || selVal;
  const gender = detectClioVoiceGender(targetVoice);
  applyClioAvatarGender(gender);
  return gender;
}
window.syncClioAvatarWithVoice = syncClioAvatarWithVoice;

function scoreClioFrenchVoice(v) {
  const name = (v.name || '').toLowerCase();
  const lang = (v.lang || '').toLowerCase();
  let score = 0;
  if (lang === 'fr-fr') score += 25;
  else if (lang.startsWith('fr')) score += 10;

  // Priorité par défaut aux voix féminines douces tout en conservant les voix masculines disponibles
  const isMale = isMaleFrenchVoiceName(name);
  if (isMale) score -= 200;

  // Priorité maximale aux voix neuronales / naturelles (douces et non métalliques)
  const isNatural = name.includes('natural') || name.includes('online') || name.includes('neural') || name.includes('wavenet') || name.includes('studio');
  if (isNatural && !isMale) {
    score += 150;
  } else if (isNatural && isMale) {
    score += 40;
  }
  if (name.includes('google français') || name.includes('google french')) {
    score += 95;
  }

  // Voix féminines réputées douces et chaleureuses
  const softFemaleHints = ['denise', 'vivienne', 'eloise', 'éloïse', 'brigitte', 'charline', 'charlotte', 'camille', 'celine', 'céline', 'aurelie', 'aurélie', 'amelie', 'amélie', 'claire', 'lea', 'léa', 'marie', 'audrey'];
  if (softFemaleHints.some(h => name.includes(h))) score += 65;

  // Julie est généralement plus douce qu'Hortense sur Windows SAPI
  if (name.includes('julie')) score += 45;
  if (name.includes('hortense')) score += 10;

  return score;
}

function getSortedClioFrenchVoices() {
  if (!('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter(v => (v.lang || '').toLowerCase().startsWith('fr'))
    .sort((a, b) => scoreClioFrenchVoice(b) - scoreClioFrenchVoice(a));
}

function populateClioVoicesDropdown() {
  const sel = document.getElementById('clioVoiceSelect');
  if (!sel) return;
  const frVoices = getSortedClioFrenchVoices();
  if (frVoices.length === 0) {
    sel.innerHTML = '<option value="">Voix système par défaut</option>';
    syncClioAvatarWithVoice();
    return;
  }
  const best = getClioFrenchFemaleVoice();
  const targetUri = clioState.preferredVoiceURI || (best ? best.voiceURI : frVoices[0].voiceURI);
  sel.innerHTML = frVoices.map(v => {
    const isNatural = /natural|online|neural|google/i.test(v.name);
    const genderIcon = isMaleFrenchVoiceName(v.name) ? '👨' : '👩';
    const label = isNatural ? `${genderIcon} ✨ ${v.name}` : `${genderIcon} ${v.name}`;
    const selected = v.voiceURI === targetUri ? 'selected' : '';
    return `<option value="${escapeHtml(v.voiceURI)}" ${selected}>${escapeHtml(label)}</option>`;
  }).join('');
  syncClioAvatarWithVoice();
}

function getClioFrenchFemaleVoice() {
  const frVoices = getSortedClioFrenchVoices();
  if (frVoices.length === 0) return null;
  if (clioState.preferredVoiceURI) {
    const chosen = frVoices.find(v => v.voiceURI === clioState.preferredVoiceURI);
    if (chosen) return chosen;
  }
  return frVoices[0];
}

function setClioListeningIndicator(stateClass, labelText, opts = {}) {
  const box = document.getElementById('clioListeningIndicator');
  const lbl = document.getElementById('clioListenLabel');
  const actions = document.getElementById('clioListenActions');
  const track = document.getElementById('clioCountdownTrack');
  const fill = document.getElementById('clioCountdownFill');
  const txt = document.getElementById('clioTranscriptText');
  if (!box) return;

  if (stateClass === 'hidden') {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  box.className = `clio-listening-indicator ${stateClass}`;
  if (lbl) lbl.textContent = labelText || '';
  if (actions) actions.style.display = opts.showCountdownActions ? 'flex' : 'none';
  if (track) track.style.display = opts.showProgress ? 'block' : 'none';
  if (fill && typeof opts.progressPct === 'number') {
    fill.style.width = `${Math.max(0, Math.min(100, opts.progressPct))}%`;
  }
  if (txt) {
    if (opts.transcript) {
      txt.textContent = opts.transcript;
      txt.style.display = 'block';
    } else {
      txt.textContent = '';
      txt.style.display = 'none';
    }
  }
}

function cancelClioAutoListenCountdown() {
  if (clioState.countdownTimer) {
    clearTimeout(clioState.countdownTimer);
    clearInterval(clioState.countdownTimer);
    clioState.countdownTimer = null;
  }
  if (!clioState.isListening) {
    const box = document.getElementById('clioListeningIndicator');
    if (box && box.classList.contains('state-countdown')) {
      setClioListeningIndicator('hidden');
    }
  }
}

function triggerClioImmediateListen(delayMs = 150) {
  cancelClioAutoListenCountdown();
  if (!clioState.isOpen || clioState.minimized || !clioState.autoListen) return;
  if (clioState.currentIndex >= clioState.steps.length) return;
  if (clioState.isListening) return;

  clioState.countdownTimer = setTimeout(() => {
    clioState.countdownTimer = null;
    if (clioState.isOpen && !clioState.minimized && clioState.autoListen && !clioState.isListening) {
      startClioMic();
    }
  }, Math.max(0, delayMs));
}

function scheduleClioAutoListenCountdown() {
  triggerClioImmediateListen(150);
}

function clioStartListeningNow() {
  cancelClioAutoListenCountdown();
  stopClioSpeaking();
  startClioMic();
}

function clioSpeakCurrentPrompt() {
  if (clioState.currentIndex >= clioState.steps.length) return;
  cancelClioAutoListenCountdown();
  clearTimeout(clioState.autoAdvanceTimer);
  clioState.promptStartedAt = Date.now();
  const stepIndexSnapshot = clioState.currentIndex;
  const step = clioState.steps[stepIndexSnapshot];
  const q = step.question || {};
  let sentence = step.kind === 'reading' ? (step.texte || '') : (q.texte || '');

  if (step.kind === 'questionnaire') {
    const axInfo = CLIO_AXIS_DESCRIPTIONS[step.axis];
    if (axInfo) {
      sentence = `${q.texte}. ${axInfo.prompt}`;
    }
  } else if (step.kind === 'identity-partner') {
    sentence = `Pour votre partenaire : ${q.texte}`;
  }

  if (step.kind === 'reading') {
    if (clioState.voiceEnabled && 'speechSynthesis' in window) {
      speakAsClio(sentence, () => {
        if (!clioState.isOpen || clioState.minimized || clioState.mode !== 'apropos-pourquoi') return;
        if (clioState.currentIndex !== stepIndexSnapshot) return;
        clearTimeout(clioState.autoAdvanceTimer);
        clioState.autoAdvanceTimer = setTimeout(() => {
          if (!clioState.isOpen || clioState.minimized || clioState.mode !== 'apropos-pourquoi') return;
          if (clioState.currentIndex !== stepIndexSnapshot) return;
          clioState.currentIndex += 1;
          renderClioCurrentStep(true);
        }, 450);
      });
    } else {
      setClioVisualState('idle', 'Son coupé');
    }
    return;
  }

  if (clioState.voiceEnabled && 'speechSynthesis' in window) {
    speakAsClio(sentence, () => {
      triggerClioImmediateListen(150);
    });
  } else {
    // Activation immédiate de l'écoute même lorsque le son est coupé
    setClioVisualState('speaking', 'Pose la question');
    clearTimeout(clioState.speakFallbackTimer);
    clioState.speakFallbackTimer = setTimeout(() => {
      if (!clioState.isListening) setClioVisualState('idle', 'En attente');
      triggerClioImmediateListen(100);
    }, 250);
  }
}

function speakAsClio(text, onDoneCallback = null) {
  if (!('speechSynthesis' in window) || !text) {
    if (typeof onDoneCallback === 'function') onDoneCallback();
    return;
  }
  try {
    clioState.speakSeq = (clioState.speakSeq || 0) + 1;
    const mySeq = clioState.speakSeq;
    window.speechSynthesis.cancel();
    // Légères pauses naturelles pour rendre l'élocution plus douce et moins mécanique
    const softenedText = String(text).replace(/\s*\.\s+/g, '... ');
    const utter = new SpeechSynthesisUtterance(softenedText);
    utter.lang = 'fr-FR';
    const voice = getClioFrenchFemaleVoice();
    if (voice) utter.voice = voice;
    const isNatural = !!(voice && /natural|online|neural|google/i.test(voice.name || ''));
    const isMaleVoice = !!(voice && isMaleFrenchVoiceName(`${voice.name || ''} ${voice.voiceURI || ''}`));
    // Débit posé, volume modéré et hauteur adaptée au genre de la voix
    utter.rate = clioState.mode === 'apropos-pourquoi' ? 0.90 : 0.91;
    utter.pitch = isMaleVoice ? 0.97 : (isNatural ? 1.03 : 1.00);
    utter.volume = 0.92;

    let doneFired = false;
    const finishOnce = (label, invokeCallback = true) => {
      if (clioState.speakSeq !== mySeq) return;
      if (!clioState.isListening) setClioVisualState('idle', label);
      if (!doneFired) {
        doneFired = true;
        if (invokeCallback && typeof onDoneCallback === 'function') onDoneCallback();
      }
    };

    utter.onstart = () => {
      if (clioState.speakSeq !== mySeq) return;
      if (!clioState.isListening) setClioVisualState('speaking', 'Parle...');
      clioAnimPulseWord(0.95);
    };
    utter.onboundary = () => {
      if (clioState.speakSeq !== mySeq) return;
      clioAnimPulseWord(1.0);
    };
    utter.onend = () => finishOnce('À vous', true);
    utter.onerror = (ev) => {
      const interrupted = ev && (ev.error === 'canceled' || ev.error === 'interrupted');
      finishOnce('Prête', !interrupted);
    };

    window.speechSynthesis.speak(utter);
  } catch (e) {
    console.warn('Synthèse vocale indisponible :', e);
    if (typeof onDoneCallback === 'function') onDoneCallback();
  }
}

function stopClioSpeaking() {
  clioState.speakSeq = (clioState.speakSeq || 0) + 1;
  clearTimeout(clioState.speakFallbackTimer);
  clearTimeout(clioState.autoAdvanceTimer);
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
}

function buildVoiceChoicesForCurrentStep() {
  if (clioState.awaitingNextConfirmation) {
    return [
      'oui', 'ouais', 'oui oui', 'ok', 'd accord', 'c est bon', 'bien sûr',
      'suivant', 'suivante', 'question suivante', 'passer', 'vas-y', 'continue',
      'non', 'non merci', 'modifier', 'changer', 'un', 'deux'
    ];
  }
  const baseNums = [
    'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'neuf', 'zéro',
    'le un', 'le deux', 'le trois', 'le quatre', 'le cinq', 'le six', 'le sept',
    'la une', 'la deux', 'la trois', 'la quatre', 'la cinq', 'la six', 'la sept',
    'numéro un', 'numéro deux', 'numéro trois', 'numéro quatre', 'numéro cinq', 'numéro six', 'numéro sept',
    'réponse un', 'réponse deux', 'réponse trois', 'réponse quatre', 'réponse cinq', 'réponse six', 'réponse sept',
    'choix un', 'choix deux', 'choix trois', 'choix quatre', 'choix cinq', 'choix six', 'choix sept',
    'suivant', 'passer', 'précédent', 'répéter'
  ];
  const step = clioState.steps[clioState.currentIndex];
  if (!step) return baseNums;

  if (step.kind === 'questionnaire' && Array.isArray(step.scales)) {
    const scalePhrases = step.scales.map(s => s.label.toLowerCase());
    const extraPhrases = step.axis === 'G'
      ? [
          'j aime', 'j aime bien', 'jaime', 'je n aime pas', 'j aime pas',
          'sans plus', 'bof', 'moyen', 'j adore', 'adore', 'je deteste', 'horreur', 'allergique', 'allergie',
          'inconnu', 'je ne connais pas', 'connais pas', 'jamais goute'
        ]
      : [
          'très peu', 'un petit peu', 'pas beaucoup', 'un tout petit peu',
          'ça me gêne', 'ça ne me gêne pas', 'ne me gêne pas', 'pour faire plaisir',
          'j ai envie', 'envie', 'aucun', 'rien'
        ];
    return Array.from(new Set([...scalePhrases, ...extraPhrases, ...baseNums]));
  }
  if (step.kind === 'identity-self' && step.question && Array.isArray(step.question.options)) {
    const opts = step.question.options.map(o => String(o).toLowerCase());
    return Array.from(new Set([...opts, ...baseNums]));
  }
  if (step.kind === 'identity-partner') {
    return Array.from(new Set(['ouvert à tout', 'ouverte à tout', 'indifférent', 'peu importe', ...baseNums]));
  }
  return baseNums;
}

function encodeWav16kPcmBase64(chunks, inputSampleRate) {
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  // Normalisation douce du niveau micro pour éviter les voix trop faibles
  let peak = 0;
  for (let i = 0; i < merged.length; i++) {
    const a = Math.abs(merged[i]);
    if (a > peak) peak = a;
  }
  const gain = (peak > 0.002 && peak < 0.82) ? Math.min(12.0, 0.82 / peak) : 1.0;

  const targetRate = 16000;
  const ratio = inputSampleRate / targetRate;
  const speechSamples = Math.max(1, Math.floor(merged.length / ratio));
  const padStart = 3200; // 200 ms de silence initial
  const padEnd = 4800;   // 300 ms de silence final pour clore le mot
  const outLen = padStart + speechSamples + padEnd;

  const pcm = new Int16Array(outLen);
  for (let i = 0; i < speechSamples; i++) {
    const srcPos = i * ratio;
    const i0 = Math.floor(srcPos);
    const i1 = Math.min(merged.length - 1, i0 + 1);
    const frac = srcPos - i0;
    const sample = (merged[i0] * (1 - frac) + merged[i1] * frac) * gain;
    const clamped = Math.max(-1, Math.min(1, sample));
    pcm[padStart + i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const wavBuf = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(wavBuf);
  const writeStr = (pos, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    view.setInt16(44 + i * 2, pcm[i], true);
  }

  const bytes = new Uint8Array(wavBuf);
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(bin);
}

function toggleClioMic() {
  if (clioState.isListening) {
    if (typeof clioState.finishMicNow === 'function') {
      clioState.finishMicNow();
    } else {
      stopClioMic();
    }
    return;
  }
  cancelClioAutoListenCountdown();
  startClioMic();
}

async function startClioMic() {
  if (clioState.isListening) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setClioListeningIndicator('state-retry', 'ℹ️ Micro indisponible — Répondez par chiffre (1-6) ou texte ci-dessous');
    return;
  }

  stopClioSpeaking();

  let stream = null;
  let audioCtx = null;
  let processor = null;
  let source = null;
  let muteGain = null;
  let closed = false;

  const cleanupAudioNodes = () => {
    closed = true;
    clioState.finishMicNow = null;
    clioState.abortMicNow = null;
    try { if (processor) processor.disconnect(); } catch (e) {}
    try { if (source) source.disconnect(); } catch (e) {}
    try { if (muteGain) muteGain.disconnect(); } catch (e) {}
    try {
      if (stream) stream.getTracks().forEach(t => t.stop());
    } catch (e) {}
    try {
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close();
    } catch (e) {}
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
  } catch (err) {
    const textInp = document.getElementById('clioTextAnswerInput');
    if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
      setClioListeningIndicator('state-retry', '❌ Accès au microphone refusé — Autorisez le micro ou tapez un chiffre (1-6)');
    } else {
      setClioListeningIndicator('state-retry', '❌ Aucun microphone accessible — Tapez un chiffre (1-6) ou cliquez un choix');
    }
    if (textInp) textInp.focus();
    return;
  }

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    const sampleRate = audioCtx.sampleRate || 48000;
    source = audioCtx.createMediaStreamSource(stream);
    processor = audioCtx.createScriptProcessor(4096, 1, 1);
    muteGain = audioCtx.createGain();
    muteGain.gain.value = 0;

    source.connect(processor);
    processor.connect(muteGain);
    muteGain.connect(audioCtx.destination);

    clioState.isListening = true;
    const btnMic = document.getElementById('btnClioMic');
    const micLbl = document.getElementById('clioMicBtnLabel');
    if (btnMic) btnMic.classList.add('listening');
    if (micLbl) micLbl.textContent = 'Écoute... (Valider)';
    setClioVisualState('listening', 'À l’écoute');
    const curListenStep = clioState.steps[clioState.currentIndex];
    const maxListenChoice = (curListenStep && Array.isArray(curListenStep.scales) && curListenStep.scales.length > 0) ? curListenStep.scales.length : 6;
    setClioListeningIndicator('state-listening', '🟢 Bonne écoute en cours — Parlez maintenant...', {
      transcript: clioState.awaitingNextConfirmation
        ? 'Dites « Oui » / « Suivant » ou « Modifier »'
        : `Dites un chiffre (1 à ${maxListenChoice}) ou votre réponse...`
    });

    const preRollChunks = [];
    const maxPreRollChunks = 6; // ~500ms de pré-parole pour ne jamais couper le début
    const recordedChunks = [];
    let speechDetected = false;
    let speechStartedAt = 0;
    let lastSoundAt = 0;
    const listenStartedAt = Date.now();
    let maxNoSpeechTimer = null;
    let silenceWatcherTimer = null;
    let calibrationCount = 0;
    let noiseFloorSum = 0;
    let speechThreshold = 0.008;

    const finalizeCapture = async (shouldAnalyze) => {
      if (closed) return;
      clearTimeout(maxNoSpeechTimer);
      clearInterval(silenceWatcherTimer);
      cleanupAudioNodes();
      clioState.isListening = false;
      if (btnMic) btnMic.classList.remove('listening');
      if (micLbl) micLbl.textContent = 'Répondre à la voix';

      if (!shouldAnalyze || recordedChunks.length === 0) {
        setClioVisualState('idle', 'Prête');
        setClioListeningIndicator('state-retry', '⚠️ Aucune voix captée — Cliquez sur 🎙️ ou tapez un chiffre (1-6)');
        return;
      }

      setClioVisualState('listening', 'Analyse...');
      setClioListeningIndicator('state-speech-detected', '⏳ Réception terminée — Analyse de votre réponse...');
      try {
        const audioB64 = encodeWav16kPcmBase64(recordedChunks, sampleRate);
        const choices = buildVoiceChoicesForCurrentStep();
        const res = await fetch(`${API_BASE}/api/voice/recognize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audio_b64: audioB64, choices })
        });
        const data = await res.json();
        const alts = (data && Array.isArray(data.alternatives) && data.alternatives.length > 0)
          ? data.alternatives
          : (data && data.text ? [data.text] : []);
        if (data && data.ok && alts.length > 0) {
          handleClioVoiceInput(alts);
        } else {
          clioNotifyNotUnderstood('');
        }
      } catch (e) {
        setClioListeningIndicator('state-retry', '⚠️ Erreur d’analyse vocale — Tapez un chiffre (1-6) ou cliquez un choix');
        setClioVisualState('idle', 'Prête');
      }
    };

    clioState.finishMicNow = () => finalizeCapture(speechDetected);
    clioState.abortMicNow = () => {
      if (closed) return;
      clearTimeout(maxNoSpeechTimer);
      clearInterval(silenceWatcherTimer);
      cleanupAudioNodes();
      clioState.isListening = false;
      if (btnMic) btnMic.classList.remove('listening');
      if (micLbl) micLbl.textContent = 'Répondre à la voix';
      setClioVisualState('idle', 'Prête');
    };

    processor.onaudioprocess = (ev) => {
      if (closed) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input);

      // Calcul niveau RMS
      let sumSq = 0;
      for (let i = 0; i < copy.length; i++) sumSq += copy[i] * copy[i];
      const rms = Math.sqrt(sumSq / copy.length);
      clioAnimState.micRms = Math.min(1, rms * 14);

      if (!speechDetected) {
        if (calibrationCount < 2) {
          noiseFloorSum += rms;
          calibrationCount += 1;
          if (calibrationCount === 2) {
            const avgNoise = noiseFloorSum / 2;
            speechThreshold = Math.max(0.006, Math.min(0.025, avgNoise * 2.5));
          }
        }
        preRollChunks.push(copy);
        if (preRollChunks.length > maxPreRollChunks) preRollChunks.shift();
        if (rms > speechThreshold) {
          speechDetected = true;
          speechStartedAt = Date.now();
          lastSoundAt = speechStartedAt;
          preRollChunks.forEach(c => recordedChunks.push(c));
          setClioListeningIndicator('state-speech-detected', '🎙️ Voix détectée ! Réception en cours...');
        }
      } else {
        recordedChunks.push(copy);
        if (rms > Math.max(0.005, speechThreshold * 0.75)) {
          lastSoundAt = Date.now();
        }
      }
    };

    maxNoSpeechTimer = setTimeout(() => {
      if (!speechDetected && !closed) {
        finalizeCapture(false);
      }
    }, 9000);

    silenceWatcherTimer = setInterval(() => {
      if (closed || !speechDetected) return;
      const now = Date.now();
      const silenceMs = now - lastSoundAt;
      const speechDurationMs = now - speechStartedAt;
      if ((silenceMs >= 950 && speechDurationMs >= 300) || speechDurationMs >= 4500 || (now - listenStartedAt) >= 12000) {
        finalizeCapture(true);
      }
    }, 120);
  } catch (e) {
    cleanupAudioNodes();
    clioState.isListening = false;
    setClioListeningIndicator('state-retry', '⚠️ Impossible de démarrer le microphone — Utilisez chiffre/texte ou boutons');
    setClioVisualState('idle', 'Prête');
  }
}

function stopClioMic(hideIndicator = true) {
  if (typeof clioState.abortMicNow === 'function') {
    clioState.abortMicNow();
  }
  clioState.isListening = false;
  const btnMic = document.getElementById('btnClioMic');
  const micLbl = document.getElementById('clioMicBtnLabel');
  if (btnMic) btnMic.classList.remove('listening');
  if (micLbl) micLbl.textContent = 'Répondre à la voix';
  if (hideIndicator) {
    setClioListeningIndicator('hidden');
  }
  setClioVisualState('idle', 'Prête');
}

function normalizeVoiceText(str) {
  return stripAccents(String(str || ''))
    .toLowerCase()
    .replace(/[.,!?;:'"«»\-()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clioNotifyNotUnderstood(rawTranscript) {
  const msg = rawTranscript
    ? `❌ Réponse non comprise (« ${rawTranscript} ») — Dites un choix affiché ou cliquez`
    : '❌ Je n’ai pas bien compris — Pouvez-vous répéter ou cliquer sur un choix ?';
  setClioListeningIndicator('state-retry', msg);
  setClioVisualState('idle', 'Pas compris');
  if (clioState.voiceEnabled && 'speechSynthesis' in window) {
    speakAsClio('Je n’ai pas compris votre réponse. Pouvez-vous répéter ou cliquer sur un choix ?', () => {
      if (clioState.autoListen && clioState.isOpen && !clioState.minimized) {
        triggerClioImmediateListen(150);
      }
    });
  } else if (clioState.autoListen && clioState.isOpen && !clioState.minimized) {
    triggerClioImmediateListen(250);
  }
}

function matchClioScaleFromAlternatives(alternatives, scales) {
  const isTypeGScale = Array.isArray(scales) && scales.some(s => /allergique/i.test(s.label || ''));
  const synonymsByVal = isTypeGScale
    ? {
        1: ['j aime bien', 'j aime', 'jaime', 'aime bien', 'oui j aime', '1', 'un', 'une', 'le un', 'la une', 'premier', 'premiere'],
        2: ['je n aime pas', 'je naime pas', 'j aime pas', 'jaime pas', 'n aime pas', 'aime pas', 'pas aime', 'non', '2', 'deux', 'de', 'le deux', 'la deux', 'deuxieme'],
        3: ['sans plus', 'bof', 'boff', 'moyen', 'mouais', 'neutre', 'indifferent', 'egal', '3', 'trois', 'toi', 'le trois', 'la trois', 'troisieme'],
        4: ['j adore', 'jadore', 'adore', 'j aime beaucoup', '4', 'quatre', 'le quatre', 'la quatre', 'quatrieme'],
        5: ['je deteste', 'deteste', 'j ai horreur', 'horreur', 'pas du tout', 'impossible', '5', 'cinq', 'saint', 'le cinq', 'la cinq', 'cinquieme'],
        6: ['je suis allergique', 'allergique', 'allergie', 'intolerant', 'intolerance', '6', 'six', 'le six', 'la six', 'sixieme'],
        7: ['inconnu', 'inconnue', 'je ne connais pas', 'je connais pas', 'connais pas', 'connait pas', 'jamais goute', 'pas connu', '7', 'sept', 'cet', 'cette', 'le sept', 'la sept', 'septieme']
      }
    : {
        1: ['un peu', 'un peut', 'un peux', 'un petit peu', 'tres peu', 'pas beaucoup', 'peu', 'peut', 'peux', 'rarement', 'ca me gene', 'me gene', 'm gene', 'gene', 'genant', 'derange', 'me derange', 'je veux l eviter', 'eviter', 'je m en eloigne', 'eloigne', 'pas attire', 'pas attiree', '1', 'un', 'une', 'le un', 'la une', 'premier', 'premiere'],
        2: ['moyennement', 'moyen', 'moyenne', 'moderement', 'modere', 'regulierement', 'regulier', 'reguliere', 'parfois', 'pour faire plaisir', 'faire plaisir', 'plaisir', 'j accepte pour lui', 'j accepte pour elle', 'j accepte si besoin', 'je peux faire un effort', 'faire un effort', 'je peux m y adapter', 'adapter', 'secondaire', 'j accepte la difference', 'pourquoi pas', '2', 'deux', 'de', 'le deux', 'la deux', 'deuxieme'],
        3: ['beaucoup', 'pas mal', 'souvent', 'ca ne me gene pas', 'ne me gene pas', 'ne gene pas', 'pas genant', 'gene pas', 'indifferent', 'peu importe', 'neutre', 'important', 'egal', '3', 'trois', 'toi', 'le trois', 'la trois', 'troisieme'],
        4: ['passionnement', 'passionne', 'passion', 'tres souvent', 'bien souvent', 'tres important', 'j en ai envie', 'en ai envie', 'jai envie', 'j ai envie', 'envie', 'j aimerais qu il aime', 'decouvrir ou poursuivre', 'decouvrir', 'poursuivre', 'j aimerais developper', 'developper', 'c est un atout', 'atout', 'important pour moi', 'souhaitable', 'attire', 'attiree', '4', 'quatre', 'le quatre', 'la quatre', 'quatrieme'],
        5: ['a la folie', 'folie', 'follement', 'enormement', 'accro', 'accroc', 'a cro', 'a croc', 'tout le temps', 'toujours', 'exclusivement', 'fondamental', 'obligatoire', 'oblige', 'indispensable', 'prioritaire pour moi', 'prioritaire', 'essentiel', 'doit me correspondre', 'critere requis', 'requis', '5', 'cinq', 'saint', 'le cinq', 'la cinq', 'cinquieme'],
        9: ['pas du tout', 'pas tout', 'du tout', 'aucun', 'aucune', 'rien', 'jamais', 'j aimais', 'jaimais', 'aucunement', 'impossible', 'redhibitoire', 'hors de question', 'inacceptable', 'rejet total', 'incompatible', 'exclu', 'exclue', 'impensable', 'non', 'zero', '6', 'six', 'le six', 'la six', 'sixieme', 'neuf']
      };

  // Construit les candidats (libellés officiels + synonymes correspondants) triés du plus long au plus court
  const candidates = [];
  scales.forEach((s, idx) => {
    candidates.push({ scale: s, phrase: normalizeVoiceText(s.label) });
    // Associer également le numéro d'ordre affiché (1 à 6) à l'option correspondante
    candidates.push({ scale: s, phrase: String(idx + 1) });
    (synonymsByVal[s.val] || []).forEach(syn => {
      candidates.push({ scale: s, phrase: syn });
    });
  });
  candidates.sort((a, b) => b.phrase.length - a.phrase.length);

  for (const raw of alternatives) {
    const norm = normalizeVoiceText(raw);
    if (!norm) continue;
    // 0. Extraction directe d'un chiffre isolé (ex: "3", "réponse 4", "numéro 2", "choix 6", "9")
    const numMatch = norm.match(/\b([1-69])\b/);
    if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      if (n === 9) {
        const s9 = scales.find(s => s.val === 9);
        if (s9) return s9;
      } else if (n >= 1 && n <= scales.length) {
        return scales[n - 1];
      }
    }
    // 1. Correspondance exacte d'abord
    const exact = candidates.find(c => norm === c.phrase);
    if (exact) return exact.scale;
    // 2. Correspondance par mot/expression incluse
    const partial = candidates.find(c => {
      if (c.phrase.length <= 2) {
        return norm.split(' ').includes(c.phrase);
      }
      return norm.includes(c.phrase);
    });
    if (partial) return partial.scale;
  }
  return null;
}

function submitClioTextOrNumberAnswer(event) {
  if (event) event.preventDefault();
  const inp = document.getElementById('clioTextAnswerInput');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) return;
  inp.value = '';
  handleClioVoiceInput([val]);
}

function handleClioVoiceInput(rawInput) {
  const alternatives = Array.isArray(rawInput) ? rawInput : [String(rawInput || '')];
  const primaryRaw = alternatives[0] || '';
  const norms = alternatives.map(normalizeVoiceText).filter(Boolean);
  const norm = norms[0] || '';

  // 1. Si Voix attend confirmation pour passer à la question suivante
  if (clioState.awaitingNextConfirmation) {
    const yesWords = ['oui', 'ouais', 'oui oui', 'ok', 'okay', 'd accord', 'daccord', 'dac', 'suivant', 'suivante', 'question suivante', 'passe', 'passer', 'vas y', 'vazy', 'continue', 'continuer', 'c est bon', 'parfait', 'go', 'oui merci', 'bien sur', '1', 'un', 'une'];
    const noWords = ['non', 'attend', 'attends', 'modifier', 'changer', 'reprendre', 'recommencer', 'pas encore', 'non merci', '2', 'deux'];

    if (norms.some(n => yesWords.some(w => n === w || n.includes(w)))) {
      setClioListeningIndicator('state-received', '✅ OK, passage à la question suivante !', { transcript: `« ${primaryRaw} »` });
      clioConfirmNextStep();
      return;
    }
    if (norms.some(n => noWords.some(w => n === w || n.includes(w)))) {
      setClioListeningIndicator('state-received', '🔄 D’accord, modifiez votre réponse :', { transcript: `« ${primaryRaw} »` });
      clioStayAndModifyAnswer();
      return;
    }
    clioNotifyNotUnderstood(primaryRaw);
    return;
  }

  // 2. Commandes de navigation générales
  if (norms.some(n => n.includes('suivant') || n.includes('passer') || n.includes('autre question'))) {
    setClioListeningIndicator('state-received', '✅ Commande reçue : Question suivante', { transcript: `« ${primaryRaw} »` });
    clioNextStep();
    return;
  }
  if (norms.some(n => n.includes('precedent') || n.includes('retour'))) {
    setClioListeningIndicator('state-received', '✅ Commande reçue : Question précédente', { transcript: `« ${primaryRaw} »` });
    clioPrevStep();
    return;
  }
  if (norms.some(n => n.includes('repeter') || n.includes('relire'))) {
    setClioListeningIndicator('state-received', '✅ Commande reçue : Relecture', { transcript: `« ${primaryRaw} »` });
    clioSpeakCurrentPrompt();
    return;
  }
  if (norms.some(n => n.includes('fermer') || n.includes('arreter') || n === 'stop')) {
    onClioOptionToggle(false);
    return;
  }

  const step = clioState.steps[clioState.currentIndex];
  if (!step) return;

  if (step.kind === 'questionnaire') {
    const matched = matchClioScaleFromAlternatives(alternatives, step.scales);
    if (matched) {
      setClioListeningIndicator('state-received', `✅ Réponse bien reçue : « ${matched.label} »`, {
        transcript: `Entendu : « ${primaryRaw} »`
      });
      clioSubmitQuestionnaireAnswer(step.question.id, step.axis, matched.val, matched.label);
    } else {
      clioNotifyNotUnderstood(primaryRaw);
    }
  } else if (step.kind === 'identity-self') {
    if (step.question.kind === 'numeric') {
      const digits = norm.match(/\d+([.,]\d+)?/);
      if (digits) {
        const inp = document.getElementById('clioIdentityNumInput');
        if (inp) inp.value = digits[0].replace(',', '.');
        setClioListeningIndicator('state-received', `✅ Valeur bien reçue : ${digits[0]}`, { transcript: `« ${primaryRaw} »` });
        clioSubmitIdentitySelfNumeric(step.question.id);
      } else {
        clioNotifyNotUnderstood(primaryRaw);
      }
    } else {
      const opts = Array.isArray(step.question.options) ? step.question.options : [];
      let foundOpt = null;
      const numMatch = norm.match(/\b(\d+)\b/);
      if (numMatch) {
        const idx = parseInt(numMatch[1], 10) - 1;
        if (idx >= 0 && idx < opts.length) foundOpt = opts[idx];
      }
      if (!foundOpt) {
        foundOpt = opts.find(o => norms.some(n => n.includes(normalizeVoiceText(o))));
      }
      if (foundOpt) {
        setClioListeningIndicator('state-received', `✅ Réponse bien reçue : « ${foundOpt} »`, { transcript: `« ${primaryRaw} »` });
        clioSubmitIdentitySelfOption(step.question.id, foundOpt);
      } else {
        clioNotifyNotUnderstood(primaryRaw);
      }
    }
  } else if (step.kind === 'identity-partner') {
    if (norms.some(n => n.includes('ouvert a tout') || n.includes('ouverte a tout') || n.includes('indifferent') || n.includes('peu importe'))) {
      setClioListeningIndicator('state-received', '✅ Réponse bien reçue : « Ouvert(e) à tout »', { transcript: `« ${primaryRaw} »` });
      if (step.question.kind === 'numeric') {
        clioSubmitIdentityPartnerNumeric(step.question.id, true);
      } else {
        clioSubmitIdentityPartnerOptions(step.question.id, true);
      }
    } else {
      clioNotifyNotUnderstood(primaryRaw);
    }
  }
}

// Raccourcis clavier directs quand Voix est ouverte (chiffres 1-6, 9 et Entrée pour suivant)
document.addEventListener('keydown', (e) => {
  if (!clioState.isOpen || clioState.minimized) return;
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

  if (clioState.awaitingNextConfirmation && e.key === 'Enter') {
    e.preventDefault();
    clioConfirmNextStep();
    return;
  }
  if (/^[1-69]$/.test(e.key)) {
    e.preventDefault();
    handleClioVoiceInput([e.key]);
  }
});

// ==========================================================================
// MOTEUR D'ANIMATION FACIALE AVATAR (FOND NOIR FIXE : YEUX, SOURCILS & LÈVRES)
// ==========================================================================

const clioAnimState = {
  rafId: null,
  avatarGender: 'female',
  mode: 'idle',
  mouthOpen: 0,
  wordPulse: 0,
  micRms: 0,
  blinkProgress: 0,
  nextBlinkAt: 0,
  nodUntil: 0,
  browLift: 0,
  lookX: 0,
  lookY: 0,
  patchCanvas: null,
  patchCtx: null,
  irisPatchCanvas: null,
  irisPatchCtx: null,
  browPatchCanvas: null,
  browPatchCtx: null
};

function clioAnimPulseWord(strength = 1.0) {
  clioAnimState.wordPulse = Math.max(clioAnimState.wordPulse, strength);
}

function startClioAvatarAnimation() {
  if (clioAnimState.rafId) return;
  const now = performance.now();
  if (!clioAnimState.nextBlinkAt || clioAnimState.nextBlinkAt < now) {
    clioAnimState.nextBlinkAt = now + 1200 + Math.random() * 1800;
  }
  const tick = (ts) => {
    if (!clioState.isOpen || clioState.minimized) {
      clioAnimState.rafId = null;
      return;
    }
    renderClioAvatarFrame(ts);
    clioAnimState.rafId = requestAnimationFrame(tick);
  };
  clioAnimState.rafId = requestAnimationFrame(tick);
}

function stopClioAvatarAnimation() {
  if (clioAnimState.rafId) {
    cancelAnimationFrame(clioAnimState.rafId);
    clioAnimState.rafId = null;
  }
}

function ensureClioOffscreenCanvas(propCanvas, propCtx, w, h) {
  if (!clioAnimState[propCanvas] || clioAnimState[propCanvas].width !== w || clioAnimState[propCanvas].height !== h) {
    clioAnimState[propCanvas] = document.createElement('canvas');
    clioAnimState[propCanvas].width = w;
    clioAnimState[propCanvas].height = h;
    clioAnimState[propCtx] = clioAnimState[propCanvas].getContext('2d');
  }
  return { canvas: clioAnimState[propCanvas], ctx: clioAnimState[propCtx] };
}

function renderClioAvatarFrame(nowMs) {
  const canvas = document.getElementById('clioAnimatedCanvas');
  const img = document.getElementById('clioPortraitImg');
  if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const t = nowMs * 0.001;

  // 1. Calcul du clignement naturel des yeux
  if (nowMs >= clioAnimState.nextBlinkAt) {
    const elapsedBlink = nowMs - clioAnimState.nextBlinkAt;
    const blinkDur = 175;
    if (elapsedBlink <= blinkDur) {
      clioAnimState.blinkProgress = Math.sin((elapsedBlink / blinkDur) * Math.PI);
    } else {
      clioAnimState.blinkProgress = 0;
      clioAnimState.nextBlinkAt = nowMs + 2600 + Math.random() * 2500;
    }
  } else {
    clioAnimState.blinkProgress = 0;
  }

  // 2. Calcul de l'ouverture des lèvres (synchronisation labiale)
  let targetMouth = 0;
  if (clioAnimState.mode === 'speaking') {
    const syllabic = Math.abs(Math.sin(t * 10.6) * 0.65 + Math.sin(t * 17.8) * 0.35);
    const modulation = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4.2));
    targetMouth = Math.min(1, (0.20 + syllabic * 0.72 * modulation) + clioAnimState.wordPulse * 0.28);
  } else if (clioAnimState.mode === 'saved') {
    targetMouth = 0.06;
  }
  clioAnimState.wordPulse *= 0.86;
  clioAnimState.mouthOpen += (targetMouth - clioAnimState.mouthOpen) * 0.36;

  // 3. Expression ciblée des sourcils et micro-mouvements du regard (sans bouger ni tête ni fond noir)
  let targetBrow = 0.002 * Math.sin(t * 1.1);
  let targetLookX = 0.0045 * Math.sin(t * 0.75) + 0.0020 * Math.cos(t * 1.9);
  let targetLookY = 0.0025 * Math.sin(t * 0.95);

  if (clioAnimState.mode === 'speaking') {
    targetBrow = 0.0055 + 0.0035 * Math.sin(t * 2.4) + clioAnimState.wordPulse * 0.003;
    targetLookX = 0.0035 * Math.sin(t * 1.1);
    targetLookY = -0.0015 + 0.002 * Math.sin(t * 1.7);
  } else if (clioAnimState.mode === 'listening') {
    const micBoost = clioAnimState.micRms * 0.006;
    targetBrow = 0.0065 + micBoost + 0.0018 * Math.sin(t * 1.5);
    targetLookX = 0.0018 * Math.sin(t * 0.6);
    targetLookY = -0.001;
  } else if (nowMs < clioAnimState.nodUntil) {
    const p = 1 - (clioAnimState.nodUntil - nowMs) / 720;
    targetBrow = 0.008 * Math.sin(p * Math.PI);
  }

  clioAnimState.browLift += (targetBrow - clioAnimState.browLift) * 0.16;
  clioAnimState.lookX += (targetLookX - clioAnimState.lookX) * 0.14;
  clioAnimState.lookY += (targetLookY - clioAnimState.lookY) * 0.14;

  // 4. Fond noir absolu (#000000) et portrait fixe (cheveux, contour de tête, cou et épaules totalement immobiles)
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, iw, ih, 0, 0, W, H);

  // Coordonnées anatomiques calibrées selon l'avatar actif (femme ou homme)
  const activeCfg = CLIO_AVATAR_PROFILES[clioAnimState.avatarGender === 'male' ? 'male' : 'female'] || CLIO_AVATAR_PROFILES.female;
  const eyes = activeCfg.eyes;
  const brows = activeCfg.brows;

  // 5. Micro-animation du regard à l'intérieur des yeux (iris + éclat lumineux discret)
  const irisOff = ensureClioOffscreenCanvas('irisPatchCanvas', 'irisPatchCtx', W, H);
  const lxPx = clioAnimState.lookX * W;
  const lyPx = clioAnimState.lookY * H;
  if (irisOff.ctx && (Math.abs(lxPx) > 0.15 || Math.abs(lyPx) > 0.15)) {
    eyes.forEach(eye => {
      const ecx = eye.cx * W;
      const ecy = eye.cy * H;
      const erx = eye.rx * W * 0.80;
      const ery = eye.ry * H * 0.82;
      const ir = eye.irisR * W;

      irisOff.ctx.clearRect(0, 0, W, H);
      irisOff.ctx.save();
      irisOff.ctx.globalCompositeOperation = 'source-over';
      irisOff.ctx.drawImage(img, 0, 0, iw, ih, 0, 0, W, H);
      irisOff.ctx.globalCompositeOperation = 'destination-in';
      const grad = irisOff.ctx.createRadialGradient(ecx, ecy, ir * 0.45, ecx, ecy, ir * 1.15);
      grad.addColorStop(0, 'rgba(0,0,0,0.92)');
      grad.addColorStop(0.65, 'rgba(0,0,0,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      irisOff.ctx.fillStyle = grad;
      irisOff.ctx.beginPath();
      irisOff.ctx.ellipse(ecx, ecy, ir * 1.15, ir * 1.10, 0, 0, Math.PI * 2);
      irisOff.ctx.fill();
      irisOff.ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ecx, ecy, erx, ery, 0, 0, Math.PI * 2);
      ctx.clip();
      // Léger fond clair scléral derrière l'iris qui se déplace pour éviter le dédoublement de pupille
      ctx.fillStyle = 'rgba(218, 214, 212, 0.26)';
      ctx.beginPath();
      ctx.ellipse(ecx - lxPx * 0.5, ecy, ir * 0.92, ir * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(
        irisOff.canvas,
        ecx - ir * 1.2, ecy - ir * 1.2, ir * 2.4, ir * 2.4,
        ecx - ir * 1.2 + lxPx, ecy - ir * 1.2 + lyPx, ir * 2.4, ir * 2.4
      );
      ctx.restore();
    });
  }

  // 6. Élévation douce et expressive des sourcils (sans altérer le front ni le contour du visage)
  const browLiftPx = Math.max(0, clioAnimState.browLift * H);
  if (browLiftPx > 0.25 && ensureClioOffscreenCanvas('browPatchCanvas', 'browPatchCtx', W, H).ctx) {
    const bCtx = clioAnimState.browPatchCtx;
    const bCanvas = clioAnimState.browPatchCanvas;
    brows.forEach(brow => {
      const bcx = brow.cx * W;
      const bcy = brow.cy * H;
      const brx = brow.rx * W;
      const bry = brow.ry * H;

      bCtx.clearRect(0, 0, W, H);
      bCtx.save();
      bCtx.globalCompositeOperation = 'source-over';
      bCtx.drawImage(img, 0, 0, iw, ih, 0, 0, W, H);
      bCtx.globalCompositeOperation = 'destination-in';
      const bGrad = bCtx.createRadialGradient(bcx, bcy, brx * 0.25, bcx, bcy, brx * 1.05);
      bGrad.addColorStop(0, 'rgba(0,0,0,0.95)');
      bGrad.addColorStop(0.65, 'rgba(0,0,0,0.70)');
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(bcx - brx * 1.1, bcy - bry * 1.25, brx * 2.2, bry * 2.5);
      bCtx.restore();

      // Peau propre issue de la paupière juste en dessous pour combler la trace inférieure du sourcil
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(bcx, bcy + bry * 0.25, brx * 0.85, bry * 0.65, 0, 0, Math.PI * 2);
      ctx.clip();
      const sSrcX = (brow.cx - brow.rx * 0.72) * iw;
      const sSrcY = (brow.cy + brow.ry * 0.78) * ih;
      const sSrcW = (brow.rx * 1.44) * iw;
      const sSrcH = (brow.ry * 0.55) * ih;
      ctx.drawImage(img, sSrcX, sSrcY, sSrcW, sSrcH, bcx - brx * 0.85, bcy - bry * 0.35, brx * 1.7, bry * 1.25);
      ctx.restore();

      // Dessin du sourcil relevé en fondu naturel
      ctx.drawImage(
        bCanvas,
        bcx - brx * 1.1, bcy - bry * 1.25, brx * 2.2, bry * 2.5,
        bcx - brx * 1.1, bcy - bry * 1.25 - browLiftPx, brx * 2.2, bry * 2.5
      );
    });
  }

  // 7. Paupières animées (clignement naturel avec dégradé 3D doux et cils fermés sans bord net)
  if (clioAnimState.blinkProgress > 0.04) {
    const b = clioAnimState.blinkProgress;
    const blinkEyes = activeCfg.blinkEyes;
    blinkEyes.forEach(eye => {
      const ecx = eye.cx * W;
      const ecy = eye.cy * H;
      const erx = eye.rx * W;
      const ery = eye.ry * H;
      const lidTop = ecy - ery * 0.95;
      const coverBottom = lidTop + b * (ery * 1.95);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ecx, ecy, erx, ery, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.beginPath();
      ctx.rect(ecx - erx, lidTop, erx * 2, Math.max(1, coverBottom - lidTop));
      ctx.clip();

      // Volume doux 3D de la paupière fermée (fondu sur les coins, éclairage naturel sur le bombé)
      ctx.globalAlpha = Math.min(1, 0.25 + b * 0.75);
      const lidGrad = ctx.createLinearGradient(ecx, lidTop, ecx, Math.max(lidTop + 2, coverBottom));
      lidGrad.addColorStop(0, eye.skinTop);
      lidGrad.addColorStop(0.55, eye.skinMid);
      lidGrad.addColorStop(1, eye.skinBot);
      ctx.fillStyle = lidGrad;
      ctx.fillRect(ecx - erx, lidTop, erx * 2, Math.max(1, coverBottom - lidTop));

      // Reflet doux bombé au centre de la paupière
      const domeGrad = ctx.createRadialGradient(ecx, (lidTop + coverBottom) * 0.5, 1, ecx, (lidTop + coverBottom) * 0.5, erx * 0.95);
      domeGrad.addColorStop(0, `rgba(224, 178, 154, ${0.28 * b})`);
      domeGrad.addColorStop(1, 'rgba(65, 38, 30, 0.22)');
      ctx.fillStyle = domeGrad;
      ctx.fillRect(ecx - erx, lidTop, erx * 2, Math.max(1, coverBottom - lidTop));
      ctx.globalAlpha = 1;

      // Ligne fine de cils fermés épousant le bas de la paupière
      ctx.strokeStyle = `rgba(28, 16, 15, ${0.88 * b})`;
      ctx.lineWidth = Math.max(1.4, W * 0.0065);
      ctx.beginPath();
      ctx.moveTo(ecx - erx * 0.88, coverBottom - 1.2);
      ctx.quadraticCurveTo(ecx, coverBottom + ery * 0.22 * b, ecx + erx * 0.88, coverBottom - 1.2);
      ctx.stroke();
      ctx.restore();
    });
  }

  // 8. Bouche et lèvres animées (ouverture buccale + descente souple de la vraie lèvre inférieure)
  const mo = clioAnimState.mouthOpen;
  if (mo > 0.03) {
    const mCfg = activeCfg.mouth;
    const mCx = mCfg.mCx * W;
    const mCy = mCfg.mCy * H;
    const mRx = mCfg.mRx * W;
    const mRy = Math.max(1.0, mo * 0.024 * H);
    const lipShiftPx = mo * 0.022 * H;

    const lipOff = ensureClioOffscreenCanvas('patchCanvas', 'patchCtx', W, H);
    const pCtx = lipOff.ctx;
    if (pCtx) {
      pCtx.clearRect(0, 0, W, H);
      pCtx.save();
      pCtx.globalCompositeOperation = 'source-over';
      pCtx.drawImage(img, 0, 0, iw, ih, 0, 0, W, H);

      pCtx.globalCompositeOperation = 'destination-in';
      const patchCy = mCfg.patchCy * H;
      const patchRx = mCfg.patchRx * W;
      const patchRy = mCfg.patchRy * H;
      const grad = pCtx.createRadialGradient(mCx, patchCy, patchRx * 0.30, mCx, patchCy, patchRx);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.68, 'rgba(0,0,0,0.88)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.ellipse(mCx, patchCy, patchRx, patchRy, 0, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.restore();
    }

    // Cavité buccale naturelle à l'intérieur des lèvres (contenue strictement derrière le patch labial)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mCx - mRx, mCy);
    ctx.quadraticCurveTo(mCx, mCy - mRy * 0.22, mCx + mRx, mCy);
    ctx.quadraticCurveTo(mCx, mCy + mRy * 1.18, mCx - mRx, mCy);
    ctx.closePath();
    const innerGrad = ctx.createRadialGradient(mCx, mCy + mRy * 0.25, 1, mCx, mCy + mRy * 0.25, mRx);
    innerGrad.addColorStop(0, '#180406');
    innerGrad.addColorStop(0.75, '#3b0b12');
    innerGrad.addColorStop(1, 'rgba(95, 28, 36, 0.85)');
    ctx.fillStyle = innerGrad;
    ctx.fill();

    if (mo > 0.32) {
      ctx.clip();
      ctx.fillStyle = `rgba(242, 232, 230, ${Math.min(0.62, (mo - 0.32) * 0.9)})`;
      ctx.beginPath();
      ctx.ellipse(mCx, mCy + mRy * 0.08, mRx * 0.56, mRy * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (clioAnimState.patchCanvas) {
      ctx.drawImage(
        clioAnimState.patchCanvas,
        0, mCfg.patchTopY * H, W, 0.120 * H,
        0, mCfg.patchTopY * H + lipShiftPx, W, 0.120 * H
      );
    }
  }
}

// Préchargement de la liste des voix du navigateur si disponible
if ('speechSynthesis' in window && typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
    populateClioVoicesDropdown();
  };
}

window.sendAffinityAiQuestion = sendAffinityAiQuestion;
window.askAffinityAiSuggestion = askAffinityAiSuggestion;
window.clearAffinityAiThread = clearAffinityAiThread;
window.onSubscriberAiMatchChange = onSubscriberAiMatchChange;
window.focusSubscriberAiOnMatch = focusSubscriberAiOnMatch;
window.onAdminAiSelectionChange = onAdminAiSelectionChange;
window.focusAdminAiOnMatch = focusAdminAiOnMatch;
window.toggleQuestionPrivacy = toggleQuestionPrivacy;
window.toggleMatchAiPermission = toggleMatchAiPermission;
window.openAiDetailModal = openAiDetailModal;
window.switchAiDetailTab = switchAiDetailTab;
window.closeAiDetailModal = closeAiDetailModal;
window.onClioOptionToggle = onClioOptionToggle;
window.onClioAdminTargetChange = onClioAdminTargetChange;
window.onClioQuickFilterChange = onClioQuickFilterChange;
window.onClioQuickAutoNextChange = onClioQuickAutoNextChange;
window.onClioQuickAutoListenChange = onClioQuickAutoListenChange;
window.onClioVoiceSelectChange = onClioVoiceSelectChange;
window.cancelClioAutoListenCountdown = cancelClioAutoListenCountdown;
window.clioStartListeningNow = clioStartListeningNow;
window.clioConfirmNextStep = clioConfirmNextStep;
window.clioStayAndModifyAnswer = clioStayAndModifyAnswer;
window.launchClioForIdentityDeck = launchClioForIdentityDeck;
window.openClioAssistant = openClioAssistant;
window.clioRestartSession = clioRestartSession;
window.closeClioDock = closeClioDock;
window.toggleClioMinimize = toggleClioMinimize;
window.toggleClioExpandedMode = toggleClioExpandedMode;
window.toggleClioVoice = toggleClioVoice;
window.handleClioImageError = handleClioImageError;
window.clioSubmitQuestionnaireAnswer = clioSubmitQuestionnaireAnswer;
window.clioSubmitQuestionnaireAnswerByIndex = clioSubmitQuestionnaireAnswerByIndex;
window.clioSubmitIdentitySelfOptionByIndex = clioSubmitIdentitySelfOptionByIndex;
window.clioSubmitIdentitySelfNumeric = clioSubmitIdentitySelfNumeric;
window.clioSubmitIdentitySelfOption = clioSubmitIdentitySelfOption;
window.clioSubmitIdentityPartnerNumeric = clioSubmitIdentityPartnerNumeric;
window.clioSubmitIdentityPartnerOptions = clioSubmitIdentityPartnerOptions;
window.clioNextStep = clioNextStep;
window.clioPrevStep = clioPrevStep;
window.clioSpeakCurrentPrompt = clioSpeakCurrentPrompt;
window.toggleClioMic = toggleClioMic;
window.submitClioTextOrNumberAnswer = submitClioTextOrNumberAnswer;

// ==========================================================================
// AVATAR PHOTO DE PROFIL (Upload, recadrage carré 256px, affichage global)
// ==========================================================================
function isCustomAvatarUrl(avatar) {
  if (!avatar || typeof avatar !== 'string') return false;
  const trimmed = avatar.trim();
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed);
}

function renderAvatarInnerHtml(pseudo, avatar) {
  const initial = escapeHtml((pseudo || '?').trim().charAt(0).toUpperCase() || '?');
  if (isCustomAvatarUrl(avatar)) {
    const safeAlt = escapeHtml(pseudo || 'Avatar');
    return `<img src="${avatar}" alt="${safeAlt}" class="avatar-photo-img">`;
  }
  return initial;
}

function applyAvatarToElement(el, pseudo, avatar) {
  if (!el) return;
  if (isCustomAvatarUrl(avatar)) {
    el.innerHTML = renderAvatarInnerHtml(pseudo, avatar);
  } else {
    el.textContent = (pseudo || '?').trim().charAt(0).toUpperCase() || '?';
  }
}

function syncAvatarInLocalState(profileId, newAvatar) {
  const idNum = Number(profileId);
  const patchObj = (obj) => {
    if (obj && Number(obj.id) === idNum) obj.avatar = newAvatar;
  };
  if (Array.isArray(state.profiles)) state.profiles.forEach(patchObj);
  patchObj(state.currentUser);
  patchObj(state.authUser);
  const active = getActiveProfile();
  if (active && Number(active.id) === idNum) {
    active.avatar = newAvatar;
    applyAvatarToElement(document.getElementById('myProfileAvatar'), active.pseudo, newAvatar);
    applyAvatarToElement(document.getElementById('qActiveProfileAvatar'), active.pseudo, newAvatar);
  }
  const sidebarProf = (state.adminInspectingProfileId && isRealAdmin() && !state.simulatedRole)
    ? (getLoggedInAdmin() || active)
    : active;
  if (sidebarProf && Number(sidebarProf.id) === idNum) {
    sidebarProf.avatar = newAvatar;
    applyAvatarToElement(document.getElementById('activeAvatar'), sidebarProf.pseudo, newAvatar);
    applyAvatarToElement(document.getElementById('mobileActiveAvatar'), sidebarProf.pseudo, newAvatar);
  }
  const removeBtn = document.getElementById('myProfileAvatarRemoveBtn');
  if (removeBtn && active && Number(active.id) === idNum) {
    removeBtn.style.display = isCustomAvatarUrl(newAvatar) ? 'flex' : 'none';
  }
  try {
    const rawUser = localStorage.getItem('affinity_auth_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && Number(parsed.id) === idNum) {
        parsed.avatar = newAvatar;
        localStorage.setItem('affinity_auth_user', JSON.stringify(parsed));
      }
    }
  } catch (e) {}
}

function compressAvatarImageFile(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Le fichier sélectionné n'est pas une image valide."));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        let dataUrl = canvas.toDataURL('image/webp', 0.86);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        }
        if (dataUrl.length > 340000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
        if (dataUrl.length > 340000) {
          return reject(new Error("L'image reste trop lourde même après compression. Choisissez une image plus légère."));
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function triggerProfileAvatarUpload() {
  const input = document.getElementById('myProfileAvatarInput');
  if (input) {
    input.value = '';
    input.click();
  }
}

async function handleProfileAvatarChange(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const active = getActiveProfile();
  if (!active || !active.id) {
    showToast('Aucun profil actif sélectionné.', 'error');
    return;
  }
  if (!file.type || !file.type.startsWith('image/')) {
    showToast('Veuillez sélectionner une image (PNG, JPG, WebP ou GIF).', 'error');
    return;
  }
  try {
    const dataUrl = await compressAvatarImageFile(file, 256);
    const res = await authFetch(`${API_BASE}/api/profiles/${active.id}/avatar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: dataUrl })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || "Erreur lors de l'enregistrement de l'avatar.");
    }
    syncAvatarInLocalState(active.id, json.avatar || dataUrl);
    showToast('Avatar mis à jour avec succès.', 'success');
  } catch (err) {
    console.error('Erreur upload avatar:', err);
    showToast(err.message || "Impossible de mettre à jour l'avatar.", 'error');
  }
}

async function removeProfileAvatar() {
  const active = getActiveProfile();
  if (!active || !active.id) return;
  const confirmed = typeof showAffinityConfirm === 'function'
    ? await showAffinityConfirm('Voulez-vous supprimer votre avatar et revenir à votre initiale ?')
    : true;
  if (!confirmed) return;
  try {
    const res = await authFetch(`${API_BASE}/api/profiles/${active.id}/avatar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: '' })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || "Erreur lors de la suppression de l'avatar.");
    }
    syncAvatarInLocalState(active.id, 'user');
    showToast('Avatar supprimé.', 'success');
  } catch (err) {
    console.error('Erreur suppression avatar:', err);
    showToast(err.message || "Impossible de supprimer l'avatar.", 'error');
  }
}

window.isCustomAvatarUrl = isCustomAvatarUrl;
window.renderAvatarInnerHtml = renderAvatarInnerHtml;
window.applyAvatarToElement = applyAvatarToElement;
window.triggerProfileAvatarUpload = triggerProfileAvatarUpload;
window.handleProfileAvatarChange = handleProfileAvatarChange;
window.removeProfileAvatar = removeProfileAvatar;





