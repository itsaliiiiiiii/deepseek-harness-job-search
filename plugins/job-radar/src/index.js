import { randomUUID } from 'node:crypto'
import { access, mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

export const name = 'job-radar'
export const inject = [
  'webServer',
  'agents',
  'agentPresets',
  'agentDefaultModel',
  'permissionPresets',
  'sessionTitle',
]

const API_PREFIX = '/api/job-radar'
const STATE_DIR = '.job-radar'
const MAX_BODY_BYTES = 512 * 1024
const MAX_SEARCHES = 25
const MAX_SEEN = 500
const PROFILE_MAX_CHARS = 14000
const LANGS = ['fr', 'en']

function badRequest(message, code = 'INVALID_INPUT') {
  const error = new Error(message)
  error.code = code
  error.statusCode = 400
  return error
}

function notFound(message) {
  const error = new Error(message)
  error.code = 'NOT_FOUND'
  error.statusCode = 404
  return error
}

function cleanString(value, max = 4000) {
  if (typeof value !== 'string') return ''
  return value.replace(/\u0000/g, '').slice(0, max)
}

function nowIso() {
  return new Date().toISOString()
}

function slugify(value, fallback = 'x') {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return slug === '' ? fallback : slug
}

async function fileExists(path) {
  try {
    await access(path, fsConstants.F_OK)
    return true
  } catch {
    return false
  }
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return fallback
  }
}

async function atomicWriteJson(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`
  await writeFile(tmp, JSON.stringify(value, null, 2), 'utf8')
  await rename(tmp, path)
}

async function listTexFiles(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.tex'))
      .map((entry) => entry.name)
      .sort()
  } catch {
    return []
  }
}

/**
 * Turn a LaTeX CV into plain text. Only the document body is used, so the
 * macros and package preambles never leak into the prompt.
 */
function stripLatex(source) {
  const body = source.includes('\\begin{document}')
    ? source.split('\\begin{document}').slice(1).join('\\begin{document}').split('\\end{document}')[0]
    : source
  return body
    .replace(/%.*$/gm, ' ')
    .replace(/\\begin\{[^}]*\}|\\end\{[^}]*\}/g, '\n')
    .replace(/\\\\/g, '\n')
    .replace(/\\([&%$#_{}])/g, '$1')
    .replace(/\\[a-zA-Z@]+\*?/g, ' ')
    .replace(/[{}[\]]/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:bp|pt|em|ex|cm|mm|in)\b/gi, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim()
}

function cleanProfileText(text) {
  const seen = new Set()
  const lines = []
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+/g, ' ').trim()
    if (line.length < 3) continue
    if (!/[A-Za-zÀ-ÿ0-9]/.test(line)) continue
    if (/^(?:par|noindent|vspace|hspace|quad|qquad)$/i.test(line)) continue
    if (seen.has(line.toLowerCase())) continue
    seen.add(line.toLowerCase())
    lines.push(line)
  }
  return lines.join('\n')
}

async function buildCvProfile(root) {
  const picks = []
  const plan = [
    { dir: 'CV_FR', count: 3 },
    { dir: 'CV_EN', count: 2 },
  ]
  const rank = (name) => {
    if (/general/i.test(name)) return 0
    if (/fullstack/i.test(name)) return 1
    if (/backend/i.test(name)) return 2
    if (/devops/i.test(name)) return 3
    if (/qa/i.test(name)) return 4
    return 5
  }
  for (const { dir, count } of plan) {
    const names = (await listTexFiles(join(root, dir)))
      .filter((entry) => /^cv/i.test(entry))
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
      .slice(0, count)
    for (const entry of names) picks.push({ dir, entry })
  }

  const sections = []
  const files = []
  for (const { dir, entry } of picks) {
    try {
      const source = await readFile(join(root, dir, entry), 'utf8')
      const text = cleanProfileText(stripLatex(source))
      if (text === '') continue
      files.push(`${dir}/${entry}`)
      sections.push(`## ${dir}/${entry}\n${text}`)
    } catch {
      // skip unreadable CVs
    }
  }

  let profile = sections.join('\n\n')
  let truncated = false
  if (profile.length > PROFILE_MAX_CHARS) {
    profile = profile.slice(0, PROFILE_MAX_CHARS)
    truncated = true
  }
  return { profile, files, truncated }
}

function summarizeEvents(session, firstSeq) {
  const events = typeof session.snapshotEvents === 'function'
    ? session.snapshotEvents()
    : Array.isArray(session.events)
      ? session.events
      : []
  let text = ''
  let reason
  let started = false
  for (const event of events) {
    if (typeof event.seq === 'number' && event.seq < firstSeq) continue
    if (event.type === 'turn/start') {
      started = true
      continue
    }
    if (!started) continue
    if (event.type === 'assistant/message') {
      const joined = event.data.message.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('')
      if (joined !== '') text = joined
    }
    if (event.type === 'turn/end') reason = event.data.reason
  }
  return { text, reason }
}

function failureReason(reason) {
  if (reason === undefined) return 'L’agent n’a pas produit de fin de tour.'
  if (reason.kind === 'error') return reason.error?.message ?? 'Erreur du modèle.'
  if (reason.kind === 'blocked') return 'Le tour a été bloqué.'
  if (reason.kind === 'max-tokens') return 'Limite de tokens atteinte.'
  if (reason.kind === 'aborted') return 'Recherche annulée.'
  if (reason.kind === 'interrupted') return 'Recherche interrompue.'
  return `Fin de tour inattendue (${String(reason.kind)}).`
}

function normalizeSiteUrl(value) {
  let raw = cleanString(value, 2000).trim()
  if (raw === '') throw badRequest('Indique l’adresse du site à explorer.')
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    throw badRequest('Cette adresse de site n’est pas valide.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
    throw badRequest('Cette adresse de site n’est pas valide.')
  }
  return parsed.toString()
}

function normalizeOfferUrl(value) {
  const raw = cleanString(value, 2000).trim()
  if (raw === '' || !/^https?:\/\//i.test(raw)) return ''
  try {
    const parsed = new URL(raw)
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return ''
  }
}

function offerKey(offer) {
  if (offer.url) return offer.url.replace(/\/+$/, '').toLowerCase()
  return `t:${slugify(offer.company, 'entreprise')}|${slugify(offer.title, 'poste')}`
}

function offerWithinPeriod(offer, sinceDays, cutoff) {
  if (!sinceDays || !cutoff) return true
  const startMs = Date.parse(`${cutoff}T00:00:00Z`)
  if (!Number.isFinite(startMs)) return true
  if (!offer || !offer.postedAt) return true
  const raw = String(offer.postedAt)
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return true
  const stamp = raw.length === 10
    ? Date.parse(`${raw}T00:00:00Z`)
    : Date.parse(raw)
  if (!Number.isFinite(stamp)) return true
  return stamp >= startMs
}

function normalizeAgentOffer(raw, language) {
  if (!raw || typeof raw !== 'object') return null
  const title = cleanString(raw.title, 200).trim()
  if (title === '') return null
  const scoreRaw = Number(raw.matchScore)
  const score = Number.isFinite(scoreRaw) ? Math.max(0, Math.min(100, Math.round(scoreRaw))) : 0
  const strings = (value, max) => Array.isArray(value)
    ? value
        .map((item) => cleanString(item, 160).trim())
        .filter((item) => item !== '')
        .slice(0, max)
    : []
  return {
    title,
    company: cleanString(raw.company, 200).trim(),
    location: cleanString(raw.location, 160).trim(),
    contract: cleanString(raw.contract, 120).trim(),
    url: normalizeOfferUrl(raw.url),
    postedAt: cleanString(raw.postedAt, 40).trim(),
    summary: cleanString(raw.summary, 2000).trim(),
    matchScore: score,
    matchedSkills: strings(raw.matchedSkills, 10),
    missingSkills: strings(raw.missingSkills, 8),
    reason: cleanString(raw.reason, 1200).trim(),
    language,
  }
}

function promptSearch({
  siteUrl,
  keywords,
  location,
  language,
  maxOffers,
  profile,
  profileFiles,
  truncated,
  root,
  outDir,
  today,
  sinceDays,
  cutoff,
}) {
  const langLabel = language === 'en' ? 'anglais' : 'français'
  const files = profileFiles.length > 0 ? profileFiles.map((file) => `- ${join(root, file)}`).join('\n') : '(aucun .tex lisible)'
  return `Tu es un chasseur d'offres d'emploi pour un candidat précis. Tu dois trouver des offres RÉELLES et RÉCENTES sur le site demandé, puis les noter par rapport à son profil.

# Profil du candidat (extrait de ses CV ; la source complète est sur disque)
${profile}${truncated ? '\n\n[Profil tronqué — lis les fichiers .tex pour le détail.]' : ''}

# Fichiers CV lisibles (si tu as besoin du détail)
${files}

# Site à explorer
${siteUrl}

# Critères
- Mots-clés recherchés : ${keywords || 'aucun mot-clé imposé — déduis-les du profil (développement logiciel, full stack, backend, DevOps, QA, Java, .NET, Node.js…)'}
- Localisation souhaitée : ${location || 'non précisée — déduis-la du profil et des CV'}
- Langue des résumés : ${langLabel}
- Date du jour : ${today}
- Ancienneté demandée : ${sinceDays > 0
    ? `offres publiées depuis le ${cutoff} (${sinceDays === 1 ? 'dernières 24 h' : sinceDays + ' derniers jours'}) — écarte les annonces plus anciennes`
    : 'aucune limite (toutes dates)'}
- Nombre maximum d'offres à retenir : ${maxOffers}

# Mission
1. Ouvre le site avec web_fetch. Si c'est une page d'accueil, repère le lien vers les offres / carrières / jobs (souvent /jobs, /carrieres, /careers, /offres-emploi) et ouvre-le.
2. Si le site est un agrégateur (LinkedIn Jobs, Rekrute, Emploi.ma, Indeed, Dreamjob, MarocAnnonces, Bayt…), ouvre la page de recherche correspondant aux mots-clés et à la localisation. Si la page est inaccessible, bloquée ou nécessite un compte, utilise web_search avec des requêtes du type "site:domaine.com mots-clés" et des requêtes ciblées sur le poste. Ne contourne jamais une authentification.
3. Vérifie chaque offre en ouvrant sa page publique quand c'est possible. Écarte les offres clairement expirées (date dépassée, page supprimée).${sinceDays > 0 ? ` Ne retiens que les offres publiées depuis le ${cutoff} : si la date de publication est visible et antérieure, écarte l'offre ; si elle est inconnue, tu peux la garder mais indique « date inconnue » dans le résumé.` : ' Privilégie les publications récentes.'}
4. Pour chaque offre retenue, évalue la correspondance avec le CV : le niveau, l'expérience et les compétences du candidat sont ceux décrits dans le profil et les fichiers CV ci-dessus. Pénalise fortement les postes exigeant nettement plus d'expérience que ce profil, ou hors de son domaine.
5. Écris UN SEUL fichier : ${join(outDir, 'offers.json')} — JSON strict, sans balises Markdown, sans commentaire, de cette forme exacte :
{
  "site": "${siteUrl}",
  "searchedAt": "${today}",
  "notes": "2 à 4 phrases : pages réellement consultées, limites rencontrées, pourquoi ces offres",
  "offers": [
    {
      "title": "intitulé exact du poste",
      "company": "entreprise",
      "location": "ville / pays / remote",
      "contract": "CDI, CDD, stage, alternance… ou vide",
      "url": "https://lien-public-direct-de-l-offre ou vide",
      "postedAt": "YYYY-MM-DD ou vide",
      "summary": "2 à 3 phrases factuelles sur le poste et les technologies",
      "matchScore": 0,
      "matchedSkills": ["compétence du CV présente dans l'offre"],
      "missingSkills": ["exigence de l'offre absente du CV"],
      "reason": "1 à 2 phrases justifiant la note"
    }
  ]
}

# Règles absolues
- N'invente AUCUNE offre, entreprise, URL, date ou technologie. Si tu ne trouves rien de vérifiable, écris "offers": [] et explique-le dans notes.
- N'utilise que des URL réellement vues dans une page ou un résultat de recherche.
- matchScore est un entier de 0 à 100 : 80-100 très bonne correspondance, 60-79 bonne, 40-59 partielle, moins de 40 hors profil.
- Déduplique les offres : une seule entrée par annonce.
- Ancienneté : ${sinceDays > 0 ? `toute offre datée avant le ${cutoff} est hors sujet et ne doit pas figurer dans offers.json ; les offres sans date restent acceptées avec la mention « date inconnue ».` : 'aucune contrainte de date.'}
- Ne modifie aucun autre fichier et ne crée aucun autre fichier dans le dossier de sortie.
- Termine ta réponse par un résumé de 3 lignes maximum en ${langLabel}.`
}

export function apply(ctx, config = {}) {
  const root = resolve(config.root || process.cwd())
  const stateDir = join(root, STATE_DIR)
  const statePath = join(stateDir, 'state.json')
  const runsDir = join(stateDir, 'runs')
  const maxRunMinutes = Math.min(Math.max(Number(config.maxRunMinutes) || 10, 2), 45)
  const maxOffers = Math.min(Math.max(Number(config.maxOffers) || 12, 3), 25)

  let state = { version: 1, searches: [], seen: {} }
  let loaded = false
  let active = null // { search, agent }
  let profileCache = null

  const persist = async () => {
    await atomicWriteJson(statePath, state)
  }

  const ensureLoaded = async () => {
    if (loaded) return
    loaded = true
    const data = await readJson(statePath, null)
    if (data && Array.isArray(data.searches)) {
      state = {
        version: 1,
        searches: data.searches,
        seen: data.seen && typeof data.seen === 'object' ? data.seen : {},
      }
    }
    let dirty = false
    for (const search of state.searches) {
      if (search.status === 'running') {
        search.status = 'interrupted'
        search.endedAt = nowIso()
        search.error = 'Recherche interrompue par un redémarrage.'
        dirty = true
      }
    }
    if (dirty) await persist()
  }

  const cvProfile = async () => {
    if (!profileCache) {
      profileCache = await buildCvProfile(root)
      if (profileCache.profile === '') {
        profileCache = {
          profile: '(Aucun CV .tex lisible dans CV_FR/ ou CV_EN/ — déduis le profil du nom des fichiers.)',
          files: profileCache.files,
          truncated: false,
        }
      }
    }
    return profileCache
  }

  const publicSearch = (search) => {
    if (!search) return null
    return {
      id: search.id,
      siteUrl: search.siteUrl,
      keywords: search.keywords,
      location: search.location,
      language: search.language,
      sinceDays: search.sinceDays ?? 0,
      cutoff: search.cutoff ?? null,
      periodFiltered: search.periodFiltered ?? 0,
      status: search.status,
      stage: search.stage ?? '',
      startedAt: search.startedAt,
      endedAt: search.endedAt ?? null,
      error: search.error ?? null,
      summary: search.summary ?? '',
      notes: search.notes ?? '',
      profileFiles: search.profileFiles ?? [],
      offers: Array.isArray(search.offers) ? search.offers : [],
      totalFound: search.totalFound ?? 0,
      newCount: Array.isArray(search.offers) ? search.offers.filter((offer) => offer.isNew).length : 0,
    }
  }

  const mergeOffers = (search, rawOffers, notes) => {
    const now = nowIso()
    const byKey = new Map()
    let periodFiltered = 0
    for (const raw of Array.isArray(rawOffers) ? rawOffers : []) {
      const offer = normalizeAgentOffer(raw, search.language)
      if (!offer) continue
      if (!offerWithinPeriod(offer, search.sinceDays, search.cutoff)) {
        periodFiltered += 1
        continue
      }
      const key = offerKey(offer)
      const previous = byKey.get(key)
      if (previous && previous.matchScore >= offer.matchScore) continue
      byKey.set(key, offer)
    }
    search.periodFiltered = periodFiltered
    const offers = [...byKey.entries()]
      .map(([key, offer]) => {
        const firstSeenAt = state.seen[key] ?? now
        return {
          id: `offre-${randomUUID()}`,
          key,
          ...offer,
          firstSeenAt,
          isNew: state.seen[key] === undefined,
        }
      })
      .sort((a, b) => b.matchScore - a.matchScore)

    for (const offer of offers) {
      if (state.seen[offer.key] === undefined) state.seen[offer.key] = now
    }
    const keys = Object.keys(state.seen)
    if (keys.length > MAX_SEEN) {
      const keep = keys
        .sort((a, b) => String(state.seen[b]).localeCompare(String(state.seen[a])))
        .slice(0, MAX_SEEN)
      const next = {}
      for (const key of keep) next[key] = state.seen[key]
      state.seen = next
    }
    search.offers = offers
    search.totalFound = offers.length
    search.notes = notes
    return offers
  }

  const setStage = async (search, stage) => {
    search.stage = stage
    await persist().catch(() => undefined)
  }

  const execute = async (search) => {
    const outDir = join(runsDir, search.id)
    await mkdir(outDir, { recursive: true })
    try {
      await setStage(search, 'Lecture des CV…')
      const { profile, files, truncated } = await cvProfile()
      search.profileFiles = files

      await setStage(search, 'Création de l’agent…')
      const preset = await ctx.agentPresets.resolve(undefined)
      const selection = ctx.agentDefaultModel.currentSelection()
      const sessionId = `session-${randomUUID()}`
      const handle = await ctx.agents.create({
        sessionId,
        meta: { cwd: root, agentPreset: preset.id },
        agentOptions: { provider: selection.provider, model: selection.model },
        setup: async (agentCtx, createdAgent) => {
          await ctx.agentPresets.mount(agentCtx, preset.id)
          const agentSession = (createdAgent ?? agentCtx.agent).session
          ctx.permissionPresets.set(agentSession, 'danger-full-access')
        },
      })
      const agent = handle.agent
      active = { search, agent }
      search.sessionId = String(sessionId)
      try {
        const host = new URL(search.siteUrl).hostname
        ctx.sessionTitle?.rename(agent.session, `Veille · ${host}`.slice(0, 100))
      } catch {
        // cosmetic
      }

      await agent.whenIdle()
      await setStage(search, 'Recherche web en cours…')
      const prompt = promptSearch({
        siteUrl: search.siteUrl,
        keywords: search.keywords,
        location: search.location,
        language: search.language,
        maxOffers,
        profile,
        profileFiles: files,
        truncated,
        root,
        outDir,
        today: new Date().toISOString().slice(0, 10),
        sinceDays: search.sinceDays ?? 0,
        cutoff: search.cutoff ?? null,
      })

      const firstSeq = typeof agent.session.seq === 'number' ? agent.session.seq : 0
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        try {
          agent.cancel({ kind: 'hook', reason: 'Délai de recherche dépassé.' })
        } catch {
          // ignore
        }
      }, maxRunMinutes * 60 * 1000)

      try {
        await setStage(search, 'Recherche web en cours…')
        agent.followup({
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: prompt }],
          source: { kind: 'user' },
        })
        await agent.whenIdle()
      } finally {
        clearTimeout(timer)
      }
      if (timedOut) {
        throw new Error(`Délai de recherche dépassé (${maxRunMinutes} min).`)
      }

      const outcome = summarizeEvents(agent.session, firstSeq)
      if (outcome.reason && outcome.reason.kind !== 'completed') {
        throw new Error(failureReason(outcome.reason))
      }
      search.summary = outcome.text || ''
      await setStage(search, 'Analyse et notation des offres…')

      const raw = await readFile(join(outDir, 'offers.json'), 'utf8').catch(() => '')
      if (raw.trim() === '') {
        throw new Error('L’agent n’a pas écrit offers.json. Résumé : ' + (outcome.text || '(aucun)').slice(0, 500))
      }
      let parsed
      try {
        parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''))
      } catch {
        const start = raw.indexOf('{')
        const end = raw.lastIndexOf('}')
        if (start >= 0 && end > start) {
          try {
            parsed = JSON.parse(raw.slice(start, end + 1))
          } catch {
            parsed = null
          }
        }
      }
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('offers.json n’est pas un JSON valide.')
      }
      const rawOffers = Array.isArray(parsed.offers) ? parsed.offers : []
      const offers = mergeOffers(search, rawOffers, cleanString(parsed.notes, 3000))
      search.status = 'succeeded'
      search.stage = 'Terminé'
      search.endedAt = nowIso()
      search.error = null
      if (offers.length === 0) {
        search.notes = search.notes || 'Aucune offre vérifiable trouvée sur ce site.'
      }
    } catch (error) {
      search.status = 'failed'
      search.stage = 'Échec'
      search.endedAt = nowIso()
      search.error = error instanceof Error ? error.message : String(error)
    } finally {
      active = null
      await persist().catch(() => undefined)
    }
  }

  const startSearch = async (input) => {
    if (active) {
      throw badRequest('Une recherche est déjà en cours. Attends la fin ou annule-la.', 'RUN_IN_PROGRESS')
    }
    const language = LANGS.includes(input.language) ? input.language : 'fr'
    const sinceDays = [0, 1, 7, 30].includes(Number(input.sinceDays)) ? Number(input.sinceDays) : 0
    const cutoff = sinceDays > 0
      ? new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      : null
    const search = {
      id: `recherche-${randomUUID()}`,
      siteUrl: normalizeSiteUrl(input.siteUrl),
      keywords: cleanString(input.keywords, 300).trim(),
      location: cleanString(input.location, 160).trim(),
      language,
      sinceDays,
      cutoff,
      periodFiltered: 0,
      status: 'running',
      stage: 'Préparation…',
      startedAt: nowIso(),
      endedAt: null,
      error: null,
      summary: '',
      notes: '',
      profileFiles: [],
      offers: [],
      totalFound: 0,
      sessionId: null,
    }
    state.searches = [search, ...state.searches].slice(0, MAX_SEARCHES)
    await persist()
    active = { search, agent: null }
    void execute(search)
    return search
  }

  const handler = async (req, res) => {
    const send = (statusCode, payload, contentType = 'application/json; charset=utf-8') => {
      res.statusCode = statusCode
      res.setHeader('cache-control', 'no-store')
      res.setHeader('content-type', contentType)
      res.end(contentType.startsWith('application/json') ? JSON.stringify(payload) : payload)
    }
    const fail = (error) => {
      send(error?.statusCode ?? 500, {
        error: {
          code: error?.code ?? 'INTERNAL',
          message: error instanceof Error ? error.message : String(error),
        },
      })
    }
    const readBody = async () => {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > MAX_BODY_BYTES) throw badRequest('Requête trop volumineuse.', 'BODY_TOO_LARGE')
        chunks.push(chunk)
      }
      if (chunks.length === 0) return {}
      try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'))
      } catch {
        throw badRequest('JSON invalide.', 'INVALID_JSON')
      }
    }

    try {
      await ensureLoaded()
      const url = new URL(req.url ?? '/', 'http://localhost')
      const path = url.pathname.slice(API_PREFIX.length) || '/'
      const method = req.method ?? 'GET'

      if (method === 'GET' && path === '/state') {
        const [fr, en] = await Promise.all([listTexFiles(join(root, 'CV_FR')), listTexFiles(join(root, 'CV_EN'))])
        send(200, {
          root,
          limits: { maxRunMinutes, maxOffers },
          cvs: { fr: fr.filter((entry) => /^cv/i.test(entry)), en: en.filter((entry) => /^cv/i.test(entry)) },
          active: active ? active.search.id : null,
          searches: state.searches.map(publicSearch),
        })
        return
      }

      if (method === 'POST' && path === '/search') {
        const body = await readBody()
        const search = await startSearch(body ?? {})
        send(202, { search: publicSearch(search) })
        return
      }

      const cancelMatch = path.match(/^\/searches\/([^/]+)\/cancel$/)
      if (method === 'POST' && cancelMatch) {
        const id = decodeURIComponent(cancelMatch[1])
        const search = state.searches.find((item) => item.id === id)
        if (!search) throw notFound('Recherche introuvable.')
        if (search.status !== 'running') throw badRequest('Cette recherche n’est pas en cours.', 'NOT_RUNNING')
        if (!active || active.search.id !== id || !active.agent) {
          throw badRequest('La recherche n’est pas encore prête à être annulée.', 'NOT_READY')
        }
        active.agent.cancel({ kind: 'user', reason: 'Recherche annulée par l’utilisateur.' })
        send(200, { ok: true })
        return
      }

      const deleteMatch = path.match(/^\/searches\/([^/]+)$/)
      if (method === 'DELETE' && deleteMatch) {
        const id = decodeURIComponent(deleteMatch[1])
        if (active && active.search.id === id) throw badRequest('Annule d’abord cette recherche.', 'RUN_IN_PROGRESS')
        const before = state.searches.length
        state.searches = state.searches.filter((item) => item.id !== id)
        if (state.searches.length === before) throw notFound('Recherche introuvable.')
        await persist()
        send(200, { ok: true })
        return
      }

      if (method === 'GET' && path === '/file') {
        const requested = url.searchParams.get('path') ?? ''
        const absolute = resolve(root, requested)
        if (!absolute.startsWith(root + '/')) throw badRequest('Chemin interdit.', 'PATH_FORBIDDEN')
        const info = await stat(absolute).catch(() => null)
        if (!info || !info.isFile()) throw notFound('Fichier introuvable.')
        send(200, await readFile(absolute, 'utf8'), 'text/plain; charset=utf-8')
        return
      }

      throw notFound('Route inconnue.')
    } catch (error) {
      fail(error)
    }
  }

  ctx.effect(() => {
    let disposed = false
    const unregister = ctx.webServer.register({ kind: 'prefix', path: API_PREFIX, handler })
    void (async () => {
      await ensureLoaded().catch(() => undefined)
      if (disposed) return
      ctx.logger?.info?.('job-radar ready at %s', root)
    })()
    return () => {
      disposed = true
      unregister()
    }
  }, 'job-radar: http api')
}

export const __testing = { buildCvProfile, stripLatex, normalizeAgentOffer, offerKey, offerWithinPeriod, promptSearch }
