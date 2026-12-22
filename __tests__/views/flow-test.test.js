import formatFlowTest from '../../src/views/flow-test'

import completedTest from '../fixtures/completedFlowTest.json'
import erroredTest from '../fixtures/erroredFlowTest.json'
import partialTest from '../fixtures/partialFlowTest.json'

const format = ({ data }) =>
  formatFlowTest(data.organisation.flowTest)

describe('Flow Test', () => {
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
