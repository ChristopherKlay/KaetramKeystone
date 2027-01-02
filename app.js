            const BAND_DPS = { band1: 35, band2: 80, band3: 160 };
            let activeTab = 'band1';
            let activeSection = 'home';
            let livePrices = new Map();
            let priceFetchInFlight = new Set();
            let saveCacheTimer = null;
            let refreshDone = false;
            let priceRefreshInProgress = false;
            const CACHE_KEY = 'kaetram-farm-dashboard-exchange-v1';
            const CACHE_TTL_MS = 60 * 60 * 1000;
            const FOOTER_QUOTES = [
                'Who pays over 30$ for a sub?',
                'The wiki knows everything.. I think.',
                "The game isn't developed with AI.. only the tools used to make it!",
                'FOR [Enter meme] WE GRIND!!',
                "It's not broken. It's.. a suggestion.",
                'My highest skills are.. luck and connections.',
                'Combat? What combat? Can you fish that?',
            ];
            let lastFooterQuote = '';

            const sortStateByTab = {
                band1: { key: 'gpPerKill', dir: -1 },
                band2: { key: 'gpPerKill', dir: -1 },
                band3: { key: 'gpPerKill', dir: -1 },
                special: { key: 'gpPerKill', dir: -1 },
                bosses: { key: 'gpPerHour', dir: -1 },
                xp: { key: 'xpPerHour', dir: -1 },
                gathering: { key: 'price', dir: -1 },
                'life-all': { key: 'price', dir: -1 },
                mining: { key: 'price', dir: -1 },
                fishing: { key: 'price', dir: -1 },
                foraging: { key: 'price', dir: -1 },
                lumberjacking: { key: 'price', dir: -1 },
            };

            const COMBAT_COLUMNS = [
                { key: 'item', label: 'Item', type: 'text' },
                { key: 'mob', label: 'Mob', type: 'text' },
                {
                    key: 'mobCombatLevel',
                    label: 'Level',
                    type: 'number',
                    num: true,
                },
                { key: 'chance', label: 'Chance', type: 'number', num: true },
                { key: 'qtyMean', label: 'Amount', type: 'number', num: true },
                {
                    key: 'price',
                    label: 'Price Used',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'gpPerKill',
                    label: 'Per Kill',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'buyQty',
                    label: 'Purchase Quantity',
                    type: 'number',
                    num: true,
                },
            ];

            const GATHERING_COLUMNS = [
                { key: 'item', label: 'Item', type: 'text' },
                { key: 'source', label: 'Source', type: 'text' },
                { key: 'level', label: 'Level', type: 'number', num: true },
                {
                    key: 'xp',
                    label: 'XP per action',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'price',
                    label: 'Sell price used',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'buyQty',
                    label: 'Purchase Quantity',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'lowestAsk',
                    label: 'Lowest offer',
                    type: 'number',
                    num: true,
                },
            ];

            const SPECIAL_COLUMNS = COMBAT_COLUMNS.map((column) =>
                column.key === 'mob' ? { ...column, label: 'Mob' } : column,
            );

            const BOSS_COLUMNS = [
                { key: 'boss', label: 'Boss', type: 'text' },
                {
                    key: 'mobCombatLevel',
                    label: 'Level',
                    type: 'number',
                    num: true,
                },
                { key: 'health', label: 'Health', type: 'number', num: true },
                { key: 'respawn', label: 'Respawn', type: 'number', num: true },
                {
                    key: 'clearTime',
                    label: 'Clear time',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'gpPerKill',
                    label: 'GP per kill',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'gpPerHour',
                    label: 'GP/hour',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'relativeGpPerHour',
                    label: 'Relative GP/h',
                    type: 'number',
                    num: true,
                },
                { key: 'effects', label: 'Effects', type: 'text' },
                { key: 'bestElements', label: 'Best elements', type: 'text' },
            ];

            const XP_FARM_COLUMNS = [
                { key: 'mob', label: 'Mob', type: 'text' },
                {
                    key: 'mobCombatLevel',
                    label: 'Level',
                    type: 'number',
                    num: true,
                },
                { key: 'health', label: 'Health', type: 'number', num: true },
                { key: 'defense', label: 'Defense', type: 'number', num: true },
                { key: 'respawn', label: 'Respawn', type: 'number', num: true },
                {
                    key: 'maxHit',
                    label: 'Max hit est.',
                    type: 'number',
                    num: true,
                },
                {
                    key: 'xpPerHour',
                    label: 'XP/h (1 spawn)',
                    type: 'number',
                    num: true,
                },
                { key: 'effects', label: 'Effects', type: 'text' },
            ];

            /** Raw sortable value for a row and column key. */
            function sortValue(row, key) {
                if (key === 'item') return row.item.name;
                if (key === 'mob')
                    return row.mob ? row.mob.name : row.entry.mobName;
                if (key === 'source') return row.gathered.source;
                if (key === 'skill') return row.gathered.skill;
                if (key === 'level') return row.gathered.level;
                if (key === 'xp') return row.gathered.xp;
                if (key === 'mobCombatLevel')
                    return row.boss
                        ? row.boss.combatLevel
                        : row.mob
                          ? row.mob.combatLevel
                          : row.entry.mobCombatLevel;
                if (key === 'boss') return row.boss.name;
                if (key === 'health')
                    return row.boss ? row.boss.health : row.mob.health;
                if (key === 'defense') return row.mob.defense;
                if (key === 'respawn')
                    return row.boss ? row.boss.respawn : row.mob.respawn;
                if (key === 'effects')
                    return row.boss
                        ? row.boss.effects || ''
                        : row.mob
                          ? row.mob.effects || ''
                          : '';
                if (key === 'bestElements') return row.boss.bestElements || '';
                if (key === 'chance') return row.entry.chance;
                if (key === 'qtyMean') return row.entry.qtyMean;
                if (key === 'buyQty') return row.buyQty;
                if (key === 'lowestAsk') return row.lowestAsk;
                return row[key];
            }

            /** Sort rows in place using the active tab sort state, with nulls last. */
            function sortRows(rows) {
                const state = sortStateByTab[activeTab];
                rows.sort((a, b) => {
                    const va = sortValue(a, state.key);
                    const vb = sortValue(b, state.key);
                    if (va === null && vb === null) return 0;
                    if (va === null) return 1;
                    if (vb === null) return -1;
                    const diff =
                        typeof va === 'string' ? va.localeCompare(vb) : va - vb;
                    return diff * state.dir;
                });
            }

            /** Build sortable header HTML for a column list. */
            function headerHtml(columns) {
                const state = sortStateByTab[activeTab];
                let html = '<tr>';
                for (const column of columns) {
                    const active = state.key === column.key;
                    const arrow = active
                        ? state.dir === -1
                            ? ' <span class="sortArrow">▼</span>'
                            : ' <span class="sortArrow">▲</span>'
                        : '';
                    const ariaSort = active
                        ? state.dir === -1
                            ? 'descending'
                            : 'ascending'
                        : 'none';
                    const cls = column.num ? ' class="num"' : '';
                    html += `<th${cls} aria-sort="${ariaSort}"><button type="button" class="sortBtn" data-sort-key="${column.key}" data-sort-type="${column.type}">${esc(column.label)}${arrow}</button></th>`;
                }
                html += '</tr>';
                return html;
            }

            /** Toggle sort state when a column header is clicked, then re-render. */
            function bindSortButtons(scope) {
                for (const button of scope.querySelectorAll('.sortBtn')) {
                    button.addEventListener('click', () => {
                        const key = button.dataset.sortKey;
                        const state = sortStateByTab[activeTab];
                        if (state.key === key) {
                            state.dir *= -1;
                        } else {
                            state.key = key;
                            state.dir =
                                button.dataset.sortType === 'number' ? -1 : 1;
                        }
                        render();
                    });
                }
            }

            /** Format a gp amount with commas and up to two decimals. */
            function fmt(value) {
                return Number(value).toLocaleString('en-US', {
                    maximumFractionDigits: 2,
                });
            }

            /** Format a whole number of gp. */
            function fmt0(value) {
                return Math.round(Number(value)).toLocaleString('en-US');
            }

            /** Format a chance fraction as a percentage with up to six decimals (trailing zeros trimmed), adding the 1-in-N form for tiny drops. */
            function fmtPercent(chance) {
                const pct = chance * 100;
                if (pct === 0) return '0%';
                const rounded = Number(pct.toFixed(6));
                const percentText =
                    rounded === 0
                        ? `${Number(pct.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 20 })}%`
                        : `${rounded.toLocaleString('en-US', { maximumFractionDigits: 6 })}%`;
                if (chance > 0 && pct < 0.01)
                    return `<span class="chanceMain">${percentText}</span> <span class="chanceOneIn">(1 in ${Math.round(1 / chance).toLocaleString('en-US')})</span>`;
                return percentText;
            }

            /** Escape text for HTML content. */
            function esc(text) {
                return String(text)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
            }

            /** Get the selected sale tax rate. */
            function taxRate() {
                return parseFloat(document.getElementById('taxRate').value);
            }

            /** NPC Clerk value at 20 percent of wiki price, or 0 when the wiki lists no price. */
            function npcPrice(item) {
                return item.wikiPrice === null ? 0 : item.wikiPrice * 0.2;
            }

            /** Current sell price for an item under the selected sell method. Market mode is the top buy offer after tax, and 0 when nobody is buying. The row still lists the item, with a dash as the price. */
            function sellPrice(item) {
                if (document.getElementById('sellMethod').value === 'npc') {
                    return npcPrice(item);
                }
                const live = freshLivePrice(item.slug);
                const bestBuy = live ? live.bestBuy : item.market.bestBuy;
                return bestBuy * (1 - taxRate());
            }

            /** Price table cell HTML. A zero price shows as a muted dash, since there is no buy offer to value the item at in market mode. */
            function priceCellHtml(price) {
                return price > 0
                    ? `<td class="num">${fmt(price)} gp</td>`
                    : '<td class="num priceNone">-</td>';
            }

            /** Current top buy quantity for an item. */
            function buyQuantity(item) {
                const live = freshLivePrice(item.slug);
                return live ? live.bestBuyQty : item.market.bestBuyQty;
            }

            /** Current lowest ask for an item. */
            function lowestAsk(item) {
                const live = freshLivePrice(item.slug);
                return live ? live.lowestAsk : item.market.lowestAsk;
            }

            /** Minimum top buy quantity from the filter input, clamped at zero. */
            function minBuyQuantity() {
                const value = parseInt(
                    document.getElementById('minQty').value,
                    10,
                );
                return Number.isFinite(value) && value > 0 ? value : 0;
            }

            /** Whether an item passes the market quantity filter at current settings. */
            function passesMinQty(item) {
                if (document.getElementById('sellMethod').value !== 'market')
                    return true;
                return buyQuantity(item) >= minBuyQuantity();
            }

            /** Estimated GP per hour from one spawn point for a combat band entry. */
            function gpPerHour(entry, band) {
                const gpPerKill = entry.expectedUnits * bandPrice(entry);
                const killTime =
                    entry.mobHealth > 0 ? entry.mobHealth / BAND_DPS[band] : 0;
                const cycle =
                    entry.respawn === null
                        ? killTime
                        : entry.respawn + killTime;
                return cycle > 0 ? (gpPerKill * 3600) / cycle : 0;
            }

            /** Sell price placeholder used inside gpPerHour through closure-free recompute. */
            let currentPriceBySlug = new Map();

            /** Band price lookup by slug for the current sell settings. */
            function bandPrice(entry) {
                return currentPriceBySlug.get(entry.slug) || 0;
            }

            /** Build price map for current settings. */
            function rebuildPrices() {
                currentPriceBySlug = new Map();
                for (const item of [
                    ...EMBEDDED_DATA.items,
                    ...(EMBEDDED_DATA.bossItems || []),
                ]) {
                    currentPriceBySlug.set(item.slug, sellPrice(item));
                }
            }

            const COMBAT_TABS = [
                'band1',
                'band2',
                'band3',
                'special',
                'bosses',
                'xp',
            ];
            const LIFE_TABS = [
                'life-all',
                'mining',
                'fishing',
                'foraging',
                'lumberjacking',
            ];
            const LIFE_SKILLS = [
                { tab: 'mining', skill: 'Mining', icon: '/skills/mining.png' },
                {
                    tab: 'fishing',
                    skill: 'Fishing',
                    icon: '/skills/fishing.png',
                },
                {
                    tab: 'foraging',
                    skill: 'Foraging',
                    icon: '/skills/foraging.png',
                },
                {
                    tab: 'lumberjacking',
                    skill: 'Lumberjacking',
                    icon: '/skills/lumberjacking.png',
                },
            ];

            /** Show a new random footer quote, never repeating the previous one when alternatives exist. */
            function nextFooterQuote() {
                const pool = FOOTER_QUOTES.filter(
                    (quote) => quote !== lastFooterQuote,
                );
                lastFooterQuote =
                    pool[Math.floor(Math.random() * pool.length)] ||
                    FOOTER_QUOTES[0] ||
                    '';
                document.getElementById('footerQuote').textContent =
                    lastFooterQuote;
            }

            /** Show the home view or the toolkit view and mark the active sidebar and tab buttons. */
            function syncViewUi() {
                document.getElementById('homeView').hidden =
                    activeSection !== 'home';
                document.getElementById('toolsView').hidden = !(
                    activeSection === 'tools' && activeTab === 'damage'
                );
                document.getElementById('routerView').hidden = !(
                    activeSection === 'tools' && activeTab === 'router'
                );
                document.getElementById('skillView').hidden = !(
                    activeSection === 'tools' && activeTab === 'skills'
                );
                document.getElementById('petsView').hidden = !(
                    activeSection === 'infos' && activeTab === 'pets'
                );
                document.getElementById('cosmeticsView').hidden = !(
                    activeSection === 'infos' && activeTab === 'cosmetics'
                );
                document.getElementById('enchantmentsView').hidden = !(
                    activeSection === 'infos' && activeTab === 'enchantments'
                );
                document.getElementById('toolkitView').hidden =
                    activeSection === 'home' ||
                    activeSection === 'tools' ||
                    activeSection === 'infos';
                document.getElementById('combatTabs').hidden =
                    activeSection !== 'combat';
                document.getElementById('lifeTabs').hidden =
                    activeSection !== 'life';
                for (const button of document.querySelectorAll(
                    '.sideSectionHeader',
                )) {
                    const active = button.dataset.section === activeSection;
                    button.classList.toggle('active', active);
                    if (active) {
                        button.setAttribute('aria-current', 'page');
                    } else {
                        button.removeAttribute('aria-current');
                    }
                }
                for (const button of document.querySelectorAll('.sideLeaf')) {
                    const active =
                        button.dataset.section === 'home'
                            ? activeSection === 'home'
                            : button.dataset.section === activeSection &&
                              button.dataset.tab === activeTab;
                    button.classList.toggle('active', active);
                    if (active) {
                        button.setAttribute('aria-current', 'page');
                    } else {
                        button.removeAttribute('aria-current');
                    }
                }
                for (const button of document.querySelectorAll(
                    '#combatTabs button, #lifeTabs button',
                )) {
                    const active =
                        button.dataset.tab === activeTab &&
                        (activeSection === 'combat'
                            ? COMBAT_TABS.includes(activeTab)
                            : activeSection === 'life'
                              ? LIFE_TABS.includes(activeTab)
                              : false);
                    button.classList.toggle('active', active);
                    if (active) {
                        button.setAttribute('aria-current', 'page');
                    } else {
                        button.removeAttribute('aria-current');
                    }
                }
            }

            const HASH_BY_VIEW = {
                'combat:band1': 'combat',
                'combat:band2': 'combat41-80',
                'combat:band3': 'combat81',
                'combat:special': 'elites',
                'combat:bosses': 'bosses',
                'combat:xp': 'xp',
                'life:life-all': 'life',
                'life:mining': 'mining',
                'life:fishing': 'fishing',
                'life:foraging': 'foraging',
                'life:lumberjacking': 'lumberjacking',
                'infos:pets': 'pets',
                'infos:cosmetics': 'cosmetics',
                'infos:enchantments': 'enchantments',
                'tools:damage': 'damage',
                'tools:skills': 'skilltree',
                'tools:router': 'progression',
            };
            const VIEW_BY_HASH = {
                home: ['home'],
                overview: ['home'],
                combat: ['combat', 'band1'],
                'combat-farming': ['combat', 'band1'],
                combat40: ['combat', 'band1'],
                'combat-40': ['combat', 'band1'],
                'combat-40-and-below': ['combat', 'band1'],
                band1: ['combat', 'band1'],
                'combat41-80': ['combat', 'band2'],
                'combat-41-80': ['combat', 'band2'],
                band2: ['combat', 'band2'],
                combat81: ['combat', 'band3'],
                'combat-81': ['combat', 'band3'],
                band3: ['combat', 'band3'],
                elites: ['combat', 'special'],
                elite: ['combat', 'special'],
                special: ['combat', 'special'],
                bosses: ['combat', 'bosses'],
                boss: ['combat', 'bosses'],
                xp: ['combat', 'xp'],
                'xp-farming': ['combat', 'xp'],
                life: ['life', 'life-all'],
                'life-skilling': ['life', 'life-all'],
                'life-skills': ['life', 'life-all'],
                'life-all': ['life', 'life-all'],
                mining: ['life', 'mining'],
                fishing: ['life', 'fishing'],
                foraging: ['life', 'foraging'],
                lumberjacking: ['life', 'lumberjacking'],
                pets: ['infos', 'pets'],
                'pet-list': ['infos', 'pets'],
                petlist: ['infos', 'pets'],
                cosmetics: ['infos', 'cosmetics'],
                cosmetic: ['infos', 'cosmetics'],
                enchantments: ['infos', 'enchantments'],
                enchantment: ['infos', 'enchantments'],
                enchanting: ['infos', 'enchantments'],
                damage: ['tools', 'damage'],
                'damage-calculator': ['tools', 'damage'],
                calculator: ['tools', 'damage'],
                skilltree: ['tools', 'skills'],
                'skill-tree': ['tools', 'skills'],
                'skill-tree-planner': ['tools', 'skills'],
                skills: ['tools', 'skills'],
                planner: ['tools', 'skills'],
                progression: ['tools', 'router'],
                'progression-guide': ['tools', 'router'],
                router: ['tools', 'router'],
                guide: ['tools', 'router'],
            };
            /** Hash name for a section and tab, with home for the overview page. */
            function hashForView(section, tab) {
                if (section === 'home') return 'home';
                return HASH_BY_VIEW[section + ':' + tab] || 'home';
            }
            /** Section and tab named by a URL hash, with null for an unknown hash and the home view for an empty one. */
            function viewForHash(hash) {
                let key = hash.replace(/^#\/?/, '').trim().toLowerCase();
                try {
                    key = decodeURIComponent(key);
                } catch {
                    // Keep the raw hash text when it is not valid encoding.
                }
                if (!key) return ['home'];
                return VIEW_BY_HASH[key] || null;
            }
            /** Apply the view named by the URL hash on load and on history navigation, without pushing a new history entry. */
            function applyHashView() {
                const view = viewForHash(window.location.hash);
                if (!view) return;
                const section = view[0];
                const tab = view[1];
                if (section === activeSection && (!tab || tab === activeTab))
                    return;
                setView(section, tab, false);
            }

            /** Open a section, optionally selecting one of its data tabs, then render it and update the URL hash for sharing. */
            function setView(section, tab, updateHash = true) {
                activeSection = section;
                if (tab) activeTab = tab;
                nextFooterQuote();
                syncViewUi();
                render();
                if (updateHash) {
                    const target =
                        '#' + hashForView(section, tab || activeTab);
                    if (window.location.hash !== target) {
                        window.history.pushState(null, '', target);
                    }
                }
                window.scrollTo({ top: 0 });
                for (const id of [
                    'homeView',
                    'toolsView',
                    'petsView',
                    'cosmeticsView',
                    'enchantmentsView',
                    'skillView',
                    'routerView',
                    'tableWrap',
                ]) {
                    const el = document.getElementById(id);
                    el.classList.remove('enter');
                    void el.offsetWidth;
                    el.classList.add('enter');
                }
            }

            /** Open a sidebar section at its current tab, or at its default tab. */
            function openSection(section) {
                if (section === 'combat') {
                    setView(
                        'combat',
                        COMBAT_TABS.includes(activeTab) ? activeTab : 'band1',
                    );
                } else if (section === 'life') {
                    setView(
                        'life',
                        LIFE_TABS.includes(activeTab) ? activeTab : 'life-all',
                    );
                } else if (section === 'infos') {
                    setView(
                        'infos',
                        activeTab === 'cosmetics'
                            ? 'cosmetics'
                            : activeTab === 'enchantments'
                              ? 'enchantments'
                              : 'pets',
                    );
                } else if (section === 'tools') {
                    setView('tools', 'damage');
                } else {
                    setView('home');
                }
            }

            /** Render the active tab table. */
            function render() {
                syncViewUi();
                document.getElementById('minQty').disabled =
                    document.getElementById('sellMethod').value !== 'market';
                document.getElementById('bossClearWrap').hidden =
                    activeTab !== 'bosses';
                document
                    .getElementById('toolkitView')
                    .classList.toggle('noPrices', activeTab === 'xp');
                if (
                    activeSection === 'home' ||
                    activeSection === 'tools' ||
                    activeSection === 'infos'
                )
                    return;
                rebuildPrices();
                const search = document
                    .getElementById('searchBox')
                    .value.trim()
                    .toLowerCase();
                const wrap = document.getElementById('tableWrap');
                if (activeTab === 'special') {
                    renderSpecial(wrap, search);
                } else if (activeTab === 'bosses') {
                    renderBosses(wrap, search);
                } else if (activeTab === 'xp') {
                    renderXpFarm(wrap, search);
                } else if (LIFE_TABS.includes(activeTab)) {
                    renderLifeSkills(wrap, search);
                } else {
                    renderCombat(wrap, search);
                }
                bindSortButtons(wrap);
                updateRefreshButton();
            }

            /** Wiki sprite icon HTML for an item or mob, empty when no sprite path is stored. */
            function iconHtml(spritePath) {
                if (!spritePath) return '';
                const src = spritePath.startsWith('http')
                    ? spritePath
                    : 'https://wiki.kaetram.com' + spritePath;
                return `<img class="icon" src="${esc(src)}" alt="" loading="lazy">`;
            }

            /** Badge HTML for special mob classifications on a combat row. */
            function mobBadges(entry) {
                const badges = [];
                if (entry.difficulty === 'elite')
                    badges.push('<span class="badge elite">ELITE</span>');
                if (entry.spawnedOnly && entry.spawnedByName) {
                    const label = `SPAWNED BY ${esc(entry.spawnedByName.toUpperCase())}`;
                    badges.push(
                        entry.spawnedByHref
                            ? `<a class="badge spawned" href="https://wiki.kaetram.com${esc(entry.spawnedByHref)}" target="_blank" rel="noopener noreferrer">${label}</a>`
                            : `<span class="badge spawned">${label}</span>`,
                    );
                }
                if (entry.respawn === null && !entry.spawnedOnly)
                    badges.push(
                        '<span class="badge norespawn">NO RESPAWN LISTED</span>',
                    );
                return badges.length
                    ? '<div class="nameBadges">' + badges.join(' ') + '</div>'
                    : '';
            }

            /** Render a combat band table. */
            function renderCombat(wrap, search) {
                const rows = [];
                for (const item of EMBEDDED_DATA.items) {
                    const entry = item.bands[activeTab];
                    if (!entry) continue;
                    const price = currentPriceBySlug.get(item.slug) || 0;
                    if (!passesMinQty(item)) continue;
                    if (
                        search &&
                        !`${item.name} ${entry.mobName}`
                            .toLowerCase()
                            .includes(search)
                    )
                        continue;
                    rows.push({
                        item,
                        entry,
                        price,
                        gpPerKill: entry.expectedUnits * price,
                        gpPerHour: gpPerHour(
                            { ...entry, slug: item.slug },
                            activeTab,
                        ),
                        buyQty: buyQuantity(item),
                        lowestAsk: lowestAsk(item),
                    });
                }
                sortRows(rows);
                let html = '<table><thead>';
                html += headerHtml(COMBAT_COLUMNS);
                html += '</tr></thead><tbody>';
                for (const row of rows.slice(0, 60)) {
                    const wikiItem = `https://wiki.kaetram.com/items/${row.item.slug}/`;
                    const wikiMob = `https://wiki.kaetram.com/mobs/${row.entry.mobSlug}/`;
                    html += `<tr><td><div class="nameCell">${iconHtml(row.item.iconUrl || row.item.sprite)}<div class="nameText"><a href="${wikiItem}" data-exchange-slug="${row.item.slug}" target="_blank" rel="noopener noreferrer">${esc(row.item.name)}</a></div></div></td>`;
                    html += `<td><div class="nameCell">${iconHtml(row.entry.mobSprite)}<div class="nameText"><a href="${wikiMob}" target="_blank" rel="noopener noreferrer">${esc(row.entry.mobName)}</a>${mobBadges(row.entry)}</div></div></td>`;
                    html += `<td class="num">${fmt0(row.entry.mobCombatLevel)}</td>`;
                    html += `<td class="num">${fmtPercent(row.entry.chance)}</td>`;
                    html += `<td class="num">${fmt(row.entry.qtyMean)}</td>`;
                    html += `${priceCellHtml(row.price)}`;
                    html += `<td class="num">${fmt(row.gpPerKill)} gp</td>`;
                    html += `<td class="num">${fmt0(buyQuantity(row.item))}</td></tr>`;
                }
                html += '</tbody></table>';
                if (rows.length === 0)
                    html +=
                        '<p class="note">No items match the current filters.</p>';
                wrap.innerHTML = html;
            }

            /** Render elites and spawned-only mobs in a separate smaller table. */
            function renderSpecial(wrap, search) {
                const byKey = new Map();
                for (const item of EMBEDDED_DATA.items) {
                    const price = currentPriceBySlug.get(item.slug) || 0;
                    if (!passesMinQty(item)) continue;
                    for (const band of ['band1', 'band2', 'band3']) {
                        const entry = item.bands[band];
                        if (!entry) continue;
                        if (
                            entry.difficulty !== 'elite' &&
                            !entry.spawnedOnly &&
                            entry.respawn !== null
                        )
                            continue;
                        if (
                            search &&
                            !`${item.name} ${entry.mobName}`
                                .toLowerCase()
                                .includes(search)
                        )
                            continue;
                        const row = {
                            item,
                            entry,
                            price,
                            gpPerKill: entry.expectedUnits * price,
                            gpPerHour: gpPerHour(
                                { ...entry, slug: item.slug },
                                band,
                            ),
                            buyQty: buyQuantity(item),
                            lowestAsk: lowestAsk(item),
                        };
                        const key = `${item.slug}|${entry.mobSlug}`;
                        const existing = byKey.get(key);
                        if (!existing || row.gpPerHour > existing.gpPerHour)
                            byKey.set(key, row);
                    }
                }
                const rows = [...byKey.values()];
                sortRows(rows);
                let html =
                    '<p class="note">Elite difficulty mobs, mobs that only spawn from another mob or resource with no normal region spawns, and mobs with no respawn delay listed on their wiki page. Spawned-only mobs show their spawner instead of the no-respawn tag.</p>';
                html += '<table><thead>';
                html += headerHtml(SPECIAL_COLUMNS);
                html += '</tr></thead><tbody>';
                for (const row of rows.slice(0, 60)) {
                    const wikiItem = `https://wiki.kaetram.com/items/${row.item.slug}/`;
                    const wikiMob = `https://wiki.kaetram.com/mobs/${row.entry.mobSlug}/`;
                    html += `<tr><td><div class="nameCell">${iconHtml(row.item.iconUrl || row.item.sprite)}<div class="nameText"><a href="${wikiItem}" data-exchange-slug="${row.item.slug}" target="_blank" rel="noopener noreferrer">${esc(row.item.name)}</a></div></div></td>`;
                    html += `<td><div class="nameCell">${iconHtml(row.entry.mobSprite)}<div class="nameText"><a href="${wikiMob}" target="_blank" rel="noopener noreferrer">${esc(row.entry.mobName)}</a>${mobBadges(row.entry)}</div></div></td>`;
                    html += `<td class="num">${fmt0(row.entry.mobCombatLevel)}</td>`;
                    html += `<td class="num">${fmtPercent(row.entry.chance)}</td>`;
                    html += `<td class="num">${fmt(row.entry.qtyMean)}</td>`;
                    html += `${priceCellHtml(row.price)}`;
                    html += `<td class="num">${fmt(row.gpPerKill)} gp</td>`;
                    html += `<td class="num">${fmt0(buyQuantity(row.item))}</td></tr>`;
                }
                html += '</tbody></table>';
                if (rows.length === 0)
                    html +=
                        '<p class="note">No elite or special-spawn items match the current filters.</p>';
                wrap.innerHTML = html;
            }

            /** Render high-HP, low-defense, low-damage farmable mobs ranked by one-spawn XP per hour. */
            function renderXpFarm(wrap, search) {
                const rows = [];
                for (const mob of EMBEDDED_DATA.xpMobs || []) {
                    if (
                        search &&
                        !`${mob.name} ${mob.effects || ''}`
                            .toLowerCase()
                            .includes(search)
                    )
                        continue;
                    const band =
                        mob.combatLevel <= 40
                            ? 'band1'
                            : mob.combatLevel <= 80
                              ? 'band2'
                              : 'band3';
                    const ttk = mob.health / BAND_DPS[band];
                    const xpPerHour = (mob.health * 3600) / (mob.respawn + ttk);
                    rows.push({ mob, xpPerHour, ttk });
                }
                sortRows(rows);
                let html =
                    '<p class="note">Farmable mobs with normal spawns, at least 30 HP, Defense level at most 55, and estimated max hit at most 200. XP/h (1 spawn) assumes one spawn point, total XP per kill equal to mob health, and kill time from mob health at the reference DPS for its combat band (35, 80, or 160).</p>';
                html += '<table><thead>';
                html += headerHtml(XP_FARM_COLUMNS);
                html += '</tr></thead><tbody>';
                for (const row of rows.slice(0, 60)) {
                    const wikiMob = `https://wiki.kaetram.com/mobs/${row.mob.slug}/`;
                    html += `<tr><td><div class="nameCell">${iconHtml(row.mob.sprite)}<div class="nameText"><a href="${wikiMob}" target="_blank" rel="noopener noreferrer">${esc(row.mob.name)}</a></div></div></td>`;
                    html += `<td class="num">${fmt0(row.mob.combatLevel)}</td>`;
                    html += `<td class="num">${fmt0(row.mob.health)}</td>`;
                    html += `<td class="num">${fmt0(row.mob.defense)}</td>`;
                    html += `<td class="num">${fmt0(row.mob.respawn)}s</td>`;
                    html += `<td class="num">${fmt0(row.mob.maxHit)}</td>`;
                    html += `<td class="num">${fmt0(row.xpPerHour)} xp</td>`;
                    html += `<td>${esc(row.mob.effects || '-')}</td></tr>`;
                }
                html += '</tbody></table>';
                if (rows.length === 0)
                    html +=
                        '<p class="note">No XP farming mobs match the current filters.</p>';
                wrap.innerHTML = html;
            }

            /** Render farmable bosses with GP per hour from clear time plus respawn. */
            function renderBosses(wrap, search) {
                const itemBySlug = new Map();
                for (const item of [
                    ...EMBEDDED_DATA.items,
                    ...(EMBEDDED_DATA.bossItems || []),
                ])
                    itemBySlug.set(item.slug, item);
                const clearInput = parseFloat(
                    document.getElementById('bossClearTime').value,
                );
                const rows = [];
                for (const boss of EMBEDDED_DATA.bosses || []) {
                    let gpPerKill = 0;
                    const itemNames = [];
                    for (const drop of boss.drops) {
                        const item = itemBySlug.get(drop.itemSlug);
                        if (!item || !passesMinQty(item)) continue;
                        gpPerKill +=
                            drop.expectedUnits *
                            (currentPriceBySlug.get(drop.itemSlug) || 0);
                        itemNames.push(item.name);
                    }
                    if (
                        search &&
                        !`${boss.name} ${boss.effects || ''} ${boss.bestElements || ''} ${itemNames.join(' ')}`
                            .toLowerCase()
                            .includes(search)
                    )
                        continue;
                    const band =
                        boss.combatLevel <= 40
                            ? 'band1'
                            : boss.combatLevel <= 80
                              ? 'band2'
                              : 'band3';
                    const autoClear =
                        boss.health > 0 ? boss.health / BAND_DPS[band] : 0;
                    const clearTime =
                        Number.isFinite(clearInput) && clearInput > 0
                            ? clearInput
                            : autoClear;
                    const cycle =
                        clearTime + (boss.respawn === null ? 0 : boss.respawn);
                    const gpPerHour =
                        cycle > 0 ? (gpPerKill * 3600) / cycle : 0;
                    rows.push({ boss, gpPerKill, gpPerHour, clearTime });
                }
                const maxGpPerHour = rows.reduce(
                    (max, row) => Math.max(max, row.gpPerHour),
                    0,
                );
                for (const row of rows)
                    row.relativeGpPerHour =
                        maxGpPerHour > 0
                            ? (row.gpPerHour * 100) / maxGpPerHour
                            : 0;
                sortRows(rows);
                let html =
                    '<p class="note">Farmable bosses with combat stats and a respawn delay. GP per kill sums expected sell value over all drop rows at the selected sell method. GP/hour divides GP per kill by clear time plus respawn, times 3600. Relative GP/h shows each boss as a percentage of the best GP/hour boss under the current clear time and filters. Clear time 0 estimates kill time from boss health at the band reference DPS. Effects lists concise Behaviour effects such as stationary behaviour and stat drains, and Best elements lists each boss positive elemental affinities, where positive means more damage taken.</p>';
                html += '<table><thead>';
                html += headerHtml(BOSS_COLUMNS);
                html += '</tr></thead><tbody>';
                for (const row of rows.slice(0, 60)) {
                    const wikiBoss = `https://wiki.kaetram.com/bosses/${row.boss.slug}/`;
                    html += `<tr><td><div class="nameCell">${iconHtml(row.boss.sprite)}<div class="nameText"><a href="${wikiBoss}" target="_blank" rel="noopener noreferrer">${esc(row.boss.name)}</a></div></div></td>`;
                    html += `<td class="num">${fmt0(row.boss.combatLevel)}</td>`;
                    html += `<td class="num">${fmt0(row.boss.health)}</td>`;
                    html += `<td class="num">${row.boss.respawn === null ? '-' : fmt0(row.boss.respawn) + 's'}</td>`;
                    html += `<td class="num">${fmt(row.clearTime)}s</td>`;
                    html += `<td class="num">${fmt(row.gpPerKill)} gp</td>`;
                    html += `<td class="num">${fmt0(row.gpPerHour)} gp</td>`;
                    html += `<td class="num">${fmt(row.relativeGpPerHour)}%</td>`;
                    html += `<td>${esc(row.boss.effects || '-')}</td>`;
                    html += `<td>${esc(row.boss.bestElements || '-')}</td></tr>`;
                }
                html += '</tbody></table>';
                if (rows.length === 0)
                    html +=
                        '<p class="note">No bosses match the current filters.</p>';
                wrap.innerHTML = html;
            }

            /** Gathered rows for one life skill under the current filters. */
            function lifeSkillRows(skillName, search) {
                const rows = [];
                for (const item of EMBEDDED_DATA.items) {
                    for (const gathered of item.gathered) {
                        if (gathered.skill !== skillName) continue;
                        const price = currentPriceBySlug.get(item.slug) || 0;
                        if (!passesMinQty(item)) continue;
                        if (
                            search &&
                            !`${item.name} ${gathered.source}`
                                .toLowerCase()
                                .includes(search)
                        )
                            continue;
                        rows.push({
                            item,
                            gathered,
                            price,
                            buyQty: buyQuantity(item),
                            lowestAsk: lowestAsk(item),
                        });
                    }
                }
                sortRows(rows);
                return rows;
            }

            /** Heading and table HTML for one life skill. */
            function lifeSkillTableHtml(skillName, search) {
                const skill = LIFE_SKILLS.find(
                    (entry) => entry.skill === skillName,
                );
                const rows = lifeSkillRows(skillName, search);
                let html = `<h2 class="skillTableTitle">${iconHtml(skill ? skill.icon : '')}${esc(skillName)}</h2>`;
                html += '<table><thead>';
                html += headerHtml(GATHERING_COLUMNS);
                html += '</tr></thead><tbody>';
                for (const row of rows.slice(0, 80)) {
                    const wikiItem = `https://wiki.kaetram.com/items/${row.item.slug}/`;
                    html += `<tr><td><div class="nameCell">${iconHtml(row.item.iconUrl || row.item.sprite)}<div class="nameText"><a href="${wikiItem}" data-exchange-slug="${row.item.slug}" target="_blank" rel="noopener noreferrer">${esc(row.item.name)}</a></div></div></td>`;
                    html += `<td>${esc(row.gathered.source)}</td>`;
                    html += `<td class="num">${row.gathered.level}</td><td class="num">${row.gathered.xp}</td>`;
                    html += `${priceCellHtml(row.price)}`;
                    html += `<td class="num">${fmt0(buyQuantity(row.item))}</td>`;
                    const ask = lowestAsk(row.item);
                    html += `<td class="num">${ask === null ? '-' : fmt0(ask) + ' gp'}</td></tr>`;
                }
                html += '</tbody></table>';
                if (rows.length === 0)
                    html +=
                        '<p class="note">No gathered items match the current filters.</p>';
                return html;
            }

            /** Render the life skill tables. The life-all tab stacks one table per skill. */
            function renderLifeSkills(wrap, search) {
                if (activeTab === 'life-all') {
                    let html =
                        '<p class="note">Life Skilling tables split by skill. Each table ranks gathered items by sell price per item under the current filters, because yield per action and depletion time vary by resource.</p>';
                    for (const entry of LIFE_SKILLS)
                        html += lifeSkillTableHtml(entry.skill, search);
                    wrap.innerHTML = html;
                    return;
                }
                const entry = LIFE_SKILLS.find(
                    (lifeSkill) => lifeSkill.tab === activeTab,
                );
                wrap.innerHTML = lifeSkillTableHtml(
                    entry ? entry.skill : 'Mining',
                    search,
                );
            }

            /** Load cached live prices from local storage, dropping entries older than the cache TTL. */
            function loadCachedPrices() {
                try {
                    const raw = localStorage.getItem(CACHE_KEY);
                    if (!raw) return;
                    const parsed = JSON.parse(raw);
                    if (
                        !parsed ||
                        typeof parsed.entries !== 'object' ||
                        parsed.entries === null
                    )
                        return;
                    for (const [slug, entry] of Object.entries(
                        parsed.entries,
                    )) {
                        if (
                            !entry ||
                            typeof entry.bestBuy !== 'number' ||
                            typeof entry.bestBuyQty !== 'number'
                        )
                            continue;
                        const fetchedAt =
                            typeof entry.fetchedAt === 'number'
                                ? entry.fetchedAt
                                : parsed.timestamp;
                        if (
                            !Number.isFinite(fetchedAt) ||
                            Date.now() - fetchedAt >= CACHE_TTL_MS
                        )
                            continue;
                        const lowestAsk =
                            typeof entry.lowestAsk === 'number'
                                ? entry.lowestAsk
                                : null;
                        const buyOffers = Array.isArray(entry.buyOffers)
                            ? entry.buyOffers.filter(
                                  (offer) =>
                                      offer && typeof offer.price === 'number',
                              )
                            : [];
                        const sellOffers = Array.isArray(entry.sellOffers)
                            ? entry.sellOffers.filter(
                                  (offer) =>
                                      offer && typeof offer.price === 'number',
                              )
                            : [];
                        livePrices.set(slug, {
                            bestBuy: entry.bestBuy,
                            bestBuyQty: entry.bestBuyQty,
                            buyOffers,
                            sellOffers,
                            lowestAsk,
                            fetchedAt,
                        });
                    }
                } catch {
                    return;
                }
            }

            /** Live entry for a slug only while it is younger than the cache TTL. Stale entries are dropped. */
            function freshLivePrice(slug) {
                const entry = livePrices.get(slug);
                if (!entry) return undefined;
                if (
                    typeof entry.fetchedAt === 'number' &&
                    Date.now() - entry.fetchedAt < CACHE_TTL_MS
                )
                    return entry;
                livePrices.delete(slug);
                return undefined;
            }

            /** Store current live prices in local storage for reuse within the cache TTL. */
            function saveCachedPrices() {
                try {
                    for (const slug of [...livePrices.keys()])
                        freshLivePrice(slug);
                    localStorage.setItem(
                        CACHE_KEY,
                        JSON.stringify({
                            timestamp: Date.now(),
                            entries: Object.fromEntries(livePrices),
                        }),
                    );
                } catch {
                    // Storage can be unavailable on file or private mode. Snapshot prices remain the fallback.
                }
            }

            /** Persist live prices after single-item fetches, debounced. */
            function scheduleSaveCachedPrices() {
                if (saveCacheTimer) clearTimeout(saveCacheTimer);
                saveCacheTimer = setTimeout(saveCachedPrices, 300);
            }

            /** Fetch live offers for one item key through the public API. */
            async function fetchLiveItem(item) {
                if (!item.itemKey) return;
                try {
                    const response = await fetch(
                        `https://api.kaetram.com/api/v1/exchange/item/${encodeURIComponent(item.itemKey)}`,
                        { headers: { Accept: 'application/json' } },
                    );
                    if (!response.ok) return;
                    const data = await response.json();
                    const buys = Array.isArray(data.buyOffers)
                        ? data.buyOffers
                        : [];
                    const sells = Array.isArray(data.sellOffers)
                        ? data.sellOffers
                        : [];
                    const bestBuy = buys.reduce(
                        (max, offer) => Math.max(max, offer.price || 0),
                        0,
                    );
                    const bestBuyQty = buys
                        .filter((offer) => offer.price === bestBuy)
                        .reduce(
                            (sum, offer) => sum + (offer.totalQuantity || 0),
                            0,
                        );
                    const lowestAsk = sells.length
                        ? Math.min(
                              ...sells.map((offer) => offer.price || Infinity),
                          )
                        : null;
                    const buyOffers = buys
                        .map((offer) => ({
                            price: offer.price || 0,
                            totalQuantity: offer.totalQuantity || 0,
                            orderCount: offer.orderCount || 0,
                        }))
                        .sort((a, b) => b.price - a.price);
                    const sellOffers = sells
                        .map((offer) => ({
                            price: offer.price || 0,
                            totalQuantity: offer.totalQuantity || 0,
                            orderCount: offer.orderCount || 0,
                        }))
                        .sort((a, b) => a.price - b.price);
                    livePrices.set(item.slug, {
                        bestBuy,
                        bestBuyQty,
                        buyOffers,
                        sellOffers,
                        lowestAsk,
                        fetchedAt: Date.now(),
                    });
                } catch {
                    // Keep the snapshot price when live fetch fails.
                }
            }

            /** Enable the refresh button when any visible item has no fresh live price. */
            function updateRefreshButton() {
                const button = document.getElementById('refreshButton');
                if (!button || priceRefreshInProgress) return;
                const items = visibleRefreshItems();
                let stale = items.length === 0;
                let soonest = CACHE_TTL_MS;
                for (const item of items) {
                    const entry = freshLivePrice(item.slug);
                    if (!entry) {
                        stale = true;
                        break;
                    }
                    const remaining =
                        CACHE_TTL_MS - (Date.now() - entry.fetchedAt);
                    if (remaining < soonest) soonest = remaining;
                }
                button.disabled = !stale;
                button.textContent = stale
                    ? 'Refresh live prices'
                    : `Refresh live prices (${Math.max(1, Math.ceil(soonest / 60000))} min)`;
            }

            /** Items currently rendered in the table wrap, plus boss drop items on the bosses tab. */
            function visibleRefreshItems() {
                const slugs = new Set();
                for (const el of document.querySelectorAll(
                    '#tableWrap [data-exchange-slug]',
                ))
                    slugs.add(el.dataset.exchangeSlug);
                if (activeTab === 'bosses') {
                    for (const boss of EMBEDDED_DATA.bosses || [])
                        for (const drop of boss.drops) slugs.add(drop.itemSlug);
                }
                const items = [];
                for (const slug of slugs) {
                    const item = exchangeItemData(slug);
                    if (item && item.itemKey) items.push(item);
                }
                return items;
            }

            /** Refresh live prices for the current view with limited concurrency. */
            async function refreshLivePrices() {
                const button = document.getElementById('refreshButton');
                const status = document.getElementById('statusLine');
                const progress = document.getElementById('refreshProgress');
                if (priceRefreshInProgress) return;
                priceRefreshInProgress = true;
                button.disabled = true;
                progress.hidden = false;
                progress.value = 0;
                const items = visibleRefreshItems();
                let nextIndex = 0;
                let doneCount = 0;
                /** Run one refresh lane. */
                async function lane() {
                    while (nextIndex < items.length) {
                        const item = items[nextIndex];
                        nextIndex++;
                        await fetchLiveItem(item);
                        doneCount++;
                        progress.value = Math.round(
                            (doneCount / items.length) * 100,
                        );
                        status.textContent = `Refreshing live prices ${doneCount} of ${items.length}...`;
                    }
                }
                await Promise.all([
                    lane(),
                    lane(),
                    lane(),
                    lane(),
                    lane(),
                    lane(),
                ]);
                refreshDone = true;
                progress.hidden = true;
                priceRefreshInProgress = false;
                saveCachedPrices();
                if (items.length === 0) {
                    status.textContent =
                        'No priced items to refresh in this view. Snapshot prices remain in use.';
                } else {
                    status.textContent = `Live prices refreshed ${new Date().toLocaleString()} for ${livePrices.size} items and cached for ${CACHE_TTL_MS / 60000} minutes. Snapshot was built ${EMBEDDED_DATA.generatedAt}.`;
                }
                updateRefreshButton();
                render();
            }

            let exchangeItemBySlug = null;

            /** Item lookup across regular and boss-only items for exchange tooltips. */
            function exchangeItemData(slug) {
                if (!exchangeItemBySlug) {
                    exchangeItemBySlug = new Map();
                    for (const item of [
                        ...EMBEDDED_DATA.items,
                        ...(EMBEDDED_DATA.bossItems || []),
                    ])
                        exchangeItemBySlug.set(item.slug, item);
                }
                return exchangeItemBySlug.get(slug);
            }

            /** Position the exchange tooltip near a pointer position, flipping near viewport edges. */
            function positionExchangeTip(x, y) {
                const tip = document.getElementById('exchangeTip');
                const pad = 12;
                const rect = tip.getBoundingClientRect();
                let left = x + 14;
                let top = y + 14;
                if (left + rect.width > window.innerWidth - pad)
                    left = Math.max(pad, x - rect.width - 14);
                if (top + rect.height > window.innerHeight - pad)
                    top = Math.max(pad, y - rect.height - 14);
                tip.style.left = `${left}px`;
                tip.style.top = `${top}px`;
            }

            /** Show the full exchange order book for an item near the pointer. */
            function showExchangeTip(slug, x, y) {
                const item = exchangeItemData(slug);
                if (!item) return;
                const live = freshLivePrice(slug);
                const market = item.market || {};
                const hasLiveOffers =
                    live &&
                    ((live.buyOffers || []).length ||
                        (live.sellOffers || []).length);
                const buyOffers = [
                    ...(hasLiveOffers
                        ? live.buyOffers
                        : market.buyOffers || []),
                ].sort((a, b) => b.price - a.price);
                const sellOffers = [
                    ...(hasLiveOffers
                        ? live.sellOffers
                        : market.sellOffers || []),
                ].sort((a, b) => a.price - b.price);
                const section = (title, rows) => {
                    if (!rows.length)
                        return `<div class="extSection">${title}</div><p class="note">None</p>`;
                    const body = rows
                        .map(
                            (offer) =>
                                `<tr><td class="num">${fmt0(offer.price)} gp</td><td class="num">${fmt0(offer.totalQuantity)}</td><td class="num">${fmt0(offer.orderCount)}</td></tr>`,
                        )
                        .join('');
                    return `<div class="extSection">${title}</div><table><thead><tr><th>Price</th><th>Qty</th><th>Orders</th></tr></thead><tbody>${body}</tbody></table>`;
                };
                const tip = document.getElementById('exchangeTip');
                tip.innerHTML = `<h4>${esc(item.name)} <small>(${esc(item.itemKey || item.slug)})</small></h4>${section('Buy offers', buyOffers)}${section('Sell offers', sellOffers)}<div class="extSource">${hasLiveOffers ? 'Live' : 'Snapshot'} exchange data</div>`;
                tip.hidden = false;
                positionExchangeTip(x, y);
            }

            /** Hide the exchange tooltip. */
            function hideExchangeTip() {
                document.getElementById('exchangeTip').hidden = true;
            }

            /** Wire up controls. */
            function init() {
                nextFooterQuote();
                document.getElementById('builtAt').textContent =
                    EMBEDDED_DATA.generatedAt;
                document.getElementById('sourceUpdated').textContent = new Date(
                    EMBEDDED_DATA.generatedAt,
                ).toLocaleString();
                for (const button of document.querySelectorAll(
                    '[data-section]',
                )) {
                    button.addEventListener('click', () => {
                        if (button.dataset.tab) {
                            setView(button.dataset.section, button.dataset.tab);
                        } else {
                            openSection(button.dataset.section);
                        }
                    });
                }
                for (const button of document.querySelectorAll(
                    '#combatTabs button, #lifeTabs button',
                )) {
                    button.addEventListener('click', () => {
                        setView(
                            activeSection === 'life' ? 'life' : 'combat',
                            button.dataset.tab,
                        );
                    });
                }
                document
                    .getElementById('sellMethod')
                    .addEventListener('change', render);
                document
                    .getElementById('taxRate')
                    .addEventListener('change', render);
                document
                    .getElementById('minQty')
                    .addEventListener('input', render);
                document
                    .getElementById('bossClearTime')
                    .addEventListener('input', render);
                document
                    .getElementById('searchBox')
                    .addEventListener('input', render);
                const heroLogo = document.getElementById('heroLogo');
                heroLogo.addEventListener('click', () => setView('home'));
                heroLogo.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setView('home');
                    }
                });
                const navToggle = document.getElementById('navToggle');
                const sidebar = document.querySelector('.sidebar');
                const navBackdrop = document.getElementById('navBackdrop');
                /** Set the mobile navigation drawer open or closed and sync the burger button, backdrop, and scroll lock. */
                function setNavOpen(open) {
                    sidebar.classList.toggle('open', open);
                    navToggle.classList.toggle('open', open);
                    navBackdrop.classList.toggle('open', open);
                    document.body.classList.toggle('navOpen', open);
                    navToggle.setAttribute('aria-expanded', String(open));
                    navToggle.setAttribute(
                        'aria-label',
                        open ? 'Close navigation menu' : 'Open navigation menu',
                    );
                }
                navBackdrop.addEventListener('click', () => setNavOpen(false));
                navToggle.addEventListener('click', () =>
                    setNavOpen(!sidebar.classList.contains('open')),
                );
                sidebar.addEventListener('click', (event) => {
                    if (event.target.closest('button')) setNavOpen(false);
                });
                document.addEventListener('keydown', (event) => {
                    if (
                        event.key === 'Escape' &&
                        sidebar.classList.contains('open')
                    ) {
                        setNavOpen(false);
                        navToggle.focus();
                    }
                });
                document
                    .getElementById('refreshButton')
                    .addEventListener('click', refreshLivePrices);
                document.addEventListener('mouseover', (event) => {
                    const target = event.target.closest
                        ? event.target.closest('[data-exchange-slug]')
                        : null;
                    if (!target) return;
                    const item = exchangeItemData(target.dataset.exchangeSlug);
                    if (
                        item &&
                        !freshLivePrice(item.slug) &&
                        !priceFetchInFlight.has(item.slug)
                    ) {
                        priceFetchInFlight.add(item.slug);
                        fetchLiveItem(item)
                            .then(() => scheduleSaveCachedPrices())
                            .finally(() =>
                                priceFetchInFlight.delete(item.slug),
                            );
                    }
                    showExchangeTip(
                        target.dataset.exchangeSlug,
                        event.clientX,
                        event.clientY,
                    );
                });
                document.addEventListener('mousemove', (event) => {
                    const tip = document.getElementById('exchangeTip');
                    if (
                        !tip.hidden &&
                        event.target.closest &&
                        event.target.closest('[data-exchange-slug]')
                    )
                        positionExchangeTip(event.clientX, event.clientY);
                });
                document.addEventListener('mouseout', (event) => {
                    if (
                        event.target.closest &&
                        event.target.closest('[data-exchange-slug]')
                    )
                        hideExchangeTip();
                });
                document.addEventListener('focusin', (event) => {
                    const target = event.target.closest
                        ? event.target.closest('[data-exchange-slug]')
                        : null;
                    if (!target) return;
                    const rect = target.getBoundingClientRect();
                    showExchangeTip(
                        target.dataset.exchangeSlug,
                        rect.right,
                        rect.bottom,
                    );
                });
                document.addEventListener('focusout', hideExchangeTip);
                loadCachedPrices();
                render();
                updateRefreshButton();
                setInterval(updateRefreshButton, 10000);
                if (livePrices.size > 0) {
                    document.getElementById('statusLine').textContent =
                        `Loaded cached live prices. Entries older than ${CACHE_TTL_MS / 60000} minutes fall back to snapshot prices.`;
                } else {
                    document.getElementById('statusLine').textContent =
                        `Showing snapshot prices built ${EMBEDDED_DATA.generatedAt}. Use Refresh live prices to fetch current offers for this view.`;
                }
                window.addEventListener('hashchange', applyHashView);
                window.addEventListener('popstate', applyHashView);
                applyHashView();
            }

            init();
        
;
            (() => {
                const $ = (id) => document.getElementById(id);
                const num = (id, fb = 0) => {
                    const v = parseFloat($(id).value);
                    return Number.isFinite(v) ? v : fb;
                };
                const fmtN = (v, d = 0) =>
                    v.toLocaleString('en-US', {
                        maximumFractionDigits: d,
                        minimumFractionDigits: d,
                    });
                const STYLES = {
                    melee: [
                        [
                            'primary',
                            "Weapon's primary style",
                            { acc: 6, str: 16 },
                        ],
                        ['stab', 'Stab', { acc: 2, str: 8 }],
                        ['slash', 'Slash', { acc: 2, str: 4 }],
                        ['crush', 'Crush', { acc: 3, str: 10 }],
                        ['hack', 'Hack', { acc: 2, str: 10 }],
                        ['chop', 'Chop', { acc: 2, str: 4 }],
                        ['shared', 'Shared', { acc: 2, str: 6 }],
                        ['defensive', 'Defensive', { acc: 2, str: 6 }],
                        ['unarmed', 'Unarmed', { acc: 2, str: 0, flat: 2 }],
                    ],
                    archery: [
                        [
                            'accurate',
                            'Accurate',
                            { acc: 5, str: 16, mult: 1, speed: 1.2 },
                        ],
                        [
                            'fast',
                            'Fast',
                            { acc: 0, str: 0, mult: 0.75, speed: 1 },
                        ],
                        [
                            'long',
                            'Long Range',
                            { acc: 2, str: 0, mult: 0.5, speed: 1.2 },
                        ],
                    ],
                    magic: [
                        ['focused', 'Focused', { focused: true }],
                        ['standard', 'Standard', { focused: false }],
                        ['long', 'Long Range', { focused: false }],
                    ],
                };
                const DC_MOBS = window.DC_MOBS;
                const DC_DEF_INDEX = {
                    stab: 6,
                    slash: 7,
                    crush: 8,
                    magic: 9,
                    archery: 10,
                };
                const DC_STYLE_DEF_STAT = {
                    stab: 'stab',
                    slash: 'slash',
                    chop: 'slash',
                    crush: 'crush',
                    hack: 'crush',
                    defensive: 'avg3',
                    shared: 'avg4',
                    primary: 'avg3',
                    unarmed: 'avg3',
                };
                /** Escape text for HTML content. */
                function dcEsc(text) {
                    return String(text)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');
                }
                /** Selected mob or boss row, or null for a manual target. */
                function selectedDcMob() {
                    return (
                        DC_MOBS.find((m) => m[0] === $('dcMob').value) || null
                    );
                }
                /** Defensive bonus a target uses against the given stat key, or 0 when the wiki lists none. */
                function dcBonusFor(mob, key) {
                    if (key === 'avg3' || key === 'avg4') {
                        if (mob[6] == null || mob[7] == null || mob[8] == null)
                            return 0;
                        return Math.round(
                            (mob[6] + mob[7] + mob[8]) /
                                (key === 'avg3' ? 3 : 4),
                        );
                    }
                    const value = mob[DC_DEF_INDEX[key]];
                    return value == null ? 0 : value;
                }
                /** Defensive stat key the current attack type and style checks. */
                function dcDefStatForStyle() {
                    const type = $('dcType').value;
                    if (type === 'archery') return 'archery';
                    if (type === 'magic') return 'magic';
                    return DC_STYLE_DEF_STAT[$('dcStyle').value] || 'avg3';
                }
                /** Wiki page URL for a mob or boss row. */
                function dcWikiUrl(mob) {
                    return (
                        'https://wiki.kaetram.com/' +
                        (mob[2] === 1 ? 'bosses/' : 'mobs/') +
                        mob[0] +
                        '/'
                    );
                }
                /** Render the selected target summary in the Target group. */
                function renderDcMobInfo() {
                    const mob = selectedDcMob();
                    if (!mob) {
                        $('dcMobInfo').innerHTML =
                            '<div class="note">Manual target. Enter the target Defense level and bonus below.</div>';
                        return;
                    }
                    const sprite = mob[11]
                        ? '<img class="icon" src="https://wiki.kaetram.com' +
                          dcEsc(mob[11]) +
                          '" alt="" loading="lazy">'
                        : '';
                    const coreStats = [
                        ['Health level', mob[3]],
                        ['Combat level', mob[4]],
                        ['Defense level', mob[5]],
                    ]
                        .map(
                            ([label, value]) =>
                                '<div class="dcMobStat"><span>' +
                                label +
                                '</span>' +
                                (value == null
                                    ? '<strong class="dcMobNone">Not listed</strong>'
                                    : '<strong class="dyn">' +
                                      fmtN(value) +
                                      '</strong>') +
                                '</div>',
                        )
                        .join('');
                    const checked = dcDefStatForStyle();
                    const checkedKeys =
                        checked === 'avg3' || checked === 'avg4'
                            ? ['stab', 'slash', 'crush']
                            : [checked];
                    const defStats = [
                        ['Stab', 'stab', mob[6]],
                        ['Slash', 'slash', mob[7]],
                        ['Crush', 'crush', mob[8]],
                        ['Magic', 'magic', mob[9]],
                        ['Archery', 'archery', mob[10]],
                    ]
                        .map(
                            ([label, key, value]) =>
                                '<div class="dcMobDef' +
                                (checkedKeys.includes(key) ? ' on' : '') +
                                '"><span>' +
                                label +
                                '</span>' +
                                (value == null
                                    ? '<strong class="dcMobNone">None</strong>'
                                    : '<strong>' + fmtN(value) + '</strong>') +
                                '</div>',
                        )
                        .join('');
                    const notes = [];
                    if (mob[5] == null)
                        notes.push(
                            'Defense level not listed on the wiki, using 0 in the field below.',
                        );
                    if ($('dcTarget').value !== 'monster')
                        notes.push(
                            'Player target selected, so mob values are not applied.',
                        );
                    const noteHtml = notes.length
                        ? '<div class="dcMobNote">' + notes.join(' ') + '</div>'
                        : '';
                    $('dcMobInfo').innerHTML =
                        '<div class="dcMobHead">' +
                        sprite +
                        '<strong><a href="' +
                        dcWikiUrl(mob) +
                        '" target="_blank" rel="noopener noreferrer">' +
                        dcEsc(mob[1]) +
                        '</a></strong> <span class="badge ' +
                        (mob[2] === 1 ? 'elite' : 'spawned') +
                        '">' +
                        (mob[2] === 1 ? 'BOSS' : 'MOB') +
                        '</span></div><div class="dcMobStats">' +
                        coreStats +
                        '</div><p class="dcMobDefHead">Defensive bonuses</p><div class="dcMobDefs">' +
                        defStats +
                        '</div>' +
                        noteHtml;
                }
                /** Fill the target Defense fields from the selected mob or boss, then recalculate. */
                function fillFromMob(selecting) {
                    const mob = selectedDcMob();
                    if (!mob) {
                        renderDcMobInfo();
                        calc();
                        return;
                    }
                    if (selecting) {
                        $('dcTarget').value = 'monster';
                        $('dcDefStance').value = 'std';
                    }
                    if ($('dcTarget').value !== 'monster') {
                        renderDcMobInfo();
                        calc();
                        return;
                    }
                    $('dcDefLevel').value = mob[5] == null ? 0 : mob[5];
                    $('dcDefGear').value = dcBonusFor(mob, dcDefStatForStyle());
                    renderDcMobInfo();
                    calc();
                }
                /** Rebuild mob and boss options, keeping the current selection when it still matches the filter. */
                function buildDcMobOptions(filter) {
                    const keep = $('dcMob').value;
                    const needle = filter.trim().toLowerCase();
                    const group = (boss) => {
                        const items = DC_MOBS.filter(
                            (m) =>
                                m[2] === boss &&
                                (!needle ||
                                    m[1].toLowerCase().includes(needle) ||
                                    m[0].includes(needle)),
                        );
                        if (!items.length) return '';
                        const options = items
                            .map(
                                (m) =>
                                    '<option value="' +
                                    dcEsc(m[0]) +
                                    '">' +
                                    dcEsc(m[1]) +
                                    (m[4] == null ? '' : ' · Lv ' + m[4]) +
                                    (m[3] == null ? '' : ' · HP ' + m[3]) +
                                    '</option>',
                            )
                            .join('');
                        return (
                            '<optgroup label="' +
                            (boss === 1 ? 'Bosses' : 'Mobs') +
                            '">' +
                            options +
                            '</optgroup>'
                        );
                    };
                    $('dcMob').innerHTML =
                        '<option value="">Manual target</option>' +
                        group(0) +
                        group(1);
                    if (
                        keep &&
                        [...$('dcMob').options].some((o) => o.value === keep)
                    )
                        $('dcMob').value = keep;
                }
                const styleEntry = () =>
                    STYLES[$('dcType').value].find(
                        (s) => s[0] === $('dcStyle').value,
                    ) || STYLES[$('dcType').value][0];
                function defenseRoll(type) {
                    const monster = $('dcTarget').value === 'monster';
                    const stance = $('dcDefStance').value;
                    const lvl = num('dcDefLevel'),
                        mod = num('dcDefMod', 1);
                    let bonus = num('dcDefGear');
                    let typeBonus, base, add;
                    if (type === 'melee') {
                        typeBonus = monster ? 9 : 3;
                        base = 10;
                        add =
                            stance === 'defensive'
                                ? 4
                                : stance === 'long'
                                  ? 0
                                  : 3;
                    } else {
                        typeBonus = monster ? 9 : type === 'archery' ? 1 : 2;
                        base = 8;
                        add =
                            stance === 'long'
                                ? 3
                                : stance === 'unarmed'
                                  ? 0
                                  : 1;
                        if (type === 'magic' && stance === 'focused')
                            bonus /= 2;
                    }
                    return Math.ceil(
                        ((lvl + typeBonus) * mod + base + add) * (bonus + 64),
                    );
                }
                function calcFull() {
                    const type = $('dcType').value;
                    const st = styleEntry()[2];
                    const boost = num('dcBoost'),
                        crit = $('dcCrit').value === '1';
                    const gear = num('dcGear'),
                        mod = num('dcMod', 1);
                    const lvl = num('dcLevel') + boost;
                    let max, accuracy;
                    if (type === 'melee') {
                        const accGear = num('dcAccGear'),
                            accMod = num('dcAccMod', 1);
                        max =
                            Math.floor(
                                ((lvl * mod + st.str) * (gear + 64)) / 102,
                            ) + (st.flat || 0);
                        accuracy = Math.ceil(
                            (num('dcAccLevel', 1) +
                                boost +
                                12 +
                                st.acc +
                                accGear) *
                                accMod *
                                (accGear + 64),
                        );
                    } else if (type === 'archery') {
                        max = Math.ceil(
                            ((lvl * mod + st.str) * (gear + 64)) / 96,
                        );
                        accuracy = Math.ceil(
                            (lvl + st.acc + gear) * mod * (gear * st.mult + 64),
                        );
                    } else {
                        let m =
                            ((lvl * mod + (st.focused ? 16 : 0)) *
                                (gear + 64)) /
                            98;
                        const cast = $('dcCast').value;
                        if (cast === 'spell')
                            m += num('dcSpell') + Math.floor(gear / 3);
                        else if (cast === 'autoR') m /= 6;
                        if ($('dcMana').value === '0') m /= 8;
                        max = Math.floor(m);
                        accuracy = Math.ceil(
                            (lvl + gear + (st.focused ? 2 : 0)) *
                                mod *
                                ((st.focused ? gear : gear / 2) + 64),
                        );
                    }
                    if ($('dcProtect').value === '1')
                        max = Math.floor(
                            max *
                                ($('dcTarget').value === 'player' ? 0.5 : 0.2),
                        );
                    if (crit) {
                        max = Math.floor(max * 1.35);
                        accuracy = Math.ceil(accuracy * 1.15);
                    }
                    return {
                        max: Math.max(0, max),
                        accuracy,
                        defense: defenseRoll(type),
                    };
                }
                function calc() {
                    const r = calcFull();
                    const speed = Math.max(0.1, num('dcSpeed', 1.2));
                    let hit =
                        r.accuracy > r.defense
                            ? 1 - (r.defense + 2) / (2 * (r.accuracy + 1))
                            : r.accuracy / (2 * (r.defense + 1));
                    hit = Math.min(0.9, Math.max(0.03, hit));
                    const avg = (hit * r.max) / 2;
                    $('dcMax').textContent = fmtN(r.max);
                    $('dcHit').textContent = fmtN(hit * 100, 1) + '%';
                    $('dcAvg').textContent = fmtN(avg, 1);
                    $('dcDpsLabel').textContent =
                        'DPS (' + fmtN(speed, 1) + 's)';
                    $('dcDps').textContent = fmtN(avg / speed, 2);
                    $('dcDetail').innerHTML =
                        'Accuracy roll <span class="dyn">' +
                        fmtN(r.accuracy) +
                        '</span> vs defense roll <span class="dyn">' +
                        fmtN(r.defense) +
                        '</span>. Damage is a random value from 0 to max, so the average per attack is hit chance x max / 2.';
                }
                function sync() {
                    const type = $('dcType').value;
                    const names = {
                        melee: 'Strength',
                        archery: 'Archery',
                        magic: 'Magic',
                    };
                    for (const f of document.querySelectorAll(
                        '#toolsView .calcField',
                    ))
                        f.hidden = !f.dataset.types.split(' ').includes(type);
                    for (const g of document.querySelectorAll(
                        '#toolsView .calcGroup',
                    ))
                        g.hidden = !g.dataset.types.split(' ').includes(type);
                    $('dcLevelLabel').textContent = names[type] + ' level';
                    $('dcGearLabel').textContent =
                        names[type] + ' bonus (gear)';
                    $('dcModLabel').textContent = names[type] + ' modifier';
                    const hints = [];
                    const s = $('dcStyle').value;
                    if (type === 'melee') {
                        if (s === 'shared')
                            hints.push(
                                'Shared: enter (stab + slash + crush) / 5 as the accuracy bonus.',
                            );
                        if (s === 'defensive')
                            hints.push(
                                'Defensive: enter (stab + slash + crush) / 6 as the accuracy bonus.',
                            );
                    }
                    hints.push(
                        'Pick a mob or boss in the Target group to fill the Defense level and bonus automatically. Otherwise enter the stat that matches your attack (stab, slash, crush, archery or magic defense). Against Defensive or Shared targets, enter (stab + slash + crush) / 3 or / 4.',
                    );
                    $('dcHints').innerHTML = hints
                        .map((h) => '<li>' + h + '</li>')
                        .join('');
                    if ($('dcMob').value && $('dcTarget').value === 'monster')
                        fillFromMob(false);
                    else calc();
                }
                function fillStyles() {
                    $('dcStyle').innerHTML = STYLES[$('dcType').value]
                        .map(
                            (s) =>
                                '<option value="' +
                                s[0] +
                                '">' +
                                s[1] +
                                '</option>',
                        )
                        .join('');
                    const st = styleEntry()[2];
                    $('dcSpeed').value = st.speed || 1.2;
                    sync();
                }
                $('dcType').addEventListener('input', fillStyles);
                $('dcStyle').addEventListener('input', () => {
                    const st = styleEntry()[2];
                    if (st.speed) $('dcSpeed').value = st.speed;
                    sync();
                });
                $('dcMob').addEventListener('input', () => fillFromMob(true));
                $('dcMobSearch').addEventListener('input', () => {
                    buildDcMobOptions($('dcMobSearch').value);
                    fillFromMob(false);
                });
                $('dcTarget').addEventListener('input', () =>
                    fillFromMob(false),
                );
                for (const el of document.querySelectorAll(
                    '#toolsView input, #toolsView select',
                ))
                    if (el.id !== 'dcType' && el.id !== 'dcStyle')
                        el.addEventListener('input', calc);
                buildDcMobOptions('');
                renderDcMobInfo();
                fillStyles();
            })();
        
;
            (() => {
                const PETS = window.PETS;
                let petTab = 'all';
                const $ = (id) => document.getElementById(id);
                /** Escape text for HTML content. */
                function esc(text) {
                    return String(text)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');
                }
                /** Format a drop chance fraction as a percentage plus its 1-in-N form. */
                function fmtChance(chance) {
                    const pct = Number(
                        (chance * 100).toFixed(4),
                    ).toLocaleString('en-US', { maximumFractionDigits: 4 });
                    return (
                        pct +
                        '% <span class="petChanceOneIn">· 1 in ' +
                        Math.round(1 / chance).toLocaleString('en-US') +
                        '</span>'
                    );
                }
                /** Wiki page URL for a mob or boss drop row. */
                function dropUrl(drop) {
                    return (
                        'https://wiki.kaetram.com/' +
                        (drop[3] === 1 ? 'bosses/' : 'mobs/') +
                        drop[0] +
                        '/'
                    );
                }
                /** HTML for one pet card, with its mob and boss drops listed below the description. */
                function petCard(pet) {
                    const img = pet[4]
                        ? '<img class="petImg" src="https://wiki.kaetram.com' +
                          esc(pet[4]) +
                          '" alt="" loading="lazy">'
                        : '';
                    const drops = pet[5].length
                        ? '<ul class="petDrops">' +
                          pet[5]
                              .map((drop) => {
                                  const icon = drop[2]
                                      ? '<img class="icon" src="https://wiki.kaetram.com' +
                                        esc(drop[2]) +
                                        '" alt="" loading="lazy">'
                                      : '';
                                  return (
                                      '<li>' +
                                      icon +
                                      '<a href="' +
                                      dropUrl(drop) +
                                      '" target="_blank" rel="noopener noreferrer">' +
                                      esc(drop[1]) +
                                      '</a><span class="petChance">' +
                                      fmtChance(drop[4]) +
                                      '</span></li>'
                                  );
                              })
                              .join('') +
                          '</ul>'
                        : '<p class="note petNoDrops">No known mob drops.</p>';
                    const more =
                        pet[3].length > 100
                            ? '<p class="petMore"><a href="https://wiki.kaetram.com/items/' +
                              pet[0] +
                              '/" target="_blank" rel="noopener noreferrer">See full description on wiki</a></p>'
                            : '';
                    const craft = !pet[7]
                        ? ''
                        : '<h4 class="petDropsHead">Crafted with ' +
                          esc(pet[7][0]) +
                          ' ' +
                          pet[7][1] +
                          '</h4><ul class="petDrops">' +
                          pet[7][2]
                              .map((item) => {
                                  const icon = item[2]
                                      ? '<img class="icon" src="https://wiki.kaetram.com' +
                                        esc(item[2]) +
                                        '" alt="" loading="lazy">'
                                      : '';
                                  return (
                                      '<li>' +
                                      icon +
                                      '<a href="https://wiki.kaetram.com/items/' +
                                      item[0] +
                                      '/" target="_blank" rel="noopener noreferrer">' +
                                      esc(item[1]) +
                                      '</a><span class="petChance">x ' +
                                      item[3] +
                                      '</span></li>'
                                  );
                              })
                              .join('') +
                          '</ul>';
                    return (
                        '<article class="petCard"><div class="petHead">' +
                        img +
                        '<div><h3><a href="https://wiki.kaetram.com/items/' +
                        pet[0] +
                        '/" target="_blank" rel="noopener noreferrer">' +
                        esc(pet[1]) +
                        '</a></h3><span class="badge elite">' +
                        esc(pet[2]) +
                        '</span></div></div><p class="petDesc">' +
                        esc(pet[3]) +
                        '</p>' +
                        more +
                        '<div class="petDropsWrap">' +
                        craft +
                        '<h4 class="petDropsHead">Dropped by</h4>' +
                        drops +
                        '</div></article>'
                    );
                }
                const PET_GROUPS = [
                    [
                        'Dropped pets',
                        'Mob and boss drops you can farm any time, plus other pets earnable in the game world.',
                    ],
                    [
                        'Purchased pets',
                        'Bought from in-game shopkeepers and the Pet Keeper.',
                    ],
                    [
                        'Life skill pets',
                        'Rare drops while gathering, with odds that scale with your skill level.',
                    ],
                    [
                        'Event pets',
                        'Halloween, Christmas, Valentine’s, anniversary, summer, and Easter pets.',
                    ],
                    [
                        'Unobtainable & exclusive pets',
                        'Exclusive, former Patreon, store-only, and unobtainable pets.',
                    ],
                ];
                /** Render pet cards grouped by category, matching the search filter across name, rarity, description, and drop names. */
                function renderPets(filter) {
                    const needle = filter.trim().toLowerCase();
                    const matches = (pet) =>
                        !needle ||
                        (
                            pet[1] +
                            ' ' +
                            pet[2] +
                            ' ' +
                            pet[3] +
                            ' ' +
                            pet[5].map((d) => d[1]).join(' ')
                        )
                            .toLowerCase()
                            .includes(needle);
                    let out = '';
                    PET_GROUPS.forEach(([title, sub], cat) => {
                        if (petTab !== 'all' && cat !== Number(petTab)) return;
                        const group = PETS.filter(
                            (pet) => pet[6] === cat && matches(pet),
                        );
                        if (!group.length) return;
                        out +=
                            '<section class="petGroup"><h3 class="petGroupTitle">' +
                            title +
                            ' <span>' +
                            group.length +
                            '</span></h3><p class="note petGroupSub">' +
                            sub +
                            '</p><div class="petsGrid">' +
                            group.map(petCard).join('') +
                            '</div></section>';
                    });
                    $('petsGrid').innerHTML =
                        out ||
                        '<p class="note">No pets match the current search.</p>';
                }
                $('petsSearch').addEventListener('input', () =>
                    renderPets($('petsSearch').value),
                );
                for (const button of document.querySelectorAll(
                    '#petsTabs button',
                )) {
                    button.addEventListener('click', () => {
                        petTab = button.dataset.petTab;
                        for (const tabButton of document.querySelectorAll(
                            '#petsTabs button',
                        )) {
                            tabButton.classList.toggle(
                                'active',
                                tabButton === button,
                            );
                        }
                        renderPets($('petsSearch').value);
                    });
                }
                renderPets('');
            })();

            (() => {
                const COSMETICS = window.COSMETICS;
                let cosTab = 'all';
                const $ = (id) => document.getElementById(id);
                /** Escape text for HTML content. */
                function esc(text) {
                    return String(text)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');
                }
                /** Display label for a rarity key such as patreon_pet. */
                function rarityLabel(rarity) {
                    return rarity
                        .split('_')
                        .map(
                            (word) =>
                                word.charAt(0).toUpperCase() + word.slice(1),
                        )
                        .join(' ');
                }
                /** Tab key for a wiki collection. Subscriber months share the Former Patreon tab, and Easter and Summer share one tab. */
                function cosCategory(collection) {
                    if (collection.startsWith('Subscriber')) return 'patreon';
                    if (collection === 'Obtainable In-game') return 'in-game';
                    if (collection === 'Quests') return 'quests';
                    if (collection === 'Store Cosmetics') return 'store';
                    if (collection === 'Christmas Event') return 'christmas';
                    if (collection === 'Halloween Event') return 'halloween';
                    if (collection === "Valentine's Event")
                        return 'valentines';
                    if (collection === 'Anniversary Event')
                        return 'anniversary';
                    if (
                        collection === 'Easter Event' ||
                        collection === 'Summer Event'
                    )
                        return 'easter-summer';
                    if (collection === 'OG Balloons') return 'og';
                    if (collection === 'Nightcaps') return 'nightcaps';
                    return 'unobtainium';
                }
                /** HTML for one cosmetic card, with artwork, wiki link, kind and rarity badges, and a description for nightcaps. */
                function cosCard(item) {
                    const img = item[4]
                        ? '<img class="petImg" src="https://wiki.kaetram.com' +
                          esc(item[4]) +
                          '" alt="" loading="lazy">'
                        : '';
                    const desc = item[8]
                        ? '<p class="petDesc">' + esc(item[8]) + '</p>'
                        : '';
                    return (
                        '<article class="petCard"><div class="petHead">' +
                        img +
                        '<div><h3><a href="https://wiki.kaetram.com/items/' +
                        item[0] +
                        '/" target="_blank" rel="noopener noreferrer">' +
                        esc(item[1]) +
                        '</a></h3><span class="badge elite">' +
                        esc(item[2]) +
                        '</span> <span class="badge">' +
                        esc(rarityLabel(item[3])) +
                        '</span></div></div>' +
                        desc +
                        '</article>'
                    );
                }
                /** Render cosmetic cards grouped by set, matching the active tab and the search filter across name, kind, rarity, collection, set, and description. */
                function renderCosmetics(filter) {
                    const needle = filter.trim().toLowerCase();
                    const groups = new Map();
                    for (const item of COSMETICS || []) {
                        if (item[2] === 'Pet') continue;
                        if (
                            cosTab !== 'all' &&
                            cosCategory(item[5]) !== cosTab
                        )
                            continue;
                        if (
                            needle &&
                            !(
                                item[1] +
                                ' ' +
                                item[2] +
                                ' ' +
                                rarityLabel(item[3]) +
                                ' ' +
                                item[5] +
                                ' ' +
                                item[6] +
                                ' ' +
                                item[8]
                            )
                                .toLowerCase()
                                .includes(needle)
                        )
                            continue;
                        const key = item[5] + '\x00' + item[6];
                        if (!groups.has(key)) {
                            groups.set(key, {
                                collection: item[5],
                                set: item[6],
                                bundle: item[7],
                                rows: [],
                            });
                        }
                        groups.get(key).rows.push(item);
                    }
                    let out = '';
                    for (const group of groups.values()) {
                        const subParts = [];
                        if (group.collection !== group.set) {
                            subParts.push(group.collection);
                        }
                        if (group.bundle) {
                            subParts.push(
                                'Kosmetic Store bundle ' +
                                    group.bundle.toLocaleString('en-US') +
                                    ' tokens',
                            );
                        }
                        out +=
                            '<section class="petGroup"><h3 class="petGroupTitle">' +
                            esc(group.set) +
                            ' <span>' +
                            group.rows.length +
                            '</span></h3>' +
                            (subParts.length
                                ? '<p class="note petGroupSub">' +
                                  esc(subParts.join(' · ')) +
                                  '</p>'
                                : '') +
                            '<div class="petsGrid">' +
                            group.rows.map(cosCard).join('') +
                            '</div></section>';
                    }
                    $('cosmeticsGrid').innerHTML =
                        out ||
                        '<p class="note">No cosmetics match the current search.</p>';
                }
                $('cosmeticsSearch').addEventListener('input', () =>
                    renderCosmetics($('cosmeticsSearch').value),
                );
                for (const button of document.querySelectorAll(
                    '#cosmeticsTabs button',
                )) {
                    button.addEventListener('click', () => {
                        cosTab = button.dataset.cosTab;
                        for (const tabButton of document.querySelectorAll(
                            '#cosmeticsTabs button',
                        )) {
                            tabButton.classList.toggle(
                                'active',
                                tabButton === button,
                            );
                        }
                        renderCosmetics($('cosmeticsSearch').value);
                    });
                }
                renderCosmetics('');
            })();

            (() => {
                const ENCHANTMENTS = window.ENCHANTMENTS || [];
                let enchTab = 'all';
                const $ = (id) => document.getElementById(id);
                /** Escape text for HTML content. */
                function esc(text) {
                    return String(text)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;');
                }
                const ENCH_CATS = [
                    [
                        'Melee weapons',
                        8,
                        'Pool of 8 enchantments, plus Prismatic on Tier 5 shards for a pool of 9.',
                    ],
                    [
                        'Bows',
                        8,
                        'Pool of 8 enchantments, plus Prismatic on Tier 5 shards for a pool of 9.',
                    ],
                    [
                        'Staffs',
                        8,
                        'Pool of 8 enchantments.',
                    ],
                    [
                        'Armour',
                        null,
                        'Pools by piece. Helmet 9, Chestplate 7, Leg plates 7, Boots 8.',
                    ],
                    [
                        'Shields',
                        5,
                        'Pool of 5 enchantments.',
                    ],
                    [
                        'Pendants',
                        4,
                        'Pool of 4 enchantments.',
                    ],
                    [
                        'Rings',
                        6,
                        'Pool of 6 enchantments.',
                    ],
                    [
                        'Pickaxes',
                        5,
                        'Pool of 5 enchantments.',
                    ],
                    [
                        'Axes',
                        5,
                        'Pool of 5 enchantments.',
                    ],
                    [
                        'Scythes',
                        5,
                        'Pool of 5 enchantments.',
                    ],
                    [
                        'Fishing rods',
                        8,
                        'Pool of 8 enchantments.',
                    ],
                ];
                const SHARDS = [
                    [
                        'Tier 1 Shard',
                        'shard-tier-1',
                        '/sprites/items/shardt1.png',
                        '6%',
                        'Level 1 only',
                    ],
                    [
                        'Tier 2 Shard',
                        'shard-tier-2',
                        '/sprites/items/shardt2.png',
                        '13%',
                        'Levels 1 to 2',
                    ],
                    [
                        'Tier 3 Shard',
                        'shard-tier-3',
                        '/sprites/items/shardt3.png',
                        '20%',
                        'Levels 1 to 3',
                    ],
                    [
                        'Tier 4 Shard',
                        'shard-tier-4',
                        '/sprites/items/shardt4.png',
                        '27%',
                        'Levels 1 to 4',
                    ],
                    [
                        'Tier 5 Shard',
                        'shard-tier-5',
                        '/sprites/items/shardt5.png',
                        '34%',
                        'Levels 1 to 5, plus Prismatic',
                    ],
                    [
                        'Cleansing Shard',
                        'cleansing-shard',
                        '/sprites/items/shardtfailed.png',
                        'Never enchants',
                        'Wipes enchantments, or dismantles a plain item for 1 to 5 shards',
                    ],
                ];
                /** Equal share text for a pool of that size, as 1 in N plus a percentage. */
                function poolText(pool) {
                    const pct = Math.round((1000 / pool)) / 10;
                    return '1 in ' + pool + ' (' + pct + '%)';
                }
                /** Chance cells HTML for one row. Melee weapons and bows get separate Tier 1 to 4 and Tier 5 cells because Tier 5 adds Prismatic to the pool, taking every roll from 1 in 8 to 1 in 9. Prismatic itself cannot roll below Tier 5. Every other pool gets one cell, since its chance is the same at every tier. */
                function chanceCellsHtml(cat, pool, row) {
                    if (cat[0] === 'Melee weapons' || cat[0] === 'Bows') {
                        if (row[1] === 'Prismatic')
                            return (
                                '<td class="num">Cannot roll</td>' +
                                '<td class="num">' +
                                poolText(9) +
                                '</td>'
                            );
                        return (
                            '<td class="num">' +
                            poolText(8) +
                            '</td><td class="num">' +
                            poolText(9) +
                            '</td>'
                        );
                    }
                    return '<td class="num">' + poolText(pool) + '</td>';
                }
                /** How enchanting works block with the shard table, slot counts, and extra enchantment rules. */
                function howItWorksHtml() {
                    let html =
                        '<section class="petGroup"><h3 class="petGroupTitle">How enchanting works</h3>';
                    html +=
                        '<div class="enchTableWrap"><table><thead><tr><th>Shard</th><th class="num">Success per shard</th><th>Highest level</th></tr></thead><tbody>';
                    for (const shard of SHARDS) {
                        html +=
                            '<tr><td><div class="nameCell"><img class="icon" src="https://wiki.kaetram.com' +
                            esc(shard[2]) +
                            '" alt="" loading="lazy"><div class="nameText"><a href="https://wiki.kaetram.com/items/' +
                            shard[1] +
                            '/" target="_blank" rel="noopener noreferrer">' +
                            esc(shard[0]) +
                            '</a></div></div></td><td class="num">' +
                            esc(shard[3]) +
                            '</td><td>' +
                            esc(shard[4]) +
                            '</td></tr>';
                    }
                    html += '</tbody></table></div>';
                    html +=
                        '<p class="note petGroupSub">An item holds 1 enchantment at Common, Uncommon, or Rare rarity, 2 at Epic, Legendary, or Mythical, and 3 at Divine. Event, quest, Patreon, and antique items hold 2. The same enchantment never rolls twice on one item. The first level rolls evenly from 1 up to the shard tier. Each further slot rolls a separate 5.94% chance at another different enchantment and stops at the first miss. Extra levels roll 1 to the shard tier with Tier 1 to 3 shards, 2 to 4 with Tier 4, and 3 to 5 with Tier 5. Every failed Tier 5 shard has a 1 in 21 chance (4.76%) to leave a Cleansing Shard behind.</p>';
                    html +=
                        '<p class="note petGroupSub">Tool enchantments work in hand or on the toolbelt, and if more than one tool bonus procs on one gather, one is picked at random. Enchant at the tables in Hell inside the Kingdom of Kaetram and in Mudwich Church, or at an Enchanting Station at home with Medieval Mason membership or above. The item must be out of combat, a single gear piece, and free of enchantments. Auto-Enchant for members uses the same odds and wipes misses automatically. A Wishing Well boost adds 15 to 35 points of success chance by boost level and rolls the first level twice, keeping the higher result.</p>';
                    return html + '</section>';
                }
                /** Table HTML for one enchantment category, with a Fits column for armour, split Tier 1 to 4 and Tier 5 chance columns for melee weapons and bows, and one Chance column for the rest. Prismatic rows span the level columns, since Prismatic has no levels and only rolls from Tier 5 shards. */
                function enchTableHtml(cat, pool, list) {
                    const splitChance =
                        cat[0] === 'Melee weapons' || cat[0] === 'Bows';
                    let html = '<div class="enchTableWrap"><table><thead><tr>';
                    html +=
                        '<th>Enchantment</th><th>What it does</th><th class="num">Lv 1</th><th class="num">Lv 2</th><th class="num">Lv 3</th><th class="num">Lv 4</th><th class="num">Lv 5</th>' +
                        (pool === null
                            ? '<th>Fits</th>'
                            : splitChance
                              ? '<th class="num">Chance at T1-T4</th><th class="num">Chance at T5</th>'
                              : '<th class="num">Chance</th>');
                    html += '</tr></thead><tbody>';
                    for (const row of list) {
                        const isPrismatic = row[1] === 'Prismatic';
                        html +=
                            '<tr><td><strong>' +
                            esc(row[1]) +
                            '</strong></td><td>' +
                            esc(row[2]) +
                            '</td>' +
                            (isPrismatic
                                ? '<td colspan="5">No levels. Tier 5 shards only.</td>'
                                : [4, 5, 6, 7, 8]
                                      .map(
                                          (i) =>
                                              '<td class="num">' +
                                              esc(row[i]) +
                                              '</td>',
                                      )
                                      .join('')) +
                            (pool === null
                                ? '<td>' + esc(row[3]) + '</td>'
                                : chanceCellsHtml(cat, pool, row)) +
                            '</tr>';
                    }
                    return html + '</tbody></table></div>';
                }
                /** Render enchantment sections grouped by item category, matching the active tab and the search filter across name, description, category, fits, and level values. */
                function renderEnchantments(filter) {
                    const needle = filter.trim().toLowerCase();
                    const matches = (row) =>
                        !needle ||
                        (
                            row[0] +
                            ' ' +
                            row[1] +
                            ' ' +
                            row[2] +
                            ' ' +
                            row[3] +
                            ' ' +
                            row.slice(4).join(' ')
                        )
                            .toLowerCase()
                            .includes(needle);
                    let out = '';
                    if (enchTab === 'all' && !needle)
                        out += howItWorksHtml();
                    for (const cat of ENCH_CATS) {
                        if (enchTab !== 'all' && cat[0] !== enchTab) continue;
                        const list = ENCHANTMENTS.filter(
                            (row) => row[0] === cat[0] && matches(row),
                        );
                        if (!list.length) continue;
                        out +=
                            '<section class="petGroup"><h3 class="petGroupTitle">' +
                            esc(cat[0]) +
                            ' <span>' +
                            list.length +
                            '</span></h3><p class="note petGroupSub">' +
                            esc(cat[2]) +
                            '</p>' +
                            enchTableHtml(cat, cat[1], list) +
                            '</section>';
                    }
                    $('enchantmentsGrid').innerHTML =
                        out ||
                        '<p class="note">No enchantments match the current search.</p>';
                }
                $('enchantmentsSearch').addEventListener('input', () =>
                    renderEnchantments($('enchantmentsSearch').value),
                );
                for (const button of document.querySelectorAll(
                    '#enchantmentsTabs button',
                )) {
                    button.addEventListener('click', () => {
                        enchTab = button.dataset.enchTab;
                        for (const tabButton of document.querySelectorAll(
                            '#enchantmentsTabs button',
                        )) {
                            tabButton.classList.toggle(
                                'active',
                                tabButton === button,
                            );
                        }
                        renderEnchantments($('enchantmentsSearch').value);
                    });
                }
                renderEnchantments('');
            })();

            (() => {
                const TREE = [
                    {
                        n: 'Wayfarer',
                        tiers: [
                            [
                                {
                                    n: 'Dash',
                                    d: "Burst in the direction you're moving, sliding to the furthest open tile in your path. Heavier loads shorten the dash; higher Athletics lengthens it.",
                                    t: 'Movement · stamina (18)',
                                    f: 1,
                                    a: 'Dash up to 5 tiles. Cooldown 7.2s.',
                                    b: 'Dash up to 5 tiles. Cooldown 3.6s.',
                                    i: '💨',
                                    s: 'Burst forward up to 5 tiles.',
                                },
                            ],
                        ],
                    },
                    {
                        n: 'Health & Stamina',
                        tiers: [
                            [
                                {
                                    n: 'Vitality',
                                    d: 'Increases your maximum health permanently.',
                                    t: 'Passive',
                                    a: '+3% max HP',
                                    b: '+15% max HP',
                                    i: '❤️',
                                    s: 'More max health.',
                                },
                                {
                                    n: 'Endurance',
                                    d: 'Increases your maximum stamina pool.',
                                    t: 'Passive',
                                    a: '+5% max stamina',
                                    b: '+25% max stamina',
                                    i: '🔋',
                                    s: 'Bigger stamina pool.',
                                },
                            ],
                            [
                                {
                                    n: 'Trail Rations',
                                    d: "Every bite of food also refills stamina, scaled to the food's HP value.",
                                    t: 'Passive',
                                    a: '5% of HP value',
                                    b: '25% of HP value',
                                    i: '🍖',
                                    s: 'Food also restores stamina.',
                                },
                                {
                                    n: 'Health Regen',
                                    d: 'Out of combat, slowly recover health. Only refills up to half your max HP.',
                                    t: 'Passive',
                                    a: '0.1% max HP/s',
                                    b: '0.4% max HP/s',
                                    i: '🩹',
                                    s: 'Slow regen out of combat.',
                                },
                                {
                                    n: 'Stamina Regen',
                                    d: 'Stamina refills faster between abilities and sprints.',
                                    t: 'Passive',
                                    a: '20% faster',
                                    b: '2x as fast',
                                    i: '⚡',
                                    s: 'Stamina refills faster.',
                                },
                            ],
                            [
                                {
                                    n: 'Turtle Mode',
                                    d: 'Toggle a defensive stance: incoming damage cut by 70%, but you move 90% slower and burn stamina fast.',
                                    t: 'Toggle · stamina',
                                    a: 'Holds 8s, cooldown 50s',
                                    b: 'Holds 15s, cooldown 30s',
                                    i: '🐢',
                                    s: '-70% damage taken, but very slow.',
                                },
                                {
                                    n: 'Defensive Stance',
                                    d: 'Requires a shield. Brace for 30s for a chance to fully block any hit; higher ranks stun the attacker.',
                                    t: 'Self cast · stamina (18)',
                                    a: '5% block, 60s cooldown',
                                    b: '15% block + 2s stun within 3 tiles',
                                    i: '🛡️',
                                    s: 'Chance to block hits (needs shield).',
                                },
                            ],
                            [
                                {
                                    n: 'Breakthrough Charge',
                                    d: 'Surge forward in a burst of speed, immune to stuns, freezes, knock-ups and terror. One of three exclusive T4 perks.',
                                    t: 'Movement · stamina (24)',
                                    c: 5,
                                    x: 'hsT4',
                                    a: '+25% speed, CC immunity for 8s',
                                    i: '🏃',
                                    s: 'Speed burst with crowd-control immunity.',
                                    m: 1,
                                },
                                {
                                    n: 'Adrenaline Surge',
                                    d: 'Gain movement speed for the HP you are missing when casting, up to +80%. One of three exclusive T4 perks.',
                                    t: 'Self cast · stamina (24)',
                                    c: 5,
                                    x: 'hsT4',
                                    a: '+2% speed per 1% HP missing, 10s',
                                    i: '💢',
                                    s: 'Speed based on missing HP.',
                                    m: 1,
                                },
                                {
                                    n: 'Full Sprint',
                                    d: 'Build speed as you run, peak, then wind back down. One of three exclusive T4 perks.',
                                    t: 'Self cast · stamina (24)',
                                    c: 5,
                                    x: 'hsT4',
                                    a: '+5% speed per second (max +50%), 10s',
                                    i: '🏁',
                                    s: 'Speed builds up while running.',
                                    m: 1,
                                },
                            ],
                            [
                                {
                                    n: 'Inner Flame',
                                    d: 'Place a healing circle on the ground for 6s; you and party/guild members inside are healed once.',
                                    t: 'Ground · mana (100)',
                                    a: 'Heals 5% max HP, cooldown 90s',
                                    b: 'Heals 10% max HP, cooldown 60s',
                                    i: '✨',
                                    s: 'Healing circle for you and your party.',
                                },
                                {
                                    n: 'Too Angry to Die',
                                    d: 'When a hit would kill you, survive with a fraction of your max HP. Long cooldown.',
                                    t: 'Passive',
                                    c: 2,
                                    a: 'Survive at 20% HP, cooldown 30 min',
                                    b: 'Survive at 50% HP, cooldown 10 min',
                                    i: '😠',
                                    s: 'Survive a killing blow.',
                                },
                                {
                                    n: 'Eternal Vigil',
                                    d: 'Food and potions are more effective for 15s, with a small HP regen.',
                                    t: 'Buff · mana (100)',
                                    a: 'Heals x1.2, cooldown 70s',
                                    b: 'Heals x1.5, cooldown 70s',
                                    i: '🧪',
                                    s: 'Food and potions heal more.',
                                },
                            ],
                        ],
                    },
                    {
                        n: 'Melee',
                        tiers: [
                            [
                                {
                                    n: 'Archery Defense',
                                    d: 'Arrows and other ranged attacks deal less damage to you.',
                                    t: 'Passive',
                                    a: '-3% ranged damage',
                                    b: '-15% ranged damage',
                                    i: '🦺',
                                    s: 'Take less ranged damage.',
                                },
                                {
                                    n: 'Steady Hand',
                                    d: 'Universal melee accuracy bonus.',
                                    t: 'Passive',
                                    a: '+5% melee accuracy',
                                    b: '+25% melee accuracy',
                                    i: '✋',
                                    s: 'Higher melee accuracy.',
                                },
                            ],
                            [
                                {
                                    n: 'Spear Mastery',
                                    d: 'Spear hits deal more damage. Unlocks Precise Strike.',
                                    t: 'Passive · spears',
                                    a: '+5% spear damage',
                                    b: '+25% spear damage',
                                    i: '🔱',
                                    s: 'More spear damage.',
                                },
                                {
                                    n: 'Blunt Mastery',
                                    d: 'Blunt weapon and pickaxe hits deal more damage. Unlocks Sundering Blow.',
                                    t: 'Passive · blunt/pickaxe',
                                    a: '+5% damage',
                                    b: '+25% damage',
                                    i: '🔨',
                                    s: 'More blunt/pickaxe damage.',
                                },
                                {
                                    n: 'Slash Mastery',
                                    d: 'Sword, greatsword, axe and scythe hits deal more damage. Unlocks Cleaving Strike.',
                                    t: 'Passive · slash',
                                    a: '+5% damage',
                                    b: '+25% damage',
                                    i: '🗡️',
                                    s: 'More sword/axe damage.',
                                },
                            ],
                            [
                                {
                                    n: 'Precise Strike',
                                    d: 'Spear line attack that cannot miss; ignores accuracy and armour checks.',
                                    t: 'Active · spears · stamina (18)',
                                    a: '130% damage, 60s cooldown',
                                    b: '230% damage, 60s cooldown',
                                    i: '🎯',
                                    s: 'Spear thrust that cannot miss.',
                                },
                                {
                                    n: 'Sundering Blow',
                                    d: 'Blunt/pickaxe ground slam with knockback and armour shred (up to 3 stacks).',
                                    t: 'Active · blunt · stamina (18)',
                                    a: '150% damage, -8% armour',
                                    b: '250% damage, -15% armour',
                                    i: '💥',
                                    s: 'Ground slam that shreds armour.',
                                },
                                {
                                    n: 'Cleaving Strike',
                                    d: 'Slash frontal cone; more enemies caught means more damage each.',
                                    t: 'Active · slash · stamina (18)',
                                    a: '+2% per extra enemy',
                                    b: '+10% per extra enemy',
                                    i: '🪓',
                                    s: 'Cone swing, stronger on groups.',
                                },
                                {
                                    n: 'Berserk',
                                    d: 'Rage: +30% melee damage but 50% more damage taken; hits heal, idling bleeds.',
                                    t: 'Toggle · stamina (18)',
                                    a: '2s duration',
                                    b: '10s duration',
                                    i: '😡',
                                    s: 'More damage dealt and taken.',
                                },
                            ],
                            [
                                {
                                    n: 'Execute',
                                    d: 'Finishing strike; guaranteed crit ignoring armour below an HP threshold.',
                                    t: 'Active · melee · stamina (24)',
                                    a: 'Below 25% HP: 250%, cooldown 30s',
                                    b: 'Below 35% HP: 380%, cooldown 20s',
                                    i: '☠️',
                                    s: 'Crit finisher on weak targets.',
                                },
                                {
                                    n: 'Shield Bash',
                                    d: 'Requires a shield. Low damage cone that stuns every enemy hit.',
                                    t: 'Active · stamina (24)',
                                    a: '80% damage, 3-tile cone, 2s stun',
                                    b: '120% damage, 4-tile cone, 3s stun',
                                    i: '🥊',
                                    s: 'Stuns enemies in a cone.',
                                },
                                {
                                    n: 'Taunt',
                                    d: 'Drop a zone that forces monsters inside to attack you. Does not affect players.',
                                    t: 'Ground · stamina (24)',
                                    a: '2-tile zone, 8s',
                                    b: '4-tile zone, 14s',
                                    i: '📢',
                                    s: 'Force monsters to attack you.',
                                },
                            ],
                            [
                                {
                                    n: 'War Cry',
                                    d: 'Plant a rally banner for 6s; party/guild members who enter gain bonus damage and damage reduction.',
                                    t: 'Ground · stamina (30)',
                                    a: '+15% damage, 10% reduction, cooldown 90s',
                                    b: '+30% damage, 20% reduction, cooldown 50s',
                                    i: '🚩',
                                    s: 'Banner buffing allies.',
                                },
                            ],
                        ],
                    },
                    {
                        n: 'Archery',
                        tiers: [
                            [
                                {
                                    n: 'Magic Defense',
                                    d: 'Reduces all magic damage taken.',
                                    t: 'Passive',
                                    a: '-3% magic damage',
                                    b: '-15% magic damage',
                                    i: '🔮',
                                    s: 'Take less magic damage.',
                                },
                                {
                                    n: 'Steady Aim',
                                    d: 'Improves your archery accuracy at all times.',
                                    t: 'Passive',
                                    a: '+3% archery accuracy',
                                    b: '+15% archery accuracy',
                                    i: '👁️',
                                    s: 'Higher archery accuracy.',
                                },
                            ],
                            [
                                {
                                    n: 'Aimed Shot',
                                    d: 'Draw, then automatically loose a heavy shot. Moving or being hit interrupts it.',
                                    t: 'Channelled · bows · stamina (12)',
                                    a: '1.5s charge, 160% damage',
                                    b: '0.8s charge, 280% damage',
                                    i: '🏹',
                                    s: 'Charged heavy shot.',
                                },
                                {
                                    n: "Hunter's Mark",
                                    d: 'Brand a target; all players deal more damage to it for 30s (archery full bonus, melee/magic half).',
                                    t: 'Active · bows · stamina (12)',
                                    a: '+10% archery / +5% melee-magic',
                                    b: '+25% archery / +12.5% melee-magic',
                                    i: '🔖',
                                    s: 'Target takes more damage.',
                                },
                            ],
                            [
                                {
                                    n: 'Double Tap',
                                    d: 'Fire two piercing arrows along a line; each enemy passed amplifies later hits.',
                                    t: 'Aimed · bows · stamina (18)',
                                    a: '2 arrows at 70%, pierce 1',
                                    b: '2 arrows at 130%, pierce 4, +35% per enemy',
                                    i: '➰',
                                    s: 'Two piercing arrows.',
                                },
                                {
                                    n: "Marksman's Edge",
                                    d: 'At full HP, archery attacks deal bonus damage.',
                                    t: 'Passive',
                                    a: '+10% damage',
                                    b: '+25% damage',
                                    i: '🧿',
                                    s: 'More damage at full HP.',
                                },
                                {
                                    n: 'Cripple',
                                    d: "Targets marked by Hunter's Mark are slowed for the mark's duration.",
                                    t: 'Passive',
                                    a: '15% slow',
                                    b: '40% slow',
                                    i: '🐌',
                                    s: 'Marked targets are slowed.',
                                },
                                {
                                    n: 'Quickdraw',
                                    d: 'Chance on archery hit to halve the cooldown of your next archery ability.',
                                    t: 'Passive',
                                    a: '5% chance',
                                    b: '15% chance',
                                    i: '⏱️',
                                    s: 'Chance to halve next cooldown.',
                                },
                            ],
                            [
                                {
                                    n: 'Pinning Shot',
                                    d: 'Hard-hitting arrow with knockback; at max rank a wall pins the target for 2s.',
                                    t: 'Aimed · bows · stamina (24)',
                                    a: '140% damage, knockback 2 tiles',
                                    b: '180% damage, knockback 4 tiles + pin',
                                    i: '📌',
                                    s: 'Knockback shot that can pin.',
                                },
                                {
                                    n: "Predator's Mark",
                                    d: "Archery hits may reduce the target's healing received.",
                                    t: 'Passive',
                                    a: '25% chance, -30% healing for 6s',
                                    b: '40% chance, -40% healing for 6s',
                                    i: '🩸',
                                    s: 'Reduces target healing.',
                                },
                                {
                                    n: 'Caltrops',
                                    d: 'Scatter spiked traps; enemies inside bleed for 3s.',
                                    t: 'Ground · bows · stamina (24)',
                                    a: '1-tile zone, 30% damage per second',
                                    b: '2-tile zone, 50% damage per second',
                                    i: '🪤',
                                    s: 'Bleeding trap zone.',
                                },
                            ],
                            [
                                {
                                    n: "Ranger's Vision",
                                    d: 'Permanently extends your archery attack range.',
                                    t: 'Passive',
                                    a: '+0.5 tiles',
                                    b: '+1.5 tiles (Free mode), +1 (Hybrid)',
                                    i: '🔭',
                                    s: 'Longer archery range.',
                                },
                                {
                                    n: 'Phantom Volley',
                                    d: 'Archery capstone: channel, then unleash a five-arrow cone piercing up to 3 enemies.',
                                    t: 'Channelled · bows · stamina (30)',
                                    a: '1.5s charge, 90% per arrow',
                                    b: '0.8s charge, 130% per arrow',
                                    i: '🌧️',
                                    s: 'Five-arrow piercing cone.',
                                },
                            ],
                        ],
                    },
                    {
                        n: 'Magic',
                        tiers: [
                            [
                                {
                                    n: 'Melee Defense',
                                    d: 'Reduces all melee damage taken.',
                                    t: 'Passive',
                                    a: '-3% melee damage',
                                    b: '-15% melee damage',
                                    i: '⚔️',
                                    s: 'Take less melee damage.',
                                },
                                {
                                    n: 'Mana Conservation',
                                    d: 'Lowers spell mana costs; at higher ranks spells can consume no scroll.',
                                    t: 'Passive',
                                    a: '-5% mana cost',
                                    b: '-25% mana cost, 15% free scroll',
                                    i: '💧',
                                    s: 'Cheaper spells, free scrolls.',
                                },
                            ],
                            [
                                {
                                    n: 'Hydromancy',
                                    d: 'Water spells can apply Moist, which amplifies Water damage and feeds Cryostasis.',
                                    t: 'Passive · Water',
                                    a: '20% chance, +0.5% per stack',
                                    b: '60% chance, +2.5% per stack',
                                    i: '🌊',
                                    s: 'Water hits apply Moist.',
                                },
                                {
                                    n: 'Geomancy',
                                    d: 'Earth spells can apply Hardened, which amplifies Earth damage and feeds Tectonic Rupture.',
                                    t: 'Passive · Earth',
                                    a: '20% chance, +0.5% per stack',
                                    b: '60% chance, +2.5% per stack',
                                    i: '⛰️',
                                    s: 'Earth hits apply Hardened.',
                                },
                                {
                                    n: 'Aeromancy',
                                    d: 'Air spells can apply Winded, which amplifies Air damage and feeds Cyclone.',
                                    t: 'Passive · Air',
                                    a: '20% chance, +0.5% per stack',
                                    b: '60% chance, +2.5% per stack',
                                    i: '🌬️',
                                    s: 'Air hits apply Winded.',
                                },
                                {
                                    n: 'Pyromancy',
                                    d: 'Fire spells can apply In Heat, which amplifies Fire damage and feeds Conflagration.',
                                    t: 'Passive · Fire',
                                    a: '20% chance, +0.5% per stack',
                                    b: '60% chance, +2.5% per stack',
                                    i: '🔥',
                                    s: 'Fire hits apply In Heat.',
                                },
                            ],
                            [
                                {
                                    n: 'Spell Resonance',
                                    d: 'Tunes the multi-hit swing on special weapons: more damage per target and lower mana cost per hit.',
                                    t: 'Passive',
                                    a: '25% damage per target, 75% mana',
                                    b: '45% damage per target, 55% mana',
                                    i: '🔁',
                                    s: 'Stronger multi-hit swings.',
                                },
                                {
                                    n: 'Cryostasis',
                                    d: 'Water finisher: consumes Moist stacks for bonus damage and freezes the target for 10s.',
                                    t: 'Aimed · staves · mana (60) · Water',
                                    a: '50% + 5% per stack',
                                    b: '100% + 40% per stack',
                                    i: '🧊',
                                    s: 'Water finisher, freezes target.',
                                },
                                {
                                    n: 'Tectonic Rupture',
                                    d: 'Earth finisher: consumes Hardened stacks for bonus damage and launches the target for 2s.',
                                    t: 'Ground · staves · mana (60) · Earth',
                                    a: '50% + 5% per stack',
                                    b: '100% + 40% per stack',
                                    i: '🌋',
                                    s: 'Earth finisher, launches target.',
                                },
                                {
                                    n: 'Cyclone',
                                    d: 'Air finisher: consumes Winded stacks for bonus damage and blows the target back 2 tiles.',
                                    t: 'Staves · mana (60) · Air',
                                    a: '50% + 5% per stack',
                                    b: '100% + 40% per stack',
                                    i: '🌪️',
                                    s: 'Air finisher, blows target back.',
                                },
                                {
                                    n: 'Conflagration',
                                    d: 'Fire finisher: consumes In Heat stacks on the target for bonus damage.',
                                    t: 'Staves · mana · Fire',
                                    i: '☄️',
                                    s: 'Fire finisher.',
                                },
                            ],
                            [
                                {
                                    n: 'Frost Armour',
                                    d: 'Water cloak for 10s: hits may be partially nullified, and you heal for half of the prevented damage.',
                                    t: 'Self cast · mana (80) · Water',
                                    a: '8% chance to nullify 20% damage',
                                    b: '20% chance to nullify 20% damage',
                                    i: '❄️',
                                    s: 'Water cloak that heals.',
                                },
                                {
                                    n: 'Stone Armour',
                                    d: 'Earth cloak for 10s: flat physical damage reduction; at max rank also blocks the first crowd-control effect.',
                                    t: 'Self cast · mana (80) · Earth',
                                    a: '5% physical reduction',
                                    b: '20% reduction + blocks first crowd control',
                                    i: '🪨',
                                    s: 'Physical damage reduction.',
                                },
                                {
                                    n: 'Wind Armour',
                                    d: 'Air cloak for 10s: chance to dodge attacks and immunity to ground effects.',
                                    t: 'Self cast · mana (80) · Air',
                                    a: '20% dodge',
                                    b: '40% dodge',
                                    i: '🍃',
                                    s: 'Dodge chance, ground immunity.',
                                },
                                {
                                    n: 'Flame Armour',
                                    d: 'Fire cloak for 10s: attackers who hit you may be scorched, burned for a fifth of the damage they dealt.',
                                    t: 'Self cast · mana · Fire',
                                    i: '♨️',
                                    s: 'Scorches attackers.',
                                },
                            ],
                            [
                                {
                                    n: 'Arcane Convergence',
                                    d: 'Magic capstone. Unleashes a different ultimate depending on your staff element: Water knockback wave, Earth damage field, Air knock-up tornado, Fire burning wall, Lightning stun, Void terror, Holy heal.',
                                    t: 'Target · staves · mana · 5 points per rank',
                                    c: 5,
                                    i: '🌌',
                                    s: 'Capstone ultimate by staff element.',
                                    m: 1,
                                },
                            ],
                        ],
                    },
                ];
                const ALPH =
                    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
                const $ = (id) => document.getElementById(id);
                const flat = [];
                TREE.forEach((branch, bi) =>
                    branch.tiers.forEach((tier, ti) =>
                        tier.forEach((ab) => flat.push({ ab, bi, ti })),
                    ),
                );
                let ranks = flat.map((e) => e.ab.f || 0);
                let selected = -1;
                const minRank = (i) => flat[i].ab.f || 0;
                const maxRank = (i) => flat[i].ab.m || 5;
                const cost = (i, r = ranks[i]) =>
                    Math.max(0, r - (flat[i].ab.f || 0)) * (flat[i].ab.c || 1);
                const tierSpent = (bi, ti, rk = ranks) =>
                    flat.reduce(
                        (s, e, i) =>
                            s +
                            (e.bi === bi && e.ti === ti
                                ? Math.max(0, rk[i] - (e.ab.f || 0)) *
                                  (e.ab.c || 1)
                                : 0),
                        0,
                    );
                const totalSpent = (rk = ranks) =>
                    flat.reduce(
                        (s, e, i) =>
                            s +
                            Math.max(0, rk[i] - (e.ab.f || 0)) * (e.ab.c || 1),
                        0,
                    );
                const points = () =>
                    Math.floor((parseFloat($('stLevel').value) || 0) / 3);

                function problem(rk) {
                    for (let i = 0; i < flat.length; i++) {
                        const { ab, bi, ti } = flat[i];
                        if (
                            rk[i] > 0 &&
                            ti > 0 &&
                            tierSpent(bi, ti - 1, rk) < 3
                        )
                            return (
                                ab.n +
                                ' needs 3 points spent in tier ' +
                                ti +
                                ' of ' +
                                TREE[bi].n +
                                '.'
                            );
                        if (
                            rk[i] > 0 &&
                            ab.x &&
                            flat.some(
                                (o, j) =>
                                    j !== i && o.ab.x === ab.x && rk[j] > 0,
                            )
                        )
                            return (
                                ab.n +
                                ' is mutually exclusive with another perk in its tier.'
                            );
                    }
                    return '';
                }
                function say(text, err) {
                    $('stMsg').textContent = text;
                    $('stMsg').classList.toggle('err', !!err);
                }
                function change(i, d) {
                    const next = ranks.slice();
                    next[i] = Math.min(
                        maxRank(i),
                        Math.max(minRank(i), next[i] + d),
                    );
                    if (next[i] === ranks[i]) return;
                    const bad = problem(next);
                    if (bad) {
                        say(
                            d > 0
                                ? bad
                                : 'Removing that rank would break an unlock: ' +
                                      bad,
                            true,
                        );
                        return;
                    }
                    if (d > 0 && totalSpent(next) > points()) {
                        say(
                            'Not enough ability points. Raise your combat level to get more.',
                            true,
                        );
                        return;
                    }
                    ranks = next;
                    say('');
                    render();
                }
                function lockReason(i) {
                    const { ab, bi, ti } = flat[i];
                    if (ti > 0 && tierSpent(bi, ti - 1) < 3)
                        return 'Spend 3 points in tier ' + ti + ' first';
                    if (
                        ab.x &&
                        flat.some(
                            (o, j) =>
                                j !== i && o.ab.x === ab.x && ranks[j] > 0,
                        )
                    )
                        return 'Another exclusive perk is chosen';
                    return '';
                }
                function encode() {
                    let n = ranks.length;
                    while (n > 0 && ranks[n - 1] === 0) n--;
                    let bits = '';
                    for (let i = 0; i < n; i++)
                        bits += ranks[i].toString(2).padStart(3, '0');
                    while (bits.length % 6) bits += '0';
                    let out = '';
                    for (let i = 0; i < bits.length; i += 6)
                        out += ALPH[parseInt(bits.slice(i, i + 6), 2)];
                    return out;
                }
                function decode(code) {
                    code = code.trim();
                    if (!code) throw new Error('Paste a build code first.');
                    let bits = '';
                    for (const ch of code) {
                        const v = ALPH.indexOf(ch);
                        if (v < 0)
                            throw new Error(
                                'The code contains invalid characters.',
                            );
                        bits += v.toString(2).padStart(6, '0');
                    }
                    const rk = [];
                    for (let i = 0; i + 3 <= bits.length; i += 3)
                        rk.push(parseInt(bits.slice(i, i + 3), 2));
                    if (rk.slice(flat.length).some((v) => v !== 0))
                        throw new Error('The code is too long for this tree.');
                    const out = flat.map((e, i) => rk[i] || 0);
                    if (out.some((v, i) => v > maxRank(i) || v < minRank(i)))
                        throw new Error('The code has invalid ranks.');
                    const bad = problem(out);
                    if (bad) throw new Error('Invalid build: ' + bad);
                    return out;
                }
                function details() {
                    const box = $('stTip');
                    const { ab, bi, ti } = flat[selected];
                    const esc = (s) =>
                        s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
                    let h =
                        '<h3>' +
                        ab.i +
                        ' ' +
                        esc(ab.n) +
                        '</h3><p class="note">' +
                        esc(TREE[bi].n) +
                        ' · Tier ' +
                        (ti + 1) +
                        (ab.t ? ' · ' + esc(ab.t) : '') +
                        (ab.m === 1
                            ? ' · single rank, ' + (ab.c || 1) + ' points'
                            : ab.c
                              ? ' · ' + ab.c + ' points per rank'
                              : '') +
                        '</p>';
                    h += '<p class="note">' + esc(ab.d) + '</p>';
                    if (ab.a || ab.b)
                        h +=
                            '<ul>' +
                            (ab.a
                                ? '<li>' +
                                  (ab.m === 1 ? 'Effect' : 'Rank 1') +
                                  ': <span class="dyn">' +
                                  esc(ab.a) +
                                  '</span></li>'
                                : '') +
                            (ab.b && ab.m !== 1
                                ? '<li>Rank 5: <span class="dyn">' +
                                  esc(ab.b) +
                                  '</span></li>'
                                : '') +
                            '</ul>';
                    if (ab.x)
                        h +=
                            '<p class="note">Mutually exclusive with the other perks in this tier.</p>';
                    box.innerHTML = h;
                }
                function render() {
                    let html = '';
                    TREE.forEach((branch, bi) => {
                        const spent = branch.tiers.reduce(
                            (s, _, ti) => s + tierSpent(bi, ti),
                            0,
                        );
                        html +=
                            '<div class="stBranch"><h3>' +
                            branch.n +
                            '<span>' +
                            spent +
                            ' points</span></h3>';
                        for (let ti = branch.tiers.length - 1; ti >= 0; ti--) {
                            const tier = branch.tiers[ti];
                            const open = ti === 0 || tierSpent(bi, ti - 1) >= 3;
                            const req =
                                ti === 0
                                    ? ''
                                    : open
                                      ? ' · unlocked'
                                      : ' · needs 3 points in tier ' +
                                        ti +
                                        ' (' +
                                        tierSpent(bi, ti - 1) +
                                        '/3)';
                            html +=
                                '<div class="stTier"><div class="stTierLabel' +
                                (open ? ' open' : '') +
                                '">Tier ' +
                                (ti + 1) +
                                req +
                                '</div>';
                            tier.forEach((ab) => {
                                const i = flat.findIndex((e) => e.ab === ab);
                                const reason = lockReason(i);
                                const r = ranks[i];
                                const pips =
                                    '●'.repeat(r) + '○'.repeat(maxRank(i) - r);
                                html +=
                                    '<div class="stAb' +
                                    (r > 0 ? ' on' : '') +
                                    (reason ? ' locked' : '') +
                                    '' +
                                    '" data-i="' +
                                    i +
                                    '"' +
                                    (reason ? ' title="' + reason + '"' : '') +
                                    '>';
                                html +=
                                    '<div class="stAbHead"><span class="stIcon" aria-hidden="true">' +
                                    ab.i +
                                    '</span><div class="stAbName">' +
                                    ab.n +
                                    '</div></div><div class="stAbDesc">' +
                                    ab.s +
                                    '</div><div class="stAbRow"><span class="stPips">' +
                                    pips +
                                    '</span><span class="stAbBtns">';
                                html +=
                                    '<button type="button" data-d="-1" ' +
                                    (r <= minRank(i) ? 'disabled' : '') +
                                    ' aria-label="Remove rank">−</button>';
                                html +=
                                    '<button type="button" data-d="1" ' +
                                    (r >= maxRank(i) || reason
                                        ? 'disabled'
                                        : '') +
                                    ' aria-label="Add rank">+</button></span></div>';
                                html +=
                                    '<div class="stCost">' +
                                    (ab.m === 1
                                        ? ab.c + ' pts'
                                        : ab.c
                                          ? ab.c + ' pts per rank'
                                          : ab.f
                                            ? 'Rank 1 free'
                                            : '1 pt per rank') +
                                    '</div></div>';
                            });
                            html += '</div>';
                        }
                        html += '</div>';
                    });
                    $('stTree').innerHTML = html;
                    const spent = totalSpent();
                    $('stSpent').textContent = spent;
                    $('stTotal').textContent = points();
                    document
                        .querySelector('.stPoints')
                        .classList.toggle('over', spent > points());
                    $('stExport').value = encode();
                }
                function placeTip(card) {
                    const tip = $('stTip');
                    const r = card.getBoundingClientRect();
                    const tw = Math.min(340, window.innerWidth - 16);
                    tip.style.width = tw + 'px';
                    let left = Math.min(
                        Math.max(8, r.left + r.width / 2 - tw / 2),
                        window.innerWidth - tw - 8,
                    );
                    tip.style.left = left + 'px';
                    const th = tip.offsetHeight;
                    const below = r.bottom + 8 + th <= window.innerHeight;
                    tip.style.top =
                        (below ? r.bottom + 8 : Math.max(8, r.top - th - 8)) +
                        'px';
                }
                function showTip(card) {
                    selected = Number(card.dataset.i);
                    details();
                    $('stTip').hidden = false;
                    placeTip(card);
                }
                $('stTree').addEventListener('mouseover', (event) => {
                    const card = event.target.closest('.stAb');
                    if (card) showTip(card);
                });
                $('stTree').addEventListener('mouseout', (event) => {
                    const card = event.target.closest('.stAb');
                    if (card && !card.contains(event.relatedTarget))
                        $('stTip').hidden = true;
                });
                window.addEventListener(
                    'scroll',
                    () => {
                        $('stTip').hidden = true;
                    },
                    { passive: true },
                );
                $('stTree').addEventListener('click', (event) => {
                    const card = event.target.closest('.stAb');
                    if (!card) return;
                    const i = Number(card.dataset.i);
                    const btn = event.target.closest('button[data-d]');
                    if (btn && !btn.disabled) {
                        change(i, Number(btn.dataset.d));
                        const fresh = $('stTree').querySelector(
                            '.stAb[data-i="' + i + '"]',
                        );
                        if (fresh) showTip(fresh);
                    } else if (!btn) {
                        showTip(card);
                    }
                });
                $('stLevel').addEventListener('input', () => {
                    const over = totalSpent() > points();
                    say(
                        over
                            ? 'You have spent more points than your combat level provides.'
                            : '',
                        over,
                    );
                    render();
                });
                $('stReset').addEventListener('click', () => {
                    ranks = flat.map((e) => e.ab.f || 0);
                    say('');
                    render();
                });
                $('stCopy').addEventListener('click', async () => {
                    const text = $('stExport').value;
                    try {
                        await navigator.clipboard.writeText(text);
                        say('Build code copied.');
                    } catch (e) {
                        $('stExport').select();
                        say('Press Ctrl+C to copy the selected code.');
                    }
                });
                $('stLoad').addEventListener('click', () => {
                    try {
                        const rk = decode($('stImport').value);
                        ranks = rk;
                        const need = totalSpent() * 3;
                        if (need > (parseFloat($('stLevel').value) || 0))
                            $('stLevel').value = need;
                        say('Build imported.');
                        render();
                    } catch (e) {
                        say(e.message, true);
                    }
                });
                $('stImport').addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') $('stLoad').click();
                });
                render();
            })();
        
;
            (() => {
                const ITEMS = [
                    ['Aero Staff', 1, 'wm', 'Magic 1'],
                    ['Black Wizard Hat', 1, 'am', 'Magic 1'],
                    ['Blue Wizard Hat', 1, 'am', 'Magic 1'],
                    ['Bronze Axinite Necklace', 20, 'xm', 'Strength 20'],
                    ['Bronze Axinite Ring', 20, 'xm', 'Strength 20'],
                    ['Bronze Beryl Ring', 10, 'xm', 'Accuracy 10'],
                    ['Bronze Opal Necklace', 20, 'xr', 'Archery 20'],
                    ['Bronze Opal Ring', 20, 'xr', 'Archery 20'],
                    ['Bronze Topaz Necklace', 20, 'xg', 'Magic 20'],
                    ['Bronze Topaz Ring', 20, 'xg', 'Magic 20'],
                    ['Cerulean Boots', 50, 'ar', 'Archery 50'],
                    ['Cerulean Hood', 50, 'ar', 'Archery 50'],
                    ['Cerulean Quiver', 50, 'xr', 'Archery 50'],
                    ['Copper Battleaxe', 1, 'ws', 'Strength 1'],
                    ['Copper Boots', 1, 'ad', 'Defense 1'],
                    ['Copper Chestplate', 1, 'ad', 'Defense 1'],
                    ['Copper Greatsword', 1, 'ws', 'Strength 1'],
                    ['Copper Helmet', 1, 'ad', 'Defense 1'],
                    ['Copper Legplates', 1, 'ad', 'Defense 1'],
                    ['Copper Shield', 1, 'sh', 'Defense 1'],
                    ['Copper Spear', 1, 'wa', 'Accuracy 1'],
                    ['Copper Sword', 1, 'wa', 'Accuracy 1'],
                    ['Crimson Boots', 60, 'ar', 'Archery 60'],
                    ['Crimson Hood', 60, 'ar', 'Archery 60'],
                    ['Crimson Quiver', 60, 'xr', 'Archery 60'],
                    ['Crimson Wizard Hat', 1, 'am', 'Magic 1'],
                    ['Dark Blue Wizard Hat', 1, 'am', 'Magic 1'],
                    ['Dark Mage Hood', 35, 'am', 'Magic 35'],
                    ['Demon Eye Ring', 55, 'xr', 'Archery 55'],
                    ['Emerald Gold Bracelet', 40, 'xr', 'Archery 40'],
                    ['Ethereal Ring', 80, 'xg', 'Magic 80'],
                    ['Frostveil Boots', 80, 'ar', 'Archery 80'],
                    ['Frostveil Hood', 80, 'ar', 'Archery 80'],
                    ['Frostveil Quiver', 80, 'xr', 'Archery 80'],
                    ['Frozen Crown', 85, 'am', 'Magic 85'],
                    ['Gold Amethyst Necklace', 50, 'xg', 'Magic 50'],
                    ['Gold Amethyst Ring', 50, 'xg', 'Magic 50'],
                    ['Gold Dark Mage Hood', 40, 'am', 'Magic 40'],
                    ['Gold Emerald Necklace', 50, 'xr', 'Archery 50'],
                    ['Gold Emerald Ring', 50, 'xr', 'Archery 50'],
                    ['Gold Ruby Necklace', 50, 'xm', 'Strength 50'],
                    ['Gold Ruby Ring', 50, 'xm', 'Strength 50'],
                    ['Green Wizard Hat', 1, 'am', 'Magic 1'],
                    ['Lava Boots', 25, 'ar', 'Archery 25'],
                    ['Lava Snekskin Body', 30, 'ar', 'Archery 30'],
                    ['Lava Snekskin Boots', 30, 'ar', 'Archery 30'],
                    ['Lava Snekskin Hood', 30, 'ar', 'Archery 30'],
                    ['Lava Snekskin Leggings', 30, 'ar', 'Archery 30'],
                    ['Lava Snekskin Quiver', 30, 'xr', 'Archery 30'],
                    ['Leather Boots', 1, 'ar', 'Archery 1'],
                    ['Leather Chestpiece', 1, 'ar', 'Archery 1'],
                    ['Leather Hood', 1, 'ar', 'Archery 1'],
                    ['Leather Leggings', 1, 'ar', 'Archery 1'],
                    ['Leather Quiver', 1, 'xr', 'Archery 1'],
                    ['Lunar Boots', 90, 'ar', 'Archery 90'],
                    ['Lunar Hood', 90, 'ar', 'Archery 90'],
                    ['Lunar Quiver', 90, 'xr', 'Archery 90'],
                    ['Magma Boots', 35, 'am', 'Magic 35'],
                    ['Magma Helm', 35, 'am', 'Magic 35'],
                    ['Mouse Blue Ears', 20, 'am', 'Magic 20'],
                    ['Mouse Green Ears', 20, 'ar', 'Archery 20'],
                    ['Mouse Red Ears', 20, 'ad', 'Strength 20'],
                    ['Oak Bow', 1, 'wr', 'Archery 1'],
                    ['Obsidian Boots', 70, 'ar', 'Archery 70'],
                    ['Obsidian Hood', 70, 'ar', 'Archery 70'],
                    ['Obsidian Quiver', 70, 'xr', 'Archery 70'],
                    ['Orchide Body', 20, 'ar', 'Archery 20'],
                    ['Orchide Boots', 20, 'ar', 'Archery 20'],
                    ['Orchide Hood', 20, 'ar', 'Archery 20'],
                    ['Orchide Leggings', 20, 'ar', 'Archery 20'],
                    ['Orchide Quiver', 20, 'xr', 'Archery 20'],
                    ['Pilgrim Hat', 35, 'am', 'Magic 35'],
                    ['Pink Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Purple Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Red Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Silver Citrine Necklace', 40, 'xm', 'Strength 40'],
                    ['Silver Citrine Ring', 40, 'xm', 'Strength 40'],
                    ['Silver Lapis Lazuli Necklace', 40, 'xr', 'Archery 40'],
                    ['Silver Lapis Lazuli Ring', 40, 'xr', 'Archery 40'],
                    ['Silver Peridot Necklace', 40, 'xg', 'Magic 40'],
                    ['Silver Peridot Ring', 40, 'xg', 'Magic 40'],
                    ['Skeleton Ring', 50, 'xm', 'Strength 50'],
                    ['Snekskin Body', 10, 'ar', 'Archery 10'],
                    ['Snekskin Boots', 10, 'ar', 'Archery 10'],
                    ['Snekskin Hood', 10, 'ar', 'Archery 10'],
                    ['Snekskin Leggings', 10, 'ar', 'Archery 10'],
                    ['Snekskin Quiver', 10, 'xr', 'Archery 10'],
                    ['The Captured Eye', 75, 'xg', 'Magic 75'],
                    ['The Innocent Whisper', 75, 'xr', 'Archery 75'],
                    ['The Sea of Tranquility', 75, 'xm', 'Strength 75'],
                    ['Torch', 1, 'wm', 'Magic 1'],
                    ['Turquoise Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Verdant Body', 40, 'ar', 'Archery 40'],
                    ['Verdant Boots', 40, 'ar', 'Archery 40'],
                    ['Verdant Hood', 40, 'ar', 'Archery 40'],
                    ['Verdant Leggings', 40, 'ar', 'Archery 40'],
                    ['Verdant Quiver', 40, 'xr', 'Archery 40'],
                    ['White Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Witch Hat', 15, 'am', 'Magic 15'],
                    ['Wooden Dagger', 1, 'ws', 'Strength 1'],
                    ['Wooden Shield', 1, 'sh', 'Defense 1'],
                    ['Yellow Wizard Hat', 30, 'am', 'Magic 30'],
                    ['Palm Bow', 5, 'wr', 'Archery 5'],
                    ['Lightning Staff', 7, 'wm', 'Magic 7'],
                    ['Bronze Battleaxe', 10, 'ws', 'Strength 10'],
                    ['Bronze Beryl Necklace', 10, 'xm', 'Defense 10'],
                    ['Bronze Boots', 10, 'ad', 'Defense 10'],
                    ['Bronze Chestplate', 10, 'ad', 'Defense 10'],
                    ['Bronze Greatsword', 10, 'ws', 'Strength 10'],
                    ['Bronze Helmet', 10, 'ad', 'Defense 10'],
                    ['Bronze Legplates', 10, 'ad', 'Defense 10'],
                    ['Bronze Shield', 10, 'sh', 'Defense 10'],
                    ['Bronze Spear', 10, 'wa', 'Accuracy 10'],
                    ['Bronze Sword', 10, 'wa', 'Accuracy 10'],
                    ['Heliphatit Bow', 10, 'wr', 'Archery 10'],
                    ['Shiny Dagger', 10, 'ws', 'Strength 10'],
                    ['Aqua Staff', 13, 'wm', 'Magic 13'],
                    ['Amethyst Boots', 25, 'am', 'Magic 25 · Defense 15'],
                    ['Amethyst Legplates', 30, 'am', 'Magic 30 · Defense 15'],
                    ['Aquasillius Bow', 15, 'wr', 'Archery 15'],
                    ['Ice Sword', 17, 'wa', 'Accuracy 17'],
                    ['Nature Staff', 17, 'wm', 'Magic 17'],
                    ['Amethyst Helm', 25, 'am', 'Magic 25 · Defense 20'],
                    ['Crested Shield', 20, 'sh', 'Defense 20'],
                    ['Eye Sword', 20, 'ws', 'Strength 20'],
                    ['Iron Battleaxe', 20, 'ws', 'Strength 20'],
                    ['Iron Boots', 20, 'ad', 'Defense 20'],
                    ['Iron Chestplate', 20, 'ad', 'Defense 20'],
                    ['Iron Greatsword', 20, 'ws', 'Strength 20'],
                    ['Iron Helmet', 20, 'ad', 'Defense 20'],
                    ['Iron Legplates', 20, 'ad', 'Defense 20'],
                    ['Iron Shield', 20, 'sh', 'Defense 20'],
                    ['Iron Spear', 20, 'wa', 'Accuracy 20'],
                    ['Iron Sword', 20, 'wa', 'Accuracy 20'],
                    ['Lantern', 20, 'wm', 'Magic 20'],
                    ['Magic Hamberge', 20, 'wm', 'Magic 20'],
                    ['Mouse Yellow Ears', 20, 'ad', 'Defense 20'],
                    ['Scarab Helmet', 35, 'ar', 'Archery 35 · Defense 20'],
                    ['Zon Bow', 20, 'wr', 'Archery 20'],
                    ['Skeleton Helm', 23, 'ad', 'Defense 23'],
                    ['Blue Lightsaber', 25, 'ws', 'Strength 25'],
                    ['Cheese Necklace', 25, 'xm', 'Defense 25'],
                    ['Club', 25, 'ws', 'Strength 25'],
                    ['Fire Staff', 25, 'wm', 'Magic 25'],
                    ['Goblin Necklace', 25, 'xm', 'Defense 25'],
                    ["Golem's Mace", 25, 'ws', 'Strength 25'],
                    ['Iron Round Shield', 25, 'sh', 'Defense 25'],
                    ['Night Sword', 25, 'wa', 'Accuracy 25'],
                    ['Royal Crown', 55, 'am', 'Magic 55 · Defense 25'],
                    ['Scimitar', 25, 'ws', 'Strength 25'],
                    ['Slime Helmet', 33, 'ar', 'Archery 33 · Defense 25'],
                    ['Wolf Helmet', 29, 'ad', 'Defense 29'],
                    ['Alkythn Bow', 30, 'wr', 'Archery 30'],
                    ['Amethyst Chestplate', 30, 'am', 'Magic 30 · Defense 30'],
                    ['Cerulean Leggings', 50, 'ar', 'Archery 50 · Defense 30'],
                    ['Cheese Staff', 30, 'wm', 'Magic 30'],
                    ['Dark Dagger', 30, 'ws', 'Strength 30'],
                    ['Emerald Boots', 30, 'ar', 'Archery 30 · Defense 30'],
                    ['Emerald Chestplate', 30, 'ar', 'Archery 30 · Defense 30'],
                    ['Emerald Helm', 30, 'ar', 'Archery 30 · Defense 30'],
                    ['Emerald Legplates', 30, 'ar', 'Archery 30 · Defense 30'],
                    ['Eyeball', 33, 'ar', 'Archery 33 · Defense 30'],
                    ['Huuuuhh??', 50, 'am', 'Magic 50 · Defense 30'],
                    ['Nisoc Battleaxe', 30, 'ws', 'Strength 30'],
                    ['Nisoc Boots', 30, 'ad', 'Defense 30'],
                    ['Nisoc Chestplate', 30, 'ad', 'Defense 30'],
                    ['Nisoc Greatsword', 30, 'ws', 'Strength 30'],
                    ['Nisoc Helmet', 30, 'ad', 'Defense 30'],
                    ['Nisoc Legplates', 30, 'ad', 'Defense 30'],
                    ['Nisoc Shield', 30, 'sh', 'Defense 30'],
                    ['Nisoc Spear', 30, 'wa', 'Accuracy 30'],
                    ['Nisoc Sword', 30, 'wa', 'Accuracy 30'],
                    ['Pumpkin Warhammer', 30, 'ws', 'Strength 30'],
                    ['Ruby Boots', 30, 'as', 'Strength 30 · Defense 30'],
                    ['Ruby Chestplate', 30, 'as', 'Strength 30 · Defense 30'],
                    ['Ruby Helm', 30, 'as', 'Strength 30 · Defense 30'],
                    ['Ruby Legplates', 30, 'as', 'Strength 30 · Defense 30'],
                    ['Magma Bow', 33, 'wr', 'Archery 33'],
                    ['Cheese Sword', 35, 'wa', 'Accuracy 35'],
                    ['Dark Staff', 35, 'wm', 'Magic 35'],
                    ["Scarab's Boots", 35, 'ar', 'Archery 35 · Defense 35'],
                    ["Scarab's Chest", 35, 'ar', 'Archery 35 · Defense 35'],
                    ["Scarab's Legplates", 35, 'ar', 'Archery 35 · Defense 35'],
                    ['Spiky Helmet', 35, 'as', 'Strength 35 · Defense 35'],
                    ['Spruce Bow', 35, 'wr', 'Archery 35'],
                    ['Sycophant', 35, 'ws', 'Strength 35'],
                    ['Demonic Helm', 39, 'ad', 'Defense 39'],
                    ['Blue Flame Helmet', 65, 'am', 'Magic 65 · Defense 40'],
                    ['Bluemoon Staff', 40, 'wm', 'Magic 40'],
                    ['Crimson Body', 60, 'ar', 'Archery 60 · Defense 40'],
                    ['Crimson Leggings', 60, 'ar', 'Archery 60 · Defense 40'],
                    ['Crystal Bow', 40, 'wr', 'Archery 40'],
                    [
                        'Dark Skeleton Helm',
                        40,
                        'as',
                        'Strength 40 · Defense 37',
                    ],
                    ['Dark Wings', 50, 'xg', 'Magic 50 · Defense 40'],
                    ['Deep Ocean Lantern', 40, 'wm', 'Magic 40'],
                    ['Flame Helmet', 65, 'ar', 'Archery 65 · Defense 40'],
                    [
                        'Frost Phantom Boots',
                        60,
                        'ar',
                        'Archery 60 · Defense 40',
                    ],
                    [
                        'Frost Phantom Chest',
                        60,
                        'ar',
                        'Archery 60 · Defense 40',
                    ],
                    [
                        'Frost Phantom Helmet',
                        60,
                        'ar',
                        'Archery 60 · Defense 40',
                    ],
                    [
                        'Frost Phantom Legplates',
                        60,
                        'ar',
                        'Archery 60 · Defense 40',
                    ],
                    ['Frostbite Boots', 60, 'am', 'Magic 60 · Defense 40'],
                    ['Frostbite Chestplate', 60, 'am', 'Magic 60 · Defense 40'],
                    ['Frostbite Helmet', 60, 'am', 'Magic 60 · Defense 40'],
                    ['Frostbite Legplates', 60, 'am', 'Magic 60 · Defense 40'],
                    ["Gold Golem's Mace", 40, 'ws', 'Strength 40'],
                    ['Pine Bow', 40, 'wr', 'Archery 40'],
                    ['Silver Battleaxe', 40, 'ws', 'Strength 40'],
                    ['Silver Greatsword', 40, 'ws', 'Strength 40'],
                    ['Silver Shield', 40, 'sh', 'Defense 40'],
                    ['Silver Spear', 40, 'wa', 'Accuracy 40'],
                    ['Silver Sword', 40, 'wa', 'Accuracy 40'],
                    ['Banana Staff', 45, 'wm', 'Magic 45'],
                    ['Birch Bow', 45, 'wr', 'Archery 45'],
                    ['Bone Bonker', 45, 'ws', 'Strength 45'],
                    [
                        'Corrupted Amethyst Boots',
                        45,
                        'am',
                        'Magic 45 · Defense 45',
                    ],
                    [
                        'Corrupted Amethyst Chestplate',
                        45,
                        'am',
                        'Magic 45 · Defense 45',
                    ],
                    [
                        'Corrupted Amethyst Helm',
                        45,
                        'am',
                        'Magic 45 · Defense 45',
                    ],
                    [
                        'Corrupted Amethyst Legplates',
                        45,
                        'am',
                        'Magic 45 · Defense 45',
                    ],
                    [
                        'Corrupted Emerald Boots',
                        45,
                        'ar',
                        'Archery 45 · Defense 45',
                    ],
                    [
                        'Corrupted Emerald Chestplate',
                        45,
                        'ar',
                        'Archery 45 · Defense 45',
                    ],
                    [
                        'Corrupted Emerald Helm',
                        45,
                        'ar',
                        'Archery 45 · Defense 45',
                    ],
                    [
                        'Corrupted Emerald Legplates',
                        45,
                        'ar',
                        'Archery 45 · Defense 45',
                    ],
                    [
                        'Corrupted Ruby Boots',
                        45,
                        'as',
                        'Strength 45 · Defense 45',
                    ],
                    [
                        'Corrupted Ruby Chestplate',
                        45,
                        'as',
                        'Strength 45 · Defense 45',
                    ],
                    [
                        'Corrupted Ruby Helm',
                        45,
                        'as',
                        'Strength 45 · Defense 45',
                    ],
                    [
                        'Corrupted Ruby Legplates',
                        45,
                        'as',
                        'Strength 45 · Defense 45',
                    ],
                    ['Crown of the Goblin King', 45, 'ad', 'Defense 45'],
                    ['Fire Sword', 45, 'ws', 'Strength 45'],
                    ['Goblin Eye Ring', 45, 'xm', 'Defense 45'],
                    ['Pirate Hat', 45, 'ar', 'Archery 45 · Defense 45'],
                    ['Royal Rapier', 45, 'wa', 'Accuracy 45'],
                    ['Tide Sword', 45, 'ws', 'Strength 45'],
                    ['Cerulean Body', 50, 'ar', 'Archery 50 · Defense 30'],
                    ['Cinnabar Battleaxe', 50, 'ws', 'Strength 50'],
                    ['Cinnabar Boots', 50, 'ad', 'Defense 50'],
                    ['Cinnabar Chestplate', 50, 'ad', 'Defense 50'],
                    ['Cinnabar Greatsword', 50, 'ws', 'Strength 50'],
                    ['Cinnabar Helmet', 50, 'ad', 'Defense 50'],
                    ['Cinnabar Legplates', 50, 'ad', 'Defense 50'],
                    ['Cinnabar Shield', 50, 'sh', 'Defense 50'],
                    ['Cinnabar Spear', 50, 'wa', 'Accuracy 50'],
                    ['Cinnabar Sword', 50, 'wa', 'Accuracy 50'],
                    ['Demonic Staff', 50, 'wm', 'Magic 50'],
                    ['Frost Bow', 50, 'wr', 'Archery 50'],
                    ['Light Dagger', 50, 'ws', 'Strength 50'],
                    ['Obsidian Body', 70, 'ar', 'Archery 70 · Defense 50'],
                    ['Obsidian Leggings', 70, 'ar', 'Archery 70 · Defense 50'],
                    ['Royal Cape', 50, 'xm', 'Defense 50'],
                    ['Ancient Shovel', 55, 'ws', 'Strength 55'],
                    ['Black Flame Helmet', 65, 'ar', 'Archery 65 · Defense 55'],
                    ['Helm of Liberty', 55, 'as', 'Strength 55 · Defense 55'],
                    ['Ice Palm Bow', 55, 'wr', 'Archery 55'],
                    ['Shield of Liberty', 55, 'sh', 'Defense 55'],
                    ['Sunrise Greataxe', 55, 'ws', 'Strength 55'],
                    [
                        "Arjuna's Blessed Boots",
                        80,
                        'am',
                        'Magic 80 · Defense 60',
                    ],
                    [
                        "Arjuna's Blessed Helmet",
                        80,
                        'am',
                        'Magic 80 · Defense 60',
                    ],
                    [
                        "Arjuna's Blessed Robe",
                        80,
                        'am',
                        'Magic 80 · Defense 60',
                    ],
                    [
                        "Arjuna's Blessed Skirt",
                        80,
                        'am',
                        'Magic 80 · Defense 60',
                    ],
                    ['Bat Sword', 60, 'ws', 'Strength 60'],
                    ['Bloodwood Bow', 60, 'wr', 'Archery 60'],
                    ['Frostfire Wings', 80, 'xg', 'Magic 80 · Defense 60'],
                    ['Frostveil Body', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Frostveil Leggings', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Pythar Battleaxe', 60, 'ws', 'Strength 60'],
                    ['Pythar Boots', 60, 'ad', 'Defense 60'],
                    ['Pythar Chestplate', 60, 'ad', 'Defense 60'],
                    ['Pythar Greatsword', 60, 'ws', 'Strength 60'],
                    ['Pythar Helmet', 60, 'ad', 'Defense 60'],
                    ['Pythar Legplates', 60, 'ad', 'Defense 60'],
                    ['Pythar Shield', 60, 'sh', 'Defense 60'],
                    ['Pythar Spear', 60, 'wa', 'Accuracy 60'],
                    ['Pythar Sword', 60, 'wa', 'Accuracy 60'],
                    ['Samurai Chestplate', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Samurai Geta', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Samurai Helmet', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Samurai Legplates', 80, 'ar', 'Archery 80 · Defense 60'],
                    ['Sentinel Boots', 60, 'as', 'Strength 60 · Defense 60'],
                    [
                        'Sentinel Chestplate',
                        60,
                        'as',
                        'Strength 60 · Defense 60',
                    ],
                    ['Sentinel Helm', 60, 'as', 'Strength 60 · Defense 60'],
                    [
                        'Sentinel Legplates',
                        60,
                        'as',
                        'Strength 60 · Defense 60',
                    ],
                    ['Sentinel Shield', 60, 'sh', 'Defense 60'],
                    ['Sentinel Sword', 60, 'wa', 'Accuracy 60'],
                    ['Sunshine Staff', 60, 'wm', 'Magic 60'],
                    [
                        'Cursed Flame Helmet',
                        65,
                        'as',
                        'Strength 65 · Defense 40',
                    ],
                    ['Dragon Scale', 65, 'ws', 'Strength 65'],
                    ['Fire Bow', 65, 'wr', 'Archery 65'],
                    ['Green Lightsaber', 65, 'ws', 'Strength 65'],
                    ['Pineapple Staff', 65, 'wm', 'Magic 65'],
                    ['Blood Staff', 69, 'wm', 'Magic 69'],
                    ['Chaos Staff', 69, 'wm', 'Magic 69'],
                    ['Chaos Wand', 69, 'wm', 'Magic 69'],
                    ['Clam Shield', 69, 'sh', 'Defense 69'],
                    ['Galvanized Steel Bar', 69, 'ws', 'Strength 69'],
                    ['Wood Veneer', 69, 'ws', 'Strength 69'],
                    ['Flastel Bow', 70, 'wr', 'Archery 70'],
                    ['Hell Sword', 70, 'ws', 'Strength 70'],
                    ['Ice Wing Kopesh', 70, 'ws', 'Strength 70'],
                    ['Lunar Body', 90, 'ar', 'Archery 90 · Defense 70'],
                    ['Lunar Leggings', 90, 'ar', 'Archery 90 · Defense 70'],
                    ['Opal Dagger', 70, 'ws', 'Strength 70'],
                    ['Radioactive Sword', 70, 'ws', 'Strength 70'],
                    ['Ronin Hat', 85, 'ar', 'Archery 85 · Defense 70'],
                    ['Solar Staff', 70, 'wm', 'Magic 70'],
                    ['Swash Buckler', 70, 'wm', 'Magic 70'],
                    ['Twilight Greataxe', 70, 'ws', 'Strength 70'],
                    ['Winter Majesty Cape', 70, 'xm', 'Defense 70'],
                    ['Arcan Orb', 75, 'wm', 'Magic 75'],
                    ['Cursed Bow', 75, 'wr', 'Archery 75'],
                    ['Puhrix Bow', 75, 'wr', 'Archery 75'],
                    ['Candy Cane Bow', 80, 'wr', 'Archery 80'],
                    ['Colossal Boots', 80, 'ad', 'Defense 80'],
                    ['Colossal Chestplate', 80, 'ad', 'Defense 80'],
                    ['Colossal Helmet', 80, 'ad', 'Defense 80'],
                    ['Colossal Legplates', 80, 'ad', 'Defense 80'],
                    ['Colossal Shield', 80, 'sh', 'Defense 80'],
                    ['Hellhound Fang', 80, 'ws', 'Strength 80'],
                    ['Hellkeeper Boots', 80, 'as', 'Strength 65 · Defense 80'],
                    [
                        'Hellkeeper Chestplate',
                        80,
                        'as',
                        'Strength 65 · Defense 80',
                    ],
                    ['Hellkeeper Helm', 80, 'as', 'Strength 65 · Defense 80'],
                    [
                        'Hellkeeper Legplates',
                        80,
                        'as',
                        'Strength 65 · Defense 80',
                    ],
                    ['Ibo Battleaxe', 80, 'ws', 'Strength 80'],
                    ['Ibo Boots', 80, 'ad', 'Defense 80'],
                    ['Ibo Chestplate', 80, 'ad', 'Defense 80'],
                    ['Ibo Greatsword', 80, 'ws', 'Strength 80'],
                    ['Ibo Helmet', 80, 'ad', 'Defense 80'],
                    ['Ibo Legplates', 80, 'ad', 'Defense 80'],
                    ['Ibo Shield', 80, 'sh', 'Defense 80'],
                    ['Ibo Spear', 80, 'wa', 'Accuracy 80'],
                    ['Ibo Sword', 80, 'wa', 'Accuracy 80'],
                    ['Moonlight Staff', 80, 'wm', 'Magic 80'],
                    ['Ruthless Dragon Scale', 80, 'ws', 'Strength 80'],
                    ['The Forsaken Sin', 80, 'xm', 'Defense 80'],
                    ['Bident', 85, 'wa', 'Accuracy 85'],
                    ['Fury of Nature', 85, 'xm', 'Defense 85'],
                    ['Shield of Glory', 85, 'sh', 'Defense 85'],
                    ['Shrimp Bow', 85, 'wr', 'Archery 85'],
                    ['Timeless Glaive', 85, 'wa', 'Accuracy 85'],
                    ["Witch's Staff of the Moon", 85, 'wm', 'Magic 85'],
                    ['Ethereal Blade', 90, 'ws', 'Strength 90'],
                    ['Ethereal Mage Boots', 95, 'am', 'Magic 95 · Defense 90'],
                    [
                        'Ethereal Mage Chestplate',
                        95,
                        'am',
                        'Magic 95 · Defense 90',
                    ],
                    ['Ethereal Mage Helmet', 95, 'am', 'Magic 95 · Defense 90'],
                    [
                        'Ethereal Mage Legplates',
                        95,
                        'am',
                        'Magic 95 · Defense 90',
                    ],
                    ['Fox Gargoyle Body', 95, 'ar', 'Archery 95 · Defense 90'],
                    ['Fox Gargoyle Boots', 95, 'ar', 'Archery 95 · Defense 90'],
                    ['Fox Gargoyle Hood', 95, 'ar', 'Archery 95 · Defense 90'],
                    [
                        'Fox Gargoyle Leggings',
                        95,
                        'ar',
                        'Archery 95 · Defense 90',
                    ],
                    ['Jeweled Dagger', 90, 'ws', 'Strength 90'],
                    [
                        'Meteorite Chestplate',
                        90,
                        'as',
                        'Strength 90 · Defense 90',
                    ],
                    ['Moon Greataxe', 90, 'ws', 'Strength 90'],
                    ['Ethereal Crossbow', 95, 'wr', 'Archery 95'],
                    ['Ethereal Longsword', 95, 'wa', 'Accuracy 95'],
                    ['Ethereal Staff', 95, 'wm', 'Magic 95'],
                    ['Meteorite Boots', 95, 'as', 'Strength 95 · Defense 90'],
                    ['Meteorite Helmet', 95, 'as', 'Strength 95 · Defense 90'],
                    [
                        'Meteorite Legplates',
                        95,
                        'as',
                        'Strength 95 · Defense 90',
                    ],
                    ['Angelic Blade', 100, 'ws', 'Strength 100'],
                ];
                const GROUPS = {
                    wa: ['weapons', 'Accuracy weapons', 'Swords and spears'],
                    ws: [
                        'weapons',
                        'Strength weapons',
                        'Greatswords, battleaxes, blunts, daggers',
                    ],
                    wr: ['weapons', 'Archery weapons', 'Bows'],
                    wm: [
                        'weapons',
                        'Magic weapons',
                        'Staves, wands, magic swords, off-hands',
                    ],
                    ad: ['armor', 'Defense armor', 'Defense only'],
                    as: [
                        'armor',
                        'Defense + Strength armor',
                        'Heavy melee gear',
                    ],
                    ar: ['armor', 'Defense + Archery armor', 'Ranger gear'],
                    am: ['armor', 'Defense + Magic armor', 'Mage gear'],
                    sh: ['armor', 'Shields', 'Defense'],
                    xm: ['acc', 'Melee accessories', 'Necklaces, rings, capes'],
                    xr: [
                        'acc',
                        'Archery accessories',
                        'Necklaces, rings, quivers',
                    ],
                    xg: ['acc', 'Magic accessories', 'Necklaces, rings, wings'],
                };
                const ORDER = Object.keys(GROUPS);
                const STYLE_OF = {
                    wa: 'melee',
                    ws: 'melee',
                    ad: 'melee',
                    as: 'melee',
                    sh: 'melee',
                    xm: 'melee',
                    wr: 'archery',
                    ar: 'archery',
                    xr: 'archery',
                    wm: 'magic',
                    am: 'magic',
                    xg: 'magic',
                };
                const SKILL_ICON = {
                    wa: 'accuracy',
                    ws: 'strength',
                    wr: 'archery',
                    wm: 'magic',
                    ad: 'defense',
                    as: 'defense',
                    ar: 'defense',
                    am: 'defense',
                    sh: 'defense',
                };
                const ICON_RULES = [
                    [/crossbow|\bbow\b/i, '🏹'],
                    [/staff|wand|hamberge/i, '🪄'],
                    [/dagger|fang/i, '🗡️'],
                    [/spear|bident|glaive/i, '🔱'],
                    [/axe\b|greataxe/i, '🪓'],
                    [/mace|club|warhammer|bonker|shovel|bar\b|veneer/i, '🔨'],
                    [/shield/i, '🛡️'],
                    [/lantern/i, '🏮'],
                    [/torch/i, '🔥'],
                    [/orb/i, '🔮'],
                    [/wings/i, '🪽'],
                    [/quiver/i, '🎒'],
                    [/cape/i, '🧣'],
                    [/ring|bracelet/i, '💍'],
                    [
                        /necklace|whisper|sin\b|tranquility|captured eye|fury of nature/i,
                        '📿',
                    ],
                    [/boots|geta/i, '🥾'],
                    [/legplates|leggings|skirt/i, '👖'],
                    [/chestplate|chestpiece|body|robe|chest\b/i, '🥋'],
                    [/helm|hood|hat\b|crown|ears|eyeball|mask|huuuuhh/i, '⛑️'],
                    [
                        /sword|blade|saber|scimitar|rapier|kopesh|sycophant|scale|steel/i,
                        '⚔️',
                    ],
                ];
                const KEYS = {
                    'Aero Staff': 'aerostaff',
                    'Black Wizard Hat': 'wizardhatblack',
                    'Blue Wizard Hat': 'wizardhatblue',
                    'Bronze Axinite Necklace': 'necklacebronzeaxinite',
                    'Bronze Axinite Ring': 'ringbronzeaxinite',
                    'Bronze Beryl Ring': 'ringbronzeberyl',
                    'Bronze Opal Necklace': 'necklacebronzeopal',
                    'Bronze Opal Ring': 'ringbronzeopal',
                    'Bronze Topaz Necklace': 'necklacebronzetopaz',
                    'Bronze Topaz Ring': 'ringbronzetopaz',
                    'Copper Boots': 'copperboots',
                    'Copper Chestplate': 'copperchestplate',
                    'Copper Helmet': 'copperhelmet',
                    'Copper Legplates': 'copperlegplates',
                    'Copper Shield': 'coppershield',
                    'Crimson Wizard Hat': 'wizardhatcrimson',
                    'Dark Blue Wizard Hat': 'wizardhatdarkblue',
                    'Dark Mage Hood': 'darkmagehood',
                    'Demon Eye Ring': 'ringdemoneye',
                    'Emerald Gold Bracelet': 'braceletgoldemerald',
                    'Frozen Crown': 'frozencrown',
                    'Gold Amethyst Necklace': 'necklacegoldamethyst',
                    'Gold Amethyst Ring': 'ringgoldamethyst',
                    'Gold Dark Mage Hood': 'darkmagehoodgold',
                    'Gold Emerald Necklace': 'necklacegoldemerald',
                    'Gold Emerald Ring': 'ringgoldemerald',
                    'Gold Ruby Necklace': 'necklacegoldruby',
                    'Gold Ruby Ring': 'ringgoldruby',
                    'Green Wizard Hat': 'wizardhatgreen',
                    'Lava Boots': 'lavaboots',
                    'Leather Boots': 'leatherboots',
                    'Leather Chestpiece': 'leatherchest',
                    'Leather Hood': 'leatherhelmet',
                    'Leather Leggings': 'leatherleggings',
                    'Magma Boots': 'magmaboots',
                    'Magma Helm': 'magmahelm',
                    'Oak Bow': 'bowoak',
                    'Pilgrim Hat': 'pilgrimhat',
                    'Pink Wizard Hat': 'wizardhatpink',
                    'Purple Wizard Hat': 'wizardhatpurple',
                    'Red Wizard Hat': 'wizardhatred',
                    'Silver Citrine Necklace': 'necklacesilvercitrine',
                    'Silver Citrine Ring': 'ringsilvercitrine',
                    'Silver Lapis Lazuli Necklace': 'necklacesilverlapislazuli',
                    'Silver Lapis Lazuli Ring': 'ringsilverlapislazuli',
                    'Silver Peridot Necklace': 'necklacesilverperidot',
                    'Silver Peridot Ring': 'ringsilverperidot',
                    'Skeleton Ring': 'ringskeleton',
                    Torch: 'torch',
                    'Turquoise Wizard Hat': 'wizardhatturquoise',
                    'White Wizard Hat': 'wizardhatwhite',
                    'Witch Hat': 'witchhat',
                    'Wooden Dagger': 'daggerwooden',
                    'Wooden Shield': 'woodenshield',
                    'Yellow Wizard Hat': 'wizardhatyellow',
                    'Bronze Battleaxe': 'bronzebattleaxe',
                    'Bronze Beryl Necklace': 'necklacebronzeberyl',
                    'Bronze Boots': 'bronzeboots',
                    'Bronze Spear': 'bronzespear',
                    'Heliphatit Bow': 'bowheliphatit',
                    'Aqua Staff': 'aquastaff',
                    'Amethyst Boots': 'amethystboots',
                    'Amethyst Legplates': 'amethystlegplates',
                    'Aquasillius Bow': 'bowaquasillius',
                    'Ice Sword': 'icesword',
                    'Amethyst Helm': 'amethysthelm',
                    'Crested Shield': 'goldshield',
                    'Eye Sword': 'eyesword',
                    'Iron Battleaxe': 'ironbattleaxe',
                    'Iron Boots': 'ironboots',
                    'Iron Helmet': 'ironhelmet',
                    'Iron Spear': 'ironspear',
                    'Iron Sword': 'ironsword',
                    Lantern: 'lantern',
                    'Magic Hamberge': 'magichamberge',
                    'Scarab Helmet': 'scarabhelmet',
                    'Zon Bow': 'bowzon',
                    'Skeleton Helm': 'skeletonhelm',
                    'Night Sword': 'nightsword',
                    'Royal Crown': 'royalcrown',
                    Scimitar: 'scimitar',
                    'Slime Helmet': 'slimehelmet',
                    'Wolf Helmet': 'wolfhelmet',
                    'Amethyst Chestplate': 'amethystchestplate',
                    'Emerald Boots': 'emeraldboots',
                    'Emerald Chestplate': 'emeraldchestplate',
                    'Emerald Helm': 'emeraldhelm',
                    'Emerald Legplates': 'emeraldlegplates',
                    Eyeball: 'eyeball',
                    'Huuuuhh??': 'huh',
                    'Ruby Boots': 'rubyboots',
                    'Ruby Chestplate': 'rubychestplate',
                    'Ruby Helm': 'rubyhelm',
                    'Ruby Legplates': 'rubylegplates',
                    'Magma Bow': 'bowmagma',
                    'Dark Staff': 'cursestaff',
                    'Spiky Helmet': 'spikyhelmet',
                    Sycophant: 'sycophant',
                    'Demonic Helm': 'demonichelm',
                    'Blue Flame Helmet': 'flamebluehelmet',
                    'Bluemoon Staff': 'bluemoonstaff',
                    'Crystal Bow': 'bowcrystal',
                    'Dark Skeleton Helm': 'darkskeletonhelm',
                    'Dark Wings': 'wingsdark',
                    'Deep Ocean Lantern': 'lantern2',
                    'Flame Helmet': 'flamehelmet',
                    'Frost Phantom Boots': 'frostphantomboots',
                    'Frost Phantom Chest': 'frostphantomchest',
                    'Frost Phantom Helmet': 'frostphantomhelmet',
                    'Frost Phantom Legplates': 'frostphantomlegs',
                    'Frostbite Boots': 'frostbiteboots',
                    'Frostbite Chestplate': 'frostbitechestplate',
                    'Frostbite Helmet': 'frostbitehelmet',
                    'Frostbite Legplates': 'frostbitelegplates',
                    'Bone Bonker': 'bonebonker',
                    'Corrupted Amethyst Boots': 'corruptedamethystboots',
                    'Corrupted Amethyst Chestplate':
                        'corruptedamethystchestplate',
                    'Corrupted Amethyst Helm': 'corruptedamethysthelm',
                    'Corrupted Amethyst Legplates':
                        'corruptedamethystlegplates',
                    'Corrupted Emerald Boots': 'corruptedemeraldboots',
                    'Corrupted Emerald Chestplate':
                        'corruptedemeraldchestplate',
                    'Corrupted Emerald Helm': 'corruptedemeraldhelm',
                    'Corrupted Emerald Legplates': 'corruptedemeraldlegplates',
                    'Corrupted Ruby Boots': 'corruptedrubyboots',
                    'Corrupted Ruby Chestplate': 'corruptedrubychestplate',
                    'Corrupted Ruby Helm': 'corruptedrubyhelm',
                    'Corrupted Ruby Legplates': 'corruptedrubylegplates',
                    'Crown of the Goblin King': 'goblinkingcrown',
                    'Fire Sword': 'firesword',
                    'Pirate Hat': 'piratehat',
                    'Royal Rapier': 'royalrapier',
                    'Tide Sword': 'tidesword',
                    'Demonic Staff': 'demonicstaff',
                    'Light Dagger': 'daggerlight',
                    'Royal Cape': 'royalcape',
                    'Ancient Shovel': 'ancientshovel',
                    'Helm of Liberty': 'helmofliberty',
                    'Ice Palm Bow': 'bowpalmice',
                    'Shield of Liberty': 'shieldofliberty',
                    'Sunrise Greataxe': 'sunrisegreataxe',
                    'Bat Sword': 'batsword',
                    'Frostfire Wings': 'frostfirewings',
                    'Samurai Chestplate': 'samuraichestplate',
                    'Samurai Geta': 'samuraisandals',
                    'Samurai Helmet': 'samuraihelmet',
                    'Samurai Legplates': 'samurailegplates',
                    'Sentinel Boots': 'sentinelboots',
                    'Sentinel Chestplate': 'sentinelchestplate',
                    'Sentinel Helm': 'sentinelhelm',
                    'Sentinel Legplates': 'sentinellegplates',
                    'Sentinel Shield': 'sentinelshield',
                    'Sentinel Sword': 'sentinelsword',
                    'Sunshine Staff': 'sunshinestaff',
                    'Cursed Flame Helmet': 'flamecursehelmet',
                    'Dragon Scale': 'dragonscale',
                    'Fire Bow': 'bowfire',
                    'Green Lightsaber': 'greenlightsaber',
                    'Pineapple Staff': 'pineapplestaff',
                    'Blood Staff': 'bloodstaff',
                    'Chaos Staff': 'chaosstaff',
                    'Chaos Wand': 'chaoswand',
                    'Galvanized Steel Bar': 'galvanizedsquaresteel',
                    'Wood Veneer': 'woodveneer',
                    'Flastel Bow': 'bowflastel',
                    'Hell Sword': 'hellsword',
                    'Ice Wing Kopesh': 'icewingkopesh',
                    'Radioactive Sword': 'radioactivesword',
                    'Ronin Hat': 'roninhat',
                    'Solar Staff': 'solarstaff',
                    'Swash Buckler': 'swashbuckler',
                    'Twilight Greataxe': 'twilightgreataxe',
                    'Winter Majesty Cape': 'wintermajestycape',
                    'Arcan Orb': 'lanternarcan',
                    'Cursed Bow': 'bowcursed',
                    'Candy Cane Bow': 'bowcandycane',
                    'Colossal Boots': 'colossalboots',
                    'Colossal Chestplate': 'colossalchestplate',
                    'Colossal Helmet': 'colossalhelmet',
                    'Colossal Legplates': 'colossallegplates',
                    'Colossal Shield': 'colossalshield',
                    'Hellhound Fang': 'hellhoundfang',
                    'Hellkeeper Boots': 'hellkeeperboots',
                    'Hellkeeper Chestplate': 'hellkeeperchestplate',
                    'Hellkeeper Helm': 'hellkeeperhelm',
                    'Hellkeeper Legplates': 'hellkeeperlegplates',
                    'Moonlight Staff': 'moonlightstaff',
                    Bident: 'bident',
                    'Shield of Glory': 'shieldofglory',
                    'Shrimp Bow': 'bowshrimp',
                    'Timeless Glaive': 'timelessglaive',
                    'Ethereal Blade': 'etherealblade',
                    'Ethereal Mage Boots': 'etherealmageboots',
                    'Ethereal Mage Chestplate': 'etherealmagechestplate',
                    'Ethereal Mage Helmet': 'etherealmagehelmet',
                    'Ethereal Mage Legplates': 'etherealmagelegplates',
                    'Fox Gargoyle Body': 'foxgraveyardchestplate',
                    'Fox Gargoyle Boots': 'foxgraveyardboots',
                    'Fox Gargoyle Hood': 'foxgraveyardhelmet',
                    'Fox Gargoyle Leggings': 'foxgraveyardlegplates',
                    'Meteorite Chestplate': 'meteoritechestplate',
                    'Moon Greataxe': 'moongreataxe',
                    'Ethereal Crossbow': 'etherealcrossbow',
                    'Ethereal Staff': 'etherealstaff',
                    'Meteorite Boots': 'meteoriteboots',
                    'Meteorite Helmet': 'meteoritehelmet',
                    'Meteorite Legplates': 'meteoritelegplates',
                };
                const slugOf = (name) =>
                    name
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '');
                const iconFor = (name, g) => {
                    for (const [re, ic] of ICON_RULES)
                        if (re.test(name)) return ic;
                    return (
                        { wa: '⚔️', ws: '⚔️', wr: '🏹', wm: '🪄' }[g] || '📦'
                    );
                };
                const TYPE_WORDS = [
                    'necklace',
                    'ring',
                    'bracelet',
                    'bow',
                    'crossbow',
                    'dagger',
                    'staff',
                    'wand',
                    'sword',
                    'shield',
                    'cape',
                    'quiver',
                ];
                const ALIASES = {
                    chestplate: 'chest',
                    chestpiece: 'chest',
                    body: 'chest',
                    hood: 'helmet',
                    helm: 'helmet',
                    legplates: 'legs',
                    leggings: 'legs',
                };
                function spriteCandidates(name) {
                    const w = name
                        .toLowerCase()
                        .replace(/['’]/g, '')
                        .split(/[^a-z0-9]+/)
                        .filter(Boolean);
                    const out = [];
                    if (KEYS[name]) out.push(KEYS[name]);
                    out.push(w.join(''));
                    const last = w[w.length - 1];
                    out.push(last + w.slice(0, -1).join(''));
                    if (ALIASES[last]) {
                        out.push(w.slice(0, -1).join('') + ALIASES[last]);
                        out.push(ALIASES[last] + w.slice(0, -1).join(''));
                    }
                    return [...new Set(out)].map(
                        (k) =>
                            'https://wiki.kaetram.com/sprites/items/' +
                            k +
                            '.png',
                    );
                }
                window.rtNext = (img) => {
                    const list = img.dataset.c.split('|');
                    const n = +img.dataset.i + 1;
                    if (n < list.length) {
                        img.dataset.i = n;
                        img.src = list[n];
                    } else {
                        img.replaceWith(document.createTextNode(img.dataset.f));
                    }
                };
                const SNAPSHOT_ICONS = new Map();
                for (const it of [
                    ...EMBEDDED_DATA.items,
                    ...(EMBEDDED_DATA.bossItems || []),
                ])
                    if (it.iconUrl) SNAPSHOT_ICONS.set(it.name, it.iconUrl);
                const iconHtml = (name, g) => {
                    const snap = SNAPSHOT_ICONS.get(name);
                    if (snap)
                        return (
                            '<img class="rtSprite" src="' +
                            snap +
                            '" alt="" loading="lazy">'
                        );
                    const c = spriteCandidates(name);
                    return (
                        '<img class="rtSprite" src="' +
                        c[0] +
                        '" data-c="' +
                        c.join('|') +
                        '" data-i="0" data-f="' +
                        iconFor(name, g) +
                        '" alt="" loading="lazy" onerror="rtNext(this)">'
                    );
                };
                const chip = (name, g, req) =>
                    '<a class="rtChip" href="' +
                    (g === 'divinity'
                        ? 'https://wiki.kaetram.com/skills/divinity/#abilities'
                        : 'https://wiki.kaetram.com/items/' +
                          slugOf(name) +
                          '/') +
                    '" target="_blank" rel="noopener noreferrer"><span class="rtIcon" aria-hidden="true">' +
                    iconHtml(name, g) +
                    '</span><span class="rtTxt"><span class="rtName">' +
                    esc(name) +
                    '</span>' +
                    (req ? '<em>' + esc(req) + '</em>' : '') +
                    '</span></a>';
                const BIS = {
                    melee: [
                        [
                            'Weapon',
                            'Ethereal Blade',
                            'ws',
                            'Strength 90',
                            'Accuracy +72 · Strength +142 · Speed 1.2s (default) · Max hit/s ≈195 alone',
                            'Special effects: none listed on the wiki.',
                        ],
                        [
                            'Off-hand',
                            'Jeweled Dagger',
                            'ws',
                            'Strength 90',
                            'Accuracy +23 · Strength +23 · With Ethereal Blade: Strength +165, max hit/s ≈217',
                            'Shield-type off-hand, so it replaces your shield. Crafted, not dropped.',
                        ],
                        [
                            'Helmet',
                            'Meteorite Helmet',
                            'as',
                            'Strength 95 · Defense 90',
                            'Strength +26 · Accuracy +24',
                        ],
                        [
                            'Chestplate',
                            'Meteorite Chestplate',
                            'as',
                            'Strength 90 · Defense 90',
                            'Strength +25 · Accuracy +23',
                        ],
                        [
                            'Legplates',
                            'Meteorite Legplates',
                            'as',
                            'Strength 95 · Defense 90',
                            'Strength +26 · Accuracy +24',
                        ],
                        [
                            'Boots',
                            'Meteorite Boots',
                            'as',
                            'Strength 95 · Defense 90',
                            'Strength +26 · Accuracy +24',
                        ],
                        [
                            'Pendant',
                            'The Forsaken Sin',
                            'xm',
                            'Defense 80',
                            'Strength +20 · Accuracy +27',
                        ],
                        [
                            'Pendant (alt)',
                            'Fury of Nature',
                            'xm',
                            'Defense 85',
                            'Strength +21 · Accuracy +21 · Archery +21 · Magic +21',
                            'All-round alternative that works for every style. Crafted, not dropped.',
                        ],
                        [
                            'Cape',
                            'Winter Majesty Cape',
                            'xm',
                            'Defense 70',
                            'Strength +22 · Accuracy +15',
                        ],
                    ],
                    archery: [
                        [
                            'Bow',
                            'Ethereal Crossbow',
                            'wr',
                            'Archery 95',
                            'Archery stat 275 · Archery bonus +54 · Speed 1.2s (default), 1.0s on Fast style',
                            'Two-handed: no off-hand or shield. Special effects: none listed.',
                        ],
                        [
                            'Arrows',
                            'Ibo Arrow',
                            'wr',
                            'Archery 65',
                            'Archery bonus +38',
                        ],
                        [
                            'Helmet',
                            'Fox Gargoyle Hood',
                            'ar',
                            'Archery 95 · Defense 90',
                            'Archery bonus +24',
                        ],
                        [
                            'Chestplate',
                            'Fox Gargoyle Body',
                            'ar',
                            'Archery 95 · Defense 90',
                            'Archery bonus +26',
                        ],
                        [
                            'Legplates',
                            'Fox Gargoyle Leggings',
                            'ar',
                            'Archery 95 · Defense 90',
                            'Archery bonus +25',
                        ],
                        [
                            'Boots',
                            'Fox Gargoyle Boots',
                            'ar',
                            'Archery 95 · Defense 90',
                            'Archery bonus +24',
                        ],
                        [
                            'Pendant',
                            'The Innocent Whisper',
                            'xr',
                            'Archery 75',
                            'Archery bonus +24',
                        ],
                        [
                            'Pendant (alt)',
                            'Fury of Nature',
                            'xm',
                            'Defense 85',
                            'Strength +21 · Accuracy +21 · Archery +21 · Magic +21',
                            'All-round alternative that works for every style. Crafted, not dropped.',
                        ],
                        [
                            'Cape',
                            'Lunar Quiver',
                            'xr',
                            'Archery 90',
                            'Archery bonus +15',
                        ],
                    ],
                    magic: [
                        [
                            'Staff',
                            'Ethereal Staff',
                            'wm',
                            'Magic 95',
                            'Magic attack 224 · Magic bonus +54 · Speed 1.2s (default) · Void element blocks Mage abilities',
                            'Void element: Mage abilities do not work with it.',
                        ],
                        [
                            'Staff (Fire)',
                            'Solar Staff',
                            'wm',
                            'Magic 70',
                            'Magic attack 168 · Magic bonus +35 · Fire + Holy element keeps Mage abilities usable · Speed 1.2s (default)',
                            'Fire + Holy element: Mage abilities stay usable.',
                        ],
                        [
                            'Staff (multi-hit)',
                            'Swash Buckler',
                            'wm',
                            'Magic 70',
                            'Magic attack 212 · Magic bonus +25 · Strength +39 · Accuracy +33 · Range 9 tiles',
                            'Reported to hit multiple enemies (not listed on the wiki page). Drops from Pirate Captain, about 1 in 80.',
                        ],
                        [
                            'Off-hand',
                            'Arcan Orb',
                            'wm',
                            'Magic 75',
                            'Magic attack +45 · Magic bonus +19',
                            'Gives off light.',
                        ],
                        [
                            'Helmet',
                            'Ethereal Mage Helmet',
                            'am',
                            'Magic 95 · Defense 90',
                            'Magic bonus +24',
                        ],
                        [
                            'Chestplate',
                            'Ethereal Mage Chestplate',
                            'am',
                            'Magic 95 · Defense 90',
                            'Magic bonus +24',
                        ],
                        [
                            'Legplates',
                            'Ethereal Mage Legplates',
                            'am',
                            'Magic 95 · Defense 90',
                            'Magic bonus +24',
                        ],
                        [
                            'Boots',
                            'Ethereal Mage Boots',
                            'am',
                            'Magic 95 · Defense 90',
                            'Magic bonus +24',
                        ],
                        [
                            'Pendant',
                            'The Captured Eye',
                            'xg',
                            'Magic 75',
                            'Magic bonus +24 · other bonuses -5',
                        ],
                        [
                            'Pendant (alt)',
                            'Fury of Nature',
                            'xm',
                            'Defense 85',
                            'Strength +21 · Accuracy +21 · Archery +21 · Magic +21',
                            'All-round alternative that works for every style. Crafted, not dropped.',
                        ],
                        [
                            'Ring',
                            'Ethereal Ring',
                            'xg',
                            'Magic 80',
                            'Magic bonus +20',
                        ],
                        [
                            'Cape',
                            'Frostfire Wings',
                            'xg',
                            'Magic 80 · Defense 60',
                            'Magic bonus +24',
                        ],
                    ],
                };
                let style = 'melee';
                const $ = (id) => document.getElementById(id);
                const esc = (s) =>
                    s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
                const SKILLS = {
                    mining: [
                        [
                            'Ores',
                            [
                                ['Copper Ore', 1],
                                ['Tin Ore', 1],
                                ['Coal', 10],
                                ['Iron Ore', 20],
                                ['Nisoc Ore', 30],
                                ['Silver Ore', 40],
                                ['Coke Coal', 45],
                                ['Cinnabar Ore', 50],
                                ['Pythar Ore', 65],
                                ['Gold Ore', 75],
                                ['Ibo Ore', 85],
                                ['Meteorite Ore', 90],
                            ],
                        ],
                        [
                            'Stone',
                            [
                                ['Raw Stone', 15],
                                ['Raw Granite', 45],
                                ['Raw Marble', 70],
                            ],
                        ],
                        [
                            'Gems',
                            [
                                ['Quartz', 5],
                                ['Raw Beryl', 5],
                                ['Raw Opal', 20],
                                ['Raw Topaz', 30],
                                ['Raw Axinite', 35],
                                ['Raw Lapis Lazuli', 45],
                                ['Raw Citrine', 55],
                                ['Raw Peridot', 65],
                                ['Raw Emerald', 70],
                                ['Raw Ruby', 78],
                                ['Raw Amethyst', 83],
                            ],
                        ],
                        [
                            'Pickaxes',
                            [
                                ['Copper Pickaxe', 1],
                                ['Bronze Pickaxe', 10],
                                ['Iron Pickaxe', 20],
                                ['Nisoc Pickaxe', 30],
                                ['Bone Pickaxe', 40],
                                ['Cinnabar Pickaxe', 40],
                                ['Pythar Pickaxe', 50],
                                ['Cursed Pickaxe', 60],
                                ['Heavy Beryl Pickaxe', 85],
                                ['Ibo Pickaxe', 85],
                            ],
                        ],
                    ],
                    lumberjacking: [
                        [
                            'Logs',
                            [
                                ['Oak Logs', 1],
                                ['Palm Logs', 10],
                                ['Heliphatit Logs', 15],
                                ['Aquasillius Logs', 20],
                                ['Zon Logs', 25],
                                ['Alkythn Logs', 35],
                                ['Spruce Logs', 40],
                                ['Pine Logs', 45],
                                ['Birch Logs', 50],
                                ['Ice Palm Logs', 55],
                                ['Bloodwood Logs', 65],
                                ['Flastel Logs', 75],
                                ['Puhrix Logs', 85],
                                ['Soul Logs', 90],
                            ],
                        ],
                        [
                            'Other',
                            [
                                ['Wormwood', 5],
                                ['Cave Mushroom', 37],
                            ],
                        ],
                        [
                            'Axes',
                            [
                                ['Copper Axe', 1],
                                ['Bronze Axe', 10],
                                ['Iron Axe', 20],
                                ['Cactus Greataxe', 30],
                                ['Nisoc Axe', 30],
                                ['Cinnabar Axe', 40],
                                ['Pythar Axe', 50],
                                ['Sunrise Greataxe', 55],
                                ['Twilight Greataxe', 70],
                                ['Ibo Axe', 85],
                                ['Moon Greataxe', 90],
                            ],
                        ],
                    ],
                    fishing: [
                        [
                            'Fish',
                            [
                                ['Raw Carp', 1],
                                ['Raw Shrimp', 1],
                                ['Raw Scallops', 5],
                                ['Raw Clownfish', 10],
                                ['Raw Sardine', 10],
                                ['Raw Tuna', 15],
                                ['Raw Clam', 20],
                                ['Raw Tetra', 25],
                                ['Raw Gourami', 33],
                                ['Raw Herring', 40],
                                ['Raw Skeleton Fish', 40],
                                ['Jellyfish', 50],
                                ['Raw Mackerel', 50],
                                ['Raw Purple Tetra', 55],
                                ['Raw Ramshorn Snail', 60],
                                ['Raw Blue Bass', 63],
                                ['Raw Halibut', 69],
                                ['Raw Choriaster', 70],
                                ['Raw Squid', 75],
                                ['Raw Eel', 80],
                                ['Raw Octopus', 87],
                                ['Raw Shark', 93],
                                ['Raw Manta Ray', 99],
                            ],
                        ],
                        [
                            'Trophy fish',
                            [
                                ['Bluefin Salmon', 1],
                                ['Round Goby', 1],
                                ['Sea Trout', 1],
                                ['Yellow Perch', 1],
                                ['Goldfish', 1],
                                ['Dace', 1],
                                ['Pumpkin Seed', 1],
                                ['Malleye', 1],
                                ['Chain Pickerel', 1],
                                ['Arctic Greyling', 1],
                                ['Blue Tang', 1],
                                ['Smallmouth Bass', 1],
                                ['Northern Pike', 1],
                                ['Swordfish', 1],
                                ['Pufferfish', 1],
                                ['Sawfish', 1],
                                ['Sea Sturgeon', 1],
                                ['Lake Dragon', 1],
                                ['Dunkleosteus', 1],
                                ['Tentacle Spawn', 1],
                            ],
                        ],
                        ['Tools', [['Fishing Pole - Tier 1', 1]]],
                    ],
                    foraging: [
                        [
                            'Plants',
                            [
                                ['Dandelion', 1],
                                ['Mugwort Sprig', 1],
                                ['Blueberry', 5],
                                ['Strawberry', 5],
                                ['Tomato', 5],
                                ['Wormwood', 5],
                                ['Peach', 10],
                                ['Raspberry', 15],
                                ['Kelp', 17],
                                ['Blue Lily', 20],
                                ['Oat', 20],
                                ['Corn', 30],
                                ['Banana', 35],
                                ['Blackberry', 35],
                                ['Cumin Plant', 40],
                                ['Kiwi', 40],
                                ['Paprika', 45],
                                ['Mustard', 50],
                                ['Mulberry', 55],
                                ['Galaxy Lilies', 60],
                                ['Quinoa', 60],
                                ['Chili', 70],
                                ['Death Lily', 90],
                            ],
                        ],
                        [
                            'Mushrooms',
                            [
                                ['Cave Mushroom', 3],
                                ['Battarrea Mushroom', 20],
                                ['Caparious Mushroom', 35],
                                ['Cortinarius Mushroom', 45],
                                ['Kuriositas Mushroom', 65],
                                ['Russula Mushroom', 80],
                            ],
                        ],
                        [
                            'Scythes',
                            [
                                ['Copper Scythe', 1],
                                ['Bronze Scythe', 10],
                                ['Iron Scythe', 20],
                                ['Nisoc Scythe', 30],
                                ['Cinnabar Scythe', 40],
                                ['Pythar Scythe', 50],
                                ['Ibo Scythe', 80],
                                ['Hallowed Scythe', 85],
                            ],
                        ],
                    ],
                    fletching: [
                        [
                            'Arrows',
                            [
                                ['Beginner Arrow', 1],
                                ['Copper Arrow', 1],
                                ['Bronze Arrow', 10],
                                ['Iron Arrow', 20],
                                ['Nisoc Arrow', 30],
                                ['Silver Arrow', 40],
                                ['Lapis Lazuli Arrow', 45],
                                ['Cinnabar Arrow', 50],
                                ['Citrine Arrow', 55],
                                ['Emerald Arrow', 60],
                                ['Pythar Arrow', 65],
                                ['Ruby Arrow', 65],
                                ['Amethyst Arrow', 75],
                                ['Ibo Arrow', 85],
                            ],
                        ],
                        [
                            'Bark',
                            [
                                ['Oak Bark', 1],
                                ['Palm Bark', 7],
                                ['Heliphatit Bark', 12],
                                ['Aquasillius Bark', 16],
                                ['Zon Bark', 21],
                                ['Alkythn Bark', 30],
                                ['Spruce Bark', 35],
                                ['Pine Bark', 40],
                                ['Birch Bark', 45],
                                ['Ice Palm Bark', 50],
                                ['Bloodwood Bark', 60],
                                ['Flastel Bark', 70],
                                ['Puhrix Bark', 80],
                                ['Soul Bark', 85],
                            ],
                        ],
                        [
                            'Boards',
                            [
                                ['Oak Board', 1],
                                ['Palm Board', 10],
                                ['Heliphatit Board', 15],
                                ['Aquasillius Board', 20],
                                ['Zon Board', 28],
                                ['Alkythn Board', 35],
                                ['Birch Board', 50],
                                ['Bloodwood Board', 65],
                                ['Flastel Board', 75],
                                ['Puhrix Board', 85],
                                ['Soul Board', 90],
                            ],
                        ],
                        [
                            'Unstrung bows',
                            [
                                ['Unstring Oak Bow', 1],
                                ['Unstrung Palm Bow', 10],
                                ['Unstrung Heliphatit Bow', 15],
                                ['Unstrung Aquasillius Bow', 20],
                                ['Unstrung Zon Bow', 25],
                                ['Unstrung Alkythn Bow', 35],
                                ['Unstrung Spruce Bow', 40],
                                ['Unstrung Pine Bow', 45],
                                ['Unstrung Birch Bow', 50],
                                ['Unstrung Icy Palm Bow', 55],
                                ['Unstrung Bloodwood Bow', 65],
                                ['Unstrung Flastel Bow', 75],
                                ['Unstrung Puhrix Bow', 85],
                            ],
                        ],
                        [
                            'Bows',
                            [
                                ['Oak Bow', 1],
                                ['Palm Bow', 10],
                                ['Heliphatit Bow', 15],
                                ['Aquasillius Bow', 20],
                                ['Zon Bow', 25],
                                ['Alkythn Bow', 35],
                                ['Spruce Bow', 40],
                                ['Pine Bow', 45],
                                ['Birch Bow', 50],
                                ['Ice Palm Bow', 55],
                                ['Bloodwood Bow', 65],
                                ['Flastel Bow', 75],
                                ['Puhrix Bow', 85],
                            ],
                        ],
                        [
                            'Misc',
                            [
                                ['Sawdust', 1],
                                ['Watermelon Slice', 1],
                                ['Stick', 1],
                                ['Paper Lantern', 1],
                                ['Torch', 3],
                                ['Wooden Dagger', 5],
                            ],
                        ],
                    ],
                    cooking: [
                        [
                            'Fish',
                            [
                                ['Cooked Carp', 1],
                                ['Cooked Shrimp', 1],
                                ['Cooked Scallops', 5],
                                ['Cooked Clownfish', 10],
                                ['Cooked Sardine', 10],
                                ['Cooked Tuna', 15],
                                ['Cooked Clam', 20],
                                ['Cooked Tetra', 25],
                                ['Cooked Gourami', 33],
                                ['Cooked Herring', 40],
                                ['Cooked Skeleton Fish', 40],
                                ['Cooked Mackerel', 50],
                                ['Cooked Purple Tetra', 55],
                                ['Cooked Ramshorn Snail', 60],
                                ['Cooked Blue Bass', 63],
                                ['Cooked Halibut', 69],
                                ['Cooked Choriaster', 70],
                                ['Cooked Squid', 75],
                                ['Cooked Eel', 80],
                                ['Cooked Octopus', 87],
                                ['Cooked Shark', 93],
                                ['Cooked Manta Ray', 99],
                            ],
                        ],
                        [
                            'Meats',
                            [
                                ['Raw Sausage', 15],
                                ['Cooked Beef', 15],
                                ['Cooked Chicken', 15],
                                ['Cooked Sausage', 15],
                            ],
                        ],
                        [
                            'Meals',
                            [
                                ['Tomato Stew', 1],
                                ['Corn Stew', 20],
                                ['Clam Chowder', 25],
                                ['Tuna Sushi', 30],
                                ['Jellyfish Smoothie', 50],
                                ['Cheese Block', 50],
                                ['Banana Smoothie', 65],
                            ],
                        ],
                    ],
                    smithing: [
                        [
                            'Bars',
                            [
                                ['Copper Bar', 1],
                                ['Bronze Bar', 10],
                                ['Iron Bar', 20],
                                ['Nisoc Bar', 30],
                                ['Silver Bar', 40],
                                ['Cinnabar Bar', 50],
                                ['Pythar Bar', 65],
                                ['Gold Bar', 75],
                                ['Ibo Bar', 85],
                                ['Meteorite Bar', 95],
                            ],
                        ],
                        [
                            'Blocks',
                            [
                                ['Copper Block', 10],
                                ['Bronze Block', 20],
                                ['Iron Block', 30],
                                ['Nisoc Block', 40],
                                ['Silver Block', 50],
                                ['Cinnabar Block', 60],
                                ['Pythar Block', 75],
                                ['Gold Block', 85],
                                ['Ibo Block', 95],
                            ],
                        ],
                        [
                            'Copper gear',
                            [
                                ['Small Copper Figurine', 1],
                                ['Copper Handle', 1],
                                ['Copper Arrowhead', 2],
                                ['Copper Helmet', 2],
                                ['Copper Boots', 3],
                                ['Copper Shield', 4],
                                ['Medium Copper Figurine', 5],
                                ['Copper Pickaxe', 5],
                                ['Copper Axe', 5],
                                ['Copper Scythe', 5],
                                ['Copper Sword', 7],
                                ['Copper Legplates', 8],
                                ['Copper Chestplate', 9],
                                ['Large Copper Figurine', 10],
                                ['Copper Greatsword', 11],
                            ],
                        ],
                        [
                            'Bronze gear',
                            [
                                ['Small Bronze Figurine', 10],
                                ['Bronze Handle', 10],
                                ['Bronze Arrowhead', 11],
                                ['Bronze Helmet', 11],
                                ['Bronze Boots', 12],
                                ['Bronze Shield', 13],
                                ['Bronze Ring', 14],
                                ['Bronze Necklace', 14],
                                ['Medium Bronze Figurine', 14],
                                ['Bronze Pickaxe', 15],
                                ['Bronze Axe', 15],
                                ['Bronze Scythe', 15],
                                ['Bronze Sword', 16],
                                ['Bronze Spear', 16],
                                ['Bronze Socketed Ring', 17],
                                ['Bronze Socketed Necklace', 17],
                                ['Bronze Battleaxe', 18],
                                ['Bronze Legplates', 18],
                                ['Bronze Chestplate', 19],
                                ['Large Bronze Figurine', 20],
                                ['Bronze Greatsword', 21],
                            ],
                        ],
                        [
                            'Iron gear',
                            [
                                ['Small Iron Figurine', 20],
                                ['Iron Handle', 20],
                                ['Iron Arrowhead', 21],
                                ['Iron Helmet', 21],
                                ['Iron Boots', 22],
                                ['Iron Shield', 23],
                                ['Medium Iron Figurine', 24],
                                ['Iron Pickaxe', 25],
                                ['Iron Axe', 25],
                                ['Iron Scythe', 25],
                                ['Iron Sword', 26],
                                ['Iron Spear', 26],
                                ['Iron Battleaxe', 27],
                                ['Iron Legplates', 28],
                                ['Iron Chestplate', 29],
                                ['Large Iron Figurine', 30],
                                ['Iron Greatsword', 31],
                            ],
                        ],
                        [
                            'Nisoc gear',
                            [
                                ['Small Nisoc Figurine', 30],
                                ['Nisoc Handle', 30],
                                ['Nisoc Arrowhead', 31],
                                ['Nisoc Helmet', 31],
                                ['Nisoc Boots', 32],
                                ['Nisoc Shield', 33],
                                ['Medium Nisoc Figurine', 34],
                                ['Nisoc Pickaxe', 35],
                                ['Nisoc Axe', 35],
                                ['Nisoc Scythe', 35],
                                ['Nisoc Sword', 36],
                                ['Nisoc Spear', 36],
                                ['Nisoc Battleaxe', 37],
                                ['Nisoc Legplates', 38],
                                ['Nisoc Chestplate', 39],
                                ['Large Nisoc Figurine', 40],
                                ['Nisoc Greatsword', 41],
                            ],
                        ],
                        [
                            'Silver gear',
                            [
                                ['Small Silver Figurine', 40],
                                ['Silver Handle', 41],
                                ['Silver Arrowhead', 42],
                                ['Silver Shield', 43],
                                ['Silver Ring', 44],
                                ['Silver Necklace', 44],
                                ['Medium Silver Figurine', 45],
                                ['Silver Sword', 45],
                                ['Silver Spear', 47],
                                ['Silver Socketed Ring', 48],
                                ['Silver Socketed Necklace', 48],
                                ['Silver Battleaxe', 49],
                                ['Large Silver Figurine', 50],
                            ],
                        ],
                        [
                            'Cinnabar gear',
                            [
                                ['Small Cinnabar Figurine', 50],
                                ['Cinnabar Handle', 50],
                                ['Cinnabar Arrowhead', 51],
                                ['Cinnabar Helmet', 51],
                                ['Cinnabar Boots', 52],
                                ['Cinnabar Shield', 53],
                                ['Medium Cinnabar Figurine', 54],
                                ['Cinnabar Pickaxe', 55],
                                ['Cinnabar Axe', 55],
                                ['Cinnabar Scythe', 55],
                                ['Cinnabar Sword', 56],
                                ['Cinnabar Spear', 56],
                                ['Cinnabar Battleaxe', 57],
                                ['Cinnabar Legplates', 58],
                                ['Cinnabar Chestplate', 59],
                                ['Large Cinnabar Figurine', 60],
                                ['Cinnabar Greatsword', 61],
                            ],
                        ],
                        [
                            'Pythar gear',
                            [
                                ['Small Pythar Figurine', 65],
                                ['Pythar Handle', 65],
                                ['Pythar Arrowhead', 66],
                                ['Pythar Helmet', 66],
                                ['Pythar Boots', 67],
                                ['Pythar Shield', 68],
                                ['Medium Pythar Figurine', 69],
                                ['Pythar Pickaxe', 69],
                                ['Pythar Axe', 69],
                                ['Pythar Scythe', 69],
                                ['Pythar Sword', 70],
                                ['Pythar Spear', 70],
                                ['Pythar Battleaxe', 71],
                                ['Pythar Legplates', 72],
                                ['Pythar Chestplate', 73],
                                ['Large Pythar Figurine', 75],
                                ['Pythar Greatsword', 76],
                            ],
                        ],
                        [
                            'Gold jewelry',
                            [
                                ['Small Gold Figurine', 75],
                                ['Gold Ring', 77],
                                ['Gold Necklace', 77],
                                ['Medium Gold Figurine', 78],
                                ['Gold Socketed Ring', 79],
                                ['Gold Socketed Necklace', 79],
                                ['Large Gold Figurine', 80],
                            ],
                        ],
                        [
                            'Ibo gear',
                            [
                                ['Small Ibo Figurine', 85],
                                ['Ibo Handle', 85],
                                ['Ibo Arrowhead', 86],
                                ['Ibo Helmet', 86],
                                ['Ibo Boots', 87],
                                ['Ibo Shield', 88],
                                ['Medium Ibo Figurine', 88],
                                ['Ibo Pickaxe', 89],
                                ['Ibo Axe', 89],
                                ['Ibo Scythe', 89],
                                ['Ibo Sword', 90],
                                ['Ibo Spear', 91],
                                ['Ibo Battleaxe', 92],
                                ['Ibo Legplates', 93],
                                ['Ibo Chestplate', 94],
                                ['Large Ibo Figurine', 95],
                                ['Ibo Greatsword', 96],
                            ],
                        ],
                        [
                            'Meteorite gear',
                            [
                                ['Meteorite Helmet', 95],
                                ['Meteorite Chestplate', 95],
                                ['Meteorite Legplates', 95],
                                ['Meteorite Boots', 95],
                            ],
                        ],
                        [
                            'Other',
                            [
                                ['Molten Glass', 1],
                                ['Paper', 1],
                                ['Glass Shards', 1],
                                ['Dry Clay', 1],
                                ['Pot', 10],
                                ['Small Hook', 20],
                                ['Shiny Dagger', 30],
                                ['Coke Coal', 50],
                                ['Dark Dagger', 55],
                                ['Light Dagger', 75],
                                ['Ruthless Dragon Scale', 80],
                            ],
                        ],
                    ],
                    crafting: [
                        [
                            'Gems (chiseling)',
                            [
                                ['Beryl', 5],
                                ['Opal', 20],
                                ['Topaz', 30],
                                ['Axinite', 35],
                                ['Lapis Lazuli', 45],
                                ['Citrine', 55],
                                ['Peridot', 65],
                                ['Emerald', 70],
                                ['Ruby', 78],
                                ['Amethyst', 83],
                            ],
                        ],
                        [
                            'Bricks (chiseling)',
                            [
                                ['Stone Brick', 15],
                                ['Granite Brick', 45],
                                ['Marble Brick', 75],
                            ],
                        ],
                        [
                            'Gem dust',
                            [
                                ['Beryl Dust', 1],
                                ['Opal Dust', 10],
                                ['Topaz Dust', 20],
                                ['Axinite Dust', 25],
                                ['Lapis Lazuli Dust', 35],
                                ['Citrine Dust', 45],
                                ['Peridot Dust', 55],
                                ['Emerald Dust', 60],
                                ['Ruby Dust', 68],
                                ['Amethyst Dust', 73],
                            ],
                        ],
                        [
                            'Arrowheads',
                            [
                                ['Lapis Lazuli Arrowhead', 45],
                                ['Citrine Arrowhead', 55],
                                ['Emerald Arrowhead', 70],
                                ['Ruby Arrowhead', 78],
                                ['Amethyst Arrowhead', 83],
                            ],
                        ],
                        [
                            'Utility',
                            [
                                ['String', 1],
                                ['Small Empty Vial', 1],
                                ['Bucket', 10],
                                ['Empty Scroll', 10],
                                ['Bowstring', 15],
                                ['Unfired Pot', 20],
                                ['Large Empty Vial', 35],
                            ],
                        ],
                        [
                            'Shards',
                            [
                                ['Shard - Tier 2', 10],
                                ['Shard - Tier 3', 11],
                                ['Shard - Tier 4', 12],
                                ['Shard - Tier 5', 13],
                            ],
                        ],
                        [
                            'Staffs',
                            [
                                ['Aqua Staff', 1],
                                ['Aero Staff', 1],
                                ['Lightning Staff', 10],
                                ['Nature Staff', 20],
                                ['Fire Staff', 35],
                                ['Dark Staff', 55],
                            ],
                        ],
                        [
                            'Rings',
                            [
                                ['Bronze Beryl Ring', 7],
                                ['Bronze Opal Ring', 25],
                                ['Bronze Topaz Ring', 35],
                                ['Bronze Axinite Ring', 40],
                                ['Silver Lapis Lazuli Ring', 50],
                                ['Goblin Eye Ring', 50],
                                ['Silver Citrine Ring', 60],
                                ['Silver Peridot Ring', 70],
                                ['Gold Emerald Ring', 75],
                                ['Gold Ruby Ring', 85],
                                ['Ethereal Ring', 85],
                                ['Gold Amethyst Ring', 90],
                            ],
                        ],
                        [
                            'Necklaces',
                            [
                                ['Bronze Beryl Necklace', 7],
                                ['Bronze Opal Necklace', 25],
                                ['Bronze Topaz Necklace', 35],
                                ['Bronze Axinite Necklace', 40],
                                ['Silver Lapis Lazuli Necklace', 50],
                                ['Goblin Necklace', 50],
                                ['Silver Citrine Necklace', 60],
                                ['Silver Peridot Necklace', 70],
                                ['The Innocent Whisper', 70],
                                ['The Sea of Tranquility', 70],
                                ['The Captured Eye', 70],
                                ['The Forsaken Sin', 75],
                                ['Gold Emerald Necklace', 75],
                                ['Fury of Nature', 80],
                                ['Gold Ruby Necklace', 85],
                                ['Gold Amethyst Necklace', 90],
                            ],
                        ],
                        [
                            'Shields and daggers',
                            [
                                ['Clam Shield', 60],
                                ['Opal Dagger', 65],
                                ['Jeweled Dagger', 85],
                            ],
                        ],
                        [
                            'Leather armor',
                            [
                                ['Leather Boots', 1],
                                ['Leather Hood', 3],
                                ['Leather Leggings', 5],
                                ['Leather Quiver', 7],
                                ['Leather Chestpiece', 9],
                                ['Snekskin Boots', 10],
                                ['Snekskin Hood', 13],
                                ['Snekskin Leggings', 15],
                                ['Snekskin Quiver', 17],
                                ['Snekskin Body', 19],
                                ['Orchide Boots', 20],
                                ['Orchide Hood', 23],
                                ['Orchide Leggings', 25],
                                ['Orchide Quiver', 27],
                                ['Orchide Body', 29],
                                ['Lava Snekskin Boots', 30],
                                ['Lava Snekskin Hood', 33],
                                ['Lava Snekskin Leggings', 35],
                                ['Lava Snekskin Quiver', 37],
                                ['Lava Snekskin Body', 39],
                                ['Verdant Boots', 40],
                                ['Verdant Hood', 43],
                                ['Verdant Leggings', 45],
                                ['Verdant Quiver', 47],
                                ['Verdant Body', 49],
                                ['Cerulean Boots', 50],
                                ['Cerulean Hood', 53],
                                ['Cerulean Leggings', 55],
                                ['Cerulean Quiver', 57],
                                ['Cerulean Body', 59],
                                ['Crimson Boots', 60],
                                ['Crimson Hood', 63],
                                ['Crimson Leggings', 65],
                                ['Crimson Quiver', 67],
                                ['Crimson Body', 69],
                                ['Obsidian Boots', 70],
                                ['Obsidian Hood', 73],
                                ['Obsidian Leggings', 75],
                                ['Obsidian Quiver', 77],
                                ['Obsidian Body', 79],
                                ['Frostveil Boots', 80],
                                ['Frostveil Hood', 83],
                                ['Frostveil Leggings', 85],
                                ['Frostveil Quiver', 87],
                                ['Frostveil Body', 89],
                                ['Lunar Boots', 90],
                                ['Lunar Hood', 93],
                                ['Lunar Leggings', 95],
                                ['Lunar Quiver', 97],
                                ['Lunar Body', 99],
                            ],
                        ],
                        [
                            'Fox Gargoyle',
                            [
                                ['Fox Gargoyle Hood', 85],
                                ['Fox Gargoyle Body', 85],
                                ['Fox Gargoyle Leggings', 85],
                                ['Fox Gargoyle Boots', 85],
                            ],
                        ],
                    ],
                    alchemy: [
                        [
                            'Vials and scrolls',
                            [
                                ['Small Empty Vial', 1],
                                ['Large Empty Vial', 1],
                                ['Clear Vial', 1],
                                ['Herbal Vial', 2],
                                ['Golden Vial', 4],
                                ['Body Scroll', 10],
                                ['Geo Scroll', 15],
                                ['Hydro Scroll', 20],
                                ['Aero Scroll', 25],
                                ['Pyro Scroll', 30],
                            ],
                        ],
                        [
                            'Unfinished potions',
                            [
                                ['Ethereal Potion', 38],
                                ['Luminous Potion', 40],
                                ['Base Potion', 42],
                                ['Sticky Potion', 44],
                                ['Bloody Potion', 46],
                                ['Ghostly Potion', 48],
                                ['Gelatinous Potion', 50],
                                ['Murky Potion', 52],
                                ['Volatile Potion', 55],
                                ['Venomous Potion', 58],
                            ],
                        ],
                        [
                            'Basic potions',
                            [
                                ['Mana Potion', 1],
                                ['Healing Potion', 3],
                                ['Divinity Potion', 5],
                                ['Antidote', 5],
                            ],
                        ],
                        [
                            'Restoration',
                            [
                                ['Stamina Potion', 42],
                                ['Super Mana Potion', 45],
                                ['Super Healing Potion', 48],
                                ['Super Divinity Potion', 50],
                                ['Super Stamina Potion', 75],
                            ],
                        ],
                        [
                            'Combat potions',
                            [
                                ['Accuracy Potion', 44],
                                ['Archery Potion', 46],
                                ['Strength Potion', 48],
                                ['Magic Potion', 50],
                                ['Defense Potion', 52],
                                ['Super Accuracy Potion', 80],
                                ['Super Archery Potion', 82],
                                ['Super Strength Potion', 85],
                                ['Super Magic Potion', 87],
                                ['Super Defense Potion', 90],
                            ],
                        ],
                        [
                            'Restore potions',
                            [
                                ['Restore Accuracy Potion', 46],
                                ['Restore Strength Potion', 50],
                                ['Restore Stats Potion', 54],
                                ['Restore Defense Potion', 54],
                                ['Restore Archery Potion', 56],
                                ['Restore Magic Potion', 58],
                                ['Super Restore Stats Potion', 92],
                                ['Super Restore Accuracy Potion', 93],
                                ['Super Restore Strength Potion', 95],
                                ['Super Restore Defense Potion', 97],
                                ['Super Restore Archery Potion', 98],
                                ['Super Restore Magic Potion', 100],
                            ],
                        ],
                        [
                            'Elemental potions',
                            [
                                ['Anti-Frost Potion', 56],
                                ['Anti-Poison Potion', 58],
                                ['Anti-Fire Potion', 62],
                            ],
                        ],
                        [
                            'Elemental arrows',
                            [
                                ['Ice Arrow', 45],
                                ['Lightning Arrow', 50],
                                ['Poison Arrow', 60],
                                ['Fire Arrow', 65],
                                ['Curse Arrow', 75],
                            ],
                        ],
                        [
                            'Misc potions',
                            [
                                ['Potion of Self-Harm', 15],
                                ['Beer', 35],
                                ['Speed Potion', 48],
                                ['Courage Potion', 60],
                                ['Hot Sauce Potion', 64],
                                ['Stealth Potion', 66],
                            ],
                        ],
                        [
                            'Brews',
                            [
                                ['Soul Brew', 66],
                                ['Ironhide Brew', 68],
                                ['Viperbrew', 70],
                                ['Warbrew', 72],
                                ['Windshot Brew', 74],
                                ['Stormbrew', 76],
                                ['Super Soul Brew', 102],
                                ['Super Ironhide Brew', 104],
                                ['Super Viperbrew', 105],
                                ['Super Warbrew', 106],
                                ['Super Windshot Brew', 108],
                                ['Super Stormbrew', 110],
                            ],
                        ],
                        [
                            'Dyes',
                            [
                                ['Blue Dye', 35],
                                ['Green Dye', 35],
                                ['Red Dye', 35],
                                ['Yellow Dye', 35],
                                ['Orange Dye', 35],
                            ],
                        ],
                        [
                            'Gear',
                            [
                                ['Ethereal Mage Helmet', 95],
                                ['Ethereal Mage Chestplate', 95],
                                ['Ethereal Mage Legplates', 95],
                                ['Ethereal Mage Boots', 95],
                            ],
                        ],
                        [
                            'Boss recipes',
                            [
                                ['Frozen Kana Pet', 70],
                                ['Pure Mana Essence', 95],
                                ['Phantom Friend', 110],
                                ['Soul Dragon', 120],
                            ],
                        ],
                    ],
                    divinity: [
                        [
                            'Abilities',
                            [
                                ['Accuracy Boost', 1],
                                ['Strength Boost', 5],
                                ['Defense Boost', 5],
                                ['Archery Boost', 10],
                                ['Magic Boost', 12],
                                ['Accuracy Super Boost', 20],
                                ['Strength Super Boost', 25],
                                ['Defense Super Boost', 25],
                                ['Archery Super Boost', 30],
                                ['Magic Super Boost', 32],
                                ['Protect From Melee', 43],
                                ['Protect From Archery', 45],
                                ['Protect From Magic', 47],
                                ['Boost Regeneration', 50],
                                ["Death's Grace", 55],
                                ['Super Boost Regeneration', 57],
                                ["Warrior's Blessing", 64],
                                ["Ranger's Blessing", 70],
                                ["Sorcerer's Blessing", 76],
                            ],
                        ],
                    ],
                };
                function renderSkill(q) {
                    const rows = new Map();
                    SKILLS[style].forEach(([group, list]) => {
                        for (const [name, level] of list) {
                            if (q && !name.toLowerCase().includes(q)) continue;
                            if (!rows.has(level)) rows.set(level, new Map());
                            const cells = rows.get(level);
                            if (!cells.has(group)) cells.set(group, []);
                            cells.get(group).push(name);
                        }
                    });
                    let html = '';
                    for (const lvl of [...rows.keys()].sort((a, b) => a - b)) {
                        html +=
                            '<div class="rtRow"><h3>Level ' +
                            lvl +
                            '</h3><div class="rtCells">';
                        for (const [group, names] of rows.get(lvl))
                            html +=
                                '<div class="rtCell"><h4>' +
                                esc(group) +
                                '</h4><div class="rtChips">' +
                                names
                                    .map((n) =>
                                        chip(
                                            n,
                                            style === 'divinity'
                                                ? 'divinity'
                                                : 'sk',
                                            '',
                                        ),
                                    )
                                    .join('') +
                                '</div></div>';
                        html += '</div></div>';
                    }
                    $('rtRows').innerHTML =
                        html || '<p class="note">No items match.</p>';
                }
                function renderBis() {
                    let html =
                        '<h2>Best-in-Slot</h2><p class="note">The item with the highest relevant bonuses for each slot. Melee weapons are ranked by max hit per second (max hit divided by attack speed, at Strength 100 on the primary style), so slow two-handers like Ruthless Dragon Scale (1.5s) and Moon Greataxe (1.3s) lose to the 1.2s Ethereal Blade plus Jeweled Dagger. Archery and magic weapons all use the default 1.2s speed, so they are ranked by bonus. Armor and accessories use the offensive bonus that matches the style.</p><div class="rtBisGrid">';
                    for (const [slot, name, g, req, stats, note] of BIS[
                        style
                    ]) {
                        html +=
                            '<div class="rtCell"><h4>' +
                            esc(slot) +
                            '</h4><div class="rtChips">' +
                            chip(name, g, '') +
                            '</div><p class="rtReq">Requires ' +
                            esc(req) +
                            '</p><p class="rtStats">' +
                            esc(stats) +
                            '</p>' +
                            (note
                                ? '<p class="rtReq">' + esc(note) + '</p>'
                                : '') +
                            '</div>';
                    }
                    $('rtBis').innerHTML = html + '</div>';
                }
                function render() {
                    const q = $('rtSearch').value.trim().toLowerCase();
                    const isSkill = !!SKILLS[style];
                    $('rtToggles').hidden = isSkill;
                    if (isSkill) {
                        renderSkill(q);
                        $('rtBis').innerHTML = '';
                        return;
                    }
                    const on = {};
                    for (const box of document.querySelectorAll(
                        '#rtToggles input',
                    ))
                        on[box.dataset.cat] = box.checked;
                    const rows = new Map();
                    for (const [name, level, g, req] of ITEMS) {
                        if (STYLE_OF[g] !== style) continue;
                        if (!on[GROUPS[g][0]]) continue;
                        if (q && !name.toLowerCase().includes(q)) continue;
                        const r = level;
                        if (!rows.has(r)) rows.set(r, {});
                        const cells = rows.get(r);
                        if (!cells[g]) cells[g] = [];
                        cells[g].push([name, level, req]);
                    }
                    let html = '';
                    for (const r of [...rows.keys()].sort((a, b) => a - b)) {
                        const cells = rows.get(r);
                        html +=
                            '<div class="rtRow"><h3>Level ' +
                            r +
                            '</h3><div class="rtCells">';
                        for (const g of ORDER) {
                            if (!cells[g]) continue;
                            const si = SKILL_ICON[g]
                                ? '<img src="https://wiki.kaetram.com/skills/' +
                                  SKILL_ICON[g] +
                                  '.png" alt="" onerror="this.remove()">'
                                : '';
                            html +=
                                '<div class="rtCell"><h4>' +
                                si +
                                GROUPS[g][1] +
                                ' <span>· ' +
                                GROUPS[g][2] +
                                '</span></h4><div class="rtChips">';
                            for (const [name, level, req] of cells[g]) {
                                html += chip(name, g, req);
                            }
                            html += '</div></div>';
                        }
                        html += '</div></div>';
                    }
                    $('rtRows').innerHTML =
                        html || '<p class="note">No items match.</p>';
                    renderBis();
                }
                $('rtStyles').addEventListener('click', (event) => {
                    const btn = event.target.closest('.rtStyle');
                    if (!btn) return;
                    style = btn.dataset.style;
                    for (const b of document.querySelectorAll('.rtStyle'))
                        b.classList.toggle('active', b === btn);
                    render();
                });
                $('rtSearch').addEventListener('input', render);
                $('rtToggles').addEventListener('change', render);
                render();
            })();
        
