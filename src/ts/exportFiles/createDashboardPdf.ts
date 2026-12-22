//
//  createDashboardPdf.ts
//  Generador vectorial de reportes PDF para el Panel de Indicadores NetVisitors
//

import { getReportLogoInfo, drawReportLogo } from "./reportLogoHelper.js";

const val = (input: any, fallback = '-') => String(input ?? '').trim() || fallback;
const formattedDate = () => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const createDashboardPdf = async ({ metrics, activeVisitors, unregisteredExitVisitors = [], periodLabel, sedeLabel }: {
    metrics: any,
    activeVisitors: any[],
    unregisteredExitVisitors?: any[],
    periodLabel: string,
    sedeLabel: string
}) => {
    const logoInfo = await getReportLogoInfo().catch(() => null);

    // @ts-ignore
    window.jsPDF = window.jspdf.jsPDF;
    // @ts-ignore
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();
    const margin = 12;
    const contentWidth = width - (margin * 2);
    let y = margin;

    const drawHeader = (continued = false) => {
        doc.setFillColor(99, 102, 241); // #6366f1 Primary NetVisitors Color
        doc.rect(margin, 10, contentWidth, 2.5, 'F');

        if (logoInfo) {
            drawReportLogo(doc, logoInfo, margin + 2, 15, 36, 8);
        }

        doc.setTextColor(38, 35, 58);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(14);
        doc.text(continued ? 'NETVISITORS - PANEL DE INDICADORES (CONTINUACION)' : 'NETVISITORS - PANEL DE INDICADORES OPERATIVOS', width / 2, 19, { align: 'center' });

        doc.setFont(undefined, 'normal');
        doc.setTextColor(112, 111, 142);
        doc.setFontSize(8);
        doc.text(`Período: ${periodLabel} | ${sedeLabel}`, width / 2, 24, { align: 'center' });

        doc.setFontSize(7);
        doc.text(`Generado: ${formattedDate()}`, width - margin, 19, { align: 'right' });

        doc.setDrawColor(220, 220, 230);
        doc.line(margin, 28, width - margin, 28);
        y = 33;
    };

    const drawSectionHeader = (title: string, subtitle = '') => {
        doc.setFillColor(99, 102, 241);
        doc.rect(margin, y, 1.5, 4.5, 'F');

        doc.setTextColor(38, 35, 58);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(9);
        doc.text(title, margin + 3.5, y + 3.3);

        if (subtitle) {
            doc.setFont(undefined, 'normal');
            doc.setTextColor(112, 111, 142);
            doc.setFontSize(7);
            doc.text(subtitle, width - margin, y + 3.3, { align: 'right' });
        }
        y += 7;
    };

    drawHeader();

    // 1. STRIP DE 5 TARJETAS KPI
    drawSectionHeader('RESUMEN DE INDICADORES CLAVE (KPIs)');

    const vCard = metrics.visitsCard || {};
    const oCard = metrics.originCard || {};
    const tCard = metrics.averageTimeCard || {};
    const pCard = metrics.peakTimeCard || {};
    const iCard = metrics.insideNowCard || {};

    const kpiCards = [
        { label: 'VISITAS TOTALES', value: `${vCard.total || 0}`, detail: `Ant: ${vCard.previousTotal || 0} · ${vCard.percentageChange >= 0 ? '+' : ''}${vCard.percentageChange || 0}%` },
        { label: 'ORIGEN QR', value: `${oCard.qrCount || 0} QR`, detail: `QR ${oCard.qrCount || 0} (${oCard.qrPercentage || 0}%) · Garita ${oCard.garitaCount || 0} (${oCard.garitaPercentage || 0}%)` },
        { label: 'TIEMPO PROMEDIO', value: `${tCard.averageMinutes || 0} min`, detail: `Máx: ${tCard.maxMinutes || 0} min · Total: ${tCard.totalHours || 0}h` },
        { label: 'PICO DE INGRESOS', value: `${pCard.peakLabel || '--'}`, detail: `${pCard.peakCount || 0} ingresos` },
        { label: 'ADENTRO <24 H', value: `${iCard.totalInside || 0}`, detail: `QR ${iCard.qrInside || 0} · Garita ${iCard.garitaInside || 0} · >8h ${iCard.over8Hours || 0}` },
        { label: 'SIN SALIDA >=24 H', value: `${iCard.over24Hours || 0}`, detail: `${iCard.over24Percentage || 0}% del período` },
        { label: 'ABIERTAS POST-CORTE', value: `${iCard.openCutoffVisits || 0}`, detail: 'Visitas en curso tras último corte' }
    ];

    const cardWidth = contentWidth / kpiCards.length;
    kpiCards.forEach((card, idx) => {
        const cardX = margin + (idx * cardWidth);
        doc.setFillColor(248, 249, 252);
        doc.setDrawColor(220, 224, 235);
        doc.roundedRect(cardX, y, cardWidth - 2, 23, 1.5, 1.5, 'FD');

        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(6.5);
        doc.text(card.label, cardX + (cardWidth - 2) / 2, y + 4.5, { align: 'center' });

        doc.setTextColor(38, 35, 58);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(11);
        doc.text(card.value, cardX + (cardWidth - 2) / 2, y + 10.5, { align: 'center' });

        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(6);
        doc.text(card.detail, cardX + (cardWidth - 2) / 2, y + 15, { align: 'center' });
        if (card.label === 'TIEMPO PROMEDIO') {
            doc.text(
                `Calculado con ${tCard.closedVisits || 0} visitas cerradas`,
                cardX + (cardWidth - 2) / 2,
                y + 20,
                { align: 'center' }
            );
        }
    });

    y += 29;

    // 2. SECCIÓN MÉTRICAS OPERATIVAS SECUNDARIAS
    drawSectionHeader('ASISTENCIA, NOVEDADES Y RONDAS REALIZADAS');

    const nov = metrics.novedades || {};
    const ast = metrics.asistencia || {};
    const rnd = metrics.rondas || {};

    const routinePoints = Array.isArray(rnd.routinePoints) ? rnd.routinePoints.join(', ') : '';
    const secPanels = [
        { title: 'NOVEDADES', lines: [`Total: ${nov.totalReported || 0}`, `Promedio/Día: ${nov.dailyAverage || 0}`] },
        { title: 'ASISTENCIA Y JORNADAS', lines: [
            `Personas que marcaron: ${ast.peopleMarked || 0}`,
            `Jornadas registradas: ${ast.registeredWorkdays || 0}`,
            `Jornadas completas: ${ast.completeWorkdays || 0}`,
            `Jornadas sin salida: ${ast.workdaysWithoutEgress || 0}`,
            `Promedio por jornada completa: ${ast.averageHoursPerWorkday || 0} h`
        ] },
        { title: 'RONDAS', lines: [
            `Cumplimiento: ${rnd.compliancePercentage || 0}% (${rnd.totalExecuted || 0} de ${(rnd.totalExecuted || 0) + (rnd.totalNotExecuted || 0)} intervalos)`,
            `Rutinas cumplidas: ${rnd.totalExecuted || 0}`,
            `Intervalos no cumplidos: ${rnd.totalNotExecuted || 0}`,
            `Puntos configurados: ${rnd.totalPointsVisited || 0}`,
            `Detalle de puntos: ${routinePoints || 'Sin datos'}`
        ] }
    ];

    const panelWidth = contentWidth / 3;
    secPanels.forEach((p, idx) => {
        const pX = margin + (idx * panelWidth);
        const panelHeight = 34;
        doc.setFillColor(252, 253, 255);
        doc.setDrawColor(220, 224, 235);
        doc.roundedRect(pX, y, panelWidth - 2, panelHeight, 1.5, 1.5, 'FD');

        doc.setTextColor(99, 102, 241);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(7);
        doc.text(p.title, pX + 4, y + 4.5);

        doc.setTextColor(38, 35, 58);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(6);
        p.lines.forEach((line: string, lineIndex: number) => {
            const textLines = doc.splitTextToSize(line, panelWidth - 10);
            doc.text(textLines, pX + 4, y + 9 + (lineIndex * 4));
        });
    });

    y += 40;

    const ensureSectionSpace = (requiredHeight: number, continuationTitle: string): void => {
        if (y + requiredHeight > height - 15) {
            doc.addPage();
            drawHeader(true);
            drawSectionHeader(continuationTitle);
        }
    };

    const drawReportTable = (
        title: string,
        headers: string[],
        rows: string[][],
        columnWidths: number[]
    ): void => {
        ensureSectionSpace(14, title);
        drawSectionHeader(title);
        const drawTableHeader = (): void => {
            doc.setFillColor(38, 35, 58);
            doc.rect(margin, y, contentWidth, 6, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(6);
            let x = margin;
            headers.forEach((header, index) => {
                doc.text(header, x + 2, y + 4);
                x += columnWidths[index];
            });
            y += 6;
        };
        if (rows.length === 0) {
            doc.setTextColor(112, 111, 142);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(7);
            doc.text('Sin datos para el período.', margin + 2, y + 4);
            y += 8;
            return;
        }
        drawTableHeader();
        rows.forEach((row, rowIndex) => {
            const cellLines = row.map((value, index) =>
                doc.splitTextToSize(val(value), columnWidths[index] - 4));
            const rowHeight = Math.max(6, ...cellLines.map((lines: string[]) => lines.length * 3));
            if (y + rowHeight > height - 15) {
                doc.addPage();
                drawHeader(true);
                drawSectionHeader(`${title} (CONTINUACIÓN)`);
                drawTableHeader();
            }
            if (rowIndex % 2 === 1) {
                doc.setFillColor(248, 249, 252);
                doc.rect(margin, y, contentWidth, rowHeight, 'F');
            }
            doc.setDrawColor(230, 230, 238);
            doc.rect(margin, y, contentWidth, rowHeight, 'S');
            doc.setTextColor(38, 35, 58);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(6);
            let x = margin;
            cellLines.forEach((lines: string[], index: number) => {
                doc.text(lines, x + 2, y + 3.8);
                x += columnWidths[index];
            });
            y += rowHeight;
        });
        y += 3;
    };

    // 3. PROVEEDORES Y TIEMPO PROMEDIO
    const providerSeries = Array.isArray(metrics.providerTypeChart) ? metrics.providerTypeChart : [];
    drawSectionHeader('INGRESOS Y PERMANENCIA PROMEDIO POR PROVEEDOR');

    const providerColumns = [
        { label: 'ETIQUETA', width: contentWidth - 76 },
        { label: 'INGRESOS', width: 32 },
        { label: 'PROMEDIO', width: 44 }
    ];
    const drawProviderTableHeader = (): void => {
        doc.setFillColor(38, 35, 58);
        doc.rect(margin, y, contentWidth, 6, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(6);
        let x = margin;
        providerColumns.forEach((column) => {
            doc.text(column.label, x + 2, y + 4);
            x += column.width;
        });
        y += 6;
    };

    if (providerSeries.length === 0) {
        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(7);
        doc.text('Sin datos de proveedores para el período.', margin + 2, y + 4);
        y += 8;
    } else {
        drawProviderTableHeader();
        providerSeries.forEach((provider: any, index: number) => {
            const nameLines = doc.splitTextToSize(val(provider.tagName), providerColumns[0].width - 4);
            const rowHeight = Math.max(5.5, nameLines.length * 3);
            if (y + rowHeight > height - 15) {
                doc.addPage();
                drawHeader(true);
                drawSectionHeader('INGRESOS Y PERMANENCIA POR PROVEEDOR (CONTINUACIÓN)');
                drawProviderTableHeader();
            }
            if (index % 2 === 1) {
                doc.setFillColor(248, 249, 252);
                doc.rect(margin, y, contentWidth, rowHeight, 'F');
            }
            doc.setDrawColor(230, 230, 238);
            doc.rect(margin, y, contentWidth, rowHeight, 'S');
            doc.setTextColor(38, 35, 58);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(6);
            let x = margin;
            doc.text(nameLines, x + 2, y + 3.8); x += providerColumns[0].width;
            doc.text(`${provider.count || 0}`, x + 2, y + 3.8); x += providerColumns[1].width;
            doc.text(`${provider.averageMinutes || 0} min`, x + 2, y + 3.8);
            y += rowHeight;
        });
    }

    y += 3;

    const departmentRanking = metrics.departmentRanking || {};
    const departmentRows = Array.isArray(departmentRanking.departments)
        ? departmentRanking.departments.map((department: any) => [
            val(department.departmentName),
            `${department.visitCount || 0}`,
            `${department.peopleCount || 0}`
        ])
        : [];
    drawReportTable(
        'RANKING DE DEPARTAMENTOS MÁS VISITADOS',
        ['DEPARTAMENTO', 'VISITAS', 'PERSONAS'],
        departmentRows,
        [153, 60, 60]
    );
    if (departmentRanking.unassignedVisitCount > 0) {
        ensureSectionSpace(8, 'DEPARTAMENTOS SIN ASIGNACIÓN (CONTINUACIÓN)');
        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(7);
        doc.text(
            `Sin área asignada: ${departmentRanking.unassignedVisitCount} visitas`,
            margin + 2,
            y + 4
        );
        y += 8;
    }

    const vehicleMetrics = metrics.vehicleMetrics || {};
    const vehicleTypes = Array.isArray(vehicleMetrics.byType) ? vehicleMetrics.byType : [];
    drawReportTable(
        'INGRESOS Y PERMANENCIA VEHICULAR POR TIPO',
        ['TIPO', 'INGRESOS', 'PROMEDIO', 'MÁXIMO', 'ADENTRO <24 H', 'SIN SALIDA >=24 H'],
        vehicleTypes.map((vehicle: any) => [
            val(vehicle.typeName),
            `${vehicle.entries || 0}`,
            vehicle.completedStays > 0 ? `${vehicle.averageStayMinutes} min` : 'Sin datos',
            vehicle.completedStays > 0 ? `${vehicle.maximumStayMinutes} min` : 'Sin datos',
            `${vehicle.insideNow || 0}`,
            `${vehicle.unregisteredExit || 0}`
        ]),
        [42, 32, 49, 45, 46, 59]
    );

    const vehicleTags = Array.isArray(vehicleMetrics.byTag) ? vehicleMetrics.byTag : [];
    drawReportTable(
        'VEHÍCULOS POR ETIQUETA',
        ['ETIQUETA', 'VEHÍCULOS', 'PROMEDIO DE PERMANENCIA'],
        vehicleTags.map((tag: any) => [
            val(tag.tagName),
            `${tag.count || 0}`,
            tag.completedStays > 0 ? `${tag.averageMinutes} min` : 'Sin datos'
        ]),
        [120, 55, 96]
    );

    const vehicleSeries = Array.isArray(vehicleMetrics.timeSeries) ? vehicleMetrics.timeSeries : [];
    drawReportTable(
        'VEHÍCULOS POR HORA / DÍA',
        ['PERÍODO', 'CAMIONES', 'LIVIANOS', 'SIN TIPO', 'OTROS TIPOS'],
        vehicleSeries.map((row: any) => [
            val(row.label),
            `${row.trucks || 0}`,
            `${row.lightVehicles || 0}`,
            `${row.untyped || 0}`,
            `${row.otherTypes || 0}`
        ]),
        [73, 50, 50, 50, 50]
    );

    const stateSeries = Array.isArray(metrics.ingressStateChart) ? metrics.ingressStateChart : [];
    drawReportTable(
        'ESTADO DE LOS INGRESOS',
        ['ESTADO', 'VISITAS'],
        stateSeries.map((state: any) => [val(state.stateName), `${state.count || 0}`]),
        [180, 93]
    );

    // 4. RUTINAS CUMPLIDAS POR DÍA Y LECTURAS POR PUNTO
    const roundsSeries = Array.isArray(rnd.timeSeries) ? rnd.timeSeries : [];
    drawReportTable(
        'RUTINAS CUMPLIDAS POR DÍA',
        ['DÍA', 'RUTINAS CUMPLIDAS'],
        roundsSeries.map((point: any) => [val(point.pointName), `${point.count || 0}`]),
        [180, 93]
    );

    const pointReadings = Array.isArray(rnd.pointReadings) ? rnd.pointReadings : [];
    drawReportTable(
        'LECTURAS CUMPLIDAS POR PUNTO',
        ['PUNTO', 'LECTURAS'],
        pointReadings.map((point: any) => [val(point.pointName), `${point.count || 0}`]),
        [180, 93]
    );

    // 5. LISTADOS DE VISITAS SEPARADOS POR TIEMPO SIN SALIDA
    const drawVisitorsTable = (
        title: string,
        visitors: any[],
        emptyMessage: string,
        unregisteredExit: boolean
    ): void => {
        if (y + 40 > height - 15) {
            doc.addPage();
            drawHeader(true);
        }

        drawSectionHeader(title, `${visitors.length} personas registradas`);
        if (visitors.length === 0) {
            doc.setFont(undefined, 'normal');
            doc.setFontSize(7);
            doc.setTextColor(112, 111, 142);
            doc.text(emptyMessage, margin + 2, y + 2);
            y += 7;
            return;
        }

        const activeColumns = [
            { label: 'DNI', width: 24 },
            { label: 'NOMBRE COMPLETO', width: 58 },
            { label: 'ORIGEN', width: 18 },
            { label: 'INGRESO', width: 34 },
            { label: 'SEDE / DEPTO', width: 48 },
            { label: 'AUTORIZADO POR', width: 48 },
            { label: 'HORAS', width: 18 },
            { label: 'ESTADO', width: 25 }
        ];

        const drawVisitorsTableHeader = (): void => {
            doc.setFillColor(38, 35, 58);
            doc.rect(margin, y, contentWidth, 6, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(6);

            let colX = margin;
            activeColumns.forEach(col => {
                doc.text(col.label, colX + 2, y + 4);
                colX += col.width;
            });
            y += 6;
        };

        drawVisitorsTableHeader();

        visitors.forEach((v: any, idx: number) => {
            let statusText = unregisteredExit ? 'Sin salida (>=24 h)' : 'En Curso';
            if (!unregisteredExit && v.over8Hours) {
                statusText = '> 8h Alerta';
            }

            // Fragmentar texto según el ancho asignado a cada columna para evitar sobreposición
            const dniLines = doc.splitTextToSize(val(v.dni), activeColumns[0].width - 3);
            const nameLines = doc.splitTextToSize(val(v.fullName), activeColumns[1].width - 3);
            const originLines = doc.splitTextToSize(val(v.origin), activeColumns[2].width - 3);
            const ingressLines = doc.splitTextToSize(`${val(v.ingressDate)} ${val(v.ingressTime)}`, activeColumns[3].width - 3);
            const deptLines = doc.splitTextToSize(val(v.departmentName), activeColumns[4].width - 3);
            const authLines = doc.splitTextToSize(val(v.authorizer), activeColumns[5].width - 3);
            const hoursLines = doc.splitTextToSize(`${val(v.elapsedHours)} h`, activeColumns[6].width - 3);
            const statusLines = doc.splitTextToSize(statusText, activeColumns[7].width - 3);

            // Determinar la altura dinámica de la fila basada en la columna con más líneas
            const maxLineCount = Math.max(
                dniLines.length,
                nameLines.length,
                originLines.length,
                ingressLines.length,
                deptLines.length,
                authLines.length,
                hoursLines.length,
                statusLines.length
            );

            const rowHeight = Math.max(5.5, maxLineCount * 3.2 + 1.5);

            // Verificar si la fila cabe en la página actual o requiere nueva página
            if (y + rowHeight > height - 15) {
                doc.addPage();
                drawHeader(true);
                drawSectionHeader(`${title} (CONTINUACIÓN)`);
                drawVisitorsTableHeader();
            }

            // Fondo alternado
            if (idx % 2 === 1) {
                doc.setFillColor(248, 249, 252);
                doc.rect(margin, y, contentWidth, rowHeight, 'F');
            }

            // Borde de la celda
            doc.setDrawColor(230, 230, 238);
            doc.rect(margin, y, contentWidth, rowHeight, 'S');

            doc.setTextColor(38, 35, 58);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(6);

            let cX = margin;

            // DNI
            doc.text(dniLines, cX + 2, y + 3.8); cX += activeColumns[0].width;

            // Nombre Completo
            doc.text(nameLines, cX + 2, y + 3.8); cX += activeColumns[1].width;

            // Origen
            doc.text(originLines, cX + 2, y + 3.8); cX += activeColumns[2].width;

            // Ingreso
            doc.text(ingressLines, cX + 2, y + 3.8); cX += activeColumns[3].width;

            // Sede / Depto
            doc.text(deptLines, cX + 2, y + 3.8); cX += activeColumns[4].width;

            // Autorizado Por
            doc.text(authLines, cX + 2, y + 3.8); cX += activeColumns[5].width;

            // Horas Adentro
            doc.text(hoursLines, cX + 2, y + 3.8); cX += activeColumns[6].width;

            // Estado / Alerta
            doc.setFont(undefined, 'bold');
            if (unregisteredExit || v.over24Hours) {
                doc.setTextColor(239, 68, 68); // Rojo
            } else if (v.over8Hours) {
                doc.setTextColor(245, 158, 11); // Naranja
            } else {
                doc.setTextColor(47, 155, 126); // Verde
            }
            doc.text(statusLines, cX + 2, y + 3.8);

            y += rowHeight;
        });
    };

    drawVisitorsTable(
        'PERSONAS EN INSTALACIONES (SIGUEN ADENTRO <24 H)',
        Array.isArray(activeVisitors) ? activeVisitors : [],
        'No hay visitas sin salida con menos de 24 horas.',
        false);
    drawVisitorsTable(
        'SALIDA NO REGISTRADA (24 H O MÁS)',
        Array.isArray(unregisteredExitVisitors) ? unregisteredExitVisitors : [],
        'No hay visitas con 24 horas o más sin salida registrada.',
        true);

    // Pie de Página
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFillColor(248, 249, 252);
        doc.rect(margin, height - 12, contentWidth, 7, 'F');

        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(6.5);
        doc.text('NetVisitors · Reporte de Indicadores Operativos', margin + 3, height - 7.5);
        doc.text(`Página ${page} de ${pages}`, width / 2, height - 7.5, { align: 'center' });
        doc.text('netliinks.com', width - margin - 3, height - 7.5, { align: 'right' });
    }

    const filename = `NetVisitors_Indicadores_${periodLabel.replace(/\s+/g, '_')}_${new Date().getFullYear()}.pdf`;
    doc.save(filename);
};
