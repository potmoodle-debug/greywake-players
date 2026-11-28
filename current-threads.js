(() => {
  const POSSIBILITIES = [
    {
      id: 'thirst-marrow-search',
      title: 'Thirst-Marrow search',
      status: 'ACTIVE EXPEDITION',
      direction: 'SOUTH ↓ · EXACT LOCATION UNKNOWN',
      tone: 'open',
      image: null,
      visibility: ['party'],
      summary: 'The party has travelled south into the Stripped Yards to search for Thirst-Marrow for Meren.',
      known: 'Velmira recalled a credible but unconfirmed southern lead. No plant or exact patch has been located. The party decides where and how to search.',
      relevance: {}
    },
    {
      id: 'something-moved-in',
      knowledgeRecord:"Old Ruin South of Greywake",
      title: 'Something Moved In',
      status: 'RUMOUR / SELECTABLE EXPEDITION',
      direction: 'SOUTH ↓',
      tone: 'rumour',
      image: 'assets/canon/sessions/session-02.webp',
      visibility: ['party'],
      summary: 'Diggers say something dangerous has occupied an old ruin south of Greywake and work has stopped. Nobody seems certain what it is or why it chose that site.',
      known: 'This is the currently established selectable Wastes expedition. The exact route, the creature and what the Diggers had uncovered remain uncertain. Getting the work moving again may earn access to a Minor Stamina Potion recipe.',
      relevance: {
        marek: 'You separately know a Foldling fled north from repeated danger or disturbance in buried places to the south. This Digger rumour is also southern, but you have no evidence that the two are connected.',
        velmira: 'The useful question may be who has actually seen it, who is repeating the story, and what the Diggers need before they return.',
        odie: 'If the dig has stopped, useful salvage and working access are also locked behind whatever moved in.'
      }
    },
    {
      id: 'groundfall-freight',
      knowledgeRecord:"Ash-Plate Groundfall",
      title: 'Freight at Ash-Plate Groundfall',
      status: 'SELECTABLE EXTERNAL OPPORTUNITY',
      direction: 'EAST →',
      tone: 'open',
      image: 'assets/canon/sessions/session-01.webp',
      visibility: ['party'],
      summary: 'Significant expensive caravan freight was left behind when the group chose lives over cargo during the Kestrel Return. The route back to the Groundfall is known.',
      known: 'The Groundfall lies east of Greywake along the known Kestrel Return route. The freight may still be recoverable, but time, scavengers, weather or other travellers may have changed what remains there.',
      relevance: {
        marek: 'Time, scavengers and animals may already have changed the site since the caravan left it.',
        velmira: 'The freight has owners, value and consequences. Who wants it back may matter as much as what is still there.',
        odie: 'You know the route and the kind of damaged cargo and salvage the site may still hold. Returning is now a viable expedition choice.'
      }
    },
    {
      id: 'route-markers',
      knowledgeRecord:"Failed Marker",
      title: 'The Altered Route Markers',
      status: 'UNRESOLVED · ACT IN GREYWAKE',
      direction: 'GREYWAKE FIRST',
      tone: 'active',
      image: 'assets/canon/sessions/session-03.webp',
      visibility: ['party'],
      summary: 'One marker sent Kestrel Return onto the wrong lower line; deliberate alteration was established at a second marker. The culprit, timing, motive and any connection remain unknown.',
      known: 'The physical evidence and surviving witnesses are back in Greywake. The party can begin by asking who recognises the work, who had access to the route, or who benefited from travellers being redirected.',
      relevance: {
        marek: 'A changed route affects animals, travellers and where danger concentrates, even before anyone knows the motive.',
        velmira: 'People who use, maintain or profit from routes may know who had reason or opportunity to alter them.',
        odie: 'The physical cuts in the markers are evidence. Tool marks, repair habits and route craft may say more than rumours do.'
      }
    },
    {
      id: 'cistern-plate',
      title: 'The Cistern Plate',
      knowledgeRecord:'Cistern Plate',
      status: 'BACK IN GREYWAKE',
      direction: 'GREYWAKE',
      tone: 'active',
      image: 'assets/canon/locations/valve-court-cistern-seal.webp',
      visibility: ['party'],
      summary: 'The precision-made ceramic waterworks plate reached Greywake intact, but what it can actually do and who takes responsibility for it remain unresolved.',
      known: 'This is a town-side situation, not a Wastes expedition. Custody, examination, practical value and what its return changes are unresolved.',
      relevance: {
        marek: 'Anything affecting water distribution eventually affects animals, food, medicine and the settlement’s ability to endure.',
        velmira: 'Custody, competing claims and who is trusted to examine the Plate may matter before its technical use is even understood.',
        odie: 'Its construction is precise and clearly relevant to Greywake’s waterworks, but exactly how it fits, what it can do and its compatibility are not established.'
      }
    },
    {
      id: 'ash-plate-recovery',
      knowledgeRecord:"Ash-Plate",
      title: "Ash-Plate's Recovery",
      status: 'RECOVERING',
      direction: 'GREYWAKE',
      tone: 'active',
      image: 'assets/canon/fauna/ash-plate.webp',
      visibility: ['party'],
      summary: 'Ash-Plate made it home under her own strength but carried no load and needs proper assessment before returning to work.',
      known: 'Treatment, cost, responsibility and the consequences for Great-Shell work remain unresolved. This is part of Greywake’s continuing life rather than an assigned quest.',
      relevance: {
        marek: 'Her recovery is an animal-health problem with a known injury, recent overexertion and practical consequences for future hauling.',
        velmira: 'Her condition affects the people and work built around her, not just the animal herself.',
        odie: 'Harnessing, load balance and damaged equipment may matter alongside the injury itself.'
      }
    },
    {
      id: 'greywake-work',
      title: 'Work in Greywake',
      status: 'OPEN POSSIBILITY',
      direction: 'GREYWAKE',
      tone: 'active',
      image: 'assets/canon/locations/caravan-gate.webp',
      visibility: ['party'],
      summary: 'Greywake always has practical problems: repairs, shortages, animals, trade, water, disputes, people who need help and work that has been left undone.',
      known: 'Not every problem is an adventure and not every request deserves a yes. Talking to people your characters already know is enough to discover what currently matters to them.',
      relevance: {
        marek: 'Meren, Daro and the people who work with animals and medicine give you a natural way into problems without waiting for a formal job.',
        velmira: 'Your network of conversations, favours and relationships means town-side problems can become just as important as expeditions.',
        odie: 'Greywake survives because people keep damaged and failing things working. Repairs and shortages can lead outward when the necessary part does not exist inside the walls.'
      }
    },
    {
      id: 'flickerfly-study',
      title: 'Find a Flickerfly',
      status: 'PERSONAL INTEREST · NO ESTABLISHED LEAD',
      direction: 'DIRECTION UNKNOWN',
      knowledgeStatus: 'interest',
      knowledgeRevision: '2026-10-24-correction',
      tone: 'personal',
      image: null,
      imageNote: 'No confirmed specimen, location or actionable lead has been established.',
      visibility: ['marek'],
      proposedBy: 'Marek',
      summary: 'Marek wants to find and study a Flickerfly.',
      known: 'No confirmed specimen, location, spoor find or established direction is known. This is a personal interest, not an unlocked expedition.',
      relevance: {
        marek: 'You can seek credible information through play, without assuming that a particular witness, location or specimen has already been discovered.'
      }
    },
    {
      id: 'foldling-disturbance',
      knowledgeRecord:'Foldling',
      title: 'What Drove the Foldling North?',
      status: 'MAREK PRIVATE LEAD · OPEN',
      direction: 'SOUTH ↓ · EXACT ROUTE UNKNOWN',
      tone: 'personal',
      image: null,
      imageNote: 'This is Marek’s private conclusion from direct contact with the Foldling. It is not party knowledge unless he shares it.',
      visibility: ['marek'],
      proposedBy: 'Marek',
      summary: 'The Foldling told Marek that repeated danger or disturbance drove it north from buried places to the south.',
      known: 'Marek knows the Foldling was escaping rather than hunting or seeking Greywake. He does not know what caused the disturbance, exactly where it began, whether more Foldlings were displaced, or whether it has any connection to the separate Digger rumour called Something Moved In.',
      relevance: {
        marek: 'You could try to identify the source of the disturbance, compare it with other southern signs, tell Odie what you learned, or leave the question alone. No connection to another mystery is established yet.'
      }
    },
    {
      id: 'earlier-stilling-case',
      knowledgeRecord:"Nemi",
      title: 'An Earlier Stilling Case',
      status: 'VELMIRA PRIORITY · NOT SELECTABLE YET',
      direction: 'DIRECTION NOT YET ESTABLISHED',
      tone: 'personal',
      image: 'assets/npcs/hq-v3/nemi.webp',
      imageNote: 'Nemi is the reason Velmira cares about this lead; the historical case was someone else.',
      visibility: ['party'],
      proposedBy: 'Velmira',
      summary: 'One of the earlier publicly known Stilling cases apparently seemed to stabilise for a time after the person had been somewhere outside Greywake. Velmira wants to find that place and see whether anything there might help Nemi.',
      known: 'The apparent stabilisation followed a journey outside Greywake and the place visited is still identifiable. Nobody knows whether the journey caused the change, what happened there, or whether anything found would help Nemi. Its broad direction has not yet been established.',
      relevance: {
        marek: 'If the group follows Velmira’s lead, the place may offer an environmental, biological or entirely coincidental clue worth examining carefully.',
        velmira: 'This came directly from you: follow the strongest known trace left by an earlier Stilling case and see whether it gives Nemi another possibility.',
        odie: 'A known place outside Greywake can become a practical expedition once its route and broad direction are established.'
      }
    },
    {
      id: 'tavi-faithful',
      knowledgeRecord:"Tavi",
      title: 'Tavi and the Faithful',
      status: 'YOUR UNFINISHED BUSINESS',
      direction: 'GREYWAKE',
      tone: 'personal',
      image: 'assets/tower-close.jpg',
      imageNote: 'Greywake context — not a portrait of Tavi.',
      visibility: ['velmira'],
      summary: 'Tavi is being drawn toward the Faithful but is not fully committed. They remain reachable.',
      known: 'Known to Velmira: Tavi wants meaning, likes being listened to, and may be adopting other people’s certainty as a way to manage fear.',
      relevance: {
        velmira: 'This is a relationship, not a quest marker. You decide whether, when and how Velmira gets involved.'
      }
    },
    {
      id: 'closing-ways',
      knowledgeRecord:"The Closing Ways",
      title: 'The Closing Ways',
      status: 'ACTIVE · ONE WAY REOPENED',
      direction: 'GREYWAKE',
      tone: 'personal',
      image: 'assets/canon/locations/caravan-gate.webp',
      imageNote: 'Greywake access imagery — the concealed Digger entrances remain hidden.',
      visibility: ['party'],
      proposedBy: 'Odie',
      summary: 'Concealed Digger routes are being closed. Your character has their own evidence, testimony or experience of the problem.',
      known: 'The causes, responsible people and wider pattern remain unresolved. See the Closing Ways record for the information you have established.',
      relevance: {
        marek: 'You reopened the passage with Odie and later exchanged information. Your individual creature discoveries remain separate unless shared.',
        velmira: 'You spoke with Jessa and Brannic Hale, and know his decision about new Foldling-related closures. You did not personally witness the reopening.',
        odie: 'You established that final packing was done from the Greywake side. Spencer has now inspected the reopening and you overheard workers checking the passage. Their employer and other site remain unidentified.'
      }
    },
    {
      id: 'white-tunnel',
      knowledgeRecord:"White Door",
      title: 'The White Door',
      status: 'PRIVATE POSSIBILITY',
      direction: 'KNOWN PRIVATELY / NOT A WASTES CHOICE',
      tone: 'personal',
      image: null,
      visibility: ['odie', 'velmira'],
      summary: 'Odie found a pale, precisely made tunnel ending at a sealed white door. He saw no Digger marks, camp traces or obvious evidence of previous attempts around it. Velmira is the only other PC he has trusted with the discovery.',
      known: 'The door had no handle, bar or hinge Odie recognised. Neither of you knows who built it, what lies beyond it, whether it can open, or whether Odie’s Oldwork finger has any connection to it.',
      relevance: {
        odie: 'You found the place and chose to keep it quiet. Returning, leaving it alone, studying the finger first or telling someone else are all your choice.',
        velmira: 'Odie trusted you with this. You know what he told you, not the answer. Whether you encourage him to return, leave it alone or tell someone else is a character choice.'
      }
    }
  ];

  const partyVisible = item => item.visibility.includes('party');

  function characterKey(user) {
    return String(user?.character || document.body.dataset.character || '').toLowerCase() || null;
  }

  const visibleTo = (item, user) => {
    if (!user) return false;
    const key = characterKey(user);
    const fullGM = user.role === 'gm' && document.body.dataset.gmPreview !== 'true';
    if(fullGM)return true;
    if(item.knowledgeRecord&&window.GREYWAKE_KNOWLEDGE_PROVIDER&&!window.GreywakeKnowledgeView?.get(item.knowledgeRecord))return false;
    return !!key && (partyVisible(item) || item.visibility.includes(key));
  };

  function visibleRecords(user = window.GreywakePlayer) {
    return POSSIBILITIES.filter(item => window.GreywakeKnowledgePublication?.isPublished(item) !== false && visibleTo(item, user));
  }

  function getVisible(id, user = window.GreywakePlayer) {
    return id ? visibleRecords(user).find(item => item.id === id) || null : null;
  }

  function href(id) {
    return id ? '#/possibilities/' + encodeURIComponent(id) : '#/possibilities';
  }

  function routeId(hash = location.hash) {
    const prefix = '#/possibilities/';
    if (!hash.startsWith(prefix)) return '';
    try { return decodeURIComponent(hash.slice(prefix.length)); } catch { return ''; }
  }

  function relevanceFor(item, user) {
    const key = characterKey(user);
    if (!key || !item.relevance[key]) return null;
    return {
      label: `WHY ${key.toUpperCase()} MIGHT CARE`,
      text: item.relevance[key]
    };
  }

  function card(item, user) {
    const relevance = relevanceFor(item, user);
    const generic=!item.image?window.GreywakeArtwork?.cardFallback({visible:visibleTo(item,user)&&window.GreywakeKnowledgePublication?.isPublished(item)!==false,catalog:window.GREYWAKE_GENERIC_ARTWORK,category:item.artworkCategory}):null;
    const image = item.image
      ? `<img class="thread-card-image" src="${item.image}" alt="" loading="lazy" decoding="async">`
      : `<div class="thread-card-image thread-card-image-fallback" aria-hidden="true"></div>`+(window.GreywakeArtwork?.cardImage(generic,'thread-card-image')||'');
    const origin = item.proposedBy
      ? `<span class="thread-origin">PROPOSED BY ${item.proposedBy.toUpperCase()}</span>`
      : '';
    return `<article class="thread-card thread-${item.tone}" data-thread="${item.id}" data-knowledge-revision="${item.knowledgeRevision || ''}">
      ${image}<div class="thread-card-shade"></div>
      <div class="thread-card-content">
        <div class="thread-topline"><span class="thread-status">${item.status}</span><span class="thread-scope">${partyVisible(item) ? 'KNOWN TO PARTY' : 'PERSONAL'}</span></div>
        ${origin}
        ${item.direction ? `<div class="thread-direction">${item.direction}</div>` : ''}
        <h3>${item.title}</h3>
        <p class="thread-summary">${item.summary}</p>
        <p class="thread-known">${item.known}</p>
        ${item.imageNote ? `<div class="thread-image-note">${item.imageNote}</div>` : ''}
        ${window.GreywakeArtwork?.cardCaption(generic,'thread-image-note gw-generic-caption')||''}
        ${relevance ? `<div class="thread-relevance"><span>${relevance.label}</span><p>${relevance.text}</p></div>` : ''}
      </div>
    </article>`;
  }

  function render(user = window.GreywakePlayer) {
    const grid = document.getElementById('currentThreadsGrid');
    const count = document.getElementById('currentThreadsCount');
    if (!grid || !user) return;
    const visible = visibleRecords(user);
    grid.innerHTML = visible.map(item => card(item, user)).join('');
    if (count) count.textContent = `${visible.length} known possibilit${visible.length === 1 ? 'y' : 'ies'}`;

    const openAll = document.getElementById('openAllThreads');
    if (openAll && !openAll.dataset.wired) {
      openAll.dataset.wired = 'true';
      openAll.addEventListener('click', () => {
        location.hash = '#/record/' + encodeURIComponent('Jobs & Open Threads');
      });
    }
  }

  window.GreywakeCurrentThreads = { render, getVisible, visibleRecords, href, routeId };
  window.addEventListener('greywake:player-ready', event => render(event.detail));
  window.addEventListener('greywake:knowledge-view-changed',()=>render(window.GreywakePlayer));
  window.addEventListener('greywake:portal-live-mounted', event => {
    if (event.detail?.kind === 'threads') render(window.GreywakePlayer);
  });
  document.addEventListener('DOMContentLoaded', () => {
    if (window.GreywakePlayer) render(window.GreywakePlayer);
  });
})();