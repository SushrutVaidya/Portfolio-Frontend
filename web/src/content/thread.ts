/**
 * Copy for the One Thread home page.
 *
 * Only facts that can be traced to a repository, the previous site or the
 * resume, or that describe the owner's own homelab. No employer names.
 */
export const LOGLENS_URL = 'https://loglens.sushrutvaidya.in/'
export const LOGLENS_REPO = 'https://github.com/SushrutVaidya/loglens'
export const LOGLENS_WRITEUP =
  'https://dev.to/sushrutvaidya/i-built-a-java-cli-to-make-kubernetes-logs-easier-to-read-2kkb'

/** Real output of the released linux-x64 binary on a six-line sample log. */
export const terminalRuns = [
  {
    id: 'stats',
    label: 'Summarise',
    command: 'loglens --stats --quiet app.log',
    output: `6 lines  ·  10:22:01 → 10:24:52
ERROR 3   WARN 1   INFO 2

by source
  api                                    6

distinct problems (warn and above)
       3× ERROR  Connection to db:5432 timed out after 30012ms
       1× WARN   Connection pool exhausted, waited 30000ms

errors peaked at 10:24 (3 in that minute)`,
  },
  {
    id: 'trace',
    label: 'Trace a request',
    command: 'loglens --trace 9f2c-a1 app.log',
    output: `10:22:01  INFO   GET /api/stats  req=9f2c-a1  service=api
10:24:10  WARN   Connection pool exhausted, waited 30000ms  req=9f2c-a1  service=api
10:24:10  ERROR  Connection to db:5432 timed out after 30012ms  req=9f2c-a1  service=api`,
  },
  {
    id: 'read',
    label: 'Read',
    command: 'loglens app.log',
    output: `10:22:01  INFO   GET /api/stats  req=9f2c-a1  service=api
10:22:04  INFO   GET /health  req=b7e0-44  service=api
10:24:10  WARN   Connection pool exhausted, waited 30000ms  req=9f2c-a1  service=api
10:24:10  ERROR  Connection to db:5432 timed out after 30012ms  req=9f2c-a1  service=api
10:24:31  ERROR  Connection to db:5432 timed out after 30008ms  req=c1d9-07  service=api
10:24:52  ERROR  Connection to db:5432 timed out after 30021ms  req=e44a-19  service=api`,
  },
] as const

export const skills = [
  ['Backend', 'Java 17 and 21, Spring Boot, Python, SQL'],
  ['Infrastructure', 'Kubernetes, Docker, Linux, AWS, Terraform'],
  ['Orchestration', 'Apache Airflow'],
  ['Databases', 'PostgreSQL, Redis'],
  ['CI/CD', 'GitHub Actions, Jenkins'],
  ['Observability', 'Grafana, Splunk, Telegraf'],
  ['Frontend', 'React, TypeScript, Vite'],
] as const
