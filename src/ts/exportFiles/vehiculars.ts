import { generateFileSimpleCsv, generateFileSimpleXls } from "../tools.js";
import { getFile, NetliinkBase } from "../endpoints.js";
import { getReportLogoDataUrl } from "./reportLogoHelper.js";

//import {generateFile } from "../tools";
const blobToBase64 = async (blobUrl: any) => {
    if (!blobUrl || typeof blobUrl !== 'string') return null;
    const str = blobUrl.trim();
    if (!str || str === 'null' || str === 'undefined') return null;
    if (str.startsWith('data:image')) return str;
    try {
        let fetchUrl = str;
        if (!str.startsWith('http') && !str.startsWith('blob:')) {
            fetchUrl = `${NetliinkBase}rest/files?fileRef=${encodeURIComponent(str)}`;
        }
        const token = localStorage.getItem('token');
        const headers: any = token ? { 'Authorization': `Bearer ${token}` } : {};

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const response = await fetch(fetchUrl, { headers, signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) return null;
        const blob = await response.blob();

        return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const res = reader.result;
                if (typeof res === 'string' && res.startsWith('data:image')) {
                    resolve(res);
                } else {
                    resolve(null);
                }
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch (err) {
        console.warn('Error convirtiendo imagen a Base64:', err);
        return null;
    }
};

export const exportVehicularPdf = async (ar: any, start: any, end: any) => {
    try {
        const reportLogoUrl = await getReportLogoDataUrl();

        // @ts-ignore
        window.jsPDF = window.jspdf.jsPDF;
        // @ts-ignore
        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 10;
        const tableWidth = pageWidth - (margin * 2);
        let y = 10;
        let pageNumber = 1;

        const fullName = (user: any) => `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();
        const guardName = (user: any) => {
            if (!user) return '-';
            if (typeof user === 'string') return user;
            const name = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();
            return name || user?.username || '-';
        };
        const stateName = (vehicular: any) => vehicular?.visitState?.name?.trim() || 'Sin estado';
        const stateKey = (vehicular: any) => stateName(vehicular).toLocaleLowerCase();
        const displayDateTime = (date: any, time: any) => {
            const value = `${date ?? ''} ${time ?? ''}`.trim();
            return value || '-';
        };
        const supplierName = (vehicular: any) => {
            const supplier = vehicular?.supplier?.trim() ?? '';
            const type = vehicular?.type?.trim() ?? '';
            if (supplier && type) return `${supplier} (${type})`;
            return supplier || type || '-';
        };

        const getPhotoCount = (v: any) => {
            if (Array.isArray(v?.fetchedImages) && v.fetchedImages.length > 0) {
                return v.fetchedImages.length;
            }
            let count = 0;
            ['image', 'image2', 'image3', 'image4', 'image5', 'image6'].forEach((f) => {
                const val = v?.[f];
                if (val !== undefined && val !== null && String(val).trim() !== '' && String(val) !== 'null' && String(val) !== 'undefined') {
                    count++;
                }
            });
            return count;
        };

        // [ANEXO FOTOGRÁFICO / OBTENCIÓN DE IMÁGENES DESHABILITADO TEMPORALMENTE]
        /*
        const allEvidences = [];
        for (let index = 0; index < ar.length; index++) {
            const vehicular = ar[index];
            const recordNumber = index + 1;
            const recordPhotos = [];

            if (Array.isArray(vehicular?.fetchedImages) && vehicular.fetchedImages.length > 0) {
                for (let i = 0; i < vehicular.fetchedImages.length; i++) {
                    const item = vehicular.fetchedImages[i];
                    const base64Src = await blobToBase64(item.url);
                    recordPhotos.push({
                        recordNumber,
                        photoIndex: i + 1,
                        totalPhotosInRecord: 0,
                        licensePlate: vehicular?.licensePlate || '-',
                        driver: vehicular?.driver || '-',
                        date: vehicular?.ingressDate || '-',
                        time: vehicular?.ingressTime || '-',
                        src: base64Src,
                    });
                }
            } else {
                const fields = ['image', 'image2', 'image3', 'image4', 'image5', 'image6'];
                for (let i = 0; i < fields.length; i++) {
                    const key = fields[i];
                    const val = vehicular?.[key];
                    if (val !== undefined && val !== null && String(val).trim() !== '' && String(val) !== 'null' && String(val) !== 'undefined') {
                        let imgUrl = String(val).trim();
                        if (!imgUrl.startsWith('data:') && !imgUrl.startsWith('blob:') && !imgUrl.startsWith('http')) {
                            try {
                                imgUrl = await getFile(imgUrl);
                            } catch (err) {
                                console.warn(`Error al obtener ${key} en registro ${recordNumber}:`, err);
                                imgUrl = '';
                            }
                        }
                        if (imgUrl) {
                            const base64Src = await blobToBase64(imgUrl);
                            recordPhotos.push({
                                recordNumber,
                                photoIndex: i + 1,
                                totalPhotosInRecord: 0,
                                licensePlate: vehicular?.licensePlate || '-',
                                driver: vehicular?.driver || '-',
                                date: vehicular?.ingressDate || '-',
                                time: vehicular?.ingressTime || '-',
                                src: base64Src,
                            });
                        }
                    }
                }
            }

            recordPhotos.forEach((photo) => {
                photo.totalPhotosInRecord = recordPhotos.length;
                allEvidences.push(photo);
            });
        }
        */
        const allEvidences = [];

        const stats = {
            total: ar.length,
            finalizado: ar.filter((v: any) => stateKey(v) === 'finalizado').length,
            enCurso: ar.filter((v: any) => stateKey(v) === 'en curso').length,
            pendiente: ar.filter((v: any) => stateKey(v) === 'pendiente').length,
            emergente: ar.filter((v: any) => stateKey(v) === 'emergente').length,
            totalPhotos: 0,
        };

        const userCounts = ar.reduce((acc: any, vehicular: any) => {
            const name = guardName(vehicular?.ingressIssued || vehicular?.ingressIssuedId || vehicular?.user) || 'Sistema';
            acc[name] = (acc[name] || 0) + 1;
            return acc;
        }, {});

        const now = new Date();
        const timestamp = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

        const statusColors = (state: any) => {
            const s = (state || '').toLowerCase();
            if (s === 'finalizado') return { text: [27, 138, 65], background: [232, 245, 233] };
            if (s === 'pendiente') return { text: [188, 130, 0], background: [255, 248, 225] };
            if (s === 'en curso') return { text: [25, 100, 190], background: [227, 242, 253] };
            if (s === 'emergente') return { text: [200, 45, 60], background: [255, 235, 238] };
            return { text: [100, 100, 100], background: [240, 240, 240] };
        };

        const drawFooter = (number: any) => {
            doc.setFillColor(248, 249, 252);
            doc.rect(margin, pageHeight - 14, tableWidth, 8, 'F');
            doc.setFont(undefined, 'normal');
            doc.setTextColor(145, 145, 145);
            doc.setFontSize(7);
            const footerText = 'Registro Vehicular · NetGuard by ';
            doc.text(footerText, margin + 3, pageHeight - 9);
            doc.addImage('./public/src/assets/pictures/logo_n.png', 'PNG', margin + 4 + doc.getTextWidth(footerText), pageHeight - 11.6, 14, 3.5);
            doc.text(`Página ${number}`, pageWidth / 2, pageHeight - 9, { align: 'center' });
            doc.text('info@netliinks.com · https://netliinks.com/netguard', pageWidth - margin - 3, pageHeight - 9, { align: 'right' });
        };

        const drawHeader = (continuation = false) => {
            doc.setFillColor(0, 32, 96);
            doc.rect(margin, 10, tableWidth, 2, 'F');
            if (reportLogoUrl && reportLogoUrl.trim().length > 0) {
                try {
                    doc.addImage(reportLogoUrl, reportLogoUrl.startsWith("data:image/jpeg") ? "JPEG" : "PNG", margin, 15.75, 48, 8.5);
                } catch (e) {
                    console.warn("Error agregando logotipo del reporte:", e);
                }
            }
            doc.setTextColor(0, 32, 96);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(15);
            doc.text(continuation ? 'REGISTRO VEHICULAR · CONTINUACIÓN' : 'REGISTRO VEHICULAR', pageWidth / 2, 21, { align: 'center' });
            doc.setFont(undefined, 'normal');
            doc.setTextColor(120, 120, 120);
            doc.setFontSize(8);
            doc.text('Bitácora Digital · Historial de accesos vehiculares', pageWidth / 2, 26, { align: 'center' });
            doc.setFontSize(7);
            doc.text(`Fecha: ${timestamp}`, pageWidth - margin, 20, { align: 'right' });
            doc.setDrawColor(220, 220, 220);
            doc.line(margin, 32, pageWidth - margin, 32);
            y = 37;
        };

        const drawSection = (title: any, details = '') => {
            doc.setFillColor(27, 94, 170);
            doc.rect(margin, y, 1.2, 4.5, 'F');
            doc.setTextColor(0, 32, 96);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(8);
            doc.text(title, margin + 3, y + 3.3);
            if (details) {
                doc.setFont(undefined, 'normal');
                doc.setTextColor(145, 145, 145);
                doc.setFontSize(7);
                doc.text(details, pageWidth - margin, y + 3.3, { align: 'right' });
            }
            y += 7;
        };

        const drawSummary = () => {
            const cards = [
                { label: 'TOTAL REGISTROS', value: stats.total, color: [0, 32, 96] },
                { label: 'FINALIZADO', value: stats.finalizado, color: [27, 138, 65] },
                { label: 'EN CURSO', value: stats.enCurso, color: [25, 100, 190] },
                { label: 'PENDIENTE', value: stats.pendiente, color: [188, 130, 0] },
                { label: 'EMERGENTE', value: stats.emergente, color: [200, 45, 60] },
            ];
            const cardWidth = tableWidth / cards.length;
            const cardHeight = 17;
            cards.forEach((card, index) => {
                const x = margin + (index * cardWidth);
                doc.setFillColor(248, 249, 252);
                doc.setDrawColor(225, 229, 235);
                doc.rect(x, y, cardWidth - 1.5, cardHeight, 'FD');
                doc.setTextColor(card.color[0], card.color[1], card.color[2]);
                doc.setFont(undefined, 'bold');
                doc.setFontSize(13);
                doc.text(String(card.value), x + ((cardWidth - 1.5) / 2), y + 7.5, { align: 'center' });
                doc.setTextColor(100, 100, 100);
                doc.setFont(undefined, 'normal');
                doc.setFontSize(6.5);
                doc.text(card.label, x + ((cardWidth - 1.5) / 2), y + 12.5, { align: 'center' });
            });
            y += cardHeight + 6;
        };

        const drawPeriod = () => {
            drawSection('DETALLE DEL PERIODO');
            const cells = [
                { label: 'DESDE', value: start || '-' },
                { label: 'HASTA', value: end || '-' },
                { label: 'ORIGEN', value: 'NetGuard · Control Vehicular' },
                { label: 'TOTAL REGISTROS', value: `${stats.total} vehículos registrados` },
            ];
            const width = tableWidth / cells.length;
            const height = 12;
            cells.forEach((cell, index) => {
                const x = margin + (index * width);
                doc.setFillColor(252, 253, 255);
                doc.setDrawColor(225, 229, 235);
                doc.rect(x, y, width, height, 'FD');
                doc.setTextColor(135, 135, 150);
                doc.setFont(undefined, 'normal');
                doc.setFontSize(6);
                doc.text(cell.label, x + 3, y + 4);
                doc.setTextColor(35, 50, 75);
                doc.setFont(undefined, 'bold');
                doc.setFontSize(7.5);
                doc.text(doc.splitTextToSize(cell.value, width - 6), x + 3, y + 8);
            });
            y += height + 6;
        };

        const drawUsers = () => {
            drawSection('USUARIOS REGISTRADORES');
            const users = Object.entries(userCounts).map(([name, count]) => `${name} (${count})`).join(' · ') || 'Sin registros';
            const lines = doc.splitTextToSize(users, tableWidth - 8);
            const height = Math.max(10, (lines.length * 3.5) + 5);
            doc.setFillColor(248, 249, 252);
            doc.setDrawColor(225, 229, 235);
            doc.rect(margin, y, tableWidth, height, 'FD');
            doc.setTextColor(70, 70, 80);
            doc.setFont(undefined, 'normal');
            doc.setFontSize(7);
            doc.text(lines, margin + 3, y + 5);
            y += height + 6;
        };

        const drawEvidence = (base64Img: any, xPosition: any, yPosition: any, width: any, height: any) => {
            if (!base64Img || typeof base64Img !== 'string' || !base64Img.startsWith('data:')) return false;
            try {
                const format = base64Img.includes('png') || base64Img.includes('PNG') ? 'PNG' : 'JPEG';
                doc.addImage(base64Img, format, xPosition + 2, yPosition + 2, width - 4, height - 4);
                return true;
            } catch (error) {
                console.warn('No se pudo incluir la evidencia vehicular en el PDF.', error);
                return false;
            }
        };

        const columns = [
            { key: 'index', label: '#', width: 7 },
            { key: 'licensePlate', label: 'PLACA', width: 23 },
            { key: 'driver', label: 'CONDUCTOR', width: 40 },
            { key: 'dni', label: 'DNI', width: 20 },
            { key: 'supplier', label: 'PROVEEDOR / TIPO', width: 42 },
            { key: 'entry', label: 'ENTRADA', width: 27 },
            { key: 'entryBy', label: 'REGISTRA ENTRADA', width: 32 },
            { key: 'exit', label: 'SALIDA', width: 27 },
            { key: 'exitBy', label: 'REGISTRA SALIDA', width: 32 },
            { key: 'state', label: 'ESTADO', width: 27 },
        ];

        const xPositions: any = {};
        let currentX = margin;
        columns.forEach((column: any) => {
            xPositions[column.key] = currentX;
            currentX += column.width;
        });

        const drawTableHeader = () => {
            doc.setFillColor(0, 32, 96);
            doc.rect(margin, y, tableWidth, 8, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(5.6);
            columns.forEach((column: any) => {
                const label = doc.splitTextToSize(column.label, column.width - 2);
                doc.text(label, xPositions[column.key] + 1.5, y + 3.1);
            });
            y += 8;
        };

        const addPage = () => {
            doc.addPage();
            pageNumber++;
            drawHeader(true);
            drawSection('BITÁCORA VEHICULAR', `${stats.total} registros`);
            drawTableHeader();
        };

        drawHeader();
        drawSummary();
        drawPeriod();
        drawUsers();
        drawSection('BITÁCORA VEHICULAR', `${stats.total} registros`);
        drawTableHeader();

        ar.forEach((vehicular: any, index: any) => {
            const values: any = {
                index: String(index + 1),
                licensePlate: vehicular?.licensePlate || '-',
                driver: vehicular?.driver || '-',
                dni: vehicular?.dni || '-',
                supplier: supplierName(vehicular),
                entry: displayDateTime(vehicular?.ingressDate, vehicular?.ingressTime),
                entryBy: guardName(vehicular?.ingressIssued || vehicular?.ingressIssuedId || vehicular?.user),
                exit: displayDateTime(vehicular?.egressDate, vehicular?.egressTime),
                exitBy: guardName(vehicular?.egressIssued || vehicular?.egressIssuedId),
                state: stateName(vehicular),
            };

            doc.setFontSize(6.2);
            doc.setFont(undefined, 'normal');
            const linesByColumn: any = {};
            columns.forEach((column: any) => {
                if (column.key === 'state') return;
                linesByColumn[column.key] = doc.splitTextToSize(values[column.key], column.width - 3);
            });
            const maxLines = Math.max(1, ...Object.values(linesByColumn).map((lines: any) => lines.length));
            const rowHeight = Math.max(8, (maxLines * 3.2) + 3.5);

            if (y + rowHeight > pageHeight - 18) addPage();

            if (index % 2 === 1) {
                doc.setFillColor(250, 250, 250);
                doc.rect(margin, y, tableWidth, rowHeight, 'F');
            }

            doc.setDrawColor(228, 228, 228);
            doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

            columns.forEach((column: any) => {
                if (column.key === 'state') return;
                doc.setTextColor(50, 50, 55);
                doc.setFont(undefined, 'normal');
                doc.setFontSize(column.key === 'dni' && values.dni.length > 13 ? 5.3 : 6.2);
                doc.text(linesByColumn[column.key], xPositions[column.key] + 1.5, y + 4.5);
            });

            // Columna Estado (Badge)
            const colors = statusColors(values.state);
            const stateColumn: any = columns.find((column: any) => column.key === 'state');
            const stateWidth = Math.min(stateColumn.width - 3, Math.max(15, doc.getTextWidth(values.state.toUpperCase()) + 6));
            doc.setFillColor(colors.background[0], colors.background[1], colors.background[2]);
            doc.roundedRect(xPositions.state + 1.5, y + 1.8, stateWidth, 4.7, 0.8, 0.8, 'F');
            doc.setFillColor(colors.text[0], colors.text[1], colors.text[2]);
            doc.circle(xPositions.state + 3.5, y + 4.15, 0.6, 'F');
            doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
            doc.setFont(undefined, 'bold');
            doc.setFontSize(5.0);
            doc.text(values.state.toUpperCase(), xPositions.state + 4.8, y + 5);

            y += rowHeight;
        });

        // =========================================================================
        // ANEXO FOTOGRÁFICO (DESHABILITADO TEMPORALMENTE)
        // Para rehabilitar las imágenes en el PDF:
        // 1. En Vehiculars.js: Descomenta el bloque de precarga de imágenes `getFile`.
        // 2. En este archivo: Descomenta el bloque `allEvidences` superior (líneas ~75-125).
        // 3. En este archivo: Descomenta la columna `evidence` en `columns` si deseas ver "Ver anexo (N)".
        // 4. En este archivo: Descomenta todo el bloque `if (allEvidences.length > 0) { ... }` inferior.
        // =========================================================================
        /*
        if (allEvidences.length > 0) {
            const photoCardWidth = 88;
            const photoCardHeight = 54;
            const photoImageHeight = 40;
            const photoGapX = 6.5;
            const photoGapY = 8;

            const startEvidencePage = (continuation = false) => {
                doc.addPage();
                pageNumber++;
                drawHeader(true);
                drawSection(
                    continuation ? 'ANEXO FOTOGRÁFICO - CONTINUACIÓN' : 'ANEXO FOTOGRÁFICO',
                    `${allEvidences.length} fotografías · Evidencias vehiculares`
                );
            };

            startEvidencePage();
            let itemIndex = 0;

            allEvidences.forEach((ev) => {
                if (itemIndex > 0 && itemIndex % 6 === 0) {
                    startEvidencePage(true);
                }

                const pageSlot = itemIndex % 6;
                const col = pageSlot % 3;
                const row = Math.floor(pageSlot / 3);

                const photoX = margin + col * (photoCardWidth + photoGapX);
                const photoY = y + row * (photoCardHeight + photoGapY);

                // Borde de tarjeta
                doc.setDrawColor(225, 229, 235);
                doc.roundedRect(photoX, photoY, photoCardWidth, photoCardHeight, 1.5, 1.5, 'S');

                // Imagen
                const evidenceAdded = drawEvidence(ev.src, photoX, photoY, photoCardWidth, photoImageHeight);
                if (!evidenceAdded) {
                    doc.setFillColor(243, 244, 246);
                    doc.rect(photoX + 2, photoY + 2, photoCardWidth - 4, photoImageHeight - 4, 'F');
                    doc.setTextColor(145, 145, 145);
                    doc.setFont(undefined, 'italic');
                    doc.setFontSize(7);
                    doc.text('Adjunto no disponible', photoX + (photoCardWidth / 2), photoY + 20, { align: 'center' });
                }

                // Pie de la foto
                const captionY = photoY + photoImageHeight;
                const captionHeight = photoCardHeight - photoImageHeight;
                doc.setFillColor(248, 249, 252);
                doc.rect(photoX + 0.5, captionY, photoCardWidth - 1, captionHeight - 0.5, 'F');

                doc.setTextColor(35, 50, 75);
                doc.setFont(undefined, 'bold');
                doc.setFontSize(6.2);
                doc.text(
                    `Reg. #${ev.recordNumber} · Placa: ${ev.licensePlate} · Foto ${ev.photoIndex}/${ev.totalPhotosInRecord}`,
                    photoX + 2.5,
                    captionY + 4.5
                );

                doc.setTextColor(100, 100, 110);
                doc.setFont(undefined, 'normal');
                doc.setFontSize(5.5);
                const detailText = `${ev.driver !== '-' ? ev.driver : 'Sin conductor'} · ${ev.date} ${ev.time}`;
                doc.text(doc.splitTextToSize(detailText, photoCardWidth - 5), photoX + 2.5, captionY + 8.5);

                itemIndex++;
            });
        }
        */

        for (let page = 1; page <= pageNumber; page++) {
            doc.setPage(page);
            drawFooter(page);
        }

        const date = new Date();
        doc.save(`log_Vehicular_${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}.pdf`);
    } catch (err) {
        console.error('Error generando PDF Vehicular:', err);
        alert('Ocurrió un error al generar el archivo PDF. Por favor reintente.');
    }
};
const parseEntradaSalida = (text: any) => {
    let entrada = '';
    let salida = '';
    if (text) {
        const textStr = String(text);
        const entradaMatch = textStr.match(/\[ENTRADA\]:\s*([\s\S]*?)(?=\[SALIDA\]|$)/i);
        const salidaMatch = textStr.match(/\[SALIDA\]:\s*([\s\S]*?)$/i);

        if (entradaMatch) {
            entrada = entradaMatch[1].trim().split("\n").join("(salto)");
        }
        if (salidaMatch) {
            salida = salidaMatch[1].trim().split("\n").join("(salto)");
        }

        if (!entradaMatch && !salidaMatch) {
            entrada = textStr.trim().split("\n").join("(salto)");
            salida = '';//entrada
        }
    }
    return { entrada, salida };
};

export const exportVehicularCsv = (ar: any, start: any, end: any) => {
    let rows = [];
    for (let i = 0; i < ar.length; i++) {
        let vehicular = ar[i];
        const dniParse = parseEntradaSalida(vehicular?.dni);
        const conductorParse = parseEntradaSalida(vehicular?.driver);
        const productoParse = parseEntradaSalida(vehicular?.product);
        const nroGuiaParse = parseEntradaSalida(vehicular?.noGuide);
        const proveedorParse = parseEntradaSalida(vehicular?.supplier);
        const tipoParse = parseEntradaSalida(vehicular?.type);
        const encargadoDiurnoParse = parseEntradaSalida(vehicular?.dayManager);
        const encargadoNocturnoParse = parseEntradaSalida(vehicular?.nightManager);
        const observacionParse = parseEntradaSalida(vehicular?.observation);

        let obj = {
            "Empresa": `${vehicular.customer?.name.split("\n").join("(salto)")}`,
            "Placa": `${vehicular?.licensePlate.split("\n").join("(salto)") ?? ''}`,
            "Conductor Entrada": conductorParse.entrada,
            "Conductor Salida": conductorParse.salida,
            "DNI Entrada": dniParse.entrada,
            "DNI Salida": dniParse.salida,
            "Fecha Ingreso": `${vehicular?.ingressDate ?? ''}`,
            "Hora Ingreso": `${vehicular?.ingressTime ?? ''}`,
            "Emitido Ingreso": `${vehicular.ingressIssued?.firstName ?? ''} ${vehicular.ingressIssued?.lastName ?? ''}`,
            "Guardia Ingreso": `${vehicular.ingressIssued?.username ?? ''}`,
            "Fecha Salida": `${vehicular?.egressDate ?? ''}`,
            "Hora Salida": `${vehicular?.egressTime ?? ''}`,
            "Emitido Salida": `${vehicular.egressIssued?.firstName ?? ''} ${vehicular.egressIssued?.lastName ?? ''}`,
            "Guardia Salida": `${vehicular.egressIssued?.username ?? ''}`,
            "Producto Entrada": productoParse.entrada,
            "Producto Salida": productoParse.salida,
            "Nro Guía Entrada": nroGuiaParse.entrada,
            "Nro Guía Salida": nroGuiaParse.salida,
            "Proveedor Entrada": proveedorParse.entrada,
            "Proveedor Salida": proveedorParse.salida,
            "Tipo Entrada": tipoParse.entrada,
            "Tipo Salida": tipoParse.salida,
            "Estado": `${vehicular.visitState?.name ?? ''}`,
            "Encargado Diurno Entrada": encargadoDiurnoParse.entrada,
            "Encargado Diurno Salida": encargadoDiurnoParse.salida,
            "Encargado Nocturno Entrada": encargadoNocturnoParse.entrada,
            "Encargado Nocturno Salida": encargadoNocturnoParse.salida,
            "Observación Entrada": observacionParse.entrada,
            "Observación Salida": observacionParse.salida,
        };
        rows.push(obj);
    }
    generateFileSimpleCsv(rows, "Vehicular", "csv");
};

export const exportVehicularXls = (ar: any, start: any, end: any) => {
    let rows = [];
    for (let i = 0; i < ar.length; i++) {
        let vehicular = ar[i];
        const dniParse = parseEntradaSalida(vehicular?.dni);
        const conductorParse = parseEntradaSalida(vehicular?.driver);
        const productoParse = parseEntradaSalida(vehicular?.product);
        const nroGuiaParse = parseEntradaSalida(vehicular?.noGuide);
        const proveedorParse = parseEntradaSalida(vehicular?.supplier);
        const tipoParse = parseEntradaSalida(vehicular?.type);
        const encargadoDiurnoParse = parseEntradaSalida(vehicular?.dayManager);
        const encargadoNocturnoParse = parseEntradaSalida(vehicular?.nightManager);
        const observacionParse = parseEntradaSalida(vehicular?.observation);

        let obj = {
            "Empresa": `${vehicular.customer?.name.split("\n").join("(salto)")}`,
            "Placa": `${vehicular?.licensePlate.split("\n").join("(salto)") ?? ''}`,
            "Conductor Entrada": conductorParse.entrada,
            "Conductor Salida": conductorParse.salida,
            "DNI Entrada": dniParse.entrada,
            "DNI Salida": dniParse.salida,
            "Fecha Ingreso": `${vehicular?.ingressDate ?? ''}`,
            "Hora Ingreso": `${vehicular?.ingressTime ?? ''}`,
            "Emitido Ingreso": `${vehicular.ingressIssued?.firstName ?? ''} ${vehicular.ingressIssued?.lastName ?? ''}`,
            "Guardia Ingreso": `${vehicular.ingressIssued?.username ?? ''}`,
            "Fecha Salida": `${vehicular?.egressDate ?? ''}`,
            "Hora Salida": `${vehicular?.egressTime ?? ''}`,
            "Emitido Salida": `${vehicular.egressIssued?.firstName ?? ''} ${vehicular.egressIssued?.lastName ?? ''}`,
            "Guardia Salida": `${vehicular.egressIssued?.username ?? ''}`,
            "Producto Entrada": productoParse.entrada,
            "Producto Salida": productoParse.salida,
            "Nro Guía Entrada": nroGuiaParse.entrada,
            "Nro Guía Salida": nroGuiaParse.salida,
            "Proveedor Entrada": proveedorParse.entrada,
            "Proveedor Salida": proveedorParse.salida,
            "Tipo Entrada": tipoParse.entrada,
            "Tipo Salida": tipoParse.salida,
            "Estado": `${vehicular.visitState?.name ?? ''}`,
            "Encargado Diurno Entrada": encargadoDiurnoParse.entrada,
            "Encargado Diurno Salida": encargadoDiurnoParse.salida,
            "Encargado Nocturno Entrada": encargadoNocturnoParse.entrada,
            "Encargado Nocturno Salida": encargadoNocturnoParse.salida,
            "Observación Entrada": observacionParse.entrada,
            "Observación Salida": observacionParse.salida,
        };
        rows.push(obj);
    }
    generateFileSimpleXls(rows, "Vehicular", "xls");
};
const generateFile = (ar: any, title: any, extension: any) => {
    //comprobamos compatibilidad
    if (window.Blob && (window.URL || window.webkitURL)) {
        var contenido = "", d = new Date(), blob, reader, save, clicEvent;
        //creamos contenido del archivo
        for (var i = 0; i < ar.length; i++) {
            //construimos cabecera del csv
            if (i == 0)
                contenido += Object.keys(ar[i]).join(";") + "\n";
            //resto del contenido
            contenido += Object.keys(ar[i]).map(function (key) {
                return ar[i][key];
            }).join(";") + "\n";
        }
        //creamos el blob
        blob = new Blob(["\ufeff", contenido], { type: `text/${extension}` });
        //creamos el reader
        // @ts-ignore
        var reader = new FileReader();
        reader.onload = function (event) {
            //escuchamos su evento load y creamos un enlace en dom
            save = document.createElement('a');
            // @ts-ignore
            save.href = event.target.result;
            save.target = '_blank';
            //aquí le damos nombre al archivo
            save.download = "log_" + title + "_" + d.getDate() + "_" + (d.getMonth() + 1) + "_" + d.getFullYear() + `.${extension}`;
            try {
                //creamos un evento click
                clicEvent = new MouseEvent('click', {
                    'view': window,
                    'bubbles': true,
                    'cancelable': true
                });
            }
            catch (e) {
                //si llega aquí es que probablemente implemente la forma antigua de crear un enlace
                clicEvent = document.createEvent("MouseEvent");
                // @ts-ignore
                clicEvent.click();
            }
            //disparamos el evento
            save.dispatchEvent(clicEvent);
            //liberamos el objeto window.URL
            (window.URL || window.webkitURL).revokeObjectURL(save.href);
        };
        //leemos como url
        reader.readAsDataURL(blob);
    }
    else {
        //el navegador no admite esta opción
        alert("Su navegador no permite esta acción");
    }
};