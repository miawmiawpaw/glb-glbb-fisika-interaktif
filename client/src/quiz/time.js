// Batas waktu dalam jam klien; jam klien boleh salah karena hanya selisih server yang dipakai.
export const endAt = (deadlineAt, serverNow, clientNow) => clientNow + (Date.parse(deadlineAt) - Date.parse(serverNow))
export const secondsLeft = (end, now) => Math.max(0, Math.ceil((end - now) / 1000))
