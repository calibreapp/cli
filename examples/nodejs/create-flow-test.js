#!/usr/bin/env node

import { readFile } from 'node:fs/promises'

import { FlowTest } from 'calibre'

const createFlowTest = async () => {
  const steps = JSON.parse(
    await readFile(new URL('../flow-test.json', import.meta.url), 'utf8')
  )

  const { uuid } = await FlowTest.create({
    name: 'View pricing',
    location: 'Sydney',
    device: 'iPhone12',
    connection: 'LTE',
    runs: 3,
    steps
  })

  console.log(`Flow Test created: ${uuid}`)

  const results = await FlowTest.waitForTest(uuid)

  console.log(JSON.stringify(results, null, 2))
}

createFlowTest()
