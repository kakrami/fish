// Run from any directory with node test_catalog_app.cjs [path/to/aquarium-guide.html].
const {createHash} = require('node:crypto');
const {file,artifact} = require('./aquarium-qa/fixture.cjs');
const baseline = require('./aquarium-qa/baseline.cjs');
const {open,tests} = require('./aquarium-qa/flows.cjs');
async function main() {
  console.log('Artifact', require('node:path').basename(artifact));
  console.log('SHA-256', createHash('sha256').update(file).digest('hex'));
  console.log('Offline script tests with simulated DOM, timers and viewport');
  const failures = [];
  async function check(id,title,fn) {
    try {
      await fn();
      console.log('PASS',id,title);
    } catch(err) {
      failures.push(id);
      console.log('FAIL',id,title);
      console.log(err.message.slice(0,450));
      if(err.code !== 'ERR_ASSERTION') console.log(err.stack.split('\n').slice(1,4).join('\n'));
    }
  }
  await check('B1','Baseline coverage',baseline);
  for (const t of tests) await check(t.id,t.title,async()=>t.run(await open()));
  console.log('Checks',tests.length+1,'Passed',tests.length+1-failures.length,'Failed',failures.length);
  console.log('Device checks are separate. See aquarium-qa/ACCEPTANCE.md.');
  if(failures.length) {
    console.log('BLOCKED',failures.join(' '));
    process.exitCode=1;
  }
}
main().catch(err=>{console.error(err);process.exitCode=2});
