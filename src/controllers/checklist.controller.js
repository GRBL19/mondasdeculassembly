const prisma = require('../config/prisma');
const { catatLogAktivitas } = require('../utils/auditLog');

const createChecklistAM = async (req, res) => {
  try {
    const { items, jenis = 'Pergantian Shift', mesin_id = 1 } = req.body;

    if (!Array.isArray(items) || items.length === 0 || items.some(item => !item.butir || typeof item.checked !== 'boolean')) {
      return res.status(400).json({
        success: false,
        message: 'Checklist AM harus berisi item dengan status centang yang valid.'
      });
    }

    const allItemsChecked = items.every(item => item.checked);
    const checklist = await prisma.checklistAM.create({
      data: {
        mesin_id: Number(mesin_id),
        operator_id: req.user.id,
        jenis,
        status: allItemsChecked ? 'OK' : 'Perlu Tindakan',
        items: {
          create: items.map(item => ({
            butir: item.butir,
            hasil: item.checked ? 'OK' : 'NOK'
          }))
        }
      },
      include: {
        operator: { select: { id: true, nama: true, username: true } },
        mesin: { select: { id: true, nama_mesin: true } },
        items: true
      }
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'ChecklistAM',
      aksi: 'CREATE',
      nilaiBaru: checklist,
      keterangan: `Checklist AM mesin ${checklist.mesin.nama_mesin} disimpan oleh ${req.user.username}`
    });

    return res.status(201).json({ success: true, data: checklist });
  } catch (error) {
    console.error('Error menyimpan checklist AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan checklist AM.' });
  }
};

const getChecklistAM = async (req, res) => {
  try {
    const checklists = await prisma.checklistAM.findMany({
      include: {
        operator: { select: { id: true, nama: true, username: true } },
        mesin: { select: { id: true, nama_mesin: true } },
        items: true
      },
      orderBy: { waktu: 'desc' },
      take: 200
    });

    return res.status(200).json({ success: true, data: checklists });
  } catch (error) {
    console.error('Error mengambil log checklist AM:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil log checklist AM.' });
  }
};

module.exports = { createChecklistAM, getChecklistAM };
