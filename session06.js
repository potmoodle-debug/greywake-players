(() => {
  const key = 'Session 06 — Player Recap';
  window.GREYWAKE_DATA[key] = {
    title: 'Session 06 — Player Recap',
    category: 'Sessions',
    knowledgeStatus: 'established',
    html: '<p>Beyond the Stripped Yards, you found stone steps below the ruins. By torchlight, you explored chambers where roots had grown through old planting beds and a faint drip echoed off the stone. Farther along the trail you met Sella Venn and her pack animal, Tallow. Velmira eased Tallow’s injured leg. Sella remembered unusual fleshy growth near the lower terraces of the Hanging Gardens, but couldn’t say whether it was Thirst-Marrow. She continued north and you were left to decide where to go next.</p>'
  };
  const sessions = window.GREYWAKE_CATEGORIES.Sessions;
  if (!sessions.includes(key)) sessions.unshift(key);
  // The shared archive can advance separately from the GM operational release.
  window.GREYWAKE_CAMPAIGN_ARCHIVE = { latestRecap: key, completedSession: 6 };
})();
