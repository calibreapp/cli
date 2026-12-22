import formatInteractionTest from '../../src/views/interaction-test'

import completedTest from '../fixtures/completedInteractionTest.json'
import erroredTest from '../fixtures/erroredInteractionTest.json'
import partialTest from '../fixtures/partialInteractionTest.json'

const format = ({ data }) =>
  formatInteractionTest(data.organisation.interactionTest)

describe('Interaction Test', () => {
  it('completed', () => {
    expect(format(completedTest)).toMatchSnapshot()
  })

  it('errored', () => {
    expect(format(erroredTest)).toMatchSnapshot()
  })

  it('many runs with a failed run', () => {
    expect(format(partialTest)).toMatchSnapshot()
  })
})
