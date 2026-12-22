import ora from 'ora'

import { create, waitForTest } from '../../api/flow-test.js'
import formatTest from '../../views/markdown.js'
import flowTestReport from '../../views/flow-test.js'
import { humaniseError } from '../../utils/api-error.js'
import { options } from '../../utils/cli.js'
import {
  parseJSONOrFile,
  parseCookieJar,
  parseHeaders,
  parseBlockedHosts,
  validateExpiresAt,
  testOptions
} from '../../utils/test-options.js'

const parseSteps = value => {
  let steps

  try {
    steps = parseJSONOrFile(value)
  } catch {
    steps = null
  }

  if (!Array.isArray(steps) || !steps.length) {
    throw new Error(
      'Please enter valid steps: a path to a JSON file or a JSON array'
    )
  }

  return steps
}

const validate = ({ runs, url, expiresAt }, steps) => {
  if (runs !== undefined && !(Number.isInteger(runs) && runs > 0)) {
    throw new Error('Please enter a valid number of `runs`')
  }

  if (!url && steps[0]?.action !== 'navigate') {
    throw new Error('Please start with a navigate step, or set `url`')
  }

  if (url && !URL.canParse(url)) throw new Error('Please enter a valid URL')

  validateExpiresAt(expiresAt)
}

const main = async args => {
  const steps = parseSteps(args.steps)
  validate(args, steps)

  const attributes = {
    ...args,
    steps,
    cookies: parseCookieJar(args.cookieJar),
    headers: parseHeaders(args.headers),
    blockedHosts: parseBlockedHosts(args.blockedHosts),
    isPrivate: args.private
  }

  let spinner

  if (!args.json && !args.markdown) {
    spinner = ora('Connecting to Calibre').start()
  }

  try {
    const { uuid } = await create(attributes)

    if (spinner && !args.waitForTest) {
      spinner.succeed(`Flow Test scheduled: ${uuid}`)
      console.log(`View the results by running \`calibre flow show ${uuid}\``)
      return
    }

    const test = await waitForTest(uuid)
    const failedRuns = test.runs.filter(run => run.status !== 'completed')

    if (test.status !== 'completed' || failedRuns.length) process.exitCode = 1

    if (args.json) return console.log(JSON.stringify(test, null, 2))

    const report = flowTestReport(test)
    if (args.markdown) return console.log(report)

    if (test.status !== 'completed') {
      spinner.fail(`Flow Test failed: ${uuid}`)
    } else if (failedRuns.length) {
      spinner.warn(
        `Flow Test complete: ${uuid} (${failedRuns.length} of ${test.runs.length} runs failed)`
      )
    } else {
      spinner.succeed(`Flow Test complete: ${uuid}`)
    }

    console.log(formatTest(report))
  } catch (e) {
    process.exitCode = 1
    if (!spinner) return console.error(e)
    spinner.fail()
    throw new Error(humaniseError(e))
  }
}

const command = 'create <steps> [options]'
const describe =
  'Run a Flow Test. Steps are a path to a JSON file or a JSON array. Exits with code 1 when a run fails.'
const builder = {
  name: {
    describe: 'Name the Flow Test.',
    type: 'string',
    requiresArg: true
  },
  runs: {
    describe:
      'Set how many times to run the test, from 1 to 5 (default: 1). Each run uses one test from your plan.',
    type: 'number',
    requiresArg: true
  },
  url: {
    describe:
      'Set the URL being tested. Optional when the first step is navigate.',
    type: 'string',
    requiresArg: true
  },
  ...testOptions,
  private: {
    describe:
      'Only members of your Calibre organisation can access the results. Use --no-private to turn off.',
    type: 'boolean'
  },
  json: options.json,
  markdown: options.markdown,
  waitForTest: {
    describe: 'Wait for the test to complete, then show the results.',
    type: 'boolean',
    default: false
  }
}
const handler = main

export { command, describe, builder, handler }
