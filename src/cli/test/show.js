import ora from 'ora'

import { getTestByUuid } from '../../api/test.js'
import * as InteractionTest from '../../api/interaction-test.js'
import formatTest from '../../views/markdown.js'
import interactionTestReport from '../../views/interaction-test.js'
import { options } from '../../utils/cli.js'
import { humaniseError } from '../../utils/api-error.js'

const main = async args => {
  let spinner

  if (!args.json && !args.markdown) {
    spinner = ora('Connecting to Calibre').start()
    spinner.text = 'Downloading test results'
  }

  try {
    const singlePageTest = await getTestByUuid(args.uuid)
    const response =
      singlePageTest || (await InteractionTest.getTestByUuid(args.uuid))

    if (!response) throw new Error('Test not found')

    const markdownReport = singlePageTest
      ? singlePageTest.markdownReport
      : interactionTestReport(response)

    if (args.json) {
      return console.log(JSON.stringify(response, null, 2))
    }
    if (args.markdown) {
      return console.log(markdownReport)
    }

    spinner.stop()
    console.log(formatTest(markdownReport))
  } catch (e) {
    if (spinner) spinner.fail()
    throw new Error(humaniseError(e))
  }
}

const command = 'show <uuid>'
const describe =
  'See the results of a Single Page Test or Interaction Test (also as outputted by the test create command).'
const handler = main
const builder = {
  json: options.json,
  markdown: options.markdown
}

export { command, describe, builder, handler }
