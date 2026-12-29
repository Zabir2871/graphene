/* Name and look of this app. Change a value, save the file, upload it, and everyone who opens the site sees it.
   Things people can change for themselves (light or dark, theme, colours, numbers) are in the app under Settings;
   the values under "start" are only what they see the first time. */
window.APP_CONFIG = {
  /* The name in the sidebar, in the browser tab, in reports and in downloaded files. */
  name: 'Graphene',
  /* The short bold sign before the name. Any script works: 'ছক', 'K', 'ড'. Use '' for none. */
  mark: 'G',
  /* One line under the name in the sidebar. Use '' for none. */
  tagline: 'Data, graphs, answers',

  /* What each menu is called. The order here is the order in the sidebar. Remove a line to hide a menu. */
  menus: {
    data: 'My Data',
    analyze: 'Analyze',
    graph: 'Graph',
    tables: 'Tables',
    wiki: 'Wiki',
    report: 'Report',
    board: 'Board',
    saved: 'Saved'
  },

  /* First-visit settings. theme: sheet, glass, soft, ledger or contrast. mode: auto, light or dark. */
  start: {
    theme: 'sheet',
    mode: 'auto',
    band: '#f6b11a',
    accent: '#2443c4',
    page: 'data'
  }
};
/* The name under the icon after "Add to Home screen" comes from manifest.json: change "name" and "short_name" there. */
