import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showEvents, showMachine } from './helpers';

test('no repite etapas y muestra la causa en cada ciclo de atasco', async ({ page }, testInfo) => {
  await gotoApp(page);
  await loadExample(page, 'war');
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  const row = (mnemonic: string) =>
    page.locator('.cycles-row').filter({ hasText: mnemonic }).first();

  await expect(row('halt').locator('.cycle-cell')).toHaveText([
    'IF',
    '',
    '',
    '',
    'ID',
    'EX',
    'MEM',
    'WB',
  ]);

  await expect(row('mul.d').locator('.cycle-cell')).toHaveText([
    'IF',
    'ID',
    'WAR',
    'WAR',
    'WAR',
    'M0',
    'M1',
    'M2',
    'M3',
    'M4',
    'M5',
    'M6',
    'MEM',
    'WB',
  ]);

  const mulCells = row('mul.d').locator('.cycle-cell');
  const warCells = mulCells.filter({ hasText: 'WAR' });
  await expect(warCells).toHaveCount(3);
  expect(
    await warCells.evaluateAll((elements) =>
      elements.map((element) => element.classList.contains('cause')),
    ),
  ).toEqual([true, true, true]);
  await expect(mulCells.nth(1)).toHaveText('ID');
  await expect(mulCells.nth(1)).not.toHaveClass(/cause/);
});

test('no reetiqueta ciclos pasados al avanzar sobre un atasco', async ({ page }, testInfo) => {
  await gotoApp(page);
  await loadExample(page, 'war');
  for (let step = 0; step < 7; step++) {
    await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  }
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  const mulCells = page
    .locator('.cycles-row')
    .filter({ hasText: 'mul.d' })
    .first()
    .locator('.cycle-cell');

  await expect(mulCells).toHaveText(['IF', 'ID', 'WAR', 'WAR', 'WAR']);

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(mulCells).toHaveText(['IF', 'ID', 'WAR', 'WAR', 'WAR', 'M0']);
});

test('el ciclo del evento coincide con el ciclo visible del atasco', async ({ page }, testInfo) => {
  await gotoApp(page);
  await loadExample(page, 'suma');
  await runAndWaitForHalt(page);
  await showEvents(page);

  const rawRow = page.locator('.event-row').filter({ hasText: 'RAW' }).first();
  await expect(rawRow.locator('.event-cycle')).toHaveText('c7');
  await expect(rawRow).toHaveAttribute('title', 'Ir al ciclo 7');

  const btsRow = page.locator('.event-row').filter({ hasText: 'BTS' }).first();
  await expect(btsRow.locator('.event-cycle')).toHaveText('c8');

  await rawRow.click();
  await expect(page.locator('.statusline')).toContainText('Ciclo 7');

  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  await expect(page.locator('.cycles-heading .hint')).toContainText('Ciclo actual 7');
  await expect(
    page.locator('.cycles-row').filter({ hasText: 'bnez' }).first().locator('.cycle-cell.cause'),
  ).toHaveText('RAW');
});

test('muestra nop para un fetch fuera del código en lugar de la dirección', async ({
  page,
}, testInfo) => {
  await gotoApp(page);
  const source = `.data

.code
daddi $sp, $sp, 0x400
daddi $a0, $0, 1
jal rec
halt

rec: bnez $a0, cr
     daddi $v0, $0, 1
     jr $ra

cr: daddi $sp, $sp, -16
     sd $ra, 0($sp)
     sd $s0, 8($sp)
     daddi $s0, $a0, 0
     daddi $a0, $a0, -1
     jal rec
     dadd $v0, $s0, $v0
     ld $ra, 0($sp)
     ld $s0, 8($sp)
     daddi $sp, $sp, 16
     jr $ra
`;
  await page.locator('input[type=file]').setInputFiles({
    name: 'recursion-nop.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(source),
  });
  await expect(page.locator('.file-name')).toContainText('recursion-nop.s');

  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  const label = page.locator('.cycles-label > span').filter({ hasText: /^nop$/ });
  await expect(label).toHaveCount(1);
  await expect(label).toHaveAttribute('title', 'nop @ 0x48');
  await expect(page.locator('.cycles-label > span').filter({ hasText: '0x48' })).toHaveCount(0);
});

test('no muestra instrucciones que todavía no entraron al cauce', async ({ page }, testInfo) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'cycles-inicio.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(`.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    daddi r3, r0, 3
    halt
`),
  });
  await expect(page.locator('.file-name')).toContainText('cycles-inicio.s');

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  await expect(page.locator('.cycles-heading .hint')).toHaveText(
    'Ciclo actual 2 · últimas 2 instrucciones',
  );
  await expect(page.locator('.cycle-head')).toHaveText(['1', '2']);
  await expect(page.locator('.cycles-row')).toHaveCount(2);
  await expect(page.locator('.cycles-row').filter({ hasText: 'daddi   r3' })).toHaveCount(0);
});
