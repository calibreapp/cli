import ora from 'ora'

import { getTestByUuid } from '../../api/flow-test.js'
import formatTest from '../../views/markdown.js'
import flowTestReport from '../../views/flow-test.js'
import { options } from '../../utils/cli.js'
import { humaniseError } from '../../utils/api-error.js'

const main = async args => {
  let spinner

  if (!args.json && !args.markdown) {
    spinner = ora('Connecting to Calibre').start()
  }

  try {
    const test = await getTestByUuid(args.uuid)
    if (!test) throw new Error('Flow Test not found')

    if (args.json) return console.log(JSON.stringify(test, null, 2))

    const report = flowTestReport(test)
    if (args.markdown) return console.log(report)

    spinner.stop()
    console.log(formatTest(report))
  } catch (e) {
    if (spinner) spinner.fail()
    throw new Error(humaniseError(e))
  }
}

const command = 'show <uuid>'
const describe = 'See the status and results of a Flow Test.'
const handler = main
const builder = {
  json: options.json,
  markdown: options.markdown
}

export { command, describe, builder, handler }
