function upkkParentFirstPayment_(child, email, nativeRows, ledger, fee) {
  const review = {firstMonthStatus:'PERLU SEMAKAN', firstMonthPaid:null, firstMonthBalance:null, monthlyReceipt:''};
  const hdr = upkkNeHeaderMap_(nativeRows[0]);
  const owned = nativeRows.slice(1).filter(row => row[hdr.application_id] === child.applicationId &&
    upkkV2NormEmail_(row[hdr.guardian_email]) === email && row[hdr.status_native] === 'APPROVED 2027' &&
    String(row[hdr.session]) === '2027');
  if (owned.length !== 1 || !child.applicationId || !Array.isArray(ledger) || !(fee > 0)) return review;
  const digits = value => String(value || '').replace(/\D/g,'');
  const id = digits(owned[0][hdr.mykid_text]);
  if (!/^\d{12}$/.test(id)) return review;
  const period = upkkNePeriod_(child.firstMonthKey);
  const rows = ledger.filter(row => digits(row[3]) === id && Number(row[6]) === period.year &&
    String(row[5]).trim().toUpperCase() === period.month && String(row[11]).trim().toUpperCase() !== 'REJECTED');
  const paid = Number(child.firstMonthPaid);
  const settled = child.firstMonthStatus === 'SELESAI';
  if (!Number.isFinite(paid) || paid < 0 || paid > fee || settled !== (paid === fee) ||
      rows.length > 1 || (rows.length && (settled || upkkV2NormEmail_(rows[0][2]) !== email))) return review;
  let status = settled ? 'SELESAI' : 'BELUM BAYAR';
  let total = paid;
  let receipt = '';
  if (rows.length) {
    const row = rows[0];
    status = String(row[11]).trim().toUpperCase();
    if (Number(row[9]) !== fee - paid) return review;
    if (status === 'SELESAI') {
      receipt = String(row[12] || '').trim();
      if (!/^UPKK-M-\d{4}-\d+$/.test(receipt) || !row[13] || !row[14]) return review;
      total = fee;
    } else if (status !== 'PENDING') return review;
  }
  return {firstMonthStatus:status, firstMonthPaid:total, firstMonthBalance:fee-total, monthlyReceipt:receipt};
}
