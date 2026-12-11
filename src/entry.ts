import { prepareToyCloud } from './save/cloudSession.ts';
import { progressKey, readJson, isRecord } from './save/storage.ts';

async function start(): Promise<void> {
  await prepareToyCloud();
  const inventory = readJson('mf.inventory');
  const theme = isRecord(inventory) && isRecord(inventory.equipped) ? inventory.equipped.theme : null;
  if (progressKey('mf.inventory') !== 'mf.inventory' && typeof theme === 'string' && theme !== 'theme:base' && /^theme:\w+$/.test(theme)
    && isRecord(inventory) && Array.isArray(inventory.owned) && inventory.owned.includes(theme)) {
    document.documentElement.dataset.skin = theme.slice(6);
  }
  await import('./main.ts');
}

void start();
