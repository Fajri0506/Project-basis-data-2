import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';

export interface ReportColumn {
  header: string;
  key: string;
  width?: number;
}

export async function generateReservationVoucherPdf(reservation: {
  reservationCode: string;
  activityName: string;
  activityType: string;
  status: string;
  picName: string;
  picPhone: string;
  destination: string;
  departurePoint: string;
  departureTime: Date;
  returnTime: Date;
  participantCount: number;
  approvedAt: Date | null;
  tenant: { name: string; code: string };
  assignedBuses: Array<{
    bus: { code: string; name: string; plateNumber: string; capacity: number };
    driver: { employeeCode: string; user: { fullName: string; phone: string | null } };
  }>;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fillColor('#065f46')
      .fontSize(18)
      .font('Helvetica-Bold')
      .text('BUSTRIP POLINELA', { align: 'left' });
    doc
      .fillColor('#334155')
      .fontSize(10)
      .font('Helvetica')
      .text('Sistem Informasi Reservasi Bus Kegiatan Akademik — Politeknik Negeri Lampung');
    doc.moveDown(0.5);
    doc.moveTo(45, doc.y).lineTo(550, doc.y).strokeColor('#059669').lineWidth(2).stroke();
    doc.moveDown(1);

    // Title
    doc
      .fillColor('#0f172a')
      .fontSize(14)
      .font('Helvetica-Bold')
      .text('BUKTI RESERVASI ARMADA BUS KAMPUS', { align: 'center' });
    doc.moveDown(0.3);
    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .fillColor('#059669')
      .text(`Kode Reservasi: ${reservation.reservationCode}`, { align: 'center' });
    doc.moveDown(1);

    const formatDate = (d: Date) =>
      new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(new Date(d));

    const drawRow = (label: string, value: string) => {
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#334155').text(`${label}:`, 45, doc.y, {
        continued: true,
        width: 170,
      });
      doc.font('Helvetica').fillColor('#0f172a').text(` ${value}`);
      doc.moveDown(0.35);
    };

    drawRow('Program Studi (Tenant)', `${reservation.tenant.name} (${reservation.tenant.code})`);
    drawRow('Nama Kegiatan', reservation.activityName);
    drawRow('Jenis Kegiatan', reservation.activityType);
    drawRow('Status Reservasi', reservation.status);
    drawRow('Penanggung Jawab (PIC)', `${reservation.picName} (${reservation.picPhone})`);
    drawRow('Titik Keberangkatan', reservation.departurePoint);
    drawRow('Lokasi Tujuan', reservation.destination);
    drawRow('Jadwal Keberangkatan', formatDate(reservation.departureTime));
    drawRow('Estimasi Kepulangan', formatDate(reservation.returnTime));
    drawRow('Jumlah Peserta', `${reservation.participantCount} Orang`);

    doc.moveDown(0.8);
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#065f46')
      .text('ARMADA BUS & SOPIR YANG DITUGASKAN');
    doc.moveDown(0.4);

    if (reservation.assignedBuses.length === 0) {
      doc.font('Helvetica').fontSize(10).fillColor('#64748b').text('Belum ada armada yang ditetapkan.');
    } else {
      reservation.assignedBuses.forEach((ab, idx) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#0f172a')
          .text(`${idx + 1}. ${ab.bus.code} — ${ab.bus.name} (${ab.bus.plateNumber})`);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text(
            `   Kapasitas: ${ab.bus.capacity} Kursi | Sopir: ${ab.driver.user.fullName} (${ab.driver.employeeCode}) | Telp: ${ab.driver.user.phone || '-'}`
          );
        doc.moveDown(0.3);
      });
    }

    doc.moveDown(1.5);
    doc
      .font('Helvetica-Oblique')
      .fontSize(8.5)
      .fillColor('#64748b')
      .text(
        `Dokumen ini dicetak secara otomatis oleh sistem BusTrip Polinela pada ${formatDate(new Date())}. Harap tunjukkan bukti ini kepada petugas pos keberangkatan dan sopir.`
      );

    doc.end();
  });
}

export async function generateReportPdf(params: {
  title: string;
  subtitle: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const chunks: Buffer[] = [];

    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(15).fillColor('#065f46').text('BUSTRIP POLINELA');
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text(params.title);
    doc.font('Helvetica').fontSize(9.5).fillColor('#475569').text(params.subtitle);
    doc.moveDown(0.8);

    const usableWidth = doc.page.width - 72;
    const colWidth = usableWidth / Math.max(params.columns.length, 1);

    // Table Header
    const headerY = doc.y;
    doc.rect(36, headerY, usableWidth, 22).fill('#059669');
    params.columns.forEach((col, i) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor('#ffffff')
        .text(col.header, 40 + i * colWidth, headerY + 6, {
          width: colWidth - 8,
          ellipsis: true,
        });
    });

    doc.y = headerY + 24;

    params.rows.forEach((row, rIdx) => {
      if (doc.y > doc.page.height - 60) {
        doc.addPage();
      }
      const rowY = doc.y;
      if (rIdx % 2 === 1) {
        doc.rect(36, rowY, usableWidth, 20).fill('#f8fafc');
      }
      params.columns.forEach((col, cIdx) => {
        const val = row[col.key] ?? '-';
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#1e293b')
          .text(String(val), 40 + cIdx * colWidth, rowY + 5, {
            width: colWidth - 8,
            ellipsis: true,
          });
      });
      doc.y = rowY + 20;
    });

    if (params.rows.length === 0) {
      doc.moveDown(1);
      doc.font('Helvetica-Oblique').fontSize(10).fillColor('#64748b').text('Tidak ada data laporan untuk filter yang dipilih.');
    }

    doc.end();
  });
}

export async function generateReportExcel(params: {
  sheetName: string;
  title: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BusTrip Polinela';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(params.sheetName.slice(0, 31));

  sheet.addRow([params.title]);
  sheet.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF065F46' } };
  sheet.addRow([`Dicetak pada: ${new Date().toLocaleString('id-ID')}`]);
  sheet.addRow([]);

  const headerRow = sheet.addRow(params.columns.map((c) => c.header));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF059669' },
    };
  });

  params.rows.forEach((row) => {
    sheet.addRow(params.columns.map((col) => row[col.key] ?? ''));
  });

  params.columns.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width || 22;
  });

  const arrayBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}
