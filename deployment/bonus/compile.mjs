import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import solc from 'solc';

export const root = fileURLToPath(new URL('../../', import.meta.url));
const sourceName = 'code/bonus/Art42OnChain.sol';
const versionedPrefix = '@openzeppelin/contracts@5.4.0/';

export function compileBonus(includeFixtures = false) {
  const names = [sourceName, ...(includeFixtures ? ['code/bonus/test/Receivers.sol'] : [])];
  const sources = Object.fromEntries(names.map(name => [name, {
    content: fs.readFileSync(path.join(root, name), 'utf8'),
  }]));
  const settings = {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'shanghai',
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
  };
  const output = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings }), {
    import: name => {
      if (!name.startsWith(versionedPrefix)) return { error: `Unsupported import: ${name}` };
      try {
        const content = fs.readFileSync(path.join(root, 'node_modules/@openzeppelin/contracts', name.slice(versionedPrefix.length)), 'utf8');
        sources[name] = { content };
        return { contents: content };
      } catch {
        return { error: `Missing dependency: ${name}. Run npm ci from the repository root.` };
      }
    },
  }));
  const errors = (output.errors || []).filter(error => error.severity === 'error');
  if (errors.length) throw new Error(errors.map(error => error.formattedMessage).join('\n'));
  return {
    contract: output.contracts[sourceName].Art42OnChain,
    contracts: output.contracts,
    input: { language: 'Solidity', sources, settings },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { contract, input } = compileBonus();
  const outputDir = path.join(root, 'artifacts/bonus');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, 'Art42OnChain.json'), JSON.stringify({
    contractName: 'Art42OnChain',
    compiler: solc.version(),
    settings: input.settings,
    abi: contract.abi,
    bytecode: `0x${contract.evm.bytecode.object}`,
    deployedBytecode: `0x${contract.evm.deployedBytecode.object}`,
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(outputDir, 'verification-input.json'), JSON.stringify(input, null, 2) + '\n');
  console.log(`Compiled Art42OnChain with ${solc.version()} (Shanghai, optimizer 200).`);
  console.log(`Runtime bytecode: ${contract.evm.deployedBytecode.object.length / 2} bytes.`);
}
