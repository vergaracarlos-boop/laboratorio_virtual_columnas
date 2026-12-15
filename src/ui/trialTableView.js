import { EXP_A_COLUMNS, EXP_B_COLUMNS, EXP_B_CSV_COLUMNS } from '../state/trialLog.js';
import { downloadCsvFile, serializeToCsv } from '../export/csvExporter.js';

/**
 * Vista de tabla de mediciones crudas (Experimento A y Experimento B)
 * con eliminación individual, limpieza y exportación directa a CSV.
 */
export function createTrialTableView(container, store) {
  function render() {
    const exp = store.state.activeTab;
    const isExpA = exp === 'expA';
    const columns = isExpA ? EXP_A_COLUMNS : EXP_B_COLUMNS;
    const rows = store.trialLog.getRecords(exp);
    const title = isExpA
      ? 'Tabla de mediciones — Experimento A (Dos barras rígidas)'
      : 'Tabla de mediciones — Experimento B (Columna circular maciza)';

    container.innerHTML = `
      <div class="log-header">
        <div class="log-title-group">
          <h2>${title}</h2>
          <span class="count-badge">${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}</span>
        </div>
        <div class="log-actions">
          <label class="delimiter-label">
            Separador CSV:
            <select id="csv-delimiter" class="delimiter-select">
              <option value="," ${store.state.csvDelimiter === ',' ? 'selected' : ''}>Coma (,)</option>
              <option value=";" ${store.state.csvDelimiter === ';' ? 'selected' : ''}>Punto y coma (;)</option>
            </select>
          </label>
          <button type="button" id="log-clear" class="btn btn-sm btn-danger" ${rows.length === 0 ? 'disabled' : ''}>
            Limpiar tabla
          </button>
          <button type="button" id="log-export" class="btn btn-sm btn-primary" ${rows.length === 0 ? 'disabled' : ''}>
            Exportar CSV
          </button>
        </div>
      </div>
      <div class="table-scroll" id="log-table-wrap"></div>
    `;

    const wrap = container.querySelector('#log-table-wrap');

    if (rows.length === 0) {
      wrap.innerHTML = `
        <p class="empty-table-msg">
          Aún no hay mediciones guardadas para este experimento. Ajusta el montaje, aplica carga gradualmente y pulsa
          <strong>Registrar medición</strong> para capturar datos para tu informe.
        </p>
      `;
    } else {
      const table = document.createElement('table');
      table.className = 'data-table';

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      for (const col of columns) {
        const th = document.createElement('th');
        th.textContent = col.label;
        if (col.key === 'material' || col.key === 'support') {
          th.className = 'text-cell';
        }
        headRow.appendChild(th);
      }
      const actionTh = document.createElement('th');
      actionTh.textContent = '';
      headRow.appendChild(actionTh);
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      for (const row of rows) {
        const tr = document.createElement('tr');
        for (const col of columns) {
          const td = document.createElement('td');
          td.textContent = String(row[col.key]);
          if (col.key === 'material' || col.key === 'support') {
            td.className = 'text-cell';
          }
          tr.appendChild(td);
        }

        const delTd = document.createElement('td');
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'row-delete-btn';
        delBtn.title = 'Eliminar medición';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => store.removeLogRecord(exp, row.id));
        delTd.appendChild(delBtn);
        tr.appendChild(delTd);

        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      wrap.appendChild(table);
    }

    container.querySelector('#csv-delimiter').addEventListener('change', (ev) => {
      store.setCsvDelimiter(ev.target.value);
    });

    container.querySelector('#log-clear').addEventListener('click', () => {
      store.clearLog(exp);
    });

    container.querySelector('#log-export').addEventListener('click', () => {
      const currentRows = store.trialLog.getRecords(exp);
      if (currentRows.length === 0) return;
      const exportColumns = isExpA ? EXP_A_COLUMNS : EXP_B_CSV_COLUMNS;
      const csv = serializeToCsv(exportColumns, currentRows, {
        delimiter: store.state.csvDelimiter,
        includeBom: true,
      });
      const filename = isExpA
        ? 'mediciones_expA_dos_barras.csv'
        : 'mediciones_expB_columnas.csv';
      downloadCsvFile(filename, csv);
    });
  }

  render();
  return { render };
}
