import {
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer,
  receivedRequests
} from '../../utils'

import completedFlowTest from '../../fixtures/completedFlowTest.json'
import completedTest from '../../fixtures/completedTest.json'

describe('test show', () => {
  afterAll(async () => await teardownIntegrationServer())

  test('shows a Single Page Test', async () => {
    await setupIntegrationServer({
      data: { organisation: { singlePageTest: completedTest } }
    })
    const out = await runCLI({ args: 'test show b3baaa1 --markdown' })
    expect(out).toBe(completedTest.markdownReport)
    expect(receivedRequests()).toHaveLength(1)
  })

  test('shows a Flow Test', async () => {
    await setupIntegrationServer(completedFlowTest)
    const out = await runCLI({ args: 'test show b1f7c0de' })
    expect(out).toMatchSnapshot()
  })

  test('returns a Flow Test as JSON', async () => {
    await setupIntegrationServer(completedFlowTest)
    const out = await runCLI({ args: 'test show b1f7c0de --json' })
    expect(JSON.parse(out)).toEqual(
      completedFlowTest.data.organisation.flowTest
    )
  })

  test('reports an unknown test', async () => {
    await setupIntegrationServer({
      data: { organisation: { singlePageTest: null, flowTest: null } }
    })
    const out = await runCLI({
      args: 'test show unknown --json',
      testForError: true
    })
    expect(out).toContain('Test not found')
  })
})
