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

const inlineSteps =
  '\'[{"action":"click","selector":"#menu","measure":false}]\''
const command = 'flow create examples/flow-test.json --location=Sydney'

const firstError = output => output.trim().split('\n')[0]

describe('flow create', () => {
  beforeEach(async () => await setupIntegrationServer(completedTest))
  afterAll(async () => await teardownIntegrationServer())

  test('schedules steps from a file', async () => {
    const out = await runCLI({
      args: `${command} --name="Open menu" --runs=3`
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
      args: `flow create ${inlineSteps} --location=Sydney --url=https://example.com`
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
    await runCLI({ args: `${command} ${flag}` })

    const [{ variables }] = receivedRequests()
    expect(variables.isPrivate).toBe(isPrivate)
  })

  test('waits for a completed test', async () => {
    const out = await runCLI({
      args: `${command} --waitForTest`
    })
    expect(out).toMatchSnapshot()
  }, 20000)

  test('shows the failed step', async () => {
    await setupIntegrationServer(erroredTest)
    const { stdout, exitCode } = await runCLIWithExitCode({
      args: `${command} --waitForTest`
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
        args: `${command} --json`
      })
      expect(JSON.parse(stdout)).toEqual(response.data.organisation.flowTest)
      expect(exitCode).toBe(expected)
    },
    20000
  )

  test('returns JSON', async () => {
    const out = await runCLI({
      args: `${command} --json`
    })
    expect(JSON.parse(out)).toEqual(completedTest.data.organisation.flowTest)
  }, 20000)

  test('returns Markdown', async () => {
    const out = await runCLI({
      args: `${command} --markdown`
    })
    expect(out).toMatchSnapshot()
  }, 20000)

  test('does not print steps when the request fails', async () => {
    await setupIntegrationServer({}, 502)
    const steps =
      '\'[{"action":"navigate","url":"https://example.com"},{"action":"fill","selector":"#password","value":"hunter2"}]\''

    const plain = await runCLI({
      args: `flow create ${steps} --location=Sydney`
    })
    const json = await runCLI({
      args: `flow create ${steps} --location=Sydney --json`,
      testForError: true
    })

    for (const output of [plain, json]) {
      expect(output).toContain('Calibre API request failed (Code: 502)')
      expect(output).not.toContain('hunter2')
    }
  })

  test('sends cookies, headers and blocked hosts', async () => {
    await runCLI({
      args: `${command} --headers='{"X-Test":"yes"}' --blockedHosts=a.com,b.com`
    })

    const [{ variables }] = receivedRequests()
    expect(variables.headers).toEqual([{ name: 'X-Test', value: 'yes' }])
    expect(variables.blockedHosts).toEqual(['a.com', 'b.com'])
    expect(variables.cookies).toEqual([])
  })

  test.each([
    ['flow create --location=Sydney'],
    ['flow create missing.json --location=Sydney'],
    ['flow create \'{"action":"click"}\' --location=Sydney'],
    [`flow create ${inlineSteps} --location=Sydney`],
    [`flow create ${inlineSteps} --location=Sydney --url=nope`],
    [`${command} --runs=lots`],
    [`${command} --expiresAt=soon`]
  ])('rejects %s', async args => {
    const out = await runCLI({ args, testForError: true })
    expect(firstError(out)).toMatchSnapshot()
    expect(receivedRequests()).toHaveLength(0)
  })
})
