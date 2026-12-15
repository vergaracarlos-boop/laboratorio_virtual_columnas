import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvCell, serializeToCsv, UTF8_BOM } from '../src/export/csvExporter.js';
import { EXP_B_COLUMNS } from '../src/state/trialLog.js';

test('escapeCsvCell aplica formato RFC 4180 para delimitadores, comillas y saltos de línea', () => {
  assert.equal(escapeCsvCell('Acero A36', ','), 'Acero A36');
  assert.equal(escapeCsvCell('Nota, con coma', ','), '"Nota, con coma"');
  assert.equal(escapeCsvCell('Texto "entre comillas"', ','), '"Texto ""entre comillas"""');
  assert.equal(escapeCsvCell('a;b', ';'), '"a;b"');
  assert.equal(escapeCsvCell('a;b', ','), 'a;b');
});

test('serializeToCsv genera BOM UTF-8, encabezados SI y soporta delimitador coma y punto y coma', () => {
  const rows = [
    {
      index: 1,
      t_s: 1.5,
      material: 'Aluminio 6061-T6',
      E_GPa: 69,
      sigmaY_MPa: 276,
      support: 'Empotrado–Libre',
      d_mm: 20,
      L_m: 1.2,
      P_kN: 0.92,
      deltaLateral_mm: 14.5,
      axialShortening_mm: 0.125,
    },
  ];

  const csvComma = serializeToCsv(EXP_B_COLUMNS, rows, { delimiter: ',', includeBom: true });
  assert.ok(csvComma.startsWith(UTF8_BOM));
  const linesComma = csvComma.slice(1).trim().split('\r\n');
  assert.equal(linesComma.length, 2);
  assert.ok(linesComma[0].includes('#,t [s],Material,E [GPa],σY [MPa],Apoyo,d [mm],L [m],P [kN],δ lateral [mm],ΔL axial [mm]'));
  assert.ok(linesComma[1].includes('1,1.5,Aluminio 6061-T6,69,276,Empotrado–Libre,20,1.2,0.92,14.5,0.125'));

  const csvSemi = serializeToCsv(EXP_B_COLUMNS, rows, { delimiter: ';', includeBom: false });
  assert.equal(csvSemi.startsWith(UTF8_BOM), false);
  const linesSemi = csvSemi.trim().split('\r\n');
  assert.ok(linesSemi[0].includes('#;t [s];Material;E [GPa];σY [MPa];Apoyo;d [mm];L [m];P [kN];δ lateral [mm];ΔL axial [mm]'));
});
