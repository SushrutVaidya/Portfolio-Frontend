import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import '@fontsource/instrument-serif/400-italic.css'
import './one-thread.css'
import { startThread } from '@/thread/engine'
import { links, patent, profile } from '@/content/site'
import { LOGLENS_REPO, LOGLENS_URL, LOGLENS_WRITEUP, skills, terminalRuns } from '@/content/thread'
import { scrollToId } from '@/lib/scroll'

function Scene({
  id,
  shape,
  side = 'left',
  children,
}: {
  id: string
  shape: string
  side?: 'left' | 'right' | 'wide' | 'center'
  children: ReactNode
}) {
  return (
    <section id={id} data-shape={shape} data-side={side}>
      <div className="pin">
        <div className="copy">{children}</div>
      </div>
    </section>
  )
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="pill" href={href} target="_blank" rel="noreferrer noopener">
      {children} ↗
    </a>
  )
}

function Terminal() {
  const [run, setRun] = useState<(typeof terminalRuns)[number]>(terminalRuns[0])
  const reduceMotion = useReducedMotion()
  const tabsRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const activeIndex = terminalRuns.findIndex((r) => r.id === run.id)
  const [glass, setGlass] = useState({ x: 0, y: 0, width: 0, height: 0, ready: false })

  // Measure the active button rather than hard-coding positions, so the glass
  // capsule stays aligned across font loads, wraps and viewport resizes.
  useLayoutEffect(() => {
    const wrap = tabsRef.current
    const active = tabRefs.current[activeIndex]
    if (!wrap || !active) return

    const measure = () => {
      const wrapRect = wrap.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      setGlass({
        x: activeRect.left - wrapRect.left,
        y: activeRect.top - wrapRect.top,
        width: activeRect.width,
        height: activeRect.height,
        ready: true,
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrap)
    window.addEventListener('resize', measure)
    let cancelled = false
    void document.fonts?.ready.then(() => {
      if (!cancelled) measure()
    })

    return () => {
      cancelled = true
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [activeIndex])

  return (
    <div className="term">
      <div className="tabs" role="group" aria-label="Choose a LogLens command" ref={tabsRef}>
        {glass.ready && (
          <motion.span
            className="tab-glass"
            aria-hidden="true"
            initial={false}
            animate={{ x: glass.x, y: glass.y, width: glass.width, height: glass.height }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    x: { type: 'spring', stiffness: 260, damping: 24, mass: 0.9 },
                    y: { type: 'spring', stiffness: 260, damping: 24, mass: 0.9 },
                    // Slightly softer width/height springs let the capsule
                    // stretch while travelling and settle like a liquid drop.
                    width: { type: 'spring', stiffness: 170, damping: 18, mass: 0.9 },
                    height: { type: 'spring', stiffness: 170, damping: 18, mass: 0.9 },
                  }
            }
          />
        )}
        {terminalRuns.map((r, i) => (
          <button
            key={r.id}
            ref={(el) => {
              tabRefs.current[i] = el
            }}
            type="button"
            aria-pressed={r.id === run.id}
            onClick={() => setRun(r)}
          >
            {r.label}
          </button>
        ))}
      </div>
      <pre tabIndex={0} aria-live="polite">
        <motion.span
          key={run.id}
          className="term-run"
          initial={reduceMotion ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <b>$ {run.command}</b>
          {'\n'}
          {run.output}
        </motion.span>
      </pre>
    </div>
  )
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="pill"
      onClick={() => navigator.clipboard?.writeText(profile.email).then(() => setCopied(true))}
    >
      <span aria-live="polite">{copied ? 'Copied' : 'Copy email'}</span>
    </button>
  )
}

const DOTS = [
  'top', 'work', 'loglens-output', 'platform', 'omnissiah', 'portfolio-platform', 'patent', 'forge', 'stack', 'contact',
]

export function OneThread() {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { hash } = useLocation()

  useEffect(() => startThread(root.current!, canvas.current!), [])

  // The chapter register navigates here as `/#id` from another route. SmoothScroll
  // resets to the top on every pathname change, so the jump has to happen on the
  // frame after that reset.
  useEffect(() => {
    if (!hash) return
    const id = hash.slice(1)
    const frame = requestAnimationFrame(() => scrollToId(id))
    return () => cancelAnimationFrame(frame)
  }, [hash])

  return (
    <div className="ot" ref={root}>
      <canvas ref={canvas} aria-hidden="true" />
      <a className="skip" href="#work">
        Skip to work
      </a>
      <header>
        <a href="#top">SV.</a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#stack">Toolkit</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <div className="dots" aria-hidden="true">
        {DOTS.map((id) => (
          <a key={id} href={`#${id}`} tabIndex={-1} />
        ))}
      </div>

      <main>
        <Scene id="top" shape="knot">
          <h1>
            Sushrut
            <br />
            Vaidya
          </h1>
          <p className="lede big">
            I pull on the thread <em>until the system makes sense.</em>
          </p>
          <p className="sub">
            Platform engineer and developer-tools builder. I work across infrastructure, backend systems,
            orchestration and developer tooling.
          </p>
          <a className="pill" href="#work">
            Follow the thread ↓
          </a>
        </Scene>

        <Scene id="work" shape="noise" side="right">
          <p className="kind">Developer tool</p>
          <h2>LogLens</h2>
          <p className="lede">
            Logs arrive tangled. <em>Read them from the terminal.</em>
          </p>
          <p className="sub">
            My open-source CLI for structured logs. It takes a file or a pipe, needs no agent or backend, and passes
            anything it cannot parse through untouched.
          </p>
          <ul>
            <li>JSON, logfmt, klog, Airflow, Python, log4j family and journald</li>
            <li>Filter by level, field or text. Trace one request ID</li>
            <li>Stack traces stay attached to their error</li>
            <li>Java 21, Picocli, Jackson, Maven, JUnit 5, GraalVM native binaries</li>
          </ul>
          <p className="links">
            <Out href={LOGLENS_URL}>Visit LogLens</Out>
            <Out href={LOGLENS_REPO}>Source</Out>
            <Out href={LOGLENS_WRITEUP}>Write-up</Out>
          </p>
        </Scene>

        <Scene id="loglens-output" shape="findings" side="wide">
          <p className="kind">LogLens, on a small sample</p>
          <h2 className="small">
            Noise in. <em>Findings out.</em>
          </h2>
          <Terminal />
          <p className="sub">
            <code>--stats</code> groups near-identical errors, so three timeouts read as one problem.
          </p>
        </Scene>

        <Scene id="platform" shape="dag">
          <p className="kind">Platform Engineer</p>
          <h2>
            Platform
            <br />
            Engineering
          </h2>
          <p className="lede">
            Every task has somewhere to be. <em>My job is getting it there.</em>
          </p>
          <ul>
            <li>Apache Airflow and workflow orchestration</li>
            <li>Kubernetes, Amazon EKS, AWS and Terraform</li>
            <li>Reliability, observability, CI/CD and developer tooling</li>
            <li>PostgreSQL and Linux internals</li>
          </ul>
          <p className="facts">
            <span>
              <b>10+</b> engineering teams supported
            </span>
            <span>
              <b>Release Champion</b> for an Airflow 2.4.5 rollout
            </span>
          </p>
        </Scene>

        <Scene id="omnissiah" shape="homelab" side="right">
          <p className="kind">Homelab, still evolving</p>
          <h2>Omnissiah</h2>
          <p className="lede">
            Useful self-hosting <em>on one very small computer.</em>
          </p>
          <p className="sub">
            A Lenovo ThinkCentre M710q Tiny with 16 GB of RAM, on Ubuntu Server and Wi-Fi only.
          </p>
          <ul>
            <li>Network and access: Pi-hole, Tailscale, Cloudflare Tunnel, Nginx</li>
            <li>Source and CI: Forgejo, Forgejo runners, native AMD64 builds</li>
            <li>Watching it: Uptime Kuma and Glances</li>
            <li>Underneath: Docker Compose, systemd, Netplan, systemd-networkd</li>
            <li>Lessons in adapter troubleshooting and Docker networking</li>
          </ul>
        </Scene>

        <Scene id="portfolio-platform" shape="request">
          <p className="kind">This portfolio, as a system</p>
          <h2>
            Follow
            <br />a request.
          </h2>
          <p className="lede">
            A site about systems <em>should be one.</em>
          </p>
          <ul>
            <li>React, TypeScript and Vite front end</li>
            <li>Spring Boot API with PostgreSQL</li>
            <li>Redis as an optional counter store</li>
            <li>Nginx, Certbot and Docker Compose</li>
          </ul>
          <p className="links">
            <Out href="https://github.com/SushrutVaidya/Portfolio-Backend">Backend source</Out>
          </p>
        </Scene>

        <Scene id="patent" shape="solar" side="right">
          <p className="kind">Granted patent</p>
          <h2>
            Panels that
            <br />
            follow the sun.
          </h2>
          <p className="lede">{patent.title}</p>
          <p className="sub">
            A solar energy optimisation system: PLC-based control and IoT sensing adjust the panel to the sun. I am a
            co-inventor.
          </p>
          <ul>
            <li>Government of India, patent No. {patent.number}</li>
            <li>
              Filed {patent.filed}, granted {patent.granted}
            </li>
          </ul>
          <p className="links">
            <Out href={patent.url}>Patent document</Out>
          </p>
        </Scene>

        <Scene id="forge" shape="forge">
          <p className="kind">Experimental, in progress</p>
          <h2>Forge</h2>
          <p className="lede">
            An AI-native Java framework, <em>assembled from first principles.</em>
          </p>
          <ul>
            <li>
              Built: component scanning, constructor injection, cycle detection, lifecycle with{' '}
              <code>@Omnissiah</code>
            </li>
            <li>
              Early AI layer: <code>@Tool</code> registry and schemas, <code>@Agent</code> registry, a provider-neutral{' '}
              <code>LlmClient</code> with an offline echo client
            </li>
            <li>Planned: agent loop, prompt engine, a real model adapter, CLI</li>
          </ul>
          <p className="links">
            <Out href="https://github.com/SushrutVaidya/forge">Source</Out>
          </p>
        </Scene>

        <Scene id="stack" shape="spool" side="right">
          <p className="kind">Toolkit</p>
          <h2 className="small">
            All on one <em>spool.</em>
          </h2>
          <dl>
            {skills.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="sub">Familiar with GCP and BigQuery. Certified in AWS and Oracle Cloud Infrastructure (OCI).</p>
        </Scene>

        <Scene id="contact" shape="hello" side="center">
          <h2 className="small">Got a knotty problem?</h2>
          <p className="lede">I would like to hear about it.</p>
          <p className="links">
            <a className="pill solid" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <CopyEmail />
          </p>
          <p className="foot">
            <a href={links.github} target="_blank" rel="noreferrer noopener">
              GitHub
            </a>
            <a href={links.linkedin} target="_blank" rel="noreferrer noopener">
              LinkedIn
            </a>
            <a href={links.devquest}>DevQuest</a>
            <Link to="/about">About me</Link>
          </p>
        </Scene>
      </main>
    </div>
  )
}
