import {
  runCLI,
  setupIntegrationServer,
  teardownIntegrationServer,
  receivedRequests
} from '../../utils'

import completedInteractionTest from '../../fixtures/completedInteractionTest.json'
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

  test('shows an Interaction Test', async () => {
    await setupIntegrationServer(completedInteractionTest)
    const out = await runCLI({ args: 'test show b1f7c0de' })
    expect(out).toMatchSnapshot()
  })

  test('returns an Interaction Test as JSON', async () => {
    await setupIntegrationServer(completedInteractionTest)
    const out = await runCLI({ args: 'test show b1f7c0de --json' })
    expect(JSON.parse(out)).toEqual(
      completedInteractionTest.data.organisation.interactionTest
    )
  })

  test('reports an unknown test', async () => {
    await setupIntegrationServer({
      data: { organisation: { singlePageTest: null, interactionTest: null } }
    })
    const out = await runCLI({
      args: 'test show unknown --json',
      testForError: true
    })
    expect(out).toContain('Test not found')
  })
})
