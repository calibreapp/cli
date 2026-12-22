import { URL } from 'url'

import ora from 'ora'

import { create, waitForTest } from '../../api/test.js'
import formatTest from '../../views/markdown.js'
import { humaniseError } from '../../utils/api-error.js'
import { options } from '../../utils/cli.js'
import {
  parseCookieJar,
  parseHeaders,
  parseBlockedHosts,
  validateExpiresAt,
  testOptions
} from '../../utils/test-options.js'

const main = async function (args) {
  let spinner

  if (!args.json && !args.markdown) {
    spinner = ora('Connecting to Calibre').start()
  }

  const cookies = parseCookieJar(args.cookieJar)
  const headers = parseHeaders(args.headers)
  const blockedHosts = parseBlockedHosts(args.blockedHosts)
  const isPrivate = args.private

  try {
    new URL(args.url)
  } catch {
    throw new Error('Please enter a valid URL')
  }

  if (args.webhookUrl) {
    try {
      new URL(args.webhookUrl)
    } catch {
      throw new Error('Please enter a valid webhook URL')
    }
  }

  validateExpiresAt(args.expiresAt)

  try {
    const { uuid, formattedTestUrl } = await create({
      ...args,
      cookies,
      headers,
      blockedHosts,
      isPrivate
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

const command = 'create <url> [options]'
const describe = 'Run a Single Page Test against any public URL.'
const builder = {
  device: testOptions.device,
  location: testOptions.location,
  connection: testOptions.connection,
  webhookUrl: {
    describe: 'Test result JSON will be sent to this URL using HTTP POST.'
  },
  webhookSecret: {
    describe:
      'Secret used to sign the webhook payload. Secret can be validated using `Calibre-HMAC-SHA256-Signature` HTTP header. See https://calibreapp.com/docs/integrations/webhooks#webhook-security-and-verification for more information.'
  },
  private: {
    describe:
      'Make the results of a test private (only accessible by members of your Calibre organisation).',
    type: 'boolean',
    default: false
  },
  expiresAt: testOptions.expiresAt,
  'cookie-jar': testOptions['cookie-jar'],
  headers: testOptions.headers,
  blockedHosts: testOptions.blockedHosts,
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
