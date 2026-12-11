const prisma = require('../config/prisma');

const SHIFTS = ['Shift 1', 'Shift 2', 'Shift 3'];

const writeAudit = (client, { userId, entitas, aksi, nilaiLama = null, nilaiBaru = null, keterangan }) =>
  client.logAktivitas.create({
    data: {
      user_id: userId || null,
      entitas,
      aksi,
      nilai_lama: nilaiLama ? JSON.stringify(nilaiLama) : null,
      nilai_baru: nilaiBaru ? JSON.stringify(nilaiBaru) : null,
      keterangan,
      waktu: new Date()
    }
  });

const getJakartaDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const part = name => parts.find(item => item.type === name).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const addDays = (date, days) => {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

const parseDateOnly = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : value;
};

const jakartaDayRange = date => ({
  gte: new Date(`${date}T00:00:00.000+07:00`),
  lt: new Date(`${addDays(date, 1)}T00:00:00.000+07:00`)
});

const daysInclusive = (startDate, endDate) =>
  Math.floor((new Date(`${endDate}T00:00:00.000Z`) - new Date(`${startDate}T00:00:00.000Z`)) / 86400000) + 1;

const dateFromRequest = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
};

const dateOnlyValue = value =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);

const getScheduleStatus = schedule => {
  if (schedule.status === 'Selesai') return 'Selesai';
  const dueDate = dateOnlyValue(schedule.tanggal_rencana);
  const today = getJakartaDate();
  const daysUntilDue = Math.floor(
    (new Date(`${dueDate}T00:00:00.000Z`) - new Date(`${today}T00:00:00.000Z`)) / 86400000
  );
  if (daysUntilDue < 0) return 'Terlambat';
  if (daysUntilDue === 0) return 'Jatuh Tempo';
  return 'Terjadwal';
};

const getMachine = async mesinId => {
  if (mesinId !== undefined && mesinId !== null && mesinId !== '') {
    const id = Number(mesinId);
    if (!Number.isInteger(id) || id < 1) return null;
    return prisma.mesin.findUnique({ where: { id } });
  }
  return prisma.mesin.findUnique({ where: { kode_mesin: 'HSK-07' } });
};

const getChecklistQuery = query => {
  const singleDate = query.tanggal;
  const startValue = query.tanggal_mulai || query.startDate || singleDate;
  const endValue = query.tanggal_akhir || query.endDate || singleDate || startValue;
  if (!startValue && !endValue) return { error: null, where: {} };

  const startDate = parseDateOnly(startValue || endValue);
  const endDate = parseDateOnly(endValue || startValue);
  if (!startDate || !endDate || startDate > endDate) {
    return { error: 'Rentang tanggal checklist tidak valid.', where: null };
  }
  return {
    error: null,
    where: { waktu: { gte: jakartaDayRange(startDate).gte, lt: jakartaDayRange(endDate).lt } }
  };
};

const getOverview = async (req, res) => {
  try {
    const [checklists, schedules, compliance] = await Promise.all([
      prisma.checklistAM.findMany({
        include: {
          operator: { select: { id: true, nama: true, username: true } },
          mesin: { select: { id: true, nama_mesin: true } },
          items: true
        },
        orderBy: { waktu: 'desc' },
        take: 200
      }),
      prisma.jadwalPM.findMany({
        include: {
          mesin: { select: { id: true, nama_mesin: true } },
          realisasi: {
            include: { teknisi: { select: { id: true, nama: true, username: true } } },
            orderBy: { tanggal_realisasi: 'desc' }
          }
        },
        orderBy: { tanggal_rencana: 'asc' }
      }),
      getComplianceData()
    ]);

    return res.status(200).json({
      success: true,
      data: {
        checklists,
        schedules: schedules.map(schedule => ({ ...schedule, status: getScheduleStatus(schedule) })),
        compliance
      }
    });
  } catch (error) {
    console.error('Error mengambil overview maintenance:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data maintenance.' });
  }
};

const getAmItems = async (req, res) => {
  try {
    const items = await prisma.masterItemAM.findMany({
      where: req.query.all === 'true' ? {} : { aktif: true },
      orderBy: { id: 'asc' }
    });
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Error mengambil master butir AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil master butir AM.' });
  }
};

const getAmChecklists = async (req, res) => {
  const { error: dateError, where } = getChecklistQuery(req.query);
  if (dateError) return res.status(400).json({ success: false, message: dateError });

  const { shift, status } = req.query;
  if (shift && !SHIFTS.includes(shift)) {
    return res.status(400).json({ success: false, message: 'Shift harus Shift 1, Shift 2, atau Shift 3.' });
  }
  if (status && !['OK', 'NOK', 'Perlu Tindak Lanjut'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status checklist tidak valid.' });
  }

  const filters = { ...where };
  if (shift) filters.jenis = shift;
  if (status === 'OK') filters.status = 'OK';
  if (status === 'NOK' || status === 'Perlu Tindak Lanjut') {
    filters.items = { some: { hasil: 'NOK' } };
  }

  const parsedLimit = Number(req.query.limit);
  const take = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 500) : 200;

  try {
    const checklists = await prisma.checklistAM.findMany({
      where: filters,
      include: {
        operator: { select: { id: true, nama: true, username: true } },
        mesin: { select: { id: true, nama_mesin: true } },
        items: true
      },
      orderBy: { waktu: 'desc' },
      take
    });
    return res.status(200).json({ success: true, data: checklists });
  } catch (error) {
    console.error('Error mengambil checklist AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil riwayat checklist AM.' });
  }
};

const createAmChecklist = async (req, res) => {
  const { shift, items, mesin_id, waktu } = req.body;
  if (!SHIFTS.includes(shift)) {
    return res.status(400).json({ success: false, message: 'Shift harus Shift 1, Shift 2, atau Shift 3.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Checklist AM harus berisi butir pemeriksaan.' });
  }
  if (items.some(item => !item || typeof item !== 'object')) {
    return res.status(400).json({ success: false, message: 'Format butir checklist AM tidak valid.' });
  }

  const parsedItems = items.map(item => ({
    itemId: Number(item.item_id),
    hasil: item.hasil,
    catatan: typeof item.catatan === 'string' ? item.catatan.trim() : ''
  }));
  if (parsedItems.some(item =>
    !Number.isInteger(item.itemId) || item.itemId < 1 ||
    !['OK', 'NOK'].includes(item.hasil) ||
    item.catatan.length > 255 ||
    (item.hasil === 'NOK' && !item.catatan)
  )) {
    return res.status(400).json({
      success: false,
      message: 'Setiap butir harus memiliki status OK/NOK; temuan NOK wajib disertai catatan.'
    });
  }
  const submittedIds = parsedItems.map(item => item.itemId);
  if (new Set(submittedIds).size !== submittedIds.length) {
    return res.status(400).json({ success: false, message: 'Butir checklist tidak boleh dikirim lebih dari sekali.' });
  }

  const waktuChecklist = waktu ? new Date(waktu) : new Date();
  if (Number.isNaN(waktuChecklist.getTime())) {
    return res.status(400).json({ success: false, message: 'Waktu checklist tidak valid.' });
  }

  try {
    const [machine, activeItems] = await Promise.all([
      getMachine(mesin_id),
      prisma.masterItemAM.findMany({ where: { aktif: true }, orderBy: { id: 'asc' } })
    ]);
    if (!machine) return res.status(404).json({ success: false, message: 'Mesin Husky 7 tidak ditemukan.' });
    if (activeItems.length === 0) {
      return res.status(409).json({ success: false, message: 'Master butir AM belum tersedia; hubungi Admin.' });
    }
    const activeIds = activeItems.map(item => item.id);
    if (activeIds.length !== submittedIds.length || activeIds.some(id => !submittedIds.includes(id))) {
      return res.status(400).json({ success: false, message: 'Semua butir AM aktif harus diisi tepat satu kali.' });
    }

    const itemById = new Map(activeItems.map(item => [item.id, item]));
    const hasNok = parsedItems.some(item => item.hasil === 'NOK');
    const notes = parsedItems
      .filter(item => item.hasil === 'NOK')
      .map(item => `${itemById.get(item.itemId).butir}: ${item.catatan}`)
      .join('\n');

    const checklistDateRange = jakartaDayRange(getJakartaDate(waktuChecklist));
    const checklist = await prisma.$transaction(async tx => {
      const existingChecklist = await tx.checklistAM.findFirst({
        where: {
          mesin_id: machine.id,
          jenis: shift,
          waktu: checklistDateRange
        },
        select: { id: true }
      });
      if (existingChecklist) {
        const error = new Error('Checklist untuk shift ini sudah disimpan.');
        error.statusCode = 409;
        throw error;
      }

      const created = await tx.checklistAM.create({
        data: {
          mesin_id: machine.id,
          operator_id: req.user.id,
          waktu: waktuChecklist,
          jenis: shift,
          status: hasNok ? 'Perlu Tindak Lanjut' : 'OK',
          catatan: notes || null,
          items: {
            create: parsedItems.map(item => ({
              butir: itemById.get(item.itemId).butir,
              hasil: item.hasil,
              catatan: item.catatan || null
            }))
          }
        },
        include: {
          operator: { select: { id: true, nama: true, username: true } },
          mesin: { select: { id: true, nama_mesin: true } },
          items: true
        }
      });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'ChecklistAM',
        aksi: 'CREATE',
        nilaiBaru: created,
        keterangan: `Checklist AM ${shift} mesin ${machine.nama_mesin} disimpan`
      });
      return created;
    }, { isolationLevel: 'Serializable' });

    return res.status(201).json({ success: true, data: checklist });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    if (error.code === 'P2034') {
      return res.status(409).json({ success: false, message: 'Checklist untuk shift ini sudah disimpan.' });
    }
    console.error('Error menyimpan checklist AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan checklist AM.' });
  }
};

const getComplianceData = async ({ startDate, endDate } = {}) => {
  const today = getJakartaDate();
  const rangeEnd = endDate || today;
  const rangeStart = startDate || addDays(rangeEnd, -6);
  const totalDays = daysInclusive(rangeStart, rangeEnd);
  const where = {
    waktu: {
      gte: jakartaDayRange(rangeStart).gte,
      lt: jakartaDayRange(rangeEnd).lt
    }
  };
  const checklists = await prisma.checklistAM.findMany({
    where,
    select: { jenis: true, waktu: true }
  });
  const submittedShifts = new Set(
    checklists
      .filter(checklist => SHIFTS.includes(checklist.jenis))
      .map(checklist => `${checklist.jenis}:${getJakartaDate(checklist.waktu)}`)
  );
  const shifts = SHIFTS.map(shift => {
    const completedDays = Array.from({ length: totalDays }, (_, index) =>
      submittedShifts.has(`${shift}:${addDays(rangeStart, index)}`)
    ).filter(Boolean).length;
    return {
      shift,
      completedDays,
      expectedDays: totalDays,
      complianceRate: totalDays > 0 ? Number(((completedDays / totalDays) * 100).toFixed(1)) : 0
    };
  });
  const expected = totalDays * SHIFTS.length;
  const completed = shifts.reduce((sum, item) => sum + item.completedDays, 0);
  return {
    startDate: rangeStart,
    endDate: rangeEnd,
    completedShifts: completed,
    expectedShifts: expected,
    complianceRate: expected > 0 ? Number(((completed / expected) * 100).toFixed(1)) : 0,
    shifts
  };
};

const getAmCompliance = async (req, res) => {
  const today = getJakartaDate();
  const startDate = req.query.startDate || addDays(today, -6);
  const endDate = req.query.endDate || today;
  if (!parseDateOnly(startDate) || !parseDateOnly(endDate) || startDate > endDate) {
    return res.status(400).json({ success: false, message: 'Rentang tanggal compliance tidak valid.' });
  }

  try {
    const compliance = await getComplianceData({ startDate, endDate });
    return res.status(200).json({ success: true, data: compliance });
  } catch (error) {
    console.error('Error menghitung compliance AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghitung compliance AM.' });
  }
};

const getSchedules = async (req, res) => {
  try {
    const schedules = await prisma.jadwalPM.findMany({
      include: {
        mesin: { select: { id: true, nama_mesin: true, kode_mesin: true } },
        realisasi: {
          include: { teknisi: { select: { id: true, nama: true, username: true } } },
          orderBy: { tanggal_realisasi: 'desc' }
        }
      },
      orderBy: { tanggal_rencana: 'asc' }
    });
    return res.status(200).json({
      success: true,
      data: schedules.map(schedule => ({ ...schedule, status: getScheduleStatus(schedule) }))
    });
  } catch (error) {
    console.error('Error mengambil jadwal PM:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil jadwal PM.' });
  }
};

const createSchedule = async (req, res) => {
  const { komponen, interval_hari, tanggal_rencana, mesin_id } = req.body;
  const interval = Number(interval_hari);
  const dueDate = parseDateOnly(tanggal_rencana);
  if (typeof komponen !== 'string' || !komponen.trim() || komponen.trim().length > 100 ||
      !Number.isInteger(interval) || interval < 1 || !dueDate) {
    return res.status(400).json({
      success: false,
      message: 'Komponen, interval hari positif, dan tanggal rencana yang valid wajib diisi.'
    });
  }

  try {
    const machine = await getMachine(mesin_id);
    if (!machine) return res.status(404).json({ success: false, message: 'Mesin Husky 7 tidak ditemukan.' });
    const schedule = await prisma.$transaction(async tx => {
      const created = await tx.jadwalPM.create({
        data: {
          mesin_id: machine.id,
          komponen: komponen.trim(),
          interval_hari: interval,
          tanggal_rencana: dateFromRequest(dueDate),
          status: 'Terjadwal'
        },
        include: { mesin: { select: { id: true, nama_mesin: true, kode_mesin: true } } }
      });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'JadwalPM',
        aksi: 'CREATE',
        nilaiBaru: created,
        keterangan: `Jadwal PM ${created.komponen} dibuat`
      });
      return created;
    });
    return res.status(201).json({ success: true, data: { ...schedule, status: getScheduleStatus(schedule) } });
  } catch (error) {
    console.error('Error membuat jadwal PM:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat jadwal PM.' });
  }
};

const updateSchedule = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'ID jadwal PM tidak valid.' });
  }
  const data = {};
  if (req.body.komponen !== undefined) {
    if (typeof req.body.komponen !== 'string' || !req.body.komponen.trim() || req.body.komponen.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'Nama komponen PM tidak valid.' });
    }
    data.komponen = req.body.komponen.trim();
  }
  if (req.body.interval_hari !== undefined) {
    const interval = Number(req.body.interval_hari);
    if (!Number.isInteger(interval) || interval < 1) {
      return res.status(400).json({ success: false, message: 'Interval PM harus berupa bilangan hari positif.' });
    }
    data.interval_hari = interval;
  }
  if (req.body.tanggal_rencana !== undefined) {
    const date = parseDateOnly(req.body.tanggal_rencana);
    if (!date) return res.status(400).json({ success: false, message: 'Tanggal rencana PM tidak valid.' });
    data.tanggal_rencana = dateFromRequest(date);
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada field jadwal PM untuk diperbarui.' });
  }

  try {
    const previous = await prisma.jadwalPM.findUnique({ where: { id } });
    if (!previous) return res.status(404).json({ success: false, message: 'Jadwal PM tidak ditemukan.' });
    if (previous.status === 'Selesai') {
      return res.status(409).json({ success: false, message: 'Jadwal yang sudah selesai tidak dapat diubah.' });
    }
    const updated = await prisma.$transaction(async tx => {
      const result = await tx.jadwalPM.update({ where: { id }, data });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'JadwalPM',
        aksi: 'UPDATE',
        nilaiLama: previous,
        nilaiBaru: result,
        keterangan: `Jadwal PM ${result.komponen} diperbarui`
      });
      return result;
    });
    return res.status(200).json({ success: true, data: { ...updated, status: getScheduleStatus(updated) } });
  } catch (error) {
    console.error('Error memperbarui jadwal PM:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui jadwal PM.' });
  }
};

const deleteSchedule = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'ID jadwal PM tidak valid.' });
  }
  try {
    const previous = await prisma.jadwalPM.findUnique({
      where: { id },
      include: { _count: { select: { realisasi: true } } }
    });
    if (!previous) return res.status(404).json({ success: false, message: 'Jadwal PM tidak ditemukan.' });
    if (previous._count.realisasi > 0) {
      return res.status(409).json({ success: false, message: 'Jadwal dengan riwayat realisasi tidak dapat dihapus.' });
    }

    await prisma.$transaction(async tx => {
      await tx.jadwalPM.delete({ where: { id } });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'JadwalPM',
        aksi: 'DELETE',
        nilaiLama: previous,
        keterangan: `Jadwal PM ${previous.komponen} dihapus`
      });
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error menghapus jadwal PM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus jadwal PM.' });
  }
};

const createRealisasi = async (req, res) => {
  const jadwalId = Number(req.body.jadwal_id || req.params.id);
  const { tanggal_realisasi, hasil, tindak_lanjut, komponen_diganti } = req.body;
  const date = parseDateOnly(tanggal_realisasi);
  if (!Number.isInteger(jadwalId) || jadwalId < 1 || !date ||
      typeof hasil !== 'string' || !hasil.trim() || hasil.trim().length > 50 ||
      (tindak_lanjut !== undefined && typeof tindak_lanjut !== 'string') ||
      (komponen_diganti !== undefined && typeof komponen_diganti !== 'string')) {
    return res.status(400).json({
      success: false,
      message: 'Jadwal, tanggal realisasi, dan hasil pemeriksaan wajib diisi dengan format yang valid.'
    });
  }

  try {
    const result = await prisma.$transaction(async tx => {
      const schedule = await tx.jadwalPM.findUnique({ where: { id: jadwalId } });
      if (!schedule) {
        const error = new Error('Jadwal PM tidak ditemukan.');
        error.statusCode = 404;
        throw error;
      }

      const changed = await tx.jadwalPM.updateMany({
        where: { id: jadwalId, status: { not: 'Selesai' } },
        data: { status: 'Selesai' }
      });
      if (changed.count !== 1) {
        const error = new Error('Jadwal PM ini sudah memiliki status Selesai.');
        error.statusCode = 409;
        throw error;
      }

      const realisasi = await tx.realisasiPM.create({
        data: {
          jadwal_id: jadwalId,
          teknisi_id: req.user.id,
          tanggal_realisasi: dateFromRequest(date),
          hasil: hasil.trim(),
          tindak_lanjut: tindak_lanjut?.trim() || null,
          komponen_diganti: komponen_diganti?.trim() || null
        },
        include: {
          teknisi: { select: { id: true, nama: true, username: true } },
          jadwal: { include: { mesin: { select: { id: true, nama_mesin: true } } } }
        }
      });

      const nextDate = new Date(dateFromRequest(date));
      nextDate.setUTCDate(nextDate.getUTCDate() + schedule.interval_hari);
      const nextSchedule = await tx.jadwalPM.create({
        data: {
          mesin_id: schedule.mesin_id,
          komponen: schedule.komponen,
          interval_hari: schedule.interval_hari,
          tanggal_rencana: nextDate,
          status: 'Terjadwal'
        },
        include: { mesin: { select: { id: true, nama_mesin: true, kode_mesin: true } } }
      });

      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'RealisasiPM',
        aksi: 'CREATE',
        nilaiBaru: realisasi,
        keterangan: `Realisasi PM jadwal #${jadwalId} dicatat oleh ${req.user.username}`
      });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'JadwalPM',
        aksi: 'UPDATE',
        nilaiLama: schedule,
        nilaiBaru: { ...schedule, status: 'Selesai' },
        keterangan: `Jadwal PM #${jadwalId} selesai; jadwal berikutnya #${nextSchedule.id} dibuat`
      });
      return { realisasi, nextSchedule };
    });

    return res.status(201).json({
      success: true,
      data: {
        ...result.realisasi,
        nextSchedule: { ...result.nextSchedule, status: getScheduleStatus(result.nextSchedule) }
      }
    });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    console.error('Error menyimpan realisasi PM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan realisasi PM.' });
  }
};

const createAmItem = async (req, res) => {
  const { butir, deskripsi } = req.body;
  if (typeof butir !== 'string' || !butir.trim() || butir.trim().length > 100 ||
      (deskripsi !== undefined && (typeof deskripsi !== 'string' || deskripsi.length > 255))) {
    return res.status(400).json({ success: false, message: 'Nama butir AM dan deskripsi yang valid wajib diisi.' });
  }
  try {
    const item = await prisma.$transaction(async tx => {
      const created = await tx.masterItemAM.create({
        data: { butir: butir.trim(), deskripsi: deskripsi?.trim() || null }
      });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'MasterItemAM',
        aksi: 'CREATE',
        nilaiBaru: created,
        keterangan: `Master butir AM ${created.butir} dibuat`
      });
      return created;
    });
    return res.status(201).json({ success: true, data: item });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    if (status === 500) console.error('Error membuat master butir AM:', error);
    return res.status(status).json({
      success: false,
      message: status === 409 ? 'Nama butir AM sudah terdaftar.' : 'Gagal membuat master butir AM.'
    });
  }
};

const updateAmItem = async (req, res) => {
  const id = Number(req.params.id);
  const { butir, deskripsi, aktif } = req.body;
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'ID butir AM tidak valid.' });
  }
  const data = {};
  if (butir !== undefined) {
    if (typeof butir !== 'string' || !butir.trim() || butir.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'Nama butir AM tidak valid.' });
    }
    data.butir = butir.trim();
  }
  if (deskripsi !== undefined) {
    if ((typeof deskripsi !== 'string' && deskripsi !== null) ||
        (typeof deskripsi === 'string' && deskripsi.length > 255)) {
      return res.status(400).json({ success: false, message: 'Deskripsi butir AM tidak valid.' });
    }
    data.deskripsi = deskripsi?.trim() || null;
  }
  if (aktif !== undefined) {
    if (typeof aktif !== 'boolean') return res.status(400).json({ success: false, message: 'Status aktif harus boolean.' });
    data.aktif = aktif;
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada field master AM untuk diperbarui.' });
  }

  try {
    const previous = await prisma.masterItemAM.findUnique({ where: { id } });
    if (!previous) return res.status(404).json({ success: false, message: 'Butir AM tidak ditemukan.' });
    const item = await prisma.$transaction(async tx => {
      const updated = await tx.masterItemAM.update({ where: { id }, data });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'MasterItemAM',
        aksi: 'UPDATE',
        nilaiLama: previous,
        nilaiBaru: updated,
        keterangan: `Master butir AM ${updated.butir} diperbarui`
      });
      return updated;
    });
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    if (status === 500) console.error('Error memperbarui master butir AM:', error);
    return res.status(status).json({
      success: false,
      message: status === 409 ? 'Nama butir AM sudah terdaftar.' : 'Gagal memperbarui master butir AM.'
    });
  }
};

const deleteAmItem = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'ID butir AM tidak valid.' });
  }
  try {
    const previous = await prisma.masterItemAM.findUnique({ where: { id } });
    if (!previous) return res.status(404).json({ success: false, message: 'Butir AM tidak ditemukan.' });
    if (!previous.aktif) return res.status(200).json({ success: true, data: previous });

    const item = await prisma.$transaction(async tx => {
      const disabled = await tx.masterItemAM.update({ where: { id }, data: { aktif: false } });
      await writeAudit(tx, {
        userId: req.user.id,
        entitas: 'MasterItemAM',
        aksi: 'DELETE',
        nilaiLama: previous,
        nilaiBaru: disabled,
        keterangan: `Master butir AM ${previous.butir} dinonaktifkan`
      });
      return disabled;
    });
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error menghapus master butir AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus master butir AM.' });
  }
};

module.exports = {
  getOverview,
  getAmItems,
  getAmChecklists,
  createAmChecklist,
  getAmCompliance,
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  createRealisasi,
  createAmItem,
  updateAmItem,
  deleteAmItem
};
