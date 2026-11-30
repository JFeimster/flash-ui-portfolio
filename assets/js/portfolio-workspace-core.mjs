const clean = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = value => clean(value).split(/\s+/).filter(Boolean);
const aliases = { funding: 'capital financing lender loan cashflow credit', fintech: 'finance funding capital dashboard', partner: 'referral onboarding channel affiliate', agent: 'ai assistant automation workflow', editorial: 'publishing blog newsletter content', funnel: 'lead generation conversion landing page', brutalist: 'neo brutalism dada riot', saas: 'software application dashboard' };
const list = value => Array.isArray(value) ? value : value ? [value] : [];

export function rankAsset(row, query = '') {
  const terms = [...new Set(words(query).flatMap(term => [term, ...words(aliases[term])]))];
  if (!terms.length) return 0;
  const c = row.catalog || {};
  const fields = [
    [row.title, 8], [c.tags, 5], [c.capabilities, 5], [row.purpose, 5],
    [row.description, 4], [c.productType, 4], [row.category, 3],
    [c.industries, 3], [c.audiences, 3], [c.designThemeIds, 2],
    [c.architecture, 2], [row.members?.map(x => [x.title, x.description]), 2]
  ];
  const values = fields.map(([value, weight]) => [clean(list(value).flat(Infinity).join(' ')), weight]);
  return terms.reduce((score, term) => score + values.reduce((sum, [value, weight]) => sum + (value === term ? weight * 2 : value.startsWith(term) ? weight : value.includes(term) ? Math.ceil(weight / 2) : 0), 0), 0);
}

export function filterAssets(rows, query = '', { framework = '', preview = 'all', type = '' } = {}) {
  const terms = words(query);
  return rows.map(row => ({ row, score: rankAsset(row, query) })).filter(({ row, score }) => {
    const corpus = clean([row.title, row.description, row.purpose, row.audience, row.industry, row.category, row.catalog, row.members].flat(Infinity).join(' '));
    const frameworkOk = !framework || list(row.catalog?.architecture).some(value => clean(value).includes(clean(framework)));
    const previewOk = preview === 'all' || (preview === 'available' ? Boolean(row.path) : !row.path);
    const typeOk = !type || list(row.catalog?.productType).some(value => clean(value) === clean(type));
    return frameworkOk && previewOk && typeOk && (!terms.length || terms.every(term => corpus.includes(term) || words(aliases[term]).some(alias => corpus.includes(alias))));
  }).sort((a, b) => b.score - a.score || a.row.title.localeCompare(b.row.title)).map(x => x.row);
}

export function normalizeWorkspaceState(value = {}) {
  return {
    version: 1,
    distributions: list(value.distributions).filter(x => x && typeof x.id === "string" && x.config).slice(0, 100).map(x => ({id:x.id,name:String(x.name || "Distribution").slice(0,80),config:x.config})),
    favorites: [...new Set(list(value.favorites).filter(x => typeof x === 'string'))],
    recentProducts: [...new Set(list(value.recentProducts).filter(x => typeof x === 'string'))].slice(0, 12),
    collections: list(value.collections).filter(x => x && typeof x.id === 'string' && typeof x.name === 'string').map(x => ({
      id: x.id, name: x.name.slice(0, 80), assetIds: [...new Set(list(x.assetIds).filter(id => typeof id === 'string'))]
    })),
    comparisons: list(value.comparisons).filter(x => Array.isArray(x.assetIds)).map(x => ({ id: String(x.id || ''), name: String(x.name || 'Saved comparison').slice(0, 80), assetIds: [...new Set(x.assetIds.filter(id => typeof id === 'string'))].slice(0, 4), preferredId: typeof x.preferredId === 'string' ? x.preferredId : '' })),
    remixes: list(value.remixes).filter(x => x && typeof x.id === 'string' && x.config).map(x => ({ id: x.id, name: String(x.name || 'Saved remix').slice(0, 80), config: x.config }))
  };
}

export function createRemixBrief({ primary, secondary, purpose, audience, theme, framework, functionality, integrations, instructions }) {
  const source = row => row ? `${row.title} (${row.path || 'no local preview route'})` : 'Not selected';
  const requirements = String(functionality || '').split(/\n|,/).map(x => x.trim()).filter(Boolean);
  const connectorNotes = String(integrations || '').split(/\n|,/).map(x => x.trim()).filter(Boolean);
  const acceptance = [
    'Deliver a responsive, keyboard accessible interface with clear loading, empty and error states.',
    'Keep source project references and original assets intact; do not claim integrations work unless implemented and tested.',
    `Implement the primary user workflow for ${audience || 'the stated audience'} and validate it with representative examples.`
  ];
  return {
    version: 1,
    productObjective: purpose || 'Adapt the selected source into a focused product experience.',
    targetAudience: audience || 'To be defined',
    primaryWorkflow: requirements[0] || 'Help the user discover the right next action and complete it.',
    functionalRequirements: requirements,
    visualDirection: theme || 'Use the selected source theme and preserve readable contrast.',
    layout: 'Use a clear primary workspace, responsive content hierarchy, and reusable sections suited to the workflow.',
    components: ['Primary workflow form or workspace', 'Results and supporting detail', 'Reusable navigation and status feedback'],
    framework: framework || 'Choose the existing project framework when available',
    integrations: connectorNotes,
    sources: { primary: source(primary), secondary: source(secondary) },
    implementationConstraints: ['Work offline from the supplied brief.', 'Do not add credentials or paid services.', 'Label mock data and unimplemented integrations clearly.', String(instructions || '').trim()].filter(Boolean),
    acceptanceCriteria: acceptance
  };
}

export function briefMarkdown(brief) {
  const lines = [['Product objective', brief.productObjective], ['Target audience', brief.targetAudience], ['Primary workflow', brief.primaryWorkflow], ['Functional requirements', brief.functionalRequirements], ['Visual direction', brief.visualDirection], ['Layout', brief.layout], ['Components', brief.components], ['Framework requirements', brief.framework], ['Integration requirements', brief.integrations], ['Source asset references', Object.entries(brief.sources).map(([k,v]) => `${k}: ${v}`)], ['Implementation constraints', brief.implementationConstraints], ['Acceptance criteria', brief.acceptanceCriteria]];
  return `# Implementation Brief\n\n${lines.map(([heading, value]) => `## ${heading}\n\n${(Array.isArray(value) ? value : [value]).map(item => `- ${item}`).join('\n')}`).join('\n\n')}\n`;
}

export function readWorkspaceState(storage = globalThis.localStorage) {
  try { return normalizeWorkspaceState(JSON.parse(storage.getItem('flash-ui-portfolio-workspace-v1') || '{}')); }
  catch { return normalizeWorkspaceState(); }
}

export function writeWorkspaceState(value, storage = globalThis.localStorage) {
  const normalized = normalizeWorkspaceState(value);
  storage.setItem('flash-ui-portfolio-workspace-v1', JSON.stringify(normalized));
  return normalized;
}
