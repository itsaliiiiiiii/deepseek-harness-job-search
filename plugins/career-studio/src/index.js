import { randomUUID } from 'node:crypto'
import { access, mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'career-studio'
export const inject = [
  'webServer',
  'agents',
  'agentPresets',
  'subprocess',
  'agentDefaultModel',
  'permissionPresets',
  'sessionTitle',
]

const API_PREFIX = '/api/career-studio'
const STATE_DIR = '.career-studio'
const APPLICATIONS_DIR = 'Applications'
const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_RUNS = 60

const STATUSES = [
  { id: 'a_postuler', label: 'À postuler', tone: 'neutral' },
  { id: 'postule', label: 'Postulé', tone: 'info' },
  { id: 'relance', label: 'Relancé', tone: 'warn' },
  { id: 'entretien', label: 'Entretien', tone: 'accent' },
  { id: 'offre', label: 'Offre reçue', tone: 'success' },
  { id: 'refuse', label: 'Refusé', tone: 'danger' },
  { id: 'clos', label: 'Clôturé', tone: 'muted' },
]

const LANGUAGES = [
  { id: 'fr', label: 'Français', cvDir: 'CV_FR' },
  { id: 'en', label: 'English', cvDir: 'CV_EN' },
]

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

function slugify(value, fallback = 'offre') {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return slug === '' ? fallback : slug
}

function cleanString(value, max = 4000) {
  if (typeof value !== 'string') return ''
  return value.slice(0, max)
}

function nowIso() {
  return new Date().toISOString()
}

async function fileExists(path) {
  try {
    await access(path, fsConstants.F_OK)
    return true
  } catch {
    return false
  }
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

const moduleDir = dirname(fileURLToPath(import.meta.url))

async function detectLatex(ctx) {
  const candidates = []
  if (process.env.DSH_TECTONIC) candidates.push(process.env.DSH_TECTONIC)
  candidates.push(join(moduleDir, '..', 'bin', 'tectonic'))
  candidates.push(join(homedir(), '.local/bin/tectonic'))
  candidates.push('/opt/homebrew/bin/tectonic')
  candidates.push('/usr/local/bin/tectonic')
  for (const candidate of candidates) {
    if (await fileExists(candidate)) return { kind: 'tectonic', command: resolve(candidate) }
  }
  try {
    const foundTectonic = await ctx.subprocess.resolveExecutable('tectonic')
    if (foundTectonic) return { kind: 'tectonic', command: foundTectonic }
  } catch {
    // not on PATH
  }
  try {
    const foundPdflatex = await ctx.subprocess.resolveExecutable('pdflatex')
    if (foundPdflatex) return { kind: 'pdflatex', command: foundPdflatex }
  } catch {
    // not on PATH
  }
  return undefined
}

async function readJson(path, fallback) {
  try {
    const raw = await readFile(path, 'utf8')
    return JSON.parse(raw)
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

function emptyState() {
  return { version: 1, offers: [], runs: [] }
}

function normalizeOffer(input, previous) {
  const base = previous ?? {}
  const title = cleanString(input.title ?? base.title, 200).trim()
  const company = cleanString(input.company ?? base.company, 200).trim()
  const language = LANGUAGES.some((item) => item.id === (input.language ?? base.language))
    ? (input.language ?? base.language)
    : 'fr'
  const status = STATUSES.some((item) => item.id === (input.status ?? base.status))
    ? (input.status ?? base.status)
    : 'a_postuler'
  return {
    id: base.id ?? `offre-${randomUUID()}`,
    title,
    company,
    url: cleanString(input.url ?? base.url, 2000).trim(),
    language,
    baseCv: cleanString(input.baseCv ?? base.baseCv, 400).trim(),
    text: cleanString(input.text ?? base.text, 40000),
    status,
    notes: cleanString(input.notes ?? base.notes, 8000),
    nextFollowUp: cleanString(input.nextFollowUp ?? base.nextFollowUp, 40),
    appliedAt: cleanString(input.appliedAt ?? base.appliedAt, 40),
    createdAt: base.createdAt ?? nowIso(),
    updatedAt: nowIso(),
    history: Array.isArray(base.history) ? base.history.slice(-80) : [],
    lastUpdate: base.lastUpdate ?? null,
    lastRun: base.lastRun ?? null,
    folder: base.folder ?? null,
  }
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
  if (reason.kind === 'aborted') return 'Génération annulée.'
  if (reason.kind === 'interrupted') return 'Génération interrompue.'
  return `Fin de tour inattendue (${String(reason.kind)}).`
}

function normalizeStatus(value) {
  return STATUSES.find((item) => item.id === value) ?? STATUSES[0]
}

function promptGeneration({ offer, language, baseCvFiles, baseCv, outDir, root, hasLatex, tectonicPath, texCache }) {
  const langLabel = language === 'en' ? 'English' : 'français'
  const candidates = baseCvFiles.length === 0
    ? '(aucun fichier .tex trouvé — utilise les PDF du dossier CV_FR/CV_EN)'
    : baseCvFiles.map((file) => `- ${file}`).join('\n')
  return `Tu es un expert en recrutement technique et en édition LaTeX. Tu travailles pour le candidat dont les CV sont fournis ci-dessous.

# Mission
Produire un CV et une lettre de motivation TAILORED pour l'offre ci-dessous, en ${langLabel}, à partir des CV existants du candidat. Le résultat doit pouvoir être envoyé tel quel.

# Offre
- Poste : ${offer.title || '(non précisé)'}
- Entreprise : ${offer.company || '(non précisée)'}
- Lien : ${offer.url || '(aucun)'}
- Langue demandée : ${langLabel}
- CV de base suggéré : ${baseCv || 'à choisir toi-même parmi les variantes'}
- Texte / notes de l'offre :
${offer.text ? offer.text.slice(0, 20000) : '(aucun texte fourni — déduis les exigences du titre, de l’entreprise et du lien si possible)'}

# CV existants (lis-les avant d'écrire)
Dossier : ${join(root, language === 'en' ? 'CV_EN' : 'CV_FR')}
${candidates}

Choisis la variante la plus proche du poste (backend, fullstack, DevOps, QA, Java, .NET, Node.js…), lis son .tex et sa lettre .tex associée (même préfixe, LM_/CoverLetter_), puis adapte-la.

# Fichiers à écrire (chemins EXACTS, rien d'autre)
Dossier de sortie : ${outDir}
1. ${join(outDir, 'cv.tex')} — CV adapté, même charte LaTeX que les CV existants (mêmes packages, macros, couleurs, photo.jpg). 1 page.
2. ${join(outDir, 'cover-letter.tex')} — lettre de motivation, même charte que les lettres existantes. 1 page.
3. ${join(outDir, 'generation-notes.md')} — courtes notes en français : variante source choisie, mots-clés ATS intégrés, points volontairement non inventés.

# Règles absolues
- N'invente AUCUN fait : pas d'expérience, diplôme, date, employeur, techno ou réalisation qui ne figure pas dans les CV/lettres existants. Reformule et réordonne, n'invente pas.
- Intègre naturellement les mots-clés de l'offre réellement couverts par le profil ; ne prétends pas maîtriser ce qui n'est pas dans les CV.
- Reste ATS-friendly : texte sélectionnable, pas de tableaux exotiques, titres de sections standards.
- Copie photo.jpg dans le dossier de sortie si les .tex y font référence (le fichier photo.jpg existe dans ${join(root, language === 'en' ? 'CV_EN' : 'CV_FR')}).
- Écris des fichiers .tex complets et compilables. Utilise \\usepackage[protrusion=true,expansion=false]{microtype} (l’expansion de police n’est pas supportée par XeTeX/Tectonic ; la protrusion suffit).
- Pour vérifier la mise en page sans perdre de temps : compile avec
  export HOME=${texCache}/home XDG_CACHE_HOME=${texCache}/cache XDG_DATA_HOME=${texCache}/data && "${tectonicPath}" -X compile --keep-logs <fichier>.tex
  Vérifie le nombre de pages dans le .log. N’écris PAS de scripts de mesure de layout au pixel : écris le .tex, compile, corrige, recommence — c’est plus rapide et plus fiable.
- La compilation finale des PDF est refaite automatiquement par l’application après ton travail ; concentre-toi sur un contenu juste et une page propre.
- Ne modifie AUCUN fichier en dehors du dossier de sortie.
- Termine par un résumé de 5 lignes maximum en français.`
}

function promptRefresh({ offer, outDir }) {
  return `Tu es un assistant de veille emploi. Vérifie sur le web l'état actuel de cette offre et écris un rapport structuré.

# Offre suivie
- Poste : ${offer.title || '(non précisé)'}
- Entreprise : ${offer.company || '(non précisée)'}
- Lien : ${offer.url || '(aucun)'}
- Texte initial :
${offer.text ? offer.text.slice(0, 12000) : '(aucun)'}

# Ce que tu dois faire
1. Utilise les outils web_search / web_fetch (et le lien fourni s'il existe) pour retrouver l'offre : page carrières de l'entreprise, LinkedIn Jobs, ReKrute, Emploi.ma, Bayt, Glassdoor, etc.
2. Détermine si l'offre est toujours ouverte, fermée, ou indéterminée. Cherche la date de publication, la deadline, le lieu, le contrat, le salaire si publié, et tout changement par rapport au texte initial.
3. Écris le fichier ${join(outDir, 'offer-update.json')} avec EXACTEMENT cette forme :
{
  "verdict": "open" | "closed" | "unknown",
  "confidence": "high" | "medium" | "low",
  "deadline": "YYYY-MM-DD ou null",
  "location": "texte ou null",
  "contract": "texte ou null",
  "summary": "2 à 4 phrases en français",
  "changes": ["changement concret", "..."],
  "sources": [{"title": "...", "url": "https://..."}]
}
4. Écris aussi ${join(outDir, 'offer-update.md')} : version lisible du rapport, en français, avec les liens.
5. Ne modifie aucun autre fichier.

Si tu ne trouves rien de fiable, mets verdict "unknown", confidence "low", et explique-le honnêtement. N'invente aucune source ni date.
Termine par un résumé de 3 lignes maximum en français.`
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

async function listDirFiles(baseRoot, dir, depth = 0) {
  const out = []
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (depth < 1) out.push(...await listDirFiles(baseRoot, full, depth + 1))
      continue
    }
    if (!entry.isFile()) continue
    try {
      const info = await stat(full)
      out.push({
        name: entry.name,
        path: relative(baseRoot, full),
        bytes: info.size,
        mtime: info.mtime.toISOString(),
      })
    } catch {
      // ignore
    }
  }
  return out
}

async function compileTex(ctx, engine, texPath, cacheRoot) {
  const cwd = dirname(texPath)
  const file = texPath.slice(cwd.length + 1)
  const args = engine.kind === 'tectonic'
    ? ['-X', 'compile', '--keep-logs', file]
    : ['-interaction=nonstopmode', '-halt-on-error', file]
  const env = engine.kind === 'tectonic'
    ? {
        HOME: join(cacheRoot, 'home'),
        XDG_CACHE_HOME: join(cacheRoot, 'cache'),
        XDG_DATA_HOME: join(cacheRoot, 'data'),
      }
    : {}
  await Promise.all([
    mkdir(join(cacheRoot, 'home'), { recursive: true }),
    mkdir(join(cacheRoot, 'cache'), { recursive: true }),
    mkdir(join(cacheRoot, 'data'), { recursive: true }),
  ])
  try {
    const executable = await ctx.subprocess.resolveExecutable(engine.command)
    const handle = ctx.subprocess.spawn({
      argv: [executable, ...args],
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: 200_000 },
        stderr: { maxBytes: 200_000 },
      },
      env,
      graceMs: 5000,
    })
    const outcome = await handle.done
    const stdout = handle.collected?.stdout?.readFrom(0)?.text ?? ''
    const stderr = handle.collected?.stderr?.readFrom(0)?.text ?? ''
    return { code: typeof outcome.exitCode === 'number' ? outcome.exitCode : -1, output: stdout + stderr }
  } catch (error) {
    return { code: -1, output: String(error) }
  }
}

export function apply(ctx, config = {}) {
  const root = resolve(config.root || process.cwd())
  const stateDir = join(root, STATE_DIR)
  const statePath = join(stateDir, 'offers.json')
  const applicationsDir = join(root, APPLICATIONS_DIR)
  const maxRunMinutes = Math.min(Math.max(Number(config.maxRunMinutes) || 15, 1), 60)
  const versionTag = String(config.versionTag || 'dev')
  let state = emptyState()
  let loaded = false
  let engine
  const activeRuns = new Map()

  const persist = async () => {
    await atomicWriteJson(statePath, state)
  }

  const ensureLoaded = async () => {
    if (loaded) return
    loaded = true
    const data = await readJson(statePath, null)
    if (data && Array.isArray(data.offers)) {
      state = { version: 1, offers: data.offers, runs: Array.isArray(data.runs) ? data.runs : [] }
    }
    const interrupted = state.runs.filter((run) => run.status === 'running')
    for (const run of interrupted) {
      run.status = 'interrupted'
      run.error = 'Génération interrompue par un redémarrage.'
      run.endedAt = nowIso()
    }
    if (interrupted.length > 0) await persist()
  }

  const offerById = (id) => state.offers.find((offer) => offer.id === id)

  const recordHistory = (offer, type, detail) => {
    offer.history = [...(offer.history ?? []), { at: nowIso(), type, detail }].slice(-80)
    offer.updatedAt = nowIso()
  }

  const offerFolder = (offer) => {
    if (offer.folder) return join(root, offer.folder)
    const name = `${slugify(offer.company, 'Entreprise')}_${slugify(offer.title, 'Poste')}`
    return join(applicationsDir, name)
  }

  const runState = (run) => {
    if (!run) return run
    return {
      ...run,
      statusLabel: {
        running: 'En cours',
        succeeded: 'Terminé',
        failed: 'Échec',
        interrupted: 'Interrompu',
        cancelled: 'Annulé',
      }[run.status] ?? run.status,
    }
  }

  const startRun = async (offer, kind) => {
    if ([...activeRuns.values()].some((run) => run.offerId === offer.id && run.status === 'running')) {
      throw badRequest('Une génération est déjà en cours pour cette offre.', 'RUN_IN_PROGRESS')
    }
    const run = {
      id: `run-${randomUUID()}`,
      offerId: offer.id,
      kind,
      status: 'running',
      startedAt: nowIso(),
      endedAt: null,
      error: null,
      summary: '',
      files: [],
      sessionId: null,
      folder: null,
    }
    state.runs = [run, ...state.runs].slice(0, MAX_RUNS)
    offer.lastRun = { id: run.id, kind, status: 'running', at: run.startedAt }
    await persist()
    activeRuns.set(run.id, run)

    ;(async () => {
      try {
        const language = LANGUAGES.find((item) => item.id === offer.language) ?? LANGUAGES[0]
        const folder = offerFolder(offer)
        await mkdir(folder, { recursive: true })
        offer.folder = relative(root, folder)
        run.folder = relative(root, folder)
        await persist()

        const cvDir = join(root, language.cvDir)
        const baseCvs = await listTexFiles(cvDir)
        run.stage = 'preset'
        const preset = await ctx.agentPresets.resolve(undefined)
        run.stage = 'model'
        const selection = ctx.agentDefaultModel.currentSelection()
        run.stage = 'create'
        const sessionId = `session-${randomUUID()}`
        const handle = await ctx.agents.create({
          sessionId,
          meta: { cwd: folder, agentPreset: preset.id },
          agentOptions: { provider: selection.provider, model: selection.model },
          setup: async (agentCtx, createdAgent) => {
            await ctx.agentPresets.mount(agentCtx, preset.id)
            const agentSession = (createdAgent ?? agentCtx.agent).session
            ctx.permissionPresets.set(agentSession, 'danger-full-access')
          },
        })
        const agent = handle.agent
        run.stage = 'created'
        run.sessionId = String(sessionId)
        try {
          ctx.sessionTitle?.rename(
            agent.session,
            kind === 'generate'
              ? `CV · ${offer.company || 'Offre'} — ${offer.title || ''}`.slice(0, 100)
              : `Veille · ${offer.company || 'Offre'} — ${offer.title || ''}`.slice(0, 100),
          )
        } catch {
          // title is cosmetic
        }

        const timeoutMs = maxRunMinutes * 60 * 1000
        const prompt = kind === 'generate'
          ? promptGeneration({
              offer,
              language: offer.language,
              baseCvFiles: baseCvs,
              baseCv: offer.baseCv,
              outDir: folder,
              root,
              hasLatex: Boolean(engine),
              tectonicPath: engine?.kind === 'tectonic' ? engine.command : 'tectonic',
              texCache: join(stateDir, 'tex-cache'),
            })
          : promptRefresh({ offer, outDir: folder })

        run.stage = 'idle'
        await agent.whenIdle()
        run.stage = 'prompt'
        const firstSeq = typeof agent.session.seq === 'number' ? agent.session.seq : 0
        const messageId = randomUUID()
        const message = {
          id: messageId,
          role: 'user',
          content: [{ type: 'text', text: prompt }],
          source: { kind: 'user' },
        }
        let timedOut = false
        const timer = setTimeout(() => {
          timedOut = true
          try {
            agent.cancel({ kind: 'hook', reason: 'Délai de génération dépassé.' })
          } catch {
            // ignore
          }
        }, timeoutMs)
        try {
          agent.followup(message)
          await agent.whenIdle()
        } finally {
          clearTimeout(timer)
        }
        if (timedOut) {
          await Promise.race([
            agent.whenIdle(),
            new Promise((resolvePromise) => setTimeout(resolvePromise, 20000)),
          ])
          throw new Error('Délai de génération dépassé.')
        }

        const outcome = summarizeEvents(agent.session, firstSeq)
        if (outcome.reason && outcome.reason.kind !== 'completed') {
          throw new Error(failureReason(outcome.reason))
        }
        run.summary = outcome.text || ''

        if (kind === 'generate') {
          const texFiles = (await listDirFiles(root, folder)).filter((file) => file.name.endsWith('.tex'))
          for (const tex of texFiles) {
            const absolute = join(root, tex.path)
            try {
              const source = await readFile(absolute, 'utf8')
              const patched = source.replace(/expansion\s*=\s*true/g, 'expansion=false')
              if (patched !== source) await writeFile(absolute, patched, 'utf8')
            } catch {
              // keep the original file
            }
            if (engine) {
              const result = await compileTex(ctx, engine, absolute, join(stateDir, 'tex-cache'))
              if (result.code !== 0) {
                run.compileError = `Compilation de ${tex.name} : ${String(result.output).slice(-1500)}`
              }
            }
          }
          run.files = (await listDirFiles(root, folder)).filter((file) => /\.(tex|pdf|md)$/i.test(file.name))
          if (run.files.length === 0) throw new Error('Aucun fichier généré dans le dossier de candidature.')
        } else {
          const update = await readJson(join(folder, 'offer-update.json'), null)
          if (update && typeof update === 'object') {
            offer.lastUpdate = {
              at: nowIso(),
              verdict: ['open', 'closed', 'unknown'].includes(update.verdict) ? update.verdict : 'unknown',
              confidence: ['high', 'medium', 'low'].includes(update.confidence) ? update.confidence : 'low',
              deadline: cleanString(update.deadline, 40) || null,
              location: cleanString(update.location, 200) || null,
              contract: cleanString(update.contract, 120) || null,
              summary: cleanString(update.summary, 4000),
              changes: Array.isArray(update.changes) ? update.changes.map((item) => cleanString(item, 500)).slice(0, 20) : [],
              sources: Array.isArray(update.sources)
                ? update.sources
                    .filter((item) => item && typeof item.url === 'string')
                    .map((item) => ({ title: cleanString(item.title, 200), url: cleanString(item.url, 2000) }))
                    .slice(0, 12)
                : [],
            }
            recordHistory(offer, 'update', `Veille : ${offer.lastUpdate.verdict}`)
          } else {
            offer.lastUpdate = {
              at: nowIso(),
              verdict: 'unknown',
              confidence: 'low',
              deadline: null,
              location: null,
              contract: null,
              summary: outcome.text || 'Aucun rapport structuré produit.',
              changes: [],
              sources: [],
            }
            recordHistory(offer, 'update', 'Veille terminée sans rapport structuré')
          }
          run.files = (await listDirFiles(root, folder)).filter((file) => /offer-update\.(json|md)$/i.test(file.name))
        }

        run.status = 'succeeded'
        run.endedAt = nowIso()
        run.folder = relative(root, folder)
        offer.lastRun = { id: run.id, kind, status: 'succeeded', at: run.endedAt }
        recordHistory(offer, kind, kind === 'generate' ? 'CV + lettre générés' : 'Veille de l’offre actualisée')
      } catch (error) {
        run.status = 'failed'
        run.endedAt = nowIso()
        run.error = (run.stage ? `[${run.stage}] ` : '') + (error instanceof Error ? error.message : String(error))
        offer.lastRun = { id: run.id, kind, status: 'failed', at: run.endedAt }
        recordHistory(offer, 'error', run.error.slice(0, 300))
      } finally {
        activeRuns.delete(run.id)
        offer.updatedAt = nowIso()
        try {
          await persist()
        } catch {
          // best effort
        }
      }
    })()

    return runState(run)
  }

  const handler = async (req, res) => {
    const send = (statusCode, payload, contentType = 'application/json; charset=utf-8') => {
      res.statusCode = statusCode
      res.setHeader('cache-control', 'no-store')
      res.setHeader('content-type', contentType)
      res.end(contentType.startsWith('application/json') ? JSON.stringify(payload) : payload)
    }
    const fail = (error) => {
      const statusCode = error?.statusCode ?? 500
      send(statusCode, { error: { code: error?.code ?? 'INTERNAL', message: error instanceof Error ? error.message : String(error) } })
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
        const [fr, en] = await Promise.all([
          listTexFiles(join(root, 'CV_FR')),
          listTexFiles(join(root, 'CV_EN')),
        ])
        send(200, {
          versionTag,
          root,
          applicationsDir,
          statuses: STATUSES,
          languages: LANGUAGES,
          cvs: { fr, en },
          offers: state.offers.slice().sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')),
          runs: state.runs.slice(0, 30).map(runState),
          latex: engine ? { available: true, kind: engine.kind } : { available: false },
          active: [...activeRuns.keys()],
        })
        return
      }

      if (method === 'POST' && path === '/offers') {
        const body = await readBody()
        let offer = body.offer && body.offer.id ? offerById(body.offer.id) : undefined
        if (offer) {
          const before = offer.status
          Object.assign(offer, normalizeOffer(body.offer, offer))
          if (before !== offer.status) recordHistory(offer, 'status', `Statut : ${normalizeStatus(offer.status).label}`)
          if (offer.status === 'postule' && !offer.appliedAt) offer.appliedAt = nowIso()
        } else {
          const created = normalizeOffer(body.offer ?? {}, undefined)
          if (!created.title && !created.company) throw badRequest('Renseigne au moins un poste ou une entreprise.')
          created.folder = relative(root, join(applicationsDir, `${slugify(created.company, 'Entreprise')}_${slugify(created.title, 'Poste')}`))
          recordHistory(created, 'created', 'Candidature créée')
          state.offers.unshift(created)
          offer = created
        }
        await persist()
        send(200, { offer })
        return
      }

      const offerMatch = path.match(/^\/offers\/([^/]+)(?:\/(generate|refresh|status|files|reveal|compile))?$/)
      if (offerMatch) {
        const id = decodeURIComponent(offerMatch[1])
        const action = offerMatch[2]
        const offer = offerById(id)
        if (!offer) throw notFound('Candidature introuvable.')
        if (method === 'DELETE' && !action) {
          state.offers = state.offers.filter((item) => item.id !== id)
          await persist()
          send(200, { ok: true })
          return
        }
        if (method === 'POST' && action === 'status') {
          const body = await readBody()
          const next = normalizeStatus(body.status)
          const before = offer.status
          offer.status = next.id
          if (typeof body.note === 'string') offer.notes = cleanString(body.note, 8000)
          if (typeof body.nextFollowUp === 'string') offer.nextFollowUp = cleanString(body.nextFollowUp, 40)
          if (next.id === 'postule' && !offer.appliedAt) offer.appliedAt = nowIso()
          if (before !== next.id) recordHistory(offer, 'status', `${normalizeStatus(before).label} → ${next.label}`)
          await persist()
          send(200, { offer })
          return
        }
        if (method === 'POST' && action === 'generate') {
          const body = await readBody()
          if (body.language && LANGUAGES.some((item) => item.id === body.language)) offer.language = body.language
          if (typeof body.baseCv === 'string') offer.baseCv = cleanString(body.baseCv, 400)
          await persist()
          const run = await startRun(offer, 'generate')
          send(202, { run })
          return
        }
        if (method === 'POST' && action === 'refresh') {
          const run = await startRun(offer, 'refresh')
          send(202, { run })
          return
        }
        if (method === 'POST' && action === 'compile') {
          const folder = offerFolder(offer)
          const texFiles = (await listDirFiles(root, folder)).filter((file) => file.name.toLowerCase().endsWith('.tex'))
          if (texFiles.length === 0) throw badRequest('Aucun fichier .tex à compiler dans ce dossier.', 'NO_TEX')
          const currentEngine = engine ?? await detectLatex(ctx)
          engine = currentEngine
          const errors = []
          if (currentEngine) {
            for (const tex of texFiles) {
              const absolute = join(root, tex.path)
              try {
                const source = await readFile(absolute, 'utf8')
                const patched = source.replace(/expansion\s*=\s*true/g, 'expansion=false')
                if (patched !== source) await writeFile(absolute, patched, 'utf8')
              } catch {
                // keep the original file
              }
              const result = await compileTex(ctx, currentEngine, absolute, join(stateDir, 'tex-cache'))
              if (result.code !== 0) {
                errors.push({ name: tex.name, output: String(result.output).slice(-3000) })
              }
            }
          }
          const files = (await listDirFiles(root, folder)).filter((file) => /\.(tex|pdf|md)$/i.test(file.name))
          recordHistory(offer, 'compile', errors.length === 0 ? 'PDF recompilés' : 'Compilation avec erreurs')
          await persist()
          send(200, { files, errors, latex: currentEngine ? { available: true, kind: currentEngine.kind } : { available: false } })
          return
        }
        if (method === 'POST' && action === 'reveal') {
          const folder = offerFolder(offer)
          await mkdir(folder, { recursive: true })
          if (process.platform === 'darwin') {
            try {
              const opener = await ctx.subprocess.resolveExecutable('open')
              const handle = ctx.subprocess.spawn({
                argv: [opener, folder],
                cwd: root,
                stdio: { stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' },
                graceMs: 2000,
              })
              await handle.done
            } catch {
              // reveal is best-effort
            }
          }
          send(200, { ok: true, folder: relative(root, folder) })
          return
        }
        if (method === 'GET' && action === 'files') {
          const folder = offerFolder(offer)
          send(200, { folder: relative(root, folder), files: await listDirFiles(root, folder) })
          return
        }
      }

      if (method === 'GET' && path === '/file') {
        const requested = url.searchParams.get('path') ?? ''
        const absolute = resolve(root, requested)
        if (!absolute.startsWith(root + sep)) throw badRequest('Chemin interdit.', 'PATH_FORBIDDEN')
        const info = await stat(absolute).catch(() => null)
        if (!info || !info.isFile()) throw notFound('Fichier introuvable.')
        if (extname(absolute).toLowerCase() === '.pdf') {
          const data = await readFile(absolute)
          res.statusCode = 200
          res.setHeader('content-type', 'application/pdf')
          res.setHeader('content-length', String(data.length))
          res.setHeader('cache-control', 'no-store')
          res.end(data)
          return
        }
        const text = await readFile(absolute, 'utf8')
        send(200, text, 'text/plain; charset=utf-8')
        return
      }

      throw notFound('Route inconnue.')
    } catch (error) {
      fail(error)
    }
  }

  ctx.effect(() => {
    let disposed = false
    const unregister = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler,
    })
    void (async () => {
      engine = await detectLatex(ctx)
      if (disposed) return
      await ensureLoaded().catch(() => undefined)
      ctx.logger?.info?.('career-studio ready at %s (latex: %s)', root, engine ? engine.kind : 'none')
    })()
    return () => {
      disposed = true
      unregister()
    }
  }, 'career-studio: http api')
}
