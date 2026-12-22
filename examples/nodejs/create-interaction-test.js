#!/usr/bin/env node

import { readFile } from 'node:fs/promises'

import { InteractionTest } from 'calibre'

const createInteractionTest = async () => {
  const steps = JSON.parse(
    await readFile(new URL('../interaction-test.json', import.meta.url), 'utf8')
  )

  const { uuid } = await InteractionTest.create({
    name: 'View pricing',
    location: 'Sydney',
    device: 'iPhone12',
    connection: 'LTE',
    runs: 3,
    steps
  })

  console.log(`Interaction Test created: ${uuid}`)

  const results = await InteractionTest.waitForTest(uuid)

  console.log(JSON.stringify(results, null, 2))
}

createInteractionTest()
