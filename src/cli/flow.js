import * as FlowCreate from './flow/create.js'
import * as FlowList from './flow/list.js'
import * as FlowShow from './flow/show.js'

const commands = [FlowCreate, FlowList, FlowShow]

const command = 'flow <command>'
const desc =
  'Use the flow command to run Flow Tests: a list of steps, such as clicking and typing, run in a real browser and measured.'
const builder = yargs => {
  return yargs.commands(commands)
}
const handler = () => {}

export { command, desc, builder, handler, commands }
