import chalk from 'chalk'
import ora from 'ora'
import columnify from 'columnify'
import { format as dateFormat } from 'date-fns'

import { getList } from '../../api/flow-test.js'
import { options } from '../../utils/cli.js'
import { humaniseError } from '../../utils/api-error.js'

const main = async args => {
  let index
  let spinner
  if (!args.json) {
    spinner = ora('Connecting to Calibre').start()
  }

  try {
    index = await getList(args)
    if (args.json) return console.log(JSON.stringify(index, null, 2))
  } catch (e) {
    if (args.json) return console.error(e)
    spinner.fail()
    throw new Error(humaniseError(e))
  }

  spinner.stop()
  console.log(`${chalk.bold(index.flowTests.length)} Flow Tests`)

  const rows = index.flowTests.map(test => ({
    uuid: chalk.grey(test.uuid),
    name: test.name || test.url,
    device: test.device?.title || 'Desktop',
    connection: test.connection?.title || 'Not Throttled',
    location: test.location.shortName,
    status: test.status,
    created: dateFormat(new Date(test.createdAt), 'h:mma d-MMM-yyyy')
  }))

  console.log(
    columnify(rows, {
      columnSplitter: ' | ',
      truncate: true,
      maxLineWidth: 'auto',
      config: {
        name: { maxWidth: 30 }
      }
    })
  )

  if (index.pageInfo.hasNextPage) {
    console.log(
      `To see more, run: calibre flow list --cursor=${index.pageInfo.endCursor}`
    )
  }
}

const command = 'list [options]'
const describe = 'List recent Flow Tests.'
const handler = main
const builder = {
  count: options.count,
  cursor: options.cursor,
  json: options.json
}

export { command, describe, builder, handler }
