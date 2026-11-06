const prisma = require('../config/prisma');

/**
 * Mencatat log aktivitas perubahan data (Audit Trail)
 * Sesuai Acceptance Criteria: "Setiap perubahan tercatat (siapa, kapan, nilai lama dan baru)"
 */
async function catatLogAktivitas({ userId, entitas, aksi, nilaiLama = null, nilaiBaru = null, keterangan = null }) {
  try {
    await prisma.logAktivitas.create({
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
  } catch (error) {
    console.error('Gagal mencatat log aktivitas:', error.message);
  }
}

module.exports = {
  catatLogAktivitas
};

