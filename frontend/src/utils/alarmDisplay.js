const hiddenAlarmPattern = /alarm\s+mold\s+sensor\s+not\s+clear/i;

export const getAlarmDisplayName = (alarm, fallback = '') => {
  const alarmName = alarm?.nama_alarm || '';
  const fallbackName = fallback || '';

  if (hiddenAlarmPattern.test(alarmName) || hiddenAlarmPattern.test(fallbackName)) {
    return 'Gangguan Mesin';
  }

  return alarmName || fallbackName || 'Gangguan Mesin';
};

export const sanitizeAlarmText = value =>
  typeof value === 'string' ? value.replace(hiddenAlarmPattern, 'Gangguan Mesin') : value;
