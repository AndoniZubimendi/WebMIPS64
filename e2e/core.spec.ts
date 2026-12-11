import { expect, test } from './fixtures';
import {
  gotoApp,
  isMobileProject,
  loadExample,
  runAndWaitForHalt,
  showCode,
  showMachine,
  showMemory,
  showRegisters,
  showTerminal,
} from './helpers';

test('ejecuta el programa de bienvenida', async ({ page }) => {
  await gotoApp(page);

  await runAndWaitForHalt(page);
  await showTerminal(page);

  await expect(page.locator('.terminal-output')).toContainText('Hola WebMIPS64!');
});

test('al imprimir texto se activa la terminal en escritorio', async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo), 'En mobile no se cambia de pestaña automáticamente');
  await gotoApp(page);
  await runAndWaitForHalt(page);

  await expect(page.locator('.terminal-panel')).toBeVisible();
  await expect(page.locator('.terminal-output')).toContainText('Hola WebMIPS64!');
});

test('ensambla automáticamente al ejecutar tras editar el programa', async ({ page }) => {
  await gotoApp(page);

  const source = `.data
msg: .asciiz "Editado\\n"

.text
    lui     r3, 1
    daddi   r2, r0, msg
    sd      r2, 8(r3)
    daddi   r1, r0, 4
    sw      r1, 0(r3)
    halt
`;

  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(source);

  await runAndWaitForHalt(page);
  await showTerminal(page);
  await expect(page.locator('.terminal-output')).toContainText('Editado');
  await expect(page.locator('.terminal-output')).not.toContainText('Hola WebMIPS64!');
});

test('no ejecuta si el programa editado tiene errores de ensamblado', async ({ page }) => {
  await gotoApp(page);
  const cycles = page.locator('.statusline span').nth(1);

  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText('.text\n    instruccion_inexistente r1\n');

  await page.getByRole('button', { name: 'Final', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Error de ensamblado');
  await expect(page.getByText('Errores de ensamblado')).toBeVisible();
  await expect(cycles).toHaveText('0 ciclos');
});

test('reset ensambla los cambios pendientes antes de reiniciar', async ({ page }) => {
  await gotoApp(page);

  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText('.text\n    daddi r9, r0, 123\n    halt\n');

  await page.getByRole('button', { name: 'Resetear', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Reset');
  await showCode(page);
  await expect(page.locator('.code-panel')).toContainText('r9');
});

test('reset no reinicia si el programa editado tiene errores', async ({ page }) => {
  await gotoApp(page);
  const cycles = page.locator('.statusline span').nth(1);

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(cycles).not.toHaveText('0 ciclos');
  const afterStep = (await cycles.textContent()) ?? '';

  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText('.text\n    instruccion_inexistente r1\n');

  await page.getByRole('button', { name: 'Resetear', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Error de ensamblado');
  await expect(page.getByText('Errores de ensamblado')).toBeVisible();
  await expect(cycles).toHaveText(afterStep);
});

test('ciclo, +N ciclos y máquina del tiempo', async ({ page }) => {
  await gotoApp(page);

  const cycles = page.locator('.statusline span').nth(1);
  await expect(cycles).toHaveText('0 ciclos');

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(cycles).not.toHaveText('0 ciclos');
  const afterStep = (await cycles.textContent()) ?? '';

  await page.getByRole('button', { name: /^\+\d+ Ciclos$/ }).click();
  await expect(cycles).not.toHaveText(afterStep);

  await page.getByRole('button', { name: 'Ciclo anterior', exact: true }).click();
  await expect(page.locator('.status-pill')).toContainText('Ciclo');

  await page.getByRole('button', { name: 'Ciclo siguiente', exact: true }).click();
  await expect(page.locator('.status-pill')).toContainText('Ciclo');

  const slider = page.getByLabel('Posición en el historial');
  await expect(slider).toBeEnabled();
  await slider.evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = '0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('.status-pill')).toContainText('Ciclo');
});

test('alterna breakpoints desde la vista de código', async ({ page }) => {
  await gotoApp(page);
  await showCode(page);

  const breakpoint = page.locator('.code-bp').first();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'false');
  await breakpoint.click();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'true');
  await breakpoint.click();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'false');
});

test('lee entrada de terminal y la imprime', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'eco');

  await page.getByRole('button', { name: 'Final', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Esperando entrada', {
    timeout: 20_000,
  });

  await showTerminal(page);
  const input = page.getByLabel('Valor');
  await input.fill('42');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();

  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });
  await expect(page.locator('.terminal-output')).toContainText('42');
});

test('muestra registros y memoria después de ejecutar', async ({ page }, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await showRegisters(page, testInfo);
  await expect(page.getByRole('button', { name: 'Registros enteros' })).toBeVisible();
  const a0 = page.locator('.reg-row').filter({ hasText: '$a0' });
  await expect(a0).toContainText('000000000000000f');

  await showMemory(page, testInfo);
  await expect(page.locator('.mem-row').first()).toBeVisible();
  if (isMobileProject(testInfo)) {
    await expect(page.getByRole('checkbox', { name: 'Solo escritas' })).toBeVisible();
  }
});

test('separa la vista de ciclos de la de pipeline', async ({ page }, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  await expect(page.locator('.cycles-view')).toBeVisible();
  await expect(page.locator('.pipeline-svg')).toHaveCount(0);

  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await expect(page.locator('.pipeline-svg')).toBeVisible();
  await expect(page.locator('.cycles-view')).toHaveCount(0);
});

test('mantiene los colores del pipeline al avanzar con esa vista fija', async ({
  page,
}, testInfo) => {
  await gotoApp(page);
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();

  await expect(page.locator('.pipeline-svg rect[fill="#ffff00"]')).toHaveCount(1);
  await expect(page.locator('.pipeline-svg title').filter({ hasText: /^IF: .+ @ 0x/ })).toHaveCount(
    1,
  );
});

test('no superpone las celdas de ciclos a la columna de instrucciones', async ({
  page,
}, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  const view = page.locator('.cycles-view');
  await expect(view).toBeVisible();
  await expect(page.locator('.cycle-cell').first()).toBeVisible();

  const dimensions = await view.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);

  await view.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });

  // Al desplazar el historial, alguna celda queda debajo de la columna
  // sticky de instrucciones. El elemento que se pinta arriba en ese punto
  // no debe ser una celda de ciclo.
  const result = await page.evaluate(() => {
    const container = document.querySelector('.cycles-view');
    if (!container) return { overlaps: 0, covered: false };

    const labels = [...container.querySelectorAll('.cycles-label')]
      .map((label) => label.getBoundingClientRect())
      .filter((rect) => rect.top < window.innerHeight && rect.bottom > 0);
    const cells = [...container.querySelectorAll('.cycle-cell')].map((cell) =>
      cell.getBoundingClientRect(),
    );

    let overlaps = 0;
    let covered = false;
    for (const label of labels) {
      for (const cell of cells) {
        const left = Math.max(label.left, cell.left);
        const right = Math.min(label.right, cell.right);
        const top = Math.max(label.top, cell.top);
        const bottom = Math.min(label.bottom, cell.bottom);
        if (left >= right || top >= bottom) continue;

        overlaps += 1;
        const painted = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        if (painted?.closest('.cycle-cell')) covered = true;
      }
    }

    return { overlaps, covered };
  });

  expect(result.overlaps, 'Debe haber celdas debajo de la columna sticky').toBeGreaterThan(0);
  expect(result.covered, 'Una celda de ciclo tapa la instrucción al hacer scroll').toBe(false);
});
