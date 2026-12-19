const skipped = ({ name, detail }) => ({
  name,
  detail,
  status: 'skipped',
  output: '',
  ms: 0,
})

async function runStep(step, execute) {
  const { ok, output, ms } = await execute(step)

  return {
    name: step.name,
    detail: step.detail,
    status: ok ? 'passed' : 'failed',
    output,
    ms,
  }
}

async function runInOrder(steps, execute) {
  const results = []

  for (const step of steps) {
    if (results.some(({ status }) => status !== 'passed')) {
      results.push(skipped(step))
    } else {
      results.push(await runStep(step, execute))
    }
  }

  return results
}

export async function runChecks({ staticSteps, sequentialSteps, execute }) {
  const staticResults = await Promise.all(
    staticSteps.map((step) => runStep(step, execute)),
  )
  const staticFailed = staticResults.some(({ status }) => status === 'failed')
  const rest = staticFailed
    ? sequentialSteps.map(skipped)
    : await runInOrder(sequentialSteps, execute)

  return [...staticResults, ...rest]
}
