import { duration } from '../utils/formatters/index.js'

const STATUSES = new Map([
  ['scheduled', '⏳ Scheduled'],
  ['running', '⏳ Running'],
  ['completed', '✅ Completed'],
  ['errored', '❌ Errored'],
  ['timeout', '❌ Timed out'],
  ['success', '✅ Success'],
  ['failed', '❌ Failed'],
  ['skipped', '➖ Skipped']
])

const METRICS = new Map([
  ['largest_contentful_paint', 'Largest Contentful Paint'],
  ['first-contentful-paint', 'First Contentful Paint'],
  ['cumulative-layout-shift', 'Cumulative Layout Shift'],
  ['total-blocking-time', 'Total Blocking Time'],
  ['speed_index', 'Speed Index'],
  ['time-to-first-byte', 'Time to First Byte'],
  ['inp', 'Interaction to Next Paint']
])

const escape = text =>
  String(text)
    .replace(/\s+/g, ' ')
    .replace(/([\\|*_`~[\]<>])/g, '\\$1')

const formatDuration = value => (Number(value) < 1 ? '0 ms' : duration(value))

const formatMetric = (name, value) => {
  if (value === null || value === undefined) return '-'
  if (name === 'cumulative-layout-shift')
    return String(Number((value / 1000).toFixed(3)))
  if (METRICS.has(name)) return formatDuration(value)
  return String(value)
}

const formatStatus = status => STATUSES.get(status) || escape(status)

const formatStep = ({ index, name, action }) =>
  `${index + 1}. ${escape(name || action)}`

const table = (headings, rows) =>
  [headings, headings.map(() => '--'), ...rows]
    .map(row => `| ${row.join(' | ')} |`)
    .join('\n')

const stepDetails = ({ error, measurementError, interaction }) => {
  if (error) return escape(error.message)
  if (measurementError) return escape(measurementError.message)
  if (!interaction) return ''

  const { target, inputDelay, processingDuration, presentationDelay } =
    interaction

  return [
    target && escape(target),
    `${formatDuration(inputDelay)} input delay`,
    `${formatDuration(processingDuration)} processing`,
    `${formatDuration(presentationDelay)} presentation delay`
  ]
    .filter(Boolean)
    .join(', ')
}

const metricsTable = ({ metrics, runs }) => {
  const steps = metrics || []
  const hasManyRuns = runs.length > 1
  const headings = hasManyRuns
    ? ['Step', 'Metric', 'Median', ...runs.map((_, i) => `Run ${i + 1}`)]
    : ['Step', 'Metric', 'Value']

  const rows = steps.flatMap(step =>
    step.metrics.map(({ name, median, values }) => {
      const runValues = runs.map(
        run => values.find(({ runUuid }) => runUuid === run.uuid)?.value
      )

      return [
        formatStep(step),
        METRICS.get(name) || escape(name),
        ...(hasManyRuns ? [median, ...runValues] : runValues).map(value =>
          formatMetric(name, value)
        )
      ]
    })
  )

  return rows.length ? `### Metrics\n\n${table(headings, rows)}` : null
}

const runSection = (run, index, runs) => {
  const steps = run.steps || []
  const heading =
    runs.length > 1
      ? `### Run ${index + 1}: ${formatStatus(run.status)}`
      : '### Steps'

  return [
    heading,
    run.error && `❌ ${escape(run.error.message)}`,
    steps.length &&
      table(
        ['Step', 'Action', 'Status', 'Details'],
        steps.map(step => [
          formatStep(step),
          escape(step.action),
          formatStatus(step.status),
          stepDetails(step)
        ])
      )
  ]
    .filter(Boolean)
    .join('\n\n')
}

const view = test => {
  const runs = test.runs || []

  return [
    `## ${escape(test.name || test.url || 'Interaction Test')}`,
    table(
      ['Test Status', 'Test Location', 'Device Emulation', 'Connection Speed'],
      [
        [
          formatStatus(test.status),
          `${test.location.emoji} ${escape(test.location.name)}`,
          escape(test.device?.title || 'Desktop'),
          escape(test.connection?.title || 'Not Throttled')
        ]
      ]
    ),
    metricsTable({ metrics: test.metrics, runs }),
    ...runs.map(runSection)
  ]
    .filter(Boolean)
    .join('\n\n')
}

export default view
