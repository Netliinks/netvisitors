import { getReportLogoInfo, drawReportLogo } from "./reportLogoHelper.js";
//import { getDetails, getSearch } from "../tools.js";
export const exportRoutinePdf = async (ar, start, end) => {
    //let control = await getSearch("service.id", ar.id, "Control")
    // @ts-ignore
    window.jsPDF = window.jspdf.jsPDF;
    // @ts-ignore
    var doc = new jsPDF();
    let listImages = [];
    const listRoutines = ['-2.1564602,-79.8936213', '-2.1549851,-79.8949893', '-2.1520254,-79.8977429', '-2.1496744,-79.9004169', '-2.1482098,-79.9032946', '-2.1476567,-79.906736', '-2.1469948,-79.9113936', '-2.1455394,-79.914659'];
    const logoInfo = await getReportLogoInfo();
    drawReportLogo(doc, logoInfo, 14, 11, 40, 8);
    //doc.setDrawColor(0, 0, 128);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(85, 35, `REPORTE DE RUTINA`);
    doc.setFontSize(10);
    //doc.setDrawColor(0, 0, 128);
    doc.setFillColor(1, 33, 133);
    doc.rect(5, 40, 42, 10, 'F');
    doc.line(5, 40, 205, 40);
    doc.line(5, 40, 5, 50);
    doc.setTextColor(255, 255, 255);
    doc.text(18, 47, "NOMBRE");
    doc.line(5, 50, 205, 50);
    doc.line(205, 40, 205, 50);
    doc.setTextColor(0, 0, 0);
    doc.setFont(undefined, 'normal');
    doc.text(50, 47, ar[0].rutina);
    doc.setFillColor(1, 33, 133);
    doc.rect(5, 51, 200, 10, 'F');
    doc.line(5, 51, 205, 51);
    doc.line(5, 51, 5, 61);
    doc.line(5, 61, 205, 61);
    doc.line(205, 51, 205, 51);
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, 'bold');
    doc.text(60, 58, `OBSERVACIONES DESDE ${start} HASTA ${end}`);
    let pagina = 1;
    doc.setTextColor(0, 0, 128);
    doc.text(10, 290, `Página ${pagina}`);
    let index = 0;
    let row = 61;
    //observaciones
    for (let i = 0; i < ar.length; i++) {
        let detail = ar[i];
        i == 0 ? null : index++;
        if (index >= listRoutines.length) {
            index = 0;
        }
        if (detail?.imagen !== '') {
            listImages.push(detail.imagen);
        }
        row += 4;
        //65 75 72 79 82 83 85
        doc.setFontSize(8);
        doc.setFillColor(1, 33, 133);
        doc.rect(5, row, 17, 10, 'F');
        doc.line(5, row, 205, row);
        doc.line(5, row, 5, row + 10);
        doc.line(205, row, 205, row + 10);
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text(8, row + 7, "ESTADO");
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(23, row + 7, detail.estado);
        doc.setFillColor(1, 33, 133);
        doc.rect(41, row, 15, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text(43, row + 7, "CORDS");
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(57, row + 7, listRoutines[index]);
        doc.setFillColor(1, 33, 133);
        doc.rect(112, row, 18, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text(114, row + 7, "GUARDIA");
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(132, row + 7, detail.usuario);
        doc.setFillColor(1, 33, 133);
        doc.rect(5, row + 10, 17, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text(8, row + 17, "FECHA");
        doc.line(5, row + 10, 205, row + 10);
        doc.line(5, row + 20, 205, row + 20);
        doc.line(5, row + 10, 5, row + 20);
        doc.line(205, row + 10, 205, row + 20);
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        doc.text(23, row + 14, detail.fecha);
        doc.text(23, row + 18, detail.hora);
        doc.line(41, row + 10, 41, row + 20);
        var lMargin = 43; //left margin in mm
        var rMargin = 2; //right margin in mm
        var pdfInMM = 205; //210;  // width of A4 in mm
        var paragraph = doc.splitTextToSize(detail.observacion, (pdfInMM - lMargin - rMargin));
        doc.text(lMargin, row + 15, paragraph);
        //doc.text(43, row+17, detail.observacion);
        row += 20;
        if (ar[i + 1] != undefined) {
            if (pagina == 1) {
                if ((row + 24) > 286) {
                    doc.addPage();
                    row = (15 - 4);
                    pagina += 1;
                    doc.setFont(undefined, 'bold');
                    doc.setFontSize(10);
                    doc.setTextColor(0, 0, 128);
                    doc.text(10, 290, `Página ${pagina}`);
                }
            }
            else {
                if ((row + 24) > 296) {
                    doc.addPage();
                    row = (15 - 4);
                    pagina += 1;
                    doc.setFont(undefined, 'bold');
                    doc.setFontSize(10);
                    doc.setTextColor(0, 0, 128);
                    doc.text(10, 290, `Página ${pagina}`);
                }
            }
        }
    }
    if (listImages.length != 0) {
        if (row + 60 > 286) {
            doc.addPage();
            row = 15;
            pagina += 1;
            doc.setFont(undefined, 'bold');
            doc.setFontSize(10);
            doc.setTextColor(0, 0, 128);
            doc.text(10, 290, `Página ${pagina}`);
        }
        else {
            row += 10;
        }
        doc.setFont(undefined, 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(102, row, `IMÁGENES`);
        row += 5;
        let column = 5;
        for (let i = 0; i < listImages.length; i++) {
            doc.addImage(listImages[i], "JPEG", column, row, 45, 50);
            column += 51;
            //console.log("row "+row)
            if (column > 200) {
                //console.log("row total "+row)
                if ((row + 65) > 225) {
                    if (listImages[i + 1] != null) {
                        doc.addPage();
                        column = 5;
                        row = 15;
                        pagina += 1;
                        doc.setFont(undefined, 'bold');
                        doc.setFontSize(10);
                        doc.setTextColor(0, 0, 128);
                        doc.text(10, 290, `Página ${pagina}`);
                    }
                }
                else {
                    column = 5;
                    row += 60;
                }
            }
        }
    }
    // Save the PDF
    var d = new Date();
    var title = "Rutina_" + `${ar?.name ?? ''}` + d.getDate() + "_" + (d.getMonth() + 1) + "_" + d.getFullYear() + `.pdf`;
    doc.save(title);
};
// Generador vigente: A4 horizontal para preservar toda la información de la rutina.
export const exportRoutinePdf2 = async (ar, _users, flipImage, index = 1, total = 1) => {
    const logoInfo = await getReportLogoInfo();
    // @ts-ignore
    window.jsPDF = window.jspdf.jsPDF;
    // @ts-ignore
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const rows = Array.isArray(ar) ? ar : [];
    const images = [];
    const PAGE_WIDTH = 297;
    const MARGIN = 10;
    const CONTENT_WIDTH = 277;
    const TABLE_BOTTOM = 198;
    const NAVY = [15, 45, 82];
    const BLUE = [29, 78, 216];
    const BORDER = [229, 231, 235];
    const MUTED = [107, 114, 128];
    const TEXT = [55, 65, 81];
    const SUCCESS = [21, 128, 61];
    const DANGER = [220, 38, 38];
    const lineHeight = 3.4;
    const cellPadding = 2;
    const clean = (value) => String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const getLines = (value, width) => {
        const lines = doc.splitTextToSize(clean(value) || '-', width);
        return Array.isArray(lines) ? lines : [lines];
    };
    const getHeight = (lines) => Math.max(1, lines.length) * lineHeight + (cellPadding * 2);
    const formatTime = (value) => {
        const text = clean(value);
        const match = text.match(/(\d{2}:\d{2})(?::\d{2})?$/);
        return match ? match[1] : (text || '-');
    };
    const first = rows[0] || {};
    const noCumplidos = rows.filter((row) => clean(row?.estado).toLowerCase() === 'no cumplido').length;
    const cumplidos = rows.length - noCumplidos;
    const evidenceCount = rows.filter((row) => Boolean(row?.imagen)).length;
    const generatedAt = new Date().toLocaleString('es-EC', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    let page = 1;
    const drawFooter = (pageNumber, totalPages) => {
        doc.setFillColor(248, 250, 252);
        doc.rect(MARGIN, 200, CONTENT_WIDTH, 7, 'F');
        doc.setDrawColor(241, 245, 249);
        doc.line(MARGIN, 200, PAGE_WIDTH - MARGIN, 200);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MUTED);
        doc.text('Reporte de Rutina · NetGuard', MARGIN + 3, 204.5);
        doc.text(`Página ${pageNumber} de ${totalPages}`, PAGE_WIDTH / 2, 204.5, { align: 'center' });
        doc.text('info@netliinks.com · netliinks.com/netguard', PAGE_WIDTH - MARGIN - 3, 204.5, { align: 'right' });
    };
    const drawHeader = (continuation = false) => {
        doc.setFillColor(...NAVY);
        doc.rect(MARGIN, 5, CONTENT_WIDTH, 1.5, 'F');
        drawReportLogo(doc, logoInfo, MARGIN + 4, 10, 40, 8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...NAVY);
        doc.text(continuation ? 'REPORTE DE RUTINA - CONTINUACIÓN' : 'REPORTE DE RUTINA', PAGE_WIDTH / 2, 14, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(continuation ? `${clean(first.rutina)} · ${clean(first.cliente)}` : 'Evidencia de rutina', PAGE_WIDTH / 2, 18, { align: 'center' });
        doc.text(`Generado: ${generatedAt}`, PAGE_WIDTH - MARGIN, 15, { align: 'right' });
        doc.setDrawColor(...BORDER);
        doc.line(MARGIN, 23, PAGE_WIDTH - MARGIN, 23);
    };
    const drawSection = (title, y, note = '') => {
        doc.setFillColor(...BLUE);
        doc.rect(MARGIN, y, 1.2, 4, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...NAVY);
        doc.text(title, MARGIN + 3, y + 3);
        if (note) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(...MUTED);
            doc.text(note, PAGE_WIDTH - MARGIN, y + 3, { align: 'right' });
        }
    };
    const drawInfoCell = (x, y, width, label, value) => {
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(...BORDER);
        doc.rect(x, y, 27, 9, 'FD');
        doc.setFillColor(255, 255, 255);
        doc.rect(x + 27, y, width - 27, 9, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.3);
        doc.setTextColor(...MUTED);
        doc.text(label.toUpperCase(), x + 2, y + 5.4);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.7);
        doc.setTextColor(...TEXT);
        doc.text(getLines(value, width - 31).slice(0, 2), x + 29, y + 3.7);
    };
    const columns = [
        { key: 'number', title: ['#'], width: 8 },
        { key: 'date', title: ['FECHA /', 'HORA'], width: 26 },
        { key: 'location', title: ['UBICACIÓN'], width: 45 },
        { key: 'guard', title: ['GUARDIA'], width: 50 },
        { key: 'detail', title: ['DETALLE'], width: 84 },
        { key: 'status', title: ['MARCACIÓN'], width: 25 },
        { key: 'coordinates', title: ['COORDENADAS', 'GPS'], width: 39 }
    ];
    const columnX = (() => {
        let x = MARGIN;
        return columns.map((column) => {
            const start = x;
            x += column.width;
            return start;
        });
    })();
    const drawTableHeader = (y) => {
        doc.setFillColor(...NAVY);
        doc.setDrawColor(...NAVY);
        doc.rect(MARGIN, y, CONTENT_WIDTH, 9, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(255, 255, 255);
        columns.forEach((column, columnIndex) => {
            const center = columnX[columnIndex] + (column.width / 2);
            doc.text(column.title, center, column.title.length > 1 ? y + 3.2 : y + 5.3, { align: 'center' });
            if (columnIndex > 0)
                doc.line(columnX[columnIndex], y, columnX[columnIndex], y + 9);
        });
    };
    const drawCell = (lines, x, y, width, rowHeight, options = {}) => {
        const values = Array.isArray(lines) ? lines : getLines(lines, width - (cellPadding * 2));
        const firstLineY = y + (rowHeight - (values.length * lineHeight)) / 2 + 2.2;
        doc.setFont('helvetica', options.bold ? 'bold' : 'normal');
        doc.setFontSize(options.size ?? 7.4);
        doc.setTextColor(...(options.color ?? TEXT));
        values.forEach((line, lineIndex) => {
            doc.text(line, options.align === 'center' ? x + (width / 2) : x + cellPadding, firstLineY + (lineIndex * lineHeight), { align: options.align ?? 'left' });
        });
    };
    const addTablePage = () => {
        doc.addPage();
        page += 1;
        drawHeader(true);
        drawSection('BITÁCORA DE RUTINAS', 29, `${rows.length} registros · ${evidenceCount} evidencias`);
        drawTableHeader(35);
        return 44;
    };
    drawHeader();
    // @ts-ignore
    const selectedStatus = document.getElementById('status-export')?.value ?? 'Todos';
    const summaryItems = selectedStatus === 'Marcadas'
        ? [{ value: rows.length, label: 'REGISTROS', color: NAVY }, { value: cumplidos, label: 'CUMPLIDOS', color: SUCCESS }]
        : selectedStatus === 'NoMarcadas'
            ? [{ value: rows.length, label: 'REGISTROS', color: NAVY }, { value: noCumplidos, label: 'NO MARCADOS', color: DANGER }]
            : [
                { value: rows.length, label: 'REGISTROS', color: NAVY },
                { value: cumplidos, label: 'CUMPLIDOS', color: SUCCESS },
                { value: noCumplidos, label: 'NO MARCADOS', color: DANGER }
            ];
    doc.setDrawColor(...BORDER);
    doc.rect(MARGIN, 28, CONTENT_WIDTH, 15, 'S');
    const summaryWidth = CONTENT_WIDTH / summaryItems.length;
    summaryItems.forEach((item, itemIndex) => {
        const center = MARGIN + (summaryWidth * itemIndex) + (summaryWidth / 2);
        if (itemIndex > 0)
            doc.line(MARGIN + (summaryWidth * itemIndex), 28, MARGIN + (summaryWidth * itemIndex), 43);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(...item.color);
        doc.text(String(item.value), center, 34.5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(...MUTED);
        doc.text(item.label, center, 39.5, { align: 'center' });
    });
    drawSection('DETALLE DEL SERVICIO', 48);
    drawInfoCell(MARGIN, 54, 136, 'Rutina', first.rutina);
    drawInfoCell(151, 54, 136, 'Cliente', first.cliente);
    drawInfoCell(MARGIN, 63, 136, 'Fecha inicial', first.inicio);
    drawInfoCell(151, 63, 136, 'Fecha final', first.fin);
    let row = 78;
    drawSection('BITÁCORA DE RUTINAS', row, `${rows.length} registros · ${evidenceCount} evidencias`);
    row += 6;
    drawTableHeader(row);
    row += 9;
    rows.forEach((detail, rowIndex) => {
        const status = clean(detail?.estado) || '-';
        const failed = status.toLowerCase() === 'no cumplido';
        const date = failed && clean(detail?.fechaObjetivo) ? clean(detail.fechaObjetivo) : clean(detail?.fecha);
        const time = failed && clean(detail?.horaObjetivo) ? formatTime(detail.horaObjetivo) : formatTime(detail?.hora);
        const location = clean(detail?.ubicacion) || 'Sin ubicación';
        const guard = failed ? 'Sin marcación' : (clean(detail?.usuario) || '-');
        const observation = failed ? (clean(detail?.observacion) || 'Sin marcación registrada') : (clean(detail?.observacion) || '-');
        const coordinates = clean(detail?.cords);
        const cells = [
            [String(detail?.imageTag ?? rowIndex + 1)],
            [date || '-', time],
            getLines(location, columns[2].width - 4),
            getLines(guard, columns[3].width - 4),
            getLines(observation, columns[4].width - 4),
            [failed ? 'NO MARCÓ' : status.toUpperCase()],
            failed || !coordinates ? [failed ? 'NO MARCÓ' : '-'] : getLines(coordinates.replace(/,/g, ', '), columns[6].width - 4)
        ];
        const rowHeight = Math.max(13, ...cells.map((lines) => getHeight(lines)));
        if (row + rowHeight > TABLE_BOTTOM)
            row = addTablePage();
        if (detail?.imagen)
            images.push({ ...detail, imageTag: detail.imageTag ?? rowIndex + 1, estado: status });
        doc.setFillColor(...(failed ? [254, 242, 242] : (rowIndex % 2 === 0 ? [255, 255, 255] : [248, 250, 252])));
        doc.setDrawColor(...(failed ? [254, 202, 202] : BORDER));
        doc.rect(MARGIN, row, CONTENT_WIDTH, rowHeight, 'FD');
        columns.forEach((column, columnIndex) => {
            if (columnIndex > 0)
                doc.line(columnX[columnIndex], row, columnX[columnIndex], row + rowHeight);
            const isStatus = column.key === 'status';
            const isCoordinates = column.key === 'coordinates';
            drawCell(cells[columnIndex], columnX[columnIndex], row, column.width, rowHeight, {
                align: ['number', 'date', 'status', 'coordinates'].includes(column.key) ? 'center' : 'left',
                bold: isStatus || (failed && column.key === 'guard'),
                color: failed && (isStatus || isCoordinates) ? DANGER : TEXT,
                size: isCoordinates ? 6.9 : 7.4
            });
        });
        if (!failed && coordinates) {
            doc.link(columnX[6], row, columns[6].width, rowHeight, {
                url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`
            });
        }
        row += rowHeight;
    });
    if (images.length) {
        const photoCardWidth = 63;
        const photoCardHeight = 45;
        const photoImageHeight = 34;
        const photoGap = 6;
        const startPhotoPage = (continuation = false) => {
            doc.addPage();
            page += 1;
            drawHeader(true);
            row = 29;
            drawSection(continuation ? 'ANEXO FOTOGRÁFICO - CONTINUACIÓN' : 'ANEXO FOTOGRÁFICO', row, `${images.length} fotografías · Evidencias de rutina`);
            row += 7;
        };
        if (row + photoCardHeight + 12 > TABLE_BOTTOM) {
            startPhotoPage();
        }
        else {
            row += 7;
            drawSection('ANEXO FOTOGRÁFICO', row, `${images.length} fotografías · Evidencias de rutina`);
            row += 7;
        }
        let column = MARGIN;
        images.forEach((image, imageIndex) => {
            if (row + photoCardHeight > TABLE_BOTTOM) {
                startPhotoPage(true);
                column = MARGIN;
            }
            const failed = clean(image.estado).toLowerCase() === 'no cumplido';
            doc.setDrawColor(...(failed ? [254, 202, 202] : BORDER));
            doc.roundedRect(column, row, photoCardWidth, photoCardHeight, 1.5, 1.5, 'S');
            try {
                if (flipImage) {
                    doc.addImage(image.imagen, 'JPEG', column + 0.5, row + 0.5 - (photoCardWidth - 1), photoImageHeight, photoCardWidth - 1, null, null, -90);
                }
                else {
                    doc.addImage(image.imagen, 'JPEG', column + 0.5, row + 0.5, photoCardWidth - 1, photoImageHeight);
                }
            }
            catch (_) {
                doc.setFillColor(243, 244, 246);
                doc.rect(column + 0.5, row + 0.5, photoCardWidth - 1, photoImageHeight, 'F');
                doc.setFont('helvetica', 'italic');
                doc.setFontSize(7.5);
                doc.setTextColor(...MUTED);
                doc.text('Sin imagen adjunta', column + (photoCardWidth / 2), row + (photoImageHeight / 2) + 2, { align: 'center' });
            }
            const detailY = row + photoImageHeight + 0.5;
            doc.setFillColor(...(failed ? [254, 242, 242] : [248, 250, 252]));
            doc.rect(column + 0.5, detailY, photoCardWidth - 1, photoCardHeight - photoImageHeight - 1, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(...(failed ? DANGER : TEXT));
            doc.text(`Foto ${image.imageTag} · ${formatTime(image.hora)}`, column + 3, detailY + 5.5);
            if (clean(image.cords)) {
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(...BLUE);
                doc.text('Ver mapa', column + photoCardWidth - 4, detailY + 5.5, { align: 'right' });
                doc.link(column + photoCardWidth - 20, detailY + 1, 17, 5, { url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean(image.cords))}` });
            }
            column += photoCardWidth + photoGap;
            if (column + photoCardWidth > PAGE_WIDTH - MARGIN || imageIndex === images.length - 1) {
                column = MARGIN;
                row += photoCardHeight + 4;
            }
        });
    }
    const totalPages = doc.getNumberOfPages();
    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
        doc.setPage(pageNumber);
        drawFooter(pageNumber, totalPages);
    }
    const today = new Date();
    const routineName = clean(first.rutina).replace(/\s+/g, '_');
    const title = `Reporte_de_Rutina_${routineName}_${today.getDate()}_${today.getMonth() + 1}_${today.getFullYear()}.pdf`;
    doc.save(title);
    return { allSucceeded: true, isDownload: true };
};
