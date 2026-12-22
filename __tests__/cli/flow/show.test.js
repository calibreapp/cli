import {
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer
} from '../../utils'

import completedTest from '../../fixtures/completedFlowTest.json'

describe('flow show', () => {
  beforeEach(async () => await setupIntegrationServer(completedTest))
  afterAll(async () => await teardownIntegrationServer())

  test('shows a Flow Test', async () => {
    const out = await runCLI({ args: 'flow show b1f7c0de' })
    expect(out).toMatchSnapshot()
  })

  test('returns JSON', async () => {
    const out = await runCLI({ args: 'flow show b1f7c0de --json' })
    expect(JSON.parse(out)).toEqual(completedTest.data.organisation.flowTest)
  })

  test('reports an unknown test', async () => {
    await setupIntegrationServer({ data: { organisation: { flowTest: null } } })
    const out = await runCLI({ args: 'flow show unknown', testForError: true })
    expect(out).toContain('Flow Test not found')
  })
})
