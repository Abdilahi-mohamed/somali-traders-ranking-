const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
process.chdir('..');
const read = () => JSON.parse(fs.readFileSync('package-lock.json')).packages;
const old = read();
execFileSync('npm',['install','--workspace=backend','--ignore-scripts','--include=dev','--save-exact','mongoose@9.13.6'],{stdio:'inherit'});
const next = read();
for(const k of new Set([...Object.keys(old),...Object.keys(next)])){
  if(JSON.stringify(old[k]) !== JSON.stringify(next[k])) console.log('LOCKUPDATE '+JSON.stringify([k,next[k]??null]));
}
execFileSync('npm',['test','--workspace=backend'],{stdio:'inherit'});
