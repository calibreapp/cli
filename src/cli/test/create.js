import { URL } from 'url'

import ora from 'ora'
import cookiefile from 'cookiefile'
import fs from 'fs'

import { create, waitForTest } from '../../api/test.js'
import * as InteractionTest from '../../api/interaction-test.js'
import formatTest from '../../views/markdown.js'
import interactionTestReport from '../../views/interaction-test.js'
import { humaniseError } from '../../utils/api-error.js'
import { options } from '../../utils/cli.js'

const { CookieMap } = cookiefile

const parseJSONOrFile = value => {
  try {
    return JSON.parse(value)
  } catch {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return JSON.parse(fs.readFileSync(value, 'utf-8'))
  }
}

const parseScript = script => {
  let steps

  try {
    steps = parseJSONOrFile(script)
  } catch {
    steps = null
  }

  if (!Array.isArray(steps) || !steps.length) {
    throw new Error(
      'Please enter a valid `script`: a path to a JSON file or a JSON array of steps'
    )
  }

  return steps
}

const validateScriptOptions = (args, steps) => {
  if (args.webhookUrl !== undefined || args.webhookSecret !== undefined) {
    throw new Error(
      '`webhookUrl` and `webhookSecret` are not supported by Interaction Tests'
    )
  }

  if (
    args.runs !== undefined &&
    !(Number.isInteger(args.runs) && args.runs > 0)
  ) {
    throw new Error('Please enter a valid number of `runs`')
  }

  if (!args.url && steps[0]?.action !== 'navigate') {
    throw new Error(
      'Please enter a URL, or start the script with a navigate step'
    )
  }
}

const runInteractionTest = async ({ args, spinner, ...attributes }) => {
  const { uuid } = await InteractionTest.create({ ...args, ...attributes })

  if (spinner && !args.waitForTest) {
    spinner.succeed(`Interaction Test scheduled: ${uuid}`)
    console.log(`View the results by running \`calibre test show ${uuid}\``)
    return
  }

  const test = await InteractionTest.waitForTest(uuid)

  if (args.json) return console.log(JSON.stringify(test, null, 2))

  const report = interactionTestReport(test)
  if (args.markdown) return console.log(report)

  const failedRuns = test.runs.filter(run => run.status !== 'completed')

  if (test.status !== 'completed') {
    spinner.fail(`Interaction Test failed: ${uuid}`)
  } else if (failedRuns.length) {
    spinner.warn(
      `Interaction Test complete: ${uuid} (${failedRuns.length} of ${test.runs.length} runs failed)`
    )
  } else {
    spinner.succeed(`Interaction Test complete: ${uuid}`)
  }

  console.log(formatTest(report))
}

const main = async function (args) {
  let spinner
  let cookies = []
  let headers = []
  let blockedHosts = []

  if (!args.json && !args.markdown) {
    spinner = ora('Connecting to Calibre').start()
  }

  if (args.cookieJar) {
    const jar = new CookieMap(args.cookieJar)

    for (const cookie of jar.values()) {
      const { name, value, domain, path, httpOnly, https } = cookie

      cookies.push({ name, value, domain, path, httpOnly, secure: https })
    }
  }

  if (args.headers) {
    headers = [].concat(parseJSONOrFile(args.headers)).map(header => {
      const name = Object.keys(header)[0]
      return {
        name,
        // eslint-disable-next-line security/detect-object-injection
        value: header[name]
      }
    })
  }

  if (args.blockedHosts) {
    try {
      blockedHosts = JSON.parse(args.blockedHosts)
    } catch {
      try {
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        blockedHosts = fs.readFileSync(args.blockedHosts, 'utf-8')
        blockedHosts = JSON.parse(blockedHosts)
      } catch {
        blockedHosts = args.blockedHosts.split(',').map(host => host.trim())
      }
    }

    blockedHosts = [].concat(blockedHosts)
  }

  const steps = args.script === undefined ? null : parseScript(args.script)

  if (steps) {
    validateScriptOptions(args, steps)
  } else if (args.name !== undefined || args.runs !== undefined) {
    throw new Error('`name` and `runs` can only be used with `script`')
  }

  if (!steps || args.url) {
    try {
      new URL(args.url)
    } catch {
      throw new Error('Please enter a valid URL')
    }
  }

  if (args.webhookUrl) {
    try {
      new URL(args.webhookUrl)
    } catch {
      throw new Error('Please enter a valid webhook URL')
    }
  }

  if (args.expiresAt) {
    const date = new Date(args.expiresAt).valueOf()

    if (isNaN(date)) {
      throw new Error(
        'Please enter a valid `expiresAt` ISO8601 date time string'
      )
    }
  }

  try {
    if (steps) {
      return await runInteractionTest({
        args,
        spinner,
        steps,
        cookies,
        headers,
        blockedHosts,
        isPrivate: args.private
      })
    }

    const { uuid, formattedTestUrl } = await create({
      ...args,
      cookies,
      headers,
      blockedHosts,
      isPrivate: args.private ?? false
    })

    if (!args.json && !args.markdown && !args.waitForTest) {
      spinner.succeed(`Test scheduled: ${formattedTestUrl}`)
    } else {
      const test = await waitForTest(uuid)

      if (args.json) {
        console.log(JSON.stringify(test, null, 2))
      } else if (args.markdown) {
        console.log(test.markdownReport)
      } else {
        if (test.status == 'completed') {
          spinner.succeed(`Test complete: ${formattedTestUrl}`)
          console.log(formatTest(test.markdownReport))
        } else {
          spinner.fail('Test complete')
        }
      }
    }
  } catch (e) {
    if (args.json || args.markdown) return console.error(e)
    spinner.fail()
    throw new Error(humaniseError(e))
  }
}

const command = 'create [url] [options]'
const describe =
  'Run a Single Page Test against any public URL, or an Interaction Test from a script of steps.'
const builder = {
  device: {
    describe: 'Choose the emulated test device.'
  },
  location: {
    demandOption: true,
    requiresArg: true,
    describe: 'Choose the location for the test.'
  },
  connection: {
    describe: 'Choose the emulated network connection speed.'
  },
  script: {
    describe:
      'Run an Interaction Test by providing a path to a JSON file or a valid JSON array of steps. The URL is optional when the first step is navigate.',
    type: 'string',
    requiresArg: true
  },
  runs: {
    describe:
      'Set how many times to run an Interaction Test. Each run uses one test from your plan.',
    type: 'number',
    requiresArg: true
  },
  name: {
    describe: 'Name an Interaction Test.',
    type: 'string',
    requiresArg: true
  },
  webhookUrl: {
    describe: 'Test result JSON will be sent to this URL using HTTP POST.'
  },
  webhookSecret: {
    describe:
      'Secret used to sign the webhook payload. Secret can be validated using `Calibre-HMAC-SHA256-Signature` HTTP header. See https://calibreapp.com/docs/integrations/webhooks#webhook-security-and-verification for more information.'
  },
  private: {
    describe:
      'Make the results of a test private (only accessible by members of your Calibre organisation). Interaction Tests are private unless you pass --no-private.',
    type: 'boolean'
  },
  expiresAt: {
    describe:
      'Set a future UTC date time string (ISO8601). After this date, the test will be automatically deleted. (Min=24 hrs, Max=2 years) e.g.: 2025-12-31T23:59:59Z',
    type: 'string',
    default: new Date(Date.now() + 31556952000).toISOString(),
    defaultDescription: 'Default: Expires 1 year from creation date.'
  },
  'cookie-jar': {
    describe:
      'Set cookies by specifying a path to a Netscape formatted cookie jar file.'
  },
  headers: {
    describe:
      'Set HTTP headers by providing a path to a JSON file or a valid JSON key-value pairs.'
  },
  blockedHosts: {
    describe:
      'Block hosts by providing a comma-separated list, a path to a JSON file, or a valid JSON array. Supports wildcards (e.g., "*.example.com").'
  },
  json: options.json,
  markdown: options.markdown,
  waitForTest: {
    describe:
      'Wait for the test to complete before showing the results (default: test result link is shown immediately).',
    type: 'boolean',
    default: false
  }
}

const handler = main

export { command, describe, builder, handler }
