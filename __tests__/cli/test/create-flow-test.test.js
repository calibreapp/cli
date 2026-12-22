import {
  runCLI,
  runCLIWithExitCode,
  setupIntegrationServer,
  teardownIntegrationServer,
  receivedRequests
} from '../../utils'

import completedTest from '../../fixtures/completedFlowTest.json'
import erroredTest from '../../fixtures/erroredFlowTest.json'
import partialTest from '../../fixtures/partialFlowTest.json'

const command = 'test create --location=Sydney'
const inlineScript =
  '\'[{"action":"click","selector":"#menu","measure":false}]\''
const scriptPath = 'examples/flow-test.json'

const firstError = output => output.match(/Error: (.*)/)?.[1].trim()

describe('test create with script', () => {
  beforeEach(async () => await setupIntegrationServer(completedTest))
  afterAll(async () => await teardownIntegrationServer())

  test('schedules a script from a file without a URL', async () => {
    const out = await runCLI({
      args: `${command} --script=${scriptPath} --name="Open menu" --runs=3`
    })
    expect(out).toMatchSnapshot()

    const [{ variables }] = receivedRequests()
    expect(variables).toMatchObject({
      name: 'Open menu',
      runs: 3,
      location: 'Sydney'
    })
    expect(variables.url).toBeUndefined()
    expect(variables.steps).toHaveLength(3)
  })

  test('passes inline steps through unchanged', async () => {
    await runCLI({
      args: `test create https://example.com --location=Sydney --script=${inlineScript}`
    })

    const [{ variables }] = receivedRequests()
    expect(variables.url).toBe('https://example.com')
    expect(variables.steps).toEqual([
      { action: 'click', selector: '#menu', measure: false }
    ])
  })

  test.each([
    ['', undefined],
    ['--private', true],
    ['--no-private', false]
  ])('sends isPrivate only when set: %s', async (flag, isPrivate) => {
    await runCLI({ args: `${command} --script=${scriptPath} ${flag}` })

    const [{ variables }] = receivedRequests()
    expect(variables.isPrivate).toBe(isPrivate)
  })

  test('waits for a completed test', async () => {
    const out = await runCLI({
      args: `${command} --script=${scriptPath} --waitForTest`
    })
    expect(out).toMatchSnapshot()
  }, 20000)

  test('shows the failed step', async () => {
    await setupIntegrationServer(erroredTest)
    const { stdout, exitCode } = await runCLIWithExitCode({
      args: `${command} --script=${scriptPath} --waitForTest`
    })
    expect(stdout).toMatchSnapshot()
    expect(exitCode).toBe(1)
  }, 20000)

  test.each([
    ['a failed test', erroredTest, 1],
    ['a failed run', partialTest, 1],
    ['a completed test', completedTest, 0]
  ])(
    'sets the exit code for %s',
    async (_, response, expected) => {
      await setupIntegrationServer(response)
      const { stdout, exitCode } = await runCLIWithExitCode({
        args: `${command} --script=${scriptPath} --json`
      })
      expect(JSON.parse(stdout)).toEqual(response.data.organisation.flowTest)
      expect(exitCode).toBe(expected)
    },
    20000
  )

  test('returns JSON', async () => {
    const out = await runCLI({
      args: `${command} --script=${scriptPath} --json`
    })
    expect(JSON.parse(out)).toEqual(completedTest.data.organisation.flowTest)
  }, 20000)

  test('returns Markdown', async () => {
    const out = await runCLI({
      args: `${command} --script=${scriptPath} --markdown`
    })
    expect(out).toMatchSnapshot()
  }, 20000)

  test('does not print steps when the request fails', async () => {
    await setupIntegrationServer({}, 502)
    const script =
      '\'[{"action":"navigate","url":"https://example.com"},{"action":"fill","selector":"#password","value":"hunter2"}]\''

    const plain = await runCLI({ args: `${command} --script=${script}` })
    const json = await runCLI({
      args: `${command} --script=${script} --json`,
      testForError: true
    })

    for (const output of [plain, json]) {
      expect(output).toContain('Calibre API request failed (Code: 502)')
      expect(output).not.toContain('hunter2')
    }
  })

  test.each([
    [`${command}`],
    [`${command} --script=missing.json`],
    [`${command} --script='{"action":"click"}'`],
    [`${command} --script=${inlineScript}`],
    [`${command} --script=${scriptPath} --runs=lots`],
    [`${command} --script=${scriptPath} --webhookUrl=https://example.com`],
    [`${command} --script=${scriptPath} --webhookSecret=secret`],
    ['test create https://example.com --location=Sydney --runs=3'],
    ['test create https://example.com --location=Sydney --name=Home']
  ])('rejects %s', async args => {
    const out = await runCLI({ args, testForError: true })
    expect(firstError(out)).toMatchSnapshot()
    expect(receivedRequests()).toHaveLength(0)
  })
})
