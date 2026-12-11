//
//  dashboard.ts
//  Panel de Indicadores de NetVisitors — Inspirado en TraceIndicators (Custody Web)
//
import { getDashboardMetrics, getActiveVisitors, getActiveVisitorsCount, getFilterEntityData } from "../../endpoints.js";
import { createDashboardPdf } from "../../exportFiles/createDashboardPdf.js";
export class Dashboard {
    constructor() {
        this.interfaceContainer = document.getElementById('datatable-container');
        this.dashboardContainer = document.createElement('div');
        this.currentPeriod = 'TODAY';
        this.selectedCitadelId = '';
        this.selectedDepartmentId = '';
        this.selectedLabel = 'Todas las Sedes / Departamentos';
        this.chartsMap = {};
        this.cachedActiveVisitors = [];
        // Paginación para Personas en Instalaciones (Siguen Adentro)
        this.activeVisitorsOffset = 0;
        this.activeVisitorsLimit = 20;
        this.activeVisitorsTotalInFacility = 0;
        this.activeVisitorsSearchTimeout = null;
        // Paginación y Lista Servidor para el Modal de Selección de Sede / Departamento
        this.modalDeptsOffset = 0;
        this.modalDeptsLimit = 8;
        this.modalDeptsSearchTimeout = null;
    }
    render() {
        this.dashboardContainer.classList.add('trace-indicators-page');
        this.dashboardContainer.setAttribute('id', 'dashboard-container');
        this.interfaceContainer.innerHTML = "";
        this.interfaceContainer.appendChild(this.dashboardContainer);
        this.interface(this.dashboardContainer);
        // @ts-ignore
        if (window.feather) {
            // @ts-ignore
            feather.replace();
        }
    }
    interface(container) {
        container.innerHTML = `
      <header class="trace-indicators-header">
        <div>
          <p class="trace-indicators-eyebrow">ANÁLISIS OPERATIVO</p>
          <h1 id="trace-indicators-title">Indicadores NetVisitors</h1>
          <p>Consulte el desempeño de visitas, tiempos de permanencia, asistencia, novedades y rondas.</p>
        </div>
        <div class="trace-indicators-actions">
          <div class="period_buttons_group">
            <button type="button" class="btn btn_secondary btn_period trace-period-active" id="period-today-btn">
              <i class="fa-solid fa-calendar-day margin_r_8"></i>Hoy
            </button>
            <button type="button" class="btn btn_secondary btn_period" id="period-7days-btn">
              <i class="fa-solid fa-calendar-week margin_r_8"></i>7 Días
            </button>
            <button type="button" class="btn btn_secondary btn_period" id="period-30days-btn">
              <i class="fa-solid fa-calendar-days margin_r_8"></i>30 Días
            </button>
          </div>

          <button type="button" class="btn btn_secondary btn_wicon" id="btn-open-department-modal">
            <i class="fa-solid fa-building color_primary margin_r_8"></i>
            <span id="selected-department-label">${this.selectedLabel}</span>
            <i class="fa-solid fa-chevron-down margin_l_8"></i>
          </button>

          <button type="button" class="btn btn_secondary btn_wicon" id="trace-indicators-refresh">
            <i class="fa-solid fa-rotate"></i>Actualizar
          </button>
          <button type="button" class="btn btn_secondary btn_wicon" id="trace-indicators-pdf">
            <i class="fa-solid fa-file-pdf"></i>Descargar PDF
          </button>
        </div>
      </header>

      <!-- MODAL DE SELECCIÓN DE SEDE / DEPARTAMENTO CON BÚSQUEDA Y PAGINACIÓN -->
      <div id="department-modal" class="trace-modal-backdrop hidden">
        <div class="trace-modal-container">
          <header class="trace-modal-header">
            <h3><i class="fa-solid fa-building color_primary margin_r_8"></i>Seleccionar Sede / Departamento</h3>
            <button type="button" class="trace-modal-close" id="btn-close-dept-modal">&times;</button>
          </header>

          <div class="trace-modal-body">
            <div class="search_input_wrapper margin_b_16">
              <input type="text" id="dept-modal-search" placeholder="Buscar sede o departamento por nombre..." class="trace-table-search width_100" />
            </div>

            <ul class="trace-dept-list" id="dept-modal-list">
              <li class="dept-item dept-item-active" data-type="all" data-id="">
                <span><i class="fa-solid fa-globe margin_r_8"></i>Todas las Sedes / Departamentos</span>
              </li>
            </ul>

            <div class="trace-table-pagination margin_t_16">
              <span id="dept-modal-page-info" class="pagination_info">Mostrando 0 - 0</span>
              <div class="pagination_controls">
                <button type="button" class="btn btn_secondary btn_period margin_r_4" id="btn-dept-prev" disabled>
                  <i class="fa-solid fa-chevron-left margin_r_4"></i> Anterior
                </button>
                <button type="button" class="btn btn_secondary btn_period" id="btn-dept-next" disabled>
                  Siguiente <i class="fa-solid fa-chevron-right margin_l_4"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="trace-indicators-status" class="trace-indicators-status" role="status">
        <i class="fa-solid fa-circle-info"></i>
        <span id="trace-status-text">Cargando indicadores...</span>
      </div>

      <div id="trace-indicators-content">
        <!-- KPI STRIP (5 TARJETAS CONECTADAS) -->
        <section class="trace-kpi-strip" aria-label="Resumen operativo">
          <article class="trace-kpi">
            <span>Visitas Totales</span>
            <strong id="kpi-visits-total">0</strong>
            <small id="kpi-visits-detail">Anterior: 0 · <b id="kpi-visits-pct">0%</b></small>
          </article>
          <article class="trace-kpi">
            <span>Origen de Ingreso</span>
            <strong id="kpi-origin-main">0 QR</strong>
            <small id="kpi-origin-detail">QR: 0 (0%) · Garita: 0 (0%)</small>
          </article>
          <article class="trace-kpi">
            <span>Tiempo Promedio</span>
            <strong id="kpi-avg-time">0 min</strong>
            <small id="kpi-avg-detail">Máx: 0 min · Total: 0 hrs</small>
          </article>
          <article class="trace-kpi">
            <span>Pico de Ingresos</span>
            <strong id="kpi-peak-label">--</strong>
            <small id="kpi-peak-count">0 ingresos</small>
          </article>
          <article class="trace-kpi trace-kpi-alert">
            <span>Siguen Adentro</span>
            <strong id="kpi-inside-total">0</strong>
            <small id="kpi-inside-detail">QR: <b id="kpi-inside-qr">0</b> · Garita: <b id="kpi-inside-garita">0</b> · Alertas: <b id="kpi-inside-over8" class="text_warning">0 >8h</b> · <b id="kpi-inside-over24" class="text_danger">0 >24h</b></small>
          </article>
        </section>

        <!-- SECCIÓN 1: OPERACIÓN E INGRESOS -->
        <section class="trace-dashboard-section">
          <div class="trace-section-heading">
            <h2>Operación e Ingresos</h2>
            <p>Volumen, origen y estados en el período.</p>
          </div>

          <article class="trace-panel trace-panel--hero margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3>Ingresos: QR vs Registro en Garita</h3>
                <p>Distribución temporal de ingresos por código QR y registro manual en garita.</p>
              </div>
            </div>
            <div class="trace-chart">
              <canvas id="chart-origin-series"></canvas>
            </div>
          </article>

          <div class="trace-dashboard-grid trace-dashboard-grid--two margin_t_16">
            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Estado de los Ingresos</h3>
                  <p>Proporción por estado de visitas en el período.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-ingress-state"></canvas>
              </div>
            </article>

            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Duración por Rangos de Tiempo</h3>
                  <p>Permanencia de las visitas finalizadas.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-duration-ranges"></canvas>
              </div>
            </article>
          </div>

        </section>

        <!-- SECCIÓN 2: AFLUENCIA Y PROVEEDORES -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Afluencia y Proveedores</h2>
            <p>Comportamiento por día de la semana y categorías de proveedores.</p>
          </div>

          <div class="trace-dashboard-grid trace-dashboard-grid--two margin_t_16">
            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Visitas por Día de la Semana</h3>
                  <p>Distribución Lunes a Domingo resaltando el día de mayor afluencia.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-days-week"></canvas>
              </div>
            </article>

            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Tipos de Proveedor (Etiquetas)</h3>
                  <p>Ingresos y tiempo de permanencia por categoría.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-provider-tags"></canvas>
              </div>
            </article>
          </div>
        </section>

        <!-- SECCIÓN 3: ASISTENCIA, NOVEDADES Y RONDAS -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Asistencia, Novedades y Rondas</h2>
            <p>Métricas operativas de usuarios, eventos y rutinas realizadas.</p>
          </div>

          <div class="trace-dashboard-grid trace-dashboard-grid--three margin_t_16">
            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3><i class="fa-solid fa-bell margin_r_8 color_primary"></i>Novedades</h3>
                  <p>Reportes generados en el período.</p>
                </div>
              </div>
              <div class="trace-sec-body margin_t_16">
                <div class="sec_stat">
                  <strong id="sec-novedades-total">0</strong>
                  <span>Total Reportadas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-novedades-avg">0</strong>
                  <span>Promedio / Día</span>
                </div>
              </div>
            </article>

            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3><i class="fa-solid fa-user-check margin_r_8 color_primary"></i>Asistencia Clientes y Empleados</h3>
                  <p>Marcaciones de entrada y salida.</p>
                </div>
              </div>
              <div class="trace-sec-body margin_t_16">
                <div class="sec_stat">
                  <strong id="sec-asistencia-in">0</strong>
                  <span>Entradas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-asistencia-out">0</strong>
                  <span>Salidas</span>
                </div>
              </div>
            </article>

            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3><i class="fa-solid fa-route margin_r_8 color_primary"></i>Rondas Realizadas</h3>
                  <p>Ejecución de rutinas y puntos.</p>
                </div>
              </div>
              <div class="trace-sec-body margin_t_16">
                <div class="sec_stat">
                  <strong id="sec-rondas-total">0</strong>
                  <span>Rondas Ejecutadas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-rondas-points">0</strong>
                  <span>Puntos / Rutinas</span>
                </div>
              </div>
              <div class="trace-sec-footer margin_t_12" id="sec-rondas-top3">
                <small>Top Puntos: Sin registros</small>
              </div>
              <div class="trace-sec-footer" id="sec-rondas-last">
                <small>Última ronda: --</small>
              </div>
            </article>
          </div>

          <article class="trace-panel trace-panel--hero margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3>Rondas por período</h3>
                <p>Distribución temporal de las rondas ejecutadas.</p>
              </div>
            </div>
            <div class="trace-chart">
              <canvas id="chart-rounds-series"></canvas>
            </div>
          </article>
        </section>

        <!-- SECCIÓN 4: PERSONAS QUE SIGUEN ADENTRO -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Personas en Instalaciones</h2>
            <p>Listado en tiempo real de visitantes que siguen adentro sin registro de salida.</p>
          </div>

          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading align-center">
              <h3><i class="fa-solid fa-users-rectangle margin_r_8"></i> Siguen Adentro Ahora</h3>
              <div class="search_input_wrapper">
                <input type="text" id="active-visitors-search" placeholder="Buscar por DNI o Nombre..." class="trace-table-search" />
              </div>
            </div>

            <div class="trace-operator-table margin_t_16">
              <table>
                <thead>
                  <tr>
                    <th>DNI</th>
                    <th>Nombre Completo</th>
                    <th>Origen</th>
                    <th>Ingreso</th>
                    <th>Sede / Depto</th>
                    <th>Autorizado por</th>
                    <th>Horas Adentro</th>
                    <th>Estado / Alerta</th>
                  </tr>
                </thead>
                <tbody id="active-visitors-tbody">
                  <tr><td colspan="8" class="text-center">Cargando visitantes...</td></tr>
                </tbody>
              </table>
            </div>

            <!-- CONTROLES DE PAGINACIÓN -->
            <div class="trace-table-pagination margin_t_16">
              <div class="pagination_info">
                <span id="active-visitors-page-info">Mostrando 0 - 0</span>
              </div>
              <div class="pagination_controls">
                <label for="active-visitors-limit-select">Filas por página:</label>
                <select id="active-visitors-limit-select" class="trace-select-filter margin_r_8">
                  <option value="10">10</option>
                  <option value="20" selected>20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
                <button type="button" class="btn btn_secondary btn_period margin_r_4" id="btn-active-prev" disabled>
                  <i class="fa-solid fa-chevron-left margin_r_4"></i> Anterior
                </button>
                <button type="button" class="btn btn_secondary btn_period" id="btn-active-next" disabled>
                  Siguiente <i class="fa-solid fa-chevron-right margin_l_4"></i>
                </button>
              </div>
            </div>
          </article>
        </section>
      </div>
    `;
        this.setupEventListeners();
        this.loadSedeOptions();
        this.loadDashboardData();
    }
    setupEventListeners() {
        const periodButtons = [
            { id: 'period-today-btn', code: 'TODAY' },
            { id: 'period-7days-btn', code: 'DAYS_7' },
            { id: 'period-30days-btn', code: 'DAYS_30' }
        ];
        periodButtons.forEach(btnInfo => {
            const btn = document.getElementById(btnInfo.id);
            if (btn) {
                btn.addEventListener('click', () => {
                    periodButtons.forEach(b => {
                        const el = document.getElementById(b.id);
                        if (el)
                            el.classList.remove('trace-period-active');
                    });
                    btn.classList.add('trace-period-active');
                    this.currentPeriod = btnInfo.code;
                    this.loadDashboardData();
                });
            }
        });
        const refreshBtn = document.getElementById('trace-indicators-refresh');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadDashboardData();
            });
        }
        const pdfBtn = document.getElementById('trace-indicators-pdf');
        if (pdfBtn) {
            pdfBtn.addEventListener('click', () => {
                this.downloadPdf();
            });
        }
        // Modal de Selección de Sede / Departamento
        const openModalBtn = document.getElementById('btn-open-department-modal');
        const closeModalBtn = document.getElementById('btn-close-dept-modal');
        const deptModal = document.getElementById('department-modal');
        if (openModalBtn && deptModal) {
            openModalBtn.addEventListener('click', () => {
                deptModal.classList.remove('hidden');
                this.modalDeptsOffset = 0;
                const searchInput = document.getElementById('dept-modal-search');
                if (searchInput) {
                    searchInput.value = '';
                    searchInput.focus();
                }
                this.fetchDepartmentsPage('');
            });
        }
        if (closeModalBtn && deptModal) {
            closeModalBtn.addEventListener('click', () => {
                deptModal.classList.add('hidden');
                const searchInput = document.getElementById('dept-modal-search');
                if (searchInput)
                    searchInput.value = '';
            });
        }
        if (deptModal) {
            deptModal.addEventListener('click', (e) => {
                if (e.target === deptModal) {
                    deptModal.classList.add('hidden');
                    const searchInput = document.getElementById('dept-modal-search');
                    if (searchInput)
                        searchInput.value = '';
                }
            });
        }
        const modalSearchInput = document.getElementById('dept-modal-search');
        if (modalSearchInput) {
            modalSearchInput.addEventListener('input', () => {
                if (this.modalDeptsSearchTimeout)
                    clearTimeout(this.modalDeptsSearchTimeout);
                this.modalDeptsSearchTimeout = setTimeout(() => {
                    this.modalDeptsOffset = 0;
                    this.fetchDepartmentsPage(modalSearchInput.value);
                }, 300);
            });
        }
        const btnDeptPrev = document.getElementById('btn-dept-prev');
        if (btnDeptPrev) {
            btnDeptPrev.addEventListener('click', () => {
                if (this.modalDeptsOffset > 0) {
                    this.modalDeptsOffset = Math.max(0, this.modalDeptsOffset - this.modalDeptsLimit);
                    const searchInput = document.getElementById('dept-modal-search');
                    this.fetchDepartmentsPage(searchInput ? searchInput.value : '');
                }
            });
        }
        const btnDeptNext = document.getElementById('btn-dept-next');
        if (btnDeptNext) {
            btnDeptNext.addEventListener('click', () => {
                this.modalDeptsOffset += this.modalDeptsLimit;
                const searchInput = document.getElementById('dept-modal-search');
                this.fetchDepartmentsPage(searchInput ? searchInput.value : '');
            });
        }
        const activeSearchInput = document.getElementById('active-visitors-search');
        if (activeSearchInput) {
            activeSearchInput.addEventListener('input', () => {
                if (this.activeVisitorsSearchTimeout)
                    clearTimeout(this.activeVisitorsSearchTimeout);
                this.activeVisitorsSearchTimeout = setTimeout(() => {
                    this.activeVisitorsOffset = 0;
                    this.loadActiveVisitorsData();
                }, 300);
            });
        }
        // Controles de Paginación de Visitantes Activos
        const prevBtn = document.getElementById('btn-active-prev');
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.activeVisitorsOffset > 0) {
                    this.activeVisitorsOffset = Math.max(0, this.activeVisitorsOffset - this.activeVisitorsLimit);
                    this.loadActiveVisitorsData();
                }
            });
        }
        const nextBtn = document.getElementById('btn-active-next');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.activeVisitorsOffset += this.activeVisitorsLimit;
                this.loadActiveVisitorsData();
            });
        }
        const limitSelect = document.getElementById('active-visitors-limit-select');
        if (limitSelect) {
            limitSelect.addEventListener('change', () => {
                this.activeVisitorsLimit = parseInt(limitSelect.value, 10) || 20;
                this.activeVisitorsOffset = 0;
                this.loadActiveVisitorsData();
            });
        }
    }
    renderExportLoadingDialog(title = "GENERANDO REPORTE PDF") {
        let container = (document.getElementById('dialog-container') || document.getElementById('app-dialogs'));
        if (!container) {
            container = document.createElement('div');
            container.id = 'app-dialogs';
            document.body.appendChild(container);
        }
        container.style.display = 'block';
        container.innerHTML = `
      <div class="dialog_content" id="dialog-content">
        <div class="dialog">
          <style>
            .export-progress-container { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 12px 0 8px; }
            .export-progress-circle-svg { width: 110px; height: 110px; }
            .export-progress-bg { fill: none; stroke: #e9eaef; stroke-width: 10; }
            .export-progress-fg { fill: none; stroke: #6366f1; stroke-width: 10; stroke-linecap: round; stroke-dasharray: 314.16; stroke-dashoffset: 314.16; transition: stroke-dashoffset 0.3s ease; }
            .export-progress-text { fill: #26233a; font-size: 20px; font-weight: 700; text-anchor: middle; }
            .export-status-title { color: #26233a; font-size: 14px; font-weight: 600; margin-bottom: 4px; text-align: center; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .export-status-detail { color: #706f8e; font-size: 12px; font-weight: 400; text-align: center; white-space: pre-line; }
          </style>
          <div class="dialog_container padding_8" style="width: 320px; background: #ffffff; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.25);">
            <div class="dialog_header" style="display: flex; justify-content: center; padding: 12px 16px 0;">
              <h2 style="font-size: 15px; color: #26233a; font-weight: 700; letter-spacing: 0.5px;">${title}</h2>
            </div>
            <div class="dialog_message padding_8">
              <div class="export-progress-container">
                <svg class="export-progress-circle-svg" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" class="export-progress-bg" />
                  <circle cx="60" cy="60" r="50" class="export-progress-fg" transform="rotate(-90 60 60)" id="progress-circle-fg" />
                  <text x="60" y="67" class="export-progress-text" id="progress-circle-text">0%</text>
                </svg>
                <div class="export-status-title" id="modal-subtitle">Espere un momento...</div>
                <div class="export-status-detail" id="modal-message">Iniciando reporte...</div>
              </div>
            </div>
            <div class="dialog_footer" style="display: flex; justify-content: center; padding: 12px;">
              <button class="btn btn_secondary" id="cancel">Cancelar</button>
            </div>
          </div>
        </div>
      </div>
    `;
        const subtitleModal = document.getElementById("modal-subtitle");
        const messageModal = document.getElementById("modal-message");
        const progressCircleFg = document.getElementById("progress-circle-fg");
        const progressCircleText = document.getElementById("progress-circle-text");
        const update = (percent, subtitle, message, instant = false) => {
            const roundedPercent = Math.min(Math.max(Math.round(percent), 0), 100);
            if (subtitleModal)
                subtitleModal.innerText = subtitle;
            if (messageModal)
                messageModal.innerText = message;
            if (progressCircleText)
                progressCircleText.textContent = `${roundedPercent}%`;
            if (progressCircleFg) {
                if (instant)
                    progressCircleFg.style.transition = 'none';
                progressCircleFg.style.strokeDashoffset = `${314.16 * (1 - roundedPercent / 100)}`;
            }
        };
        const close = () => {
            if (container) {
                container.style.display = 'none';
                container.innerHTML = '';
            }
        };
        const waitForPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        const updateAndPaint = async (percent, subtitle, message, instant = false) => {
            update(percent, subtitle, message, instant);
            await waitForPaint();
        };
        const completeAndClose = async (subtitle, message) => {
            await updateAndPaint(100, subtitle, message, true);
            await waitForPaint();
            close();
        };
        return {
            cancelButton: document.getElementById('cancel'),
            completeAndClose,
            close,
            update,
            updateAndPaint
        };
    }
    async downloadPdf() {
        const button = document.getElementById("trace-indicators-pdf");
        if (!button)
            return;
        const dialog = this.renderExportLoadingDialog("GENERANDO REPORTE PDF");
        button.disabled = true;
        if (dialog.cancelButton) {
            dialog.cancelButton.addEventListener("click", () => dialog.close());
        }
        try {
            await dialog.updateAndPaint(18, "Preparando reporte...", "Consultando los indicadores del período.", true);
            const customerId = localStorage.getItem('customer_id') || undefined;
            const [metrics, activeVisitorsCount] = await Promise.all([
                getDashboardMetrics(this.currentPeriod, customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined),
                500 /*getActiveVisitorsCount(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined)*/
            ]);
            const activeVisitors = [];
            let offset = 0;
            while (offset < activeVisitorsCount) {
                const page = await getActiveVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, offset, Math.min(500, activeVisitorsCount - offset));
                if (!Array.isArray(page)) {
                    throw new Error("La respuesta de visitantes activos no es válida.");
                }
                if (page.length === 0)
                    break;
                activeVisitors.push(...page);
                offset += page.length;
                await dialog.updateAndPaint(18 + Math.round((offset / Math.max(activeVisitorsCount, 1)) * 35), "Descargando visitantes...", `Descargados ${offset} de ${activeVisitorsCount} visitantes.`);
            }
            await dialog.updateAndPaint(60, "Generando documento vectorial...", "Construyendo tablas, tarjetas y métricas en PDF.");
            const labelPeriod = this.currentPeriod === 'TODAY' ? 'Hoy' : (this.currentPeriod === 'DAYS_7' ? '7 Días' : '30 Días');
            await createDashboardPdf({
                metrics: metrics || {},
                activeVisitors: activeVisitors || [],
                periodLabel: labelPeriod,
                sedeLabel: this.selectedLabel
            });
            await dialog.completeAndClose("Reporte listo", "La descarga del archivo PDF ha finalizado.");
        }
        catch (error) {
            dialog.close();
            console.error("Error al exportar PDF:", error);
            this.setStatus("No se pudo generar el PDF. Revise la conexión e intente nuevamente.", true);
        }
        finally {
            button.disabled = false;
        }
    }
    async loadSedeOptions() {
        this.modalDeptsOffset = 0;
        await this.fetchDepartmentsPage();
    }
    async fetchDepartmentsPage(query = '') {
        try {
            const customerId = localStorage.getItem('customer_id');
            if (!customerId)
                return;
            const conditions = [
                { "property": "customer.id", "operator": "=", "value": `${customerId}` }
            ];
            if (query && query.trim()) {
                conditions.push({
                    "property": "name",
                    "operator": "contains",
                    "value": query.trim()
                });
            }
            const rawPayload = JSON.stringify({
                "filter": {
                    "conditions": conditions
                },
                "limit": this.modalDeptsLimit,
                "offset": this.modalDeptsOffset,
                "sort": "name"
            });
            const listEl = document.getElementById('dept-modal-list');
            if (listEl) {
                listEl.innerHTML = `<li class="dept-item"><span class="text-center">Cargando departamentos...</span></li>`;
            }
            const departments = await getFilterEntityData("Department", rawPayload);
            if (Array.isArray(departments)) {
                this.renderModalDeptsList(departments);
            }
            else {
                this.renderModalDeptsList([]);
            }
        }
        catch (e) {
            console.warn("Error al consultar la página de departamentos del servidor", e);
            this.renderModalDeptsList([]);
        }
    }
    renderModalDeptsList(pageItems) {
        const listEl = document.getElementById('dept-modal-list');
        const pageInfo = document.getElementById('dept-modal-page-info');
        const btnPrev = document.getElementById('btn-dept-prev');
        const btnNext = document.getElementById('btn-dept-next');
        if (!listEl)
            return;
        let html = `
      <li class="dept-item ${(!this.selectedCitadelId && !this.selectedDepartmentId) ? 'dept-item-active' : ''}" data-type="all" data-id="" data-name="Todas las Sedes / Departamentos">
        <span><i class="fa-solid fa-globe margin_r_8"></i>Todas las Sedes / Departamentos</span>
      </li>
    `;
        pageItems.forEach(item => {
            const isSelected = (item.id === this.selectedDepartmentId);
            const deptName = item.name || item.description || 'Departamento';
            html += `
        <li class="dept-item ${isSelected ? 'dept-item-active' : ''}" data-type="department" data-id="${item.id}" data-name="${deptName}">
          <span><i class="fa-solid fa-door-open margin_r_8"></i>${deptName}</span>
          ${isSelected ? '<i class="fa-solid fa-check"></i>' : ''}
        </li>
      `;
        });
        listEl.innerHTML = html;
        // Event Listeners para selección
        const deptItems = listEl.querySelectorAll('.dept-item');
        deptItems.forEach(el => {
            el.addEventListener('click', () => {
                const type = el.getAttribute('data-type');
                const id = el.getAttribute('data-id') || '';
                const name = el.getAttribute('data-name') || 'Todas las Sedes / Departamentos';
                this.selectedCitadelId = '';
                this.selectedDepartmentId = type === 'department' ? id : '';
                this.selectedLabel = name;
                const labelEl = document.getElementById('selected-department-label');
                if (labelEl)
                    labelEl.textContent = name;
                const modal = document.getElementById('department-modal');
                if (modal)
                    modal.classList.add('hidden');
                this.activeVisitorsOffset = 0;
                this.loadDashboardData();
            });
        });
        // Actualizar Paginación
        const countOnPage = pageItems.length;
        const startNum = countOnPage > 0 ? this.modalDeptsOffset + 1 : 0;
        const endNum = this.modalDeptsOffset + countOnPage;
        if (pageInfo) {
            pageInfo.textContent = `Mostrando ${startNum} - ${endNum}`;
        }
        if (btnPrev) {
            btnPrev.disabled = this.modalDeptsOffset === 0;
        }
        if (btnNext) {
            btnNext.disabled = countOnPage < this.modalDeptsLimit;
        }
    }
    setStatus(text, isError = false) {
        const statusBox = document.getElementById('trace-indicators-status');
        const statusText = document.getElementById('trace-status-text');
        if (statusBox && statusText) {
            statusText.textContent = text;
            if (isError) {
                statusBox.classList.add('is-error');
            }
            else {
                statusBox.classList.remove('is-error');
            }
        }
    }
    async loadDashboardData() {
        const customerId = localStorage.getItem('customer_id') || undefined;
        this.setStatus("Cargando indicadores del período...");
        try {
            const metrics = await getDashboardMetrics(this.currentPeriod, customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined);
            if (metrics) {
                this.renderKpiCards(metrics);
                this.renderCharts(metrics);
                this.renderSecondaryKpis(metrics);
            }
            await this.loadActiveVisitorsData();
            const labelPeriod = this.currentPeriod === 'TODAY' ? 'Hoy' : (this.currentPeriod === 'DAYS_7' ? '7 Días' : '30 Días');
            this.setStatus(`Período ${labelPeriod} (GMT-5 Ecuador) · Datos actualizados.`);
        }
        catch (err) {
            console.error("Error al cargar datos del dashboard:", err);
            this.setStatus("Error al consultar los indicadores del servidor.", true);
        }
    }
    async loadActiveVisitorsData() {
        const customerId = localStorage.getItem('customer_id') || undefined;
        const searchInput = document.getElementById('active-visitors-search');
        const searchQuery = searchInput ? searchInput.value.trim() : undefined;
        try {
            const [activeVisitors, totalCount] = await Promise.all([
                getActiveVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, this.activeVisitorsOffset, this.activeVisitorsLimit, searchQuery),
                getActiveVisitorsCount(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, searchQuery).catch(() => 0)
            ]);
            if (Array.isArray(activeVisitors)) {
                this.cachedActiveVisitors = activeVisitors;
                this.activeVisitorsTotalInFacility = typeof totalCount === 'number' ? totalCount : 0;
                this.renderActiveVisitorsTable(activeVisitors);
            }
        }
        catch (e) {
            console.warn("Error al cargar la página de visitantes activos", e);
        }
    }
    renderKpiCards(data) {
        // Tarjeta 1: Visitas Totales
        const vCard = data.visitsCard || {};
        const vTotal = document.getElementById('kpi-visits-total');
        if (vTotal)
            vTotal.textContent = `${vCard.total || 0}`;
        const vDetail = document.getElementById('kpi-visits-detail');
        if (vDetail) {
            const pct = vCard.percentageChange || 0;
            const colorClass = pct >= 0 ? 'text_success' : 'text_danger';
            vDetail.innerHTML = `Anterior: ${vCard.previousTotal || 0} · <b class="${colorClass}">${pct >= 0 ? '+' : ''}${pct}%</b>`;
        }
        // Tarjeta 2: Origen Ingreso
        const oCard = data.originCard || {};
        const oMain = document.getElementById('kpi-origin-main');
        if (oMain)
            oMain.textContent = `${oCard.qrCount || 0} QR`;
        const oDetail = document.getElementById('kpi-origin-detail');
        if (oDetail)
            oDetail.textContent = `QR: ${oCard.qrCount || 0} (${oCard.qrPercentage || 0}%) · Garita: ${oCard.garitaCount || 0} (${oCard.garitaPercentage || 0}%)`;
        // Tarjeta 3: Tiempo Promedio
        const tCard = data.averageTimeCard || {};
        const avgVal = document.getElementById('kpi-avg-time');
        if (avgVal)
            avgVal.textContent = `${tCard.averageMinutes || 0} min`;
        const avgDetail = document.getElementById('kpi-avg-detail');
        if (avgDetail)
            avgDetail.textContent = `Máx: ${tCard.maxMinutes || 0} min · Total: ${tCard.totalHours || 0} hrs`;
        // Tarjeta 4: Día / Hora Pico
        const pCard = data.peakTimeCard || {};
        const peakLbl = document.getElementById('kpi-peak-label');
        if (peakLbl)
            peakLbl.textContent = `${pCard.peakLabel || '--'}`;
        const peakCnt = document.getElementById('kpi-peak-count');
        if (peakCnt)
            peakCnt.textContent = `${pCard.peakCount || 0} ingresos en el pico`;
        // Tarjeta 5: Siguen Adentro Ahora
        const iCard = data.insideNowCard || {};
        const inTotal = document.getElementById('kpi-inside-total');
        if (inTotal)
            inTotal.textContent = `${iCard.totalInside || 0}`;
        const inQr = document.getElementById('kpi-inside-qr');
        if (inQr)
            inQr.textContent = `${iCard.qrInside || 0}`;
        const inGarita = document.getElementById('kpi-inside-garita');
        if (inGarita)
            inGarita.textContent = `${iCard.garitaInside || 0}`;
        const in8h = document.getElementById('kpi-inside-over8');
        if (in8h)
            in8h.textContent = `${iCard.over8Hours || 0} >8h`;
        const in24h = document.getElementById('kpi-inside-over24');
        if (in24h)
            in24h.textContent = `${iCard.over24Hours || 0} >24h`;
    }
    renderCharts(data) {
        const percentage = (value, total) => total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
        // 1. Ingresos QR vs Garita
        const originSeries = data.ingressOriginChart || [];
        const originLabels = originSeries.map((x) => x.label);
        const qrData = originSeries.map((x) => x.qrCount);
        const garitaData = originSeries.map((x) => x.garitaCount);
        this.createOrUpdateChart('chart-origin-series', 'bar', {
            labels: originLabels,
            datasets: [
                { label: 'QR (Cliente/Empleado)', data: qrData, backgroundColor: '#6366f1' },
                { label: 'Registro en garita (Guardia)', data: garitaData, backgroundColor: '#2f9b7e' }
            ]
        }, {
            scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } },
            plugins: {
                tooltip: {
                    callbacks: {
                        afterBody: (items) => {
                            if (!items.length)
                                return [];
                            const row = originSeries[items[0].dataIndex] || {};
                            const qrCount = Number(row.qrCount || 0);
                            const garitaCount = Number(row.garitaCount || 0);
                            const total = qrCount + garitaCount;
                            return [
                                `Total: ${total}`,
                                `QR: ${qrCount} (${percentage(qrCount, total)}%)`,
                                `Garita: ${garitaCount} (${percentage(garitaCount, total)}%)`
                            ];
                        }
                    }
                }
            }
        });
        // 2. Estado de Ingresos
        const stateSeries = data.ingressStateChart || [];
        const stateLabels = stateSeries.map((x) => x.stateName);
        const stateCounts = stateSeries.map((x) => x.count);
        this.createOrUpdateChart('chart-ingress-state', 'doughnut', {
            labels: stateLabels,
            datasets: [{
                    data: stateCounts,
                    backgroundColor: ['#2f9b7e', '#6366f1', '#f59e0b', '#ef4444']
                }]
        }, {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const count = Number(context.raw || 0);
                            const total = stateCounts.reduce((sum, value) => sum + Number(value || 0), 0);
                            return `${context.label}: ${count} (${percentage(count, total)}%)`;
                        }
                    }
                }
            }
        });
        // 3. Duración por Rangos
        const durationSeries = data.durationRangeChart || [];
        const durationLabels = durationSeries.map((x) => x.rangeLabel);
        const durationCounts = durationSeries.map((x) => x.count);
        this.createOrUpdateChart('chart-duration-ranges', 'bar', {
            labels: durationLabels,
            datasets: [{
                    label: 'Visitas',
                    data: durationCounts,
                    backgroundColor: '#6366f1'
                }]
        }, {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.label}: ${Number(context.raw || 0)} visitas`
                    }
                }
            }
        });
        // 4. Visitas por Día de la Semana
        const daysSeries = data.dayOfWeekChart || [];
        const daysLabels = daysSeries.map((x) => x.dayName);
        const daysCounts = daysSeries.map((x) => x.count);
        const daysColors = daysSeries.map((x) => x.peak ? '#ef4444' : '#2f9b7e');
        this.createOrUpdateChart('chart-days-week', 'bar', {
            labels: daysLabels,
            datasets: [{
                    label: 'Visitas',
                    data: daysCounts,
                    backgroundColor: daysColors
                }]
        }, {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `Visitas: ${Number(context.raw || 0)}`,
                        afterBody: (items) => {
                            const row = items.length ? daysSeries[items[0].dataIndex] : null;
                            return row && row.peak ? ['Mayor afluencia del período'] : [];
                        }
                    }
                }
            }
        });
        // 5. Tipos de Proveedor
        const tagSeries = data.providerTypeChart || [];
        const tagLabels = tagSeries.map((x) => x.tagName);
        const tagCounts = tagSeries.map((x) => x.count);
        this.createOrUpdateChart('chart-provider-tags', 'bar', {
            labels: tagLabels,
            datasets: [{
                    label: 'Ingresos',
                    data: tagCounts,
                    backgroundColor: '#2f9b7e'
                }]
        }, {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `Ingresos: ${Number(context.raw || 0)}`,
                        afterBody: (items) => {
                            if (!items.length)
                                return [];
                            const tag = tagSeries[items[0].dataIndex] || {};
                            return [`Permanencia promedio: ${Number(tag.averageMinutes || 0)} min`];
                        }
                    }
                }
            }
        });
        // 6. Rondas ejecutadas por período
        const roundsSeries = data.rondas && Array.isArray(data.rondas.timeSeries) ? data.rondas.timeSeries : [];
        this.createOrUpdateChart('chart-rounds-series', 'line', {
            labels: roundsSeries.map((x) => x.pointName),
            datasets: [{
                    label: 'Rondas',
                    data: roundsSeries.map((x) => x.count),
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.12)',
                    pointBackgroundColor: '#6366f1',
                    pointRadius: 3,
                    tension: 0.25,
                    fill: true
                }]
        }, {
            scales: { y: { beginAtZero: true } },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `Rondas: ${Number(context.raw || 0)}`
                    }
                }
            }
        });
    }
    createOrUpdateChart(canvasId, type, chartData, customOptions = {}) {
        if (this.chartsMap[canvasId]) {
            this.chartsMap[canvasId].destroy();
        }
        const canvas = document.getElementById(canvasId);
        if (!canvas)
            return;
        // @ts-ignore
        if (typeof Chart !== 'undefined') {
            // @ts-ignore
            this.chartsMap[canvasId] = new Chart(canvas, {
                type: type,
                data: chartData,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    ...customOptions,
                    plugins: {
                        legend: { position: 'bottom' },
                        ...(customOptions.plugins || {})
                    }
                }
            });
        }
    }
    renderSecondaryKpis(data) {
        // Novedades
        const nov = data.novedades || {};
        const novTot = document.getElementById('sec-novedades-total');
        if (novTot)
            novTot.textContent = `${nov.totalReported || 0}`;
        const novAvg = document.getElementById('sec-novedades-avg');
        if (novAvg)
            novAvg.textContent = `${nov.dailyAverage || 0}`;
        // Asistencia
        const ast = data.asistencia || {};
        const astIn = document.getElementById('sec-asistencia-in');
        if (astIn)
            astIn.textContent = `${ast.ingressMarcations || 0}`;
        const astOut = document.getElementById('sec-asistencia-out');
        if (astOut)
            astOut.textContent = `${ast.egressMarcations || 0}`;
        // Rondas
        const rnd = data.rondas || {};
        const rndTot = document.getElementById('sec-rondas-total');
        if (rndTot)
            rndTot.textContent = `${rnd.totalExecuted || 0}`;
        const rndPts = document.getElementById('sec-rondas-points');
        if (rndPts)
            rndPts.textContent = `${rnd.totalPointsVisited || 0}`;
        const topPointsContainer = document.getElementById('sec-rondas-top3');
        if (topPointsContainer && Array.isArray(rnd.top3Points) && rnd.top3Points.length > 0) {
            const topList = rnd.top3Points.map((pt) => `${pt.pointName} (${pt.count})`).join(', ');
            topPointsContainer.innerHTML = `<small><b>Top Puntos:</b> ${topList}</small>`;
        }
        else if (topPointsContainer) {
            topPointsContainer.innerHTML = `<small>Top Puntos: Sin registros</small>`;
        }
        const rndLast = document.getElementById('sec-rondas-last');
        if (rndLast)
            rndLast.textContent = `Última ronda: ${rnd.lastRondaTime || '--'}`;
    }
    renderActiveVisitorsTable(visitors) {
        this.cachedActiveVisitors = visitors || [];
        this.renderActiveVisitorsRows(this.cachedActiveVisitors);
        this.updateActiveVisitorsPaginationControls();
    }
    renderActiveVisitorsRows(visitorsList) {
        const tbody = document.getElementById('active-visitors-tbody');
        if (!tbody)
            return;
        if (visitorsList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center">No hay personas adentro en este momento.</td></tr>`;
            return;
        }
        tbody.innerHTML = visitorsList.map(v => {
            let alertBadge = `<span class="trace-state trace-state--success">En Curso</span>`;
            let rowClass = "";
            if (v.over24Hours) {
                alertBadge = `<span class="trace-state trace-state--danger">Salida no registrada (>24h)</span>`;
                rowClass = "row_danger";
            }
            else if (v.over8Hours) {
                alertBadge = `<span class="trace-state trace-state--warning">> 8 Horas</span>`;
                rowClass = "row_warning";
            }
            return `
        <tr class="${rowClass}">
          <td><b>${v.dni || '--'}</b></td>
          <td>${v.fullName || 'Sin Nombre'}</td>
          <td><span class="trace-origin-badge">${v.origin}</span></td>
          <td>${v.ingressDate || ''} ${v.ingressTime || ''}</td>
          <td>${ /*v.citadelName || */v.departmentName || '--'}</td>
          <td>${v.authorizer || '--'}</td>
          <td><b>${v.elapsedHours} hrs</b></td>
          <td>${alertBadge}</td>
        </tr>
      `;
        }).join('');
    }
    filterActiveVisitorsTable(filterText) {
        const query = filterText.toLowerCase().trim();
        if (!query) {
            this.renderActiveVisitorsRows(this.cachedActiveVisitors);
            return;
        }
        const filtered = this.cachedActiveVisitors.filter(v => {
            const dni = (v.dni || '').toLowerCase();
            const name = (v.fullName || '').toLowerCase();
            return dni.includes(query) || name.includes(query);
        });
        this.renderActiveVisitorsRows(filtered);
    }
    updateActiveVisitorsPaginationControls() {
        const pageInfo = document.getElementById('active-visitors-page-info');
        const prevBtn = document.getElementById('btn-active-prev');
        const nextBtn = document.getElementById('btn-active-next');
        const countOnPage = this.cachedActiveVisitors.length;
        const total = this.activeVisitorsTotalInFacility;
        const startNum = countOnPage > 0 ? this.activeVisitorsOffset + 1 : 0;
        const endNum = Math.min(this.activeVisitorsOffset + countOnPage, total > 0 ? total : this.activeVisitorsOffset + countOnPage);
        if (pageInfo) {
            pageInfo.textContent = `Mostrando ${startNum} - ${endNum} (${total} en total)`;
        }
        if (prevBtn) {
            prevBtn.disabled = this.activeVisitorsOffset === 0;
        }
        if (nextBtn) {
            nextBtn.disabled = (this.activeVisitorsOffset + countOnPage) >= total;
        }
    }
}
