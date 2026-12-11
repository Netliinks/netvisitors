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

export const createDashboardPdf = async ({ metrics, activeVisitors, periodLabel, sedeLabel }: {
    metrics: any,
    activeVisitors: any[],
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
        { label: 'VISITAS TOTALES', value: `${vCard.total || 0}`, detail: `vs anterior: ${vCard.percentageChange >= 0 ? '+' : ''}${vCard.percentageChange || 0}%` },
        { label: 'ORIGEN QR', value: `${oCard.qrCount || 0} QR`, detail: `QR: ${oCard.qrCount || 0} (${oCard.qrPercentage || 0}%) · Garita: ${oCard.garitaCount || 0} (${oCard.garitaPercentage || 0}%)` },
        { label: 'TIEMPO PROMEDIO', value: `${tCard.averageMinutes || 0} min`, detail: `Máx: ${tCard.maxMinutes || 0} min · Total: ${tCard.totalHours || 0}h` },
        { label: 'PICO DE INGRESOS', value: `${pCard.peakLabel || '--'}`, detail: `${pCard.peakCount || 0} ingresos` },
        { label: 'SIGUEN ADENTRO', value: `${iCard.totalInside || 0}`, detail: `QR ${iCard.qrInside || 0} · Garita ${iCard.garitaInside || 0} · >8h ${iCard.over8Hours || 0} · >24h ${iCard.over24Hours || 0}` }
    ];

    const cardWidth = contentWidth / 5;
    kpiCards.forEach((card, idx) => {
        const cardX = margin + (idx * cardWidth);
        doc.setFillColor(248, 249, 252);
        doc.setDrawColor(220, 224, 235);
        doc.roundedRect(cardX, y, cardWidth - 2, 18, 1.5, 1.5, 'FD');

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
    });

    y += 24;

    // 2. SECCIÓN MÉTRICAS OPERATIVAS SECUNDARIAS
    drawSectionHeader('ASISTENCIA, NOVEDADES Y RONDAS REALIZADAS');

    const nov = metrics.novedades || {};
    const ast = metrics.asistencia || {};
    const rnd = metrics.rondas || {};

    const topPoints = Array.isArray(rnd.top3Points)
        ? rnd.top3Points.map((point: any) => `${val(point.pointName)} (${point.count || 0})`).join(', ')
        : '';
    const secPanels = [
        { title: 'NOVEDADES', lines: [`Total: ${nov.totalReported || 0}`, `Promedio/Día: ${nov.dailyAverage || 0}`] },
        { title: 'ASISTENCIA CLIENTES Y EMPLEADOS', lines: [`Entradas: ${ast.ingressMarcations || 0}`, `Salidas: ${ast.egressMarcations || 0}`] },
        { title: 'RONDAS REALIZADAS', lines: [`Ejecutadas: ${rnd.totalExecuted || 0}`, `Puntos: ${rnd.totalPointsVisited || 0}`, `Última: ${val(rnd.lastRondaTime)}`, `Top: ${topPoints || 'Sin registros'}`] }
    ];

    const panelWidth = contentWidth / 3;
    secPanels.forEach((p, idx) => {
        const pX = margin + (idx * panelWidth);
        const panelHeight = 24;
        doc.setFillColor(252, 253, 255);
        doc.setDrawColor(220, 224, 235);
        doc.roundedRect(pX, y, panelWidth - 2, panelHeight, 1.5, 1.5, 'FD');

        doc.setTextColor(99, 102, 241);
        doc.setFont(undefined, 'bold');
        doc.setFontSize(7);
        doc.text(p.title, pX + 4, y + 4.5);

        doc.setTextColor(38, 35, 58);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(6.5);
        p.lines.forEach((line: string, lineIndex: number) => {
            const textLines = doc.splitTextToSize(line, panelWidth - 10);
            doc.text(textLines, pX + 4, y + 9 + (lineIndex * 3.5));
        });
    });

    y += 30;

    const ensureSectionSpace = (requiredHeight: number, continuationTitle: string): void => {
        if (y + requiredHeight > height - 15) {
            doc.addPage();
            drawHeader(true);
            drawSectionHeader(continuationTitle);
        }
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

    // 4. DISTRIBUCIÓN TEMPORAL DE RONDAS
    const roundsSeries = Array.isArray(rnd.timeSeries) ? rnd.timeSeries : [];
    if (y + 16 > height - 15) {
        doc.addPage();
        drawHeader(true);
    }
    drawSectionHeader('RONDAS POR PERÍODO', 'Cantidad de rondas ejecutadas');
    if (roundsSeries.length === 0) {
        doc.setTextColor(112, 111, 142);
        doc.setFont(undefined, 'normal');
        doc.setFontSize(7);
        doc.text('Sin rondas registradas en el período.', margin + 2, y + 4);
        y += 8;
    } else {
        const columns = 4;
        const cellWidth = contentWidth / columns;
        const rowHeight = 7;
        roundsSeries.forEach((point: any, index: number) => {
            if (index % columns === 0) {
                ensureSectionSpace(rowHeight, 'RONDAS POR PERÍODO (CONTINUACIÓN)');
            }
            const column = index % columns;
            const cellX = margin + (column * cellWidth);
            const text = `${val(point.pointName)}: ${point.count || 0}`;
            doc.setFillColor(index % 2 === 0 ? 248 : 255, index % 2 === 0 ? 249 : 255, index % 2 === 0 ? 252 : 255);
            doc.setDrawColor(230, 230, 238);
            doc.rect(cellX, y, cellWidth, rowHeight, 'FD');
            doc.setTextColor(38, 35, 58);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(6);
            const lines = doc.splitTextToSize(text, cellWidth - 4);
            doc.text(lines[0], cellX + 2, y + 4.5);
            if (column === columns - 1 || index === roundsSeries.length - 1) y += rowHeight;
        });
    }

    // 5. TABLA DE PERSONAS QUE SIGUEN ADENTRO (CON MULTI-LÍNEA AUTO-AJUSTABLE)
    if (Array.isArray(activeVisitors) && activeVisitors.length > 0) {
        if (y + 40 > height - 15) {
            doc.addPage();
            drawHeader(true);
        }

        drawSectionHeader('PERSONAS EN INSTALACIONES (SIGUEN ADENTRO AHORA)', `${activeVisitors.length} personas registradas`);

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

        const drawActiveVisitorsTableHeader = (): void => {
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

        drawActiveVisitorsTableHeader();

        // Filas de Tabla con multilínea y ajuste de celda automático
        activeVisitors.forEach((v: any, idx: number) => {
            let statusText = 'En Curso';
            if (v.over24Hours) {
                statusText = '> 24h Alerta';
            } else if (v.over8Hours) {
                statusText = '> 8h Alerta';
            }

            // Fragmentar texto según el ancho asignado a cada columna para evitar sobreposición
            const dniLines = doc.splitTextToSize(val(v.dni), activeColumns[0].width - 3);
            const nameLines = doc.splitTextToSize(val(v.fullName), activeColumns[1].width - 3);
            const originLines = doc.splitTextToSize(val(v.origin), activeColumns[2].width - 3);
            const ingressLines = doc.splitTextToSize(`${val(v.ingressDate)} ${val(v.ingressTime)}`, activeColumns[3].width - 3);
            const deptLines = doc.splitTextToSize(val(v.citadelName || v.departmentName), activeColumns[4].width - 3);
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
                drawSectionHeader('PERSONAS EN INSTALACIONES (CONTINUACION)');
                drawActiveVisitorsTableHeader();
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
            if (v.over24Hours) {
                doc.setTextColor(239, 68, 68); // Rojo
            } else if (v.over8Hours) {
                doc.setTextColor(245, 158, 11); // Naranja
            } else {
                doc.setTextColor(47, 155, 126); // Verde
            }
            doc.text(statusLines, cX + 2, y + 3.8);

            y += rowHeight;
        });
    }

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
