//
//  dashboard.ts
//  Panel de Indicadores de NetVisitors — Inspirado en TraceIndicators (Custody Web) Mockup v2
//
import { getDashboardMetrics, getActiveVisitors, getActiveVisitorsCount, getUnregisteredExitVisitors, getUnregisteredExitVisitorsCount, getFilterEntityData } from "../../endpoints.js";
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
        this.cachedUnregisteredExitVisitors = [];
        this.departmentRankingPage = 1;
        this.departmentRankingPageSize = 25;
        this.departmentRankingData = { departments: [] };
        // Paginación para Personas en Instalaciones (Siguen Adentro)
        this.activeVisitorsOffset = 0;
        this.activeVisitorsLimit = 20;
        this.activeVisitorsTotalInFacility = 0;
        this.activeVisitorsSearchTimeout = null;
        this.unregisteredExitVisitorsOffset = 0;
        this.unregisteredExitVisitorsLimit = 20;
        this.unregisteredExitVisitorsTotal = 0;
        this.unregisteredExitVisitorsSearchTimeout = null;
        // Paginación y Lista Servidor para el Modal de Selección de Sede / Departamento
        this.modalDeptsOffset = 0;
        this.modalDeptsLimit = 5;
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
          <p>Consulte el desempeño de visitas, permanencia, vehículos, asistencia, novedades y rondas.</p>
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
        <!-- KPI STRIP (6 TARJETAS CONECTADAS - MOCKUP V2) -->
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
            <small id="kpi-avg-closed-count">Calculado con 0 visitas cerradas</small>
          </article>
          <article class="trace-kpi">
            <span>Pico de Ingresos</span>
            <strong id="kpi-peak-label">--</strong>
            <small id="kpi-peak-count">0 ingresos</small>
          </article>
          <article class="trace-kpi trace-kpi-alert">
            <span>Adentro Ahora (&lt;24 h)</span>
            <strong id="kpi-inside-total">0</strong>
            <small id="kpi-inside-detail">Alertas: <b id="kpi-inside-over8" class="text_warning">0 >8h</b></small>
          </article>
          <article class="trace-kpi trace-kpi-alert">
            <span>Salida no registrada (&ge;24 h)</span>
            <strong id="kpi-inside-over24">0</strong>
            <small id="kpi-inside-over24-detail">Visitas sin salida registrada</small>
            <small id="kpi-inside-over24-percentage" class="trace-kpi-secondary-detail">0% de las visitas del período</small>
          </article>
        </section>

        <!-- SECCIÓN 1: OPERACIÓN E INGRESOS -->
        <section class="trace-dashboard-section">
          <div class="trace-section-heading">
            <h2>Operación e Ingresos</h2>
            <p>Volumen, origen y estados derivados de las visitas en el período.</p>
          </div>

          <article class="trace-panel trace-panel--hero margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3>Ingresos: QR vs Registro en Garita</h3>
                <p>Distribución temporal de ingresos creados por Cliente/Empleado (QR) y Guardia (Garita).</p>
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
                  <p>Proporción por estado: Finalizadas, En curso y Sin salida registrada.</p>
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
                  <p>Permanencia de las visitas finalizadas en el período.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-duration-ranges"></canvas>
              </div>
            </article>
          </div>
        </section>

        <!-- SECCIÓN 2: AFLUENCIA, PROVEEDORES Y DEPARTAMENTOS -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Afluencia, Proveedores y Departamentos</h2>
            <p>Distribución por día de la semana, categorías de proveedor y ranking de áreas más frecuentadas.</p>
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
              <div class="trace-operator-table margin_t_16">
                <table>
                  <thead>
                    <tr>
                      <th>Categoría</th>
                      <th>Ingresos</th>
                      <th>Permanencia Promedio</th>
                    </tr>
                  </thead>
                  <tbody id="provider-tag-tbody">
                    <tr><td colspan="3" class="text-center">Cargando etiquetas...</td></tr>
                  </tbody>
                </table>
              </div>
            </article>
          </div>

          <!-- RANKING DE DEPARTAMENTOS MÁS VISITADOS -->
          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3>Departamentos más Visitados</h3>
                <p>Ranking de áreas por total de visitas y personas distintas recibidas.</p>
              </div>
            </div>
            <div class="trace-ranking-search margin_t_16">
              <label for="dept-ranking-search">Buscar departamento</label>
              <input
                type="search"
                id="dept-ranking-search"
                class="trace-table-search"
                placeholder="Escriba el nombre del departamento..."
                autocomplete="off"
              />
            </div>
            <div class="trace-operator-table margin_t_16" id="dept-ranking-container">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Departamento / Área</th>
                    <th>Visitas Totales</th>
                    <th>Personas Distintas</th>
                  </tr>
                </thead>
                <tbody id="dept-ranking-tbody">
                  <tr><td colspan="4" class="text-center">Cargando ranking de departamentos...</td></tr>
                </tbody>
              </table>
            </div>
            <div class="trace-dept-unassigned hidden" id="dept-unassigned-summary"></div>
            <div class="trace-ranking-pagination" id="dept-ranking-pagination">
              <span class="pagination_info" id="dept-ranking-page-info">Mostrando 0 de 0 departamentos</span>
              <div class="pagination_controls">
                <button type="button" class="btn btn_secondary btn_period margin_r_4" id="btn-dept-ranking-prev" disabled>
                  <i class="fa-solid fa-chevron-left margin_r_4"></i> Anterior
                </button>
                <button type="button" class="btn btn_secondary btn_period" id="btn-dept-ranking-next" disabled>
                  Siguiente <i class="fa-solid fa-chevron-right margin_l_4"></i>
                </button>
              </div>
            </div>
          </article>
        </section>

        <!-- SECCIÓN 3: INGRESO Y PERMANENCIA VEHICULAR -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Ingreso Vehicular</h2>
            <p>Flujo, permanencia, tipos de vehículos y etiquetas asociadas.</p>
          </div>

          <div class="trace-dashboard-grid trace-dashboard-grid--two margin_t_16">
            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Flujo Vehicular por Período</h3>
                  <p>Evolución de ingresos de vehículos en el período.</p>
                </div>
              </div>
              <div class="trace-chart">
                <canvas id="chart-vehicle-series"></canvas>
              </div>
            </article>

            <article class="trace-panel">
              <div class="trace-panel-heading">
                <div>
                  <h3>Permanencia y Unidades Adentro por Tipo</h3>
                  <p>Resumen por categoría de vehículo.</p>
                </div>
              </div>
              <div class="trace-operator-table margin_t_16">
                <table>
                  <thead>
                    <tr>
                      <th>Tipo Vehículo</th>
                      <th>Ingresos</th>
                      <th>Prom. Permanencia</th>
                      <th>Máx. Permanencia</th>
                      <th>Adentro Ahora (&lt;24 h)</th>
                      <th>Salida no registrada (&ge;24 h, período)</th>
                    </tr>
                  </thead>
                  <tbody id="vehicle-type-tbody">
                    <tr><td colspan="6" class="text-center">Cargando métricas vehiculares...</td></tr>
                  </tbody>
                </table>
              </div>
            </article>
          </div>

          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3>Vehículos por Etiqueta</h3>
                <p>Cantidad de vehículos asociados a cada etiqueta y su permanencia promedio.</p>
              </div>
            </div>
            <div class="trace-operator-table margin_t_16">
              <table>
                <thead>
                  <tr>
                    <th>Etiqueta</th>
                    <th>Vehículos</th>
                    <th>Prom. Permanencia</th>
                  </tr>
                </thead>
                <tbody id="vehicle-tag-tbody">
                  <tr><td colspan="3" class="text-center">Cargando etiquetas vehiculares...</td></tr>
                </tbody>
              </table>
            </div>
          </article>
        </section>

        <!-- SECCIÓN 4: ASISTENCIA, NOVEDADES Y RONDAS -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Asistencia, Novedades y Rondas Realizadas</h2>
            <p>Jornadas de asistencia, reportes de novedades y cumplimiento de rutinas.</p>
          </div>

          <div class="trace-dashboard-grid trace-dashboard-grid--two margin_t_16">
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
                  <h3><i class="fa-solid fa-user-check margin_r_8 color_primary"></i>Asistencia y Jornadas</h3>
                  <p>Personas marcadas, jornadas completas y jornadas sin salida registrada.</p>
                </div>
              </div>
              <div class="trace-sec-body trace-sec-body--four margin_t_16">
                <div class="sec_stat">
                  <strong id="sec-asistencia-people">0</strong>
                  <span>Personas Marcadas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-asistencia-registered">0</strong>
                  <span>Jornadas Registradas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-asistencia-complete">0</strong>
                  <span>Jornadas Completas</span>
                </div>
                <div class="sec_stat">
                  <strong id="sec-asistencia-without-egress">0</strong>
                  <span>Jornadas Sin Salida</span>
                </div>
              </div>
              <div class="trace-sec-footer margin_t_12" id="sec-asistencia-hours">
                <small>Horas prom / jornada: 0 hrs</small>
              </div>
            </article>
          </div>

          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading">
              <div>
                <h3><i class="fa-solid fa-route margin_r_8 color_primary"></i>Rondas Realizadas</h3>
                <p>Porcentaje de intervalos cumplidos sobre los intervalos evaluados en el período.</p>
              </div>
            </div>
            <div class="trace-sec-body trace-sec-body--three margin_t_16">
              <div class="sec_stat">
                <strong id="sec-rondas-compliance">0%</strong>
                <span>Cumplimiento</span>
              </div>
              <div class="sec_stat">
                <strong id="sec-rondas-points">0</strong>
                <span>Puntos Configurados</span>
              </div>
              <div class="sec_stat">
                <strong id="sec-rondas-registers">0</strong>
                <span>Intervalos Evaluados</span>
              </div>
            </div>
            <div class="trace-sec-footer margin_t_12" id="sec-rondas-compliance-breakdown">
              <small>Cumplidas: 0 · No cumplidas: 0</small>
            </div>
            <div class="trace-rounds-info-bar margin_t_12">
              <div class="trace-sec-footer" id="sec-rondas-full-cycles">
                <small>Ciclos completos: 0</small>
              </div>
              <div class="trace-sec-footer" id="sec-rondas-top3">
                <small>Puntos con más lecturas: Sin registros</small>
              </div>
              <div class="trace-sec-footer" id="sec-rondas-last">
                <small>Última ronda: --</small>
              </div>
            </div>
            <div class="trace-dashboard-grid trace-dashboard-grid--two margin_t_16 trace-rounds-charts-grid">
              <div class="trace-rounds-chart-col">
                <div class="trace-rounds-points-heading">
                  <h4><i class="fa-solid fa-chart-bar margin_r_8 color_primary"></i>Marcaciones por punto</h4>
                </div>
                <div class="trace-rounds-points-scroll margin_t_8">
                  <div class="trace-rounds-points-chart" id="chart-rounds-points-container">
                    <canvas id="chart-rounds-points"></canvas>
                  </div>
                </div>
              </div>
              <div class="trace-rounds-chart-col">
                <div class="trace-rounds-points-heading">
                  <h4><i class="fa-solid fa-calendar-days margin_r_8 color_primary"></i>Rondas completas por fecha</h4>
                </div>
                <div class="trace-chart trace-rounds-chart margin_t_8">
                  <canvas id="chart-rounds-series"></canvas>
                </div>
              </div>
            </div>
          </article>
        </section>

        <!-- SECCIÓN 5: PERSONAS QUE SIGUEN ADENTRO -->
        <section class="trace-dashboard-section margin_t_28">
          <div class="trace-section-heading">
            <h2>Personas en Instalaciones</h2>
            <p>Visitas sin salida registradas hace menos de 24 horas y, por separado, visitas con 24 horas o más.</p>
          </div>

          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading align-center">
              <h3><i class="fa-solid fa-users-rectangle margin_r_8"></i> Siguen Adentro (&lt;24 h)</h3>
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

          <article class="trace-panel margin_t_16">
            <div class="trace-panel-heading align-center">
              <div>
                <h3><i class="fa-solid fa-triangle-exclamation margin_r_8 text_danger"></i> Salida no registrada (&ge;24 h)</h3>
                <small id="unregistered-exit-total">0 visitas</small>
              </div>
              <div class="search_input_wrapper">
                <input type="text" id="unregistered-exit-search" placeholder="Buscar por DNI o Nombre..." class="trace-table-search" />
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
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody id="unregistered-exit-tbody">
                  <tr><td colspan="8" class="text-center">Cargando visitas...</td></tr>
                </tbody>
              </table>
            </div>

            <div class="trace-table-pagination margin_t_16">
              <div class="pagination_info">
                <span id="unregistered-exit-page-info">Mostrando 0 - 0</span>
              </div>
              <div class="pagination_controls">
                <label for="unregistered-exit-limit-select">Filas por página:</label>
                <select id="unregistered-exit-limit-select" class="trace-select-filter margin_r_8">
                  <option value="10">10</option>
                  <option value="20" selected>20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
                <button type="button" class="btn btn_secondary btn_period margin_r_4" id="btn-unregistered-exit-prev" disabled>
                  <i class="fa-solid fa-chevron-left margin_r_4"></i> Anterior
                </button>
                <button type="button" class="btn btn_secondary btn_period" id="btn-unregistered-exit-next" disabled>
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
        const departmentRankingSearch = document.getElementById('dept-ranking-search');
        if (departmentRankingSearch) {
            departmentRankingSearch.addEventListener('input', () => {
                this.departmentRankingPage = 1;
                this.renderDepartmentRanking(this.departmentRankingData, false);
            });
        }
        const departmentRankingPrevBtn = document.getElementById('btn-dept-ranking-prev');
        if (departmentRankingPrevBtn) {
            departmentRankingPrevBtn.addEventListener('click', () => {
                if (this.departmentRankingPage > 1) {
                    this.departmentRankingPage--;
                    this.renderDepartmentRanking(this.departmentRankingData, false);
                }
            });
        }
        const departmentRankingNextBtn = document.getElementById('btn-dept-ranking-next');
        if (departmentRankingNextBtn) {
            departmentRankingNextBtn.addEventListener('click', () => {
                const totalPages = Math.ceil(this.getFilteredDepartmentRanking().length / this.departmentRankingPageSize);
                if (this.departmentRankingPage < totalPages) {
                    this.departmentRankingPage++;
                    this.renderDepartmentRanking(this.departmentRankingData, false);
                }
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
        const unregisteredExitSearchInput = document.getElementById('unregistered-exit-search');
        if (unregisteredExitSearchInput) {
            unregisteredExitSearchInput.addEventListener('input', () => {
                if (this.unregisteredExitVisitorsSearchTimeout)
                    clearTimeout(this.unregisteredExitVisitorsSearchTimeout);
                this.unregisteredExitVisitorsSearchTimeout = setTimeout(() => {
                    this.unregisteredExitVisitorsOffset = 0;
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
        const unregisteredExitPrevBtn = document.getElementById('btn-unregistered-exit-prev');
        if (unregisteredExitPrevBtn) {
            unregisteredExitPrevBtn.addEventListener('click', () => {
                if (this.unregisteredExitVisitorsOffset > 0) {
                    this.unregisteredExitVisitorsOffset = Math.max(0, this.unregisteredExitVisitorsOffset - this.unregisteredExitVisitorsLimit);
                    this.loadActiveVisitorsData();
                }
            });
        }
        const unregisteredExitNextBtn = document.getElementById('btn-unregistered-exit-next');
        if (unregisteredExitNextBtn) {
            unregisteredExitNextBtn.addEventListener('click', () => {
                this.unregisteredExitVisitorsOffset += this.unregisteredExitVisitorsLimit;
                this.loadActiveVisitorsData();
            });
        }
        const unregisteredExitLimitSelect = document.getElementById('unregistered-exit-limit-select');
        if (unregisteredExitLimitSelect) {
            unregisteredExitLimitSelect.addEventListener('change', () => {
                this.unregisteredExitVisitorsLimit = parseInt(unregisteredExitLimitSelect.value, 10) || 20;
                this.unregisteredExitVisitorsOffset = 0;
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
            const [metrics, activeVisitors, unregisteredExitVisitors] = await Promise.all([
                getDashboardMetrics(this.currentPeriod, customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined),
                getActiveVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, 0, 500),
                getUnregisteredExitVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, 0, 500)
            ]);
            await dialog.updateAndPaint(60, "Generando documento vectorial...", "Construyendo tablas, tarjetas y métricas en PDF.");
            const labelPeriod = this.currentPeriod === 'TODAY' ? 'Hoy' : (this.currentPeriod === 'DAYS_7' ? '7 Días' : '30 Días');
            await createDashboardPdf({
                metrics: metrics || {},
                activeVisitors: activeVisitors || [],
                unregisteredExitVisitors: unregisteredExitVisitors || [],
                periodLabel: labelPeriod,
                sedeLabel: this.selectedLabel
            });
            await dialog.completeAndClose("Reporte listo", "La descarga del archivo PDF ha finalizado.");
        }
        catch (error) {
            dialog.close();
            console.error("Error al exportar PDF:", error);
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
                this.unregisteredExitVisitorsOffset = 0;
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
                this.renderDepartmentRanking(metrics);
                this.renderVehicleMetrics(metrics);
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
        const unregisteredExitSearchInput = document.getElementById('unregistered-exit-search');
        const unregisteredExitSearchQuery = unregisteredExitSearchInput ? unregisteredExitSearchInput.value.trim() : undefined;
        try {
            const [activeVisitors, totalCount, unregisteredExitVisitors, unregisteredExitTotalCount] = await Promise.all([
                getActiveVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, this.activeVisitorsOffset, this.activeVisitorsLimit, searchQuery),
                getActiveVisitorsCount(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, searchQuery).catch(() => 0),
                getUnregisteredExitVisitors(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, this.unregisteredExitVisitorsOffset, this.unregisteredExitVisitorsLimit, unregisteredExitSearchQuery),
                getUnregisteredExitVisitorsCount(customerId, this.selectedCitadelId || undefined, this.selectedDepartmentId || undefined, unregisteredExitSearchQuery).catch(() => 0)
            ]);
            if (Array.isArray(activeVisitors)) {
                this.cachedActiveVisitors = activeVisitors;
                this.activeVisitorsTotalInFacility = typeof totalCount === 'number' ? totalCount : 0;
                this.renderActiveVisitorsTable(activeVisitors);
            }
            if (Array.isArray(unregisteredExitVisitors)) {
                this.cachedUnregisteredExitVisitors = unregisteredExitVisitors;
                this.unregisteredExitVisitorsTotal =
                    typeof unregisteredExitTotalCount === 'number' ? unregisteredExitTotalCount : 0;
                this.renderUnregisteredExitVisitorsTable(unregisteredExitVisitors);
            }
        }
        catch (e) {
            console.warn("Error al cargar las listas de visitantes", e);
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
            oDetail.textContent = `QR: ${oCard.qrPercentage || 0}% · Garita: ${oCard.garitaCount || 0} (${oCard.garitaPercentage || 0}%)`;
        // Tarjeta 3: Tiempo Promedio
        const tCard = data.averageTimeCard || {};
        const avgVal = document.getElementById('kpi-avg-time');
        if (avgVal)
            avgVal.textContent = `${tCard.averageMinutes || 0} min`;
        const avgDetail = document.getElementById('kpi-avg-detail');
        if (avgDetail)
            avgDetail.textContent = `Máx: ${tCard.maxMinutes || 0} min · Total: ${tCard.totalHours || 0} hrs`;
        const avgClosedCount = document.getElementById('kpi-avg-closed-count');
        if (avgClosedCount) {
            avgClosedCount.textContent = `Calculado con ${tCard.closedVisits || 0} visitas cerradas`;
        }
        // Tarjeta 4: Día / Hora Pico
        const pCard = data.peakTimeCard || {};
        const peakLbl = document.getElementById('kpi-peak-label');
        if (peakLbl)
            peakLbl.textContent = `${pCard.peakLabel || '--'}`;
        const peakCnt = document.getElementById('kpi-peak-count');
        if (peakCnt)
            peakCnt.textContent = `${pCard.peakCount || 0} ingresos en el pico`;
        // Tarjeta 5: Adentro Ahora (Mockup v2: sin salida < 24h)
        const iCard = data.insideNowCard || {};
        const inTotal = document.getElementById('kpi-inside-total');
        if (inTotal)
            inTotal.textContent = `${iCard.totalInside || 0}`;
        const in8h = document.getElementById('kpi-inside-over8');
        if (in8h)
            in8h.textContent = `${iCard.over8Hours || 0} >8h`;
        const in24h = document.getElementById('kpi-inside-over24');
        if (in24h)
            in24h.textContent = `${iCard.over24Hours || 0}`;
        const in24hDetail = document.getElementById('kpi-inside-over24-detail');
        if (in24hDetail)
            in24hDetail.textContent = 'Visitas sin salida registrada';
        const in24hPercentage = document.getElementById('kpi-inside-over24-percentage');
        if (in24hPercentage) {
            in24hPercentage.textContent = `${iCard.over24Percentage || 0}% de las visitas del período`;
        }
    }
    renderCharts(data) {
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
            scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
        });
        // 2. Estado de Ingresos (Mockup v2: Finalizadas, En curso, Sin salida registrada)
        const stateSeries = data.ingressStateChart || [];
        const stateLabels = stateSeries.map((x) => x.stateName);
        const stateCounts = stateSeries.map((x) => x.count);
        this.createOrUpdateChart('chart-ingress-state', 'doughnut', {
            labels: stateLabels,
            datasets: [{
                    data: stateCounts,
                    backgroundColor: ['#2f9b7e', '#6366f1', '#f59e0b', '#ef4444']
                }]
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
        });
        const providerTagTbody = document.getElementById('provider-tag-tbody');
        if (providerTagTbody) {
            if (tagSeries.length === 0) {
                providerTagTbody.innerHTML =
                    `<tr><td colspan="3" class="text-center">Sin datos de etiquetas para el período.</td></tr>`;
            }
            else {
                providerTagTbody.innerHTML = tagSeries.map((tag) => `
          <tr>
            <td><b>${this.escapeHtml(String(tag.tagName || 'Sin nombre'))}</b></td>
            <td>${tag.count || 0}</td>
            <td>${tag.completedStays > 0 ? `${tag.averageMinutes} min` : 'Sin datos'}</td>
          </tr>
        `).join('');
            }
        }
    }
    renderDepartmentRanking(data, resetPage = true) {
        if (resetPage) {
            const ranking = data.departmentRanking || {};
            const departments = Array.isArray(ranking.departments) ? ranking.departments : [];
            const unassignedDepartmentRows = departments.filter((department) => String(department.departmentName || '').trim().toUpperCase() === 'N/A');
            this.departmentRankingData = {
                ...ranking,
                departments: departments.filter((department) => String(department.departmentName || '').trim().toUpperCase() !== 'N/A'),
                unassignedVisitCount: (Number(ranking.unassignedVisitCount) || 0)
                    + unassignedDepartmentRows.reduce((total, department) => total + (Number(department.visitCount) || 0), 0),
                unassignedPeopleCount: (Number(ranking.unassignedPeopleCount) || 0)
                    + unassignedDepartmentRows.reduce((total, department) => total + (Number(department.peopleCount) || 0), 0)
            };
            this.departmentRankingPage = 1;
        }
        const ranking = this.departmentRankingData;
        const list = this.getFilteredDepartmentRanking();
        const tbody = document.getElementById('dept-ranking-tbody');
        if (!tbody)
            return;
        this.renderUnassignedDepartmentSummary(ranking);
        const searchInput = document.getElementById('dept-ranking-search');
        const searchTerm = this.normalizeDepartmentSearch(searchInput ? searchInput.value.trim() : '');
        if (list.length === 0) {
            const emptyMessage = searchTerm
                ? 'No se encontraron departamentos con ese nombre.'
                : 'Sin visitas registradas en áreas asignadas en el período.';
            tbody.innerHTML = `<tr><td colspan="4" class="text-center">${emptyMessage}</td></tr>`;
            this.updateDepartmentRankingPagination(0, 0);
            return;
        }
        const totalPages = Math.max(1, Math.ceil(list.length / this.departmentRankingPageSize));
        this.departmentRankingPage = Math.min(this.departmentRankingPage, totalPages);
        const startIndex = (this.departmentRankingPage - 1) * this.departmentRankingPageSize;
        const visibleDepartments = list.slice(startIndex, startIndex + this.departmentRankingPageSize);
        let html = visibleDepartments.map((dept, index) => `
      <tr>
        <td><b>#${startIndex + index + 1}</b></td>
        <td><b>${dept.departmentName || 'Sin Área'}</b></td>
        <td>${dept.visitCount || 0} visitas</td>
        <td>${dept.peopleCount || 0} personas distintas</td>
      </tr>
    `).join('');
        tbody.innerHTML = html;
        this.updateDepartmentRankingPagination(list.length, totalPages);
    }
    renderUnassignedDepartmentSummary(ranking) {
        const summary = document.getElementById('dept-unassigned-summary');
        if (!summary)
            return;
        if (!(ranking.unassignedVisitCount > 0)) {
            summary.classList.add('hidden');
            summary.innerHTML = '';
            return;
        }
        summary.classList.remove('hidden');
        const visitCount = Number(ranking.unassignedVisitCount);
        const peopleCount = Number(ranking.unassignedPeopleCount) || 0;
        summary.innerHTML = `
      <strong>Sin área asignada</strong>
      <span>Total: ${visitCount} ${visitCount === 1 ? 'visita' : 'visitas'}</span>
      <span>${peopleCount} ${peopleCount === 1 ? 'persona distinta' : 'personas distintas'}</span>
    `;
    }
    getFilteredDepartmentRanking() {
        const departments = this.departmentRankingData.departments || [];
        const searchInput = document.getElementById('dept-ranking-search');
        const searchTerm = this.normalizeDepartmentSearch(searchInput ? searchInput.value.trim() : '');
        if (!searchTerm)
            return departments;
        return departments.filter((department) => this.normalizeDepartmentSearch(department.departmentName || '').includes(searchTerm));
    }
    normalizeDepartmentSearch(value) {
        return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
    }
    updateDepartmentRankingPagination(totalDepartments, totalPages) {
        const pagination = document.getElementById('dept-ranking-pagination');
        const pageInfo = document.getElementById('dept-ranking-page-info');
        const previousButton = document.getElementById('btn-dept-ranking-prev');
        const nextButton = document.getElementById('btn-dept-ranking-next');
        if (totalDepartments <= this.departmentRankingPageSize) {
            if (pagination)
                pagination.classList.add('hidden');
            return;
        }
        if (pagination)
            pagination.classList.remove('hidden');
        const firstDepartment = (this.departmentRankingPage - 1) * this.departmentRankingPageSize + 1;
        const lastDepartment = Math.min(this.departmentRankingPage * this.departmentRankingPageSize, totalDepartments);
        if (pageInfo) {
            pageInfo.textContent =
                `Mostrando departamentos ${firstDepartment}-${lastDepartment} de ${totalDepartments} · Página ${this.departmentRankingPage} de ${totalPages}`;
        }
        if (previousButton)
            previousButton.disabled = this.departmentRankingPage === 1;
        if (nextButton)
            nextButton.disabled = this.departmentRankingPage >= totalPages;
    }
    renderVehicleMetrics(data) {
        const vehicles = data.vehicleMetrics || {};
        const timeSeries = vehicles.timeSeries || [];
        const byType = vehicles.byType || [];
        const byTag = vehicles.byTag || [];
        // 1. Gráfico de Flujo Vehicular
        const labels = timeSeries.map((x) => x.label);
        const trucks = timeSeries.map((x) => x.trucks);
        const light = timeSeries.map((x) => x.lightVehicles);
        const untyped = timeSeries.map((x) => x.untyped);
        const others = timeSeries.map((x) => x.otherTypes);
        this.createOrUpdateChart('chart-vehicle-series', 'bar', {
            labels: labels,
            datasets: [
                { label: 'Camiones', data: trucks, backgroundColor: '#6366f1' },
                { label: 'Livianos', data: light, backgroundColor: '#2f9b7e' },
                { label: 'Sin tipo', data: untyped, backgroundColor: '#f59e0b' },
                { label: 'Otros', data: others, backgroundColor: '#94a3b8' }
            ]
        }, {
            scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
        });
        // 2. Tabla de Permanencia Vehicular
        const tbody = document.getElementById('vehicle-type-tbody');
        if (tbody) {
            if (byType.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="text-center">Sin ingresos vehiculares en el período.</td></tr>`;
            }
            else {
                tbody.innerHTML = byType.map((v) => `
          <tr>
            <td><b>${v.typeName || 'General'}</b></td>
            <td>${v.entries || 0}</td>
            <td>${v.completedStays > 0 ? `${v.averageStayMinutes} min` : 'Sin datos'}</td>
            <td>${v.completedStays > 0 ? `${v.maximumStayMinutes} min` : 'Sin datos'}</td>
            <td><b>${v.insideNow || 0}</b></td>
            <td><b>${v.unregisteredExit || 0}</b></td>
          </tr>
        `).join('');
            }
        }
        const tagTbody = document.getElementById('vehicle-tag-tbody');
        if (tagTbody) {
            if (byTag.length === 0) {
                tagTbody.innerHTML = `<tr><td colspan="3" class="text-center">Sin etiquetas vehiculares en el período.</td></tr>`;
            }
            else {
                tagTbody.innerHTML = byTag.map((tag) => `
          <tr>
            <td><b>${this.escapeHtml(String(tag.tagName || 'Sin nombre'))}</b></td>
            <td>${tag.count || 0}</td>
            <td>${tag.completedStays > 0 ? `${tag.averageMinutes} min` : 'Sin datos'}</td>
          </tr>
        `).join('');
            }
        }
    }
    escapeHtml(value) {
        return value.replace(/[&<>"']/g, character => {
            switch (character) {
                case '&': return '&amp;';
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '"': return '&quot;';
                case "'": return '&#39;';
                default: return character;
            }
        });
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
        // Asistencia (Mockup v2: personas distintas, jornadas completas y promedio horas)
        const ast = data.asistencia || {};
        const astPeople = document.getElementById('sec-asistencia-people');
        if (astPeople)
            astPeople.textContent = `${ast.peopleMarked || 0}`;
        const astRegistered = document.getElementById('sec-asistencia-registered');
        if (astRegistered)
            astRegistered.textContent = `${ast.registeredWorkdays || 0}`;
        const astComplete = document.getElementById('sec-asistencia-complete');
        if (astComplete)
            astComplete.textContent = `${ast.completeWorkdays || 0}`;
        const astWithoutEgress = document.getElementById('sec-asistencia-without-egress');
        if (astWithoutEgress)
            astWithoutEgress.textContent = `${ast.workdaysWithoutEgress || 0}`;
        const astHoursContainer = document.getElementById('sec-asistencia-hours');
        if (astHoursContainer) {
            astHoursContainer.innerHTML = `<small><b>Horas prom / jornada:</b> ${ast.averageHoursPerWorkday || 0} hrs</small>`;
        }
        // Rondas (Mockup v2: rondas completas y puntos)
        const rnd = data.rondas || {};
        const rndCompliance = document.getElementById('sec-rondas-compliance');
        if (rndCompliance)
            rndCompliance.textContent = `${rnd.compliancePercentage || 0}%`;
        const rndPts = document.getElementById('sec-rondas-points');
        if (rndPts)
            rndPts.textContent = `${rnd.totalPointsVisited || 0}`;
        const rndRegisters = document.getElementById('sec-rondas-registers');
        const completedMarkers = Number(rnd.totalExecuted) || 0;
        const notCompletedMarkers = Number(rnd.totalNotExecuted) || 0;
        const evaluatedMarkers = completedMarkers + notCompletedMarkers;
        if (rndRegisters)
            rndRegisters.textContent = `${evaluatedMarkers}`;
        const complianceBreakdown = document.getElementById('sec-rondas-compliance-breakdown');
        if (complianceBreakdown) {
            complianceBreakdown.innerHTML =
                `<small>Cumplidas: ${completedMarkers} · No cumplidas: ${notCompletedMarkers}</small>`;
        }
        const completeCycles = document.getElementById('sec-rondas-full-cycles');
        if (completeCycles) {
            completeCycles.innerHTML = `<small>Ciclos completos: ${rnd.totalCompletedRounds || 0}</small>`;
        }
        const topPointsContainer = document.getElementById('sec-rondas-top3');
        if (topPointsContainer && Array.isArray(rnd.top3Points) && rnd.top3Points.length > 0) {
            const topList = rnd.top3Points.map((point) => `${point.pointName} (${point.count})`).join(', ');
            topPointsContainer.innerHTML = `<small><b>Puntos con más lecturas:</b> ${topList}</small>`;
        }
        else if (topPointsContainer) {
            topPointsContainer.innerHTML = `<small>Puntos con más lecturas: Sin registros</small>`;
        }
        const rndLast = document.getElementById('sec-rondas-last');
        if (rndLast)
            rndLast.textContent = `Última ronda completa: ${rnd.lastRondaTime || '--'}`;
        const roundsSeries = rnd.timeSeries || [];
        const roundsPeriodLabel = data.period === 'TODAY'
            ? 'por hora'
            : data.period === 'DAYS_7' ? 'por día' : 'por semana';
        this.createOrUpdateChart('chart-rounds-series', 'bar', {
            labels: roundsSeries.map((point) => point.pointName),
            datasets: [{
                    label: `Rondas completas ${roundsPeriodLabel}`,
                    data: roundsSeries.map((point) => point.count),
                    backgroundColor: '#6366f1'
                }]
        }, {
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        });
        const pointReadings = Array.isArray(rnd.pointReadings) ? rnd.pointReadings : [];
        const pointChartContainer = document.getElementById('chart-rounds-points-container');
        const pointChartScroll = pointChartContainer ? pointChartContainer.parentElement : null;
        if (pointChartContainer) {
            pointChartContainer.style.height = `${Math.max(180, pointReadings.length * 28 + 40)}px`;
        }
        if (pointChartScroll)
            pointChartScroll.classList.toggle('hidden', pointReadings.length === 0);
        this.createOrUpdateChart('chart-rounds-points', 'bar', {
            labels: pointReadings.map((point) => point.pointName || 'Sin nombre'),
            datasets: [{
                    label: 'Marcaciones',
                    data: pointReadings.map((point) => point.count),
                    backgroundColor: '#2f9b7e'
                }]
        }, {
            indexAxis: 'y',
            scales: {
                x: { beginAtZero: true, ticks: { precision: 0 } },
                y: { ticks: { autoSkip: false } }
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
                    plugins: {
                        legend: { position: 'bottom' }
                    },
                    ...customOptions
                }
            });
        }
    }
    renderActiveVisitorsTable(visitors) {
        this.cachedActiveVisitors = visitors || [];
        this.renderVisitorRows(this.cachedActiveVisitors, 'active-visitors-tbody', 'No hay personas adentro con menos de 24 horas.', false);
        this.updateVisitorsPaginationControls('active-visitors-page-info', 'btn-active-prev', 'btn-active-next', this.cachedActiveVisitors.length, this.activeVisitorsOffset, this.activeVisitorsTotalInFacility);
    }
    renderUnregisteredExitVisitorsTable(visitors) {
        this.cachedUnregisteredExitVisitors = visitors || [];
        this.renderVisitorRows(this.cachedUnregisteredExitVisitors, 'unregistered-exit-tbody', 'No hay visitas con 24 horas o más sin salida registrada.', true);
        this.updateVisitorsPaginationControls('unregistered-exit-page-info', 'btn-unregistered-exit-prev', 'btn-unregistered-exit-next', this.cachedUnregisteredExitVisitors.length, this.unregisteredExitVisitorsOffset, this.unregisteredExitVisitorsTotal);
        const totalLabel = document.getElementById('unregistered-exit-total');
        if (totalLabel)
            totalLabel.textContent = `${this.unregisteredExitVisitorsTotal} visitas`;
    }
    renderVisitorRows(visitorsList, tbodyId, emptyMessage, unregisteredExit) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody)
            return;
        if (visitorsList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center">${emptyMessage}</td></tr>`;
            return;
        }
        tbody.innerHTML = visitorsList.map(v => {
            let alertBadge = unregisteredExit
                ? `<span class="trace-state trace-state--danger">Salida no registrada (24 h o más)</span>`
                : `<span class="trace-state trace-state--success">En Curso</span>`;
            let rowClass = "";
            if (unregisteredExit || v.over24Hours) {
                alertBadge = `<span class="trace-state trace-state--danger">Salida no registrada (24 h o más)</span>`;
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
          <td>${v.departmentName || '--'}</td>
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
            this.renderVisitorRows(this.cachedActiveVisitors, 'active-visitors-tbody', 'No hay personas adentro con menos de 24 horas.', false);
            return;
        }
        const filtered = this.cachedActiveVisitors.filter(v => {
            const dni = (v.dni || '').toLowerCase();
            const name = (v.fullName || '').toLowerCase();
            return dni.includes(query) || name.includes(query);
        });
        this.renderVisitorRows(filtered, 'active-visitors-tbody', 'No hay personas adentro con menos de 24 horas.', false);
    }
    updateVisitorsPaginationControls(pageInfoId, prevButtonId, nextButtonId, countOnPage, offset, total) {
        const pageInfo = document.getElementById(pageInfoId);
        const prevBtn = document.getElementById(prevButtonId);
        const nextBtn = document.getElementById(nextButtonId);
        const startNum = countOnPage > 0 ? offset + 1 : 0;
        const endNum = Math.min(offset + countOnPage, total > 0 ? total : offset + countOnPage);
        if (pageInfo) {
            pageInfo.textContent = `Mostrando ${startNum} - ${endNum} (${total} en total)`;
        }
        if (prevBtn) {
            prevBtn.disabled = offset === 0;
        }
        if (nextBtn) {
            nextBtn.disabled = (offset + countOnPage) >= total;
        }
    }
}
