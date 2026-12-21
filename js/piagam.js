/* Ekspedisi Garuda Cilik — gambar sayap Garuda (SVG) dan piagam ber-QR (Canvas). */
(function () {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function bulu(L, W) {
    return 'M0 0 C' + (L * 0.28) + ' ' + (-W) + ' ' + (L * 0.72) + ' ' + (-W * 0.95) + ' ' + L + ' 0 ' +
      'C' + (L * 0.72) + ' ' + (W * 0.8) + ' ' + (L * 0.28) + ' ' + (W * 0.85) + ' 0 0Z';
  }

  /**
   * SVG Garuda dengan bulu di kedua sayap.
   * slot: [{kode, nama, isi: bool, emas: bool}] urut barat → timur.
   */
  function svgSayap(slot, opsi) {
    opsi = opsi || {};
    var n = slot.length;
    var kiri = slot.slice(0, Math.ceil(n / 2)), kanan = slot.slice(Math.ceil(n / 2));
    // Satu sayap: bulu menyebar dari hampir tegak (dalam) ke mendatar (ujung, paling panjang).
    // Banyak bulu (38 provinsi): dua lapis bergantian, bulu panjang di belakang dan bulu pendek di depan.
    function sayap(arr) {
      var belakang = '', depan = '';
      var m = arr.length, rapat = m > 8;
      arr.forEach(function (b, i) {
        var t = m === 1 ? 0.5 : i / (m - 1);
        var sudut, L, W, lapisDepan = false;
        if (!rapat) { sudut = -78 + t * 70; L = 92 + i * 7; W = 14; }
        else {
          lapisDepan = i % 2 === 1;
          sudut = -80 + t * 74;
          L = (88 + t * 48) * (lapisDepan ? 0.68 : 1);
          W = lapisDepan ? 9.5 : 11;
        }
        var kelas = b.isi ? (b.emas ? 'bulu emas' : 'bulu isi') : 'bulu kosong';
        var g = '<g transform="rotate(' + sudut.toFixed(1) + ')"><path class="' + kelas + '" d="' + bulu(L, W) + '"><title>' +
          esc(b.nama) + (b.isi ? (b.emas ? ' — bulu emas' : ' — bulu') : ' — belum') + '</title></path>' +
          (b.isi || !rapat ? '<path class="rachis" d="M6 0L' + (L - 8).toFixed(1) + ' 0"/>' : '') + '</g>';
        if (lapisDepan) depan += g; else belakang += g;
      });
      return belakang + depan;
    }
    // Sayap kiri dicerminkan; wilayah paling barat ada di ujung sayap kiri.
    var s = '<svg class="garuda-sayap' + (n > 16 ? ' rapat' : '') + '" viewBox="0 0 340 210" role="img" aria-label="' + esc(opsi.label || 'Sayap Garuda') + '">' +
      '<g transform="translate(150 118) scale(-1 1)">' + sayap(kiri.slice().reverse()) + '</g>' +
      '<g transform="translate(190 118)">' + sayap(kanan) + '</g>' +
      '<path class="ekor" d="M158 150 L146 196 L170 186 L194 196 L182 150Z"/>' +
      '<ellipse class="badan" cx="170" cy="128" rx="28" ry="38"/>' +
      '<path class="dada" d="M152 118 Q170 168 188 118 Q170 132 152 118Z"/>' +
      '<circle class="kepala" cx="170" cy="78" r="19"/>' +
      '<path class="jambul" d="M160 62 L156 46 L166 58 L170 42 L174 58 L184 46 L180 62Z"/>' +
      '<circle cx="176" cy="76" r="3" fill="#1F2B4D"/>' +
      '<path class="paruh" d="M186 80 L200 86 L186 90Z"/>' +
      '</svg>';
    return s;
  }

  var GAYA_SAYAP =
    '.bulu.kosong{fill:rgba(251,243,228,.08);stroke:rgba(201,151,58,.7);stroke-width:2;stroke-dasharray:5 4}' +
    '.bulu.isi{fill:#C9973A;stroke:#8E5E1E;stroke-width:2}' +
    '.bulu.emas{fill:#F2C94C;stroke:#B07A10;stroke-width:2}' +
    '.rachis{stroke:rgba(31,43,77,.35);stroke-width:1.5;fill:none}' +
    '.rapat .bulu.kosong{fill:#F3E3BF;stroke:rgba(176,122,16,.45);stroke-width:1;stroke-dasharray:none}.rapat .bulu.isi,.rapat .bulu.emas{stroke-width:1.4}.rapat .rachis{stroke-width:1}' +
    '.badan{fill:#C9973A}.dada{fill:#E7C27A}.kepala{fill:#FBF3E4;stroke:#C9973A;stroke-width:3}' +
    '.jambul{fill:#C9973A}.paruh{fill:#F08A4B}.ekor{fill:#9A6A24}';

  function gambarSvg(svg) {
    return new Promise(function (ok, gagal) {
      var full = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('>', '><style>' + GAYA_SAYAP + '</style>');
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = gagal;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(full);
    });
  }

  function kawung(c, x, y, r, warna) {
    c.save();
    c.translate(x, y);
    c.fillStyle = warna;
    for (var i = 0; i < 4; i++) {
      c.save();
      c.rotate(i * Math.PI / 2 + Math.PI / 4);
      c.beginPath();
      c.ellipse(r * 0.55, 0, r * 0.5, r * 0.28, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#FBF3E4';
    c.beginPath(); c.arc(0, 0, r * 0.12, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function bungkus(c, teks, x, y, lebar, tinggiBaris) {
    var kata = teks.split(' '), baris = '', yy = y;
    kata.forEach(function (k) {
      var coba = baris ? baris + ' ' + k : k;
      if (c.measureText(coba).width > lebar && baris) { c.fillText(baris, x, yy); baris = k; yy += tinggiBaris; }
      else baris = coba;
    });
    if (baris) c.fillText(baris, x, yy);
    return yy;
  }

  function tanggal(ms) {
    var b = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var d = new Date(ms);
    return d.getDate() + ' ' + b[d.getMonth()] + ' ' + d.getFullYear();
  }

  function urlVerifikasi(p) {
    var u = new URL('verifikasi.html', location.href);
    u.search = '?id=' + encodeURIComponent(p.id) + '&h=' + encodeURIComponent(p.h);
    u.hash = '';
    return u.toString();
  }

  /** Gambar piagam di canvas. p: {id,h,nama,kelas,skor,pangkat,terbit,jumlahWilayah,pulau,sekolah,jalurNama}, slot untuk sayap. */
  async function gambarPiagam(canvas, p, slot) {
    var W = 1754, H = 1240;
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext('2d');
    try {
      await Promise.all([
        document.fonts.load('600 96px Fraunces'), document.fonts.load('400 32px Lexend'),
        document.fonts.load('400 26px "Space Mono"'), document.fonts.load('italic 400 32px Fraunces')
      ]);
    } catch (e) { }
    c.fillStyle = '#FBF3E4'; c.fillRect(0, 0, W, H);
    // Gradasi fajar tipis di atas
    var gr = c.createLinearGradient(0, 0, 0, 260);
    gr.addColorStop(0, 'rgba(240,138,75,.16)'); gr.addColorStop(1, 'rgba(240,138,75,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W, 260);
    // Bingkai
    c.strokeStyle = '#C9973A'; c.lineWidth = 8; c.strokeRect(40, 40, W - 80, H - 80);
    c.strokeStyle = '#1F2B4D'; c.lineWidth = 2; c.strokeRect(62, 62, W - 124, H - 124);
    [[100, 100], [W - 100, 100], [100, H - 100], [W - 100, H - 100]].forEach(function (k) { kawung(c, k[0], k[1], 52, '#C9973A'); });
    for (var x = 200; x < W - 200; x += 70) { kawung(c, x, 62, 14, 'rgba(201,151,58,.55)'); kawung(c, x, H - 62, 14, 'rgba(201,151,58,.55)'); }

    c.textAlign = 'center';
    c.fillStyle = '#1F2B4D';
    c.font = '400 22px "Space Mono", monospace';
    if ('letterSpacing' in c) c.letterSpacing = '5px';
    c.fillText(('Ekspedisi Garuda Cilik' + (p.sekolah ? '  ·  ' + p.sekolah : '')).toUpperCase(), W / 2, 150);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    var judul = p.pulau ? 'Piagam Penjelajah ' + p.pulau : 'Piagam Ekspedisi', uj = 92;
    c.font = '600 ' + uj + 'px Fraunces, Georgia, serif';
    while (uj > 56 && c.measureText(judul).width > 1300) { uj -= 4; c.font = '600 ' + uj + 'px Fraunces, Georgia, serif'; }
    c.fillText(judul, W / 2, 252);
    c.font = 'italic 400 30px Fraunces, Georgia, serif';
    c.fillStyle = '#5A6278';
    c.fillText('Kenali negerimu dari angkasa.', W / 2, 300);

    try {
      var img = await gambarSvg(svgSayap(slot || [], { label: 'Sayap Garuda' }));
      c.drawImage(img, W / 2 - 230, 318, 460, 284);
    } catch (e) { }

    c.fillStyle = '#1F2B4D';
    c.font = '400 30px Lexend, sans-serif';
    c.fillText('diberikan kepada', W / 2, 650);
    c.font = '600 84px Fraunces, Georgia, serif';
    c.fillText(p.nama || '', W / 2, 748);
    var lebarNama = Math.min(900, c.measureText(p.nama || '').width + 120);
    c.strokeStyle = '#C9973A'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(W / 2 - lebarNama / 2, 772); c.lineTo(W / 2 + lebarNama / 2, 772); c.stroke();
    c.font = '400 28px Lexend, sans-serif';
    c.fillStyle = '#5A6278';
    var kls = String(p.kelas || '');
    c.fillText((/^kelas/i.test(kls) ? kls : 'Kelas ' + kls) + (p.jalurNama ? '  ·  ' + p.jalurNama : ''), W / 2, 820);
    c.fillStyle = '#1F2B4D';
    c.font = '400 31px Lexend, sans-serif';
    var skorT = Number(p.skor || 0).toLocaleString('id-ID');
    bungkus(c, p.pulau ?
      'telah menjelajahi seluruh ' + p.jumlahWilayah + ' provinsi di ' + p.pulau + ', mengumpulkan ' + p.jumlahWilayah + ' bulu sayap Garuda, dan meraih pangkat ' +
        p.pangkat + ' dengan skor ' + skorT + '.' :
      'telah menuntaskan ekspedisi ke ' + p.jumlahWilayah + ' wilayah Nusantara, mengumpulkan semua bulu sayap Garuda, dan meraih pangkat ' +
        p.pangkat + ' dengan skor ' + skorT + '.', W / 2, 886, 1020, 46);

    // Pangkat
    c.font = '600 30px Fraunces, Georgia, serif';
    var lp = c.measureText(p.pangkat).width + 70;
    c.fillStyle = '#C9973A';
    if (c.roundRect) { c.beginPath(); c.roundRect(W / 2 - lp / 2, 1000, lp, 62, 31); c.fill(); }
    else c.fillRect(W / 2 - lp / 2, 1000, lp, 62);
    c.fillStyle = '#1F2B4D';
    c.fillText(p.pangkat, W / 2, 1042);

    // Tanggal & tanda tangan
    c.textAlign = 'left';
    c.font = '400 24px Lexend, sans-serif';
    c.fillStyle = '#1F2B4D';
    c.fillText('Diterbitkan ' + tanggal(p.terbit || Date.now()), 150, 1050);
    c.strokeStyle = '#1F2B4D'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(150, 1120); c.lineTo(470, 1120); c.stroke();
    c.font = '400 22px Lexend, sans-serif';
    c.fillStyle = '#5A6278';
    c.fillText('Pendamping belajar', 150, 1150);

    // QR verifikasi
    var url = urlVerifikasi(p);
    var ukuran = 168, qx = W - 150 - ukuran, qy = 930;
    if (window.qrcode) {
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        var n = qr.getModuleCount(), sel = ukuran / n;
        c.fillStyle = '#FFFFFF'; c.fillRect(qx - 10, qy - 10, ukuran + 20, ukuran + 20);
        c.fillStyle = '#1F2B4D';
        for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) {
          if (qr.isDark(r, k)) c.fillRect(Math.floor(qx + k * sel), Math.floor(qy + r * sel), Math.ceil(sel), Math.ceil(sel));
        }
      } catch (e) { console.warn('QR gagal', e); }
    }
    c.textAlign = 'right';
    c.font = '400 18px "Space Mono", monospace';
    c.fillStyle = '#5A6278';
    c.fillText('Pindai untuk cek keaslian', W - 150, qy + ukuran + 36);
    c.fillText('ID ' + p.id, W - 150, qy + ukuran + 58);
    return url;
  }

  function unduh(canvas, namaFile) {
    return new Promise(function (ok) {
      canvas.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = namaFile;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); ok(); }, 500);
      }, 'image/png');
    });
  }

  function cetak(canvas) {
    var data = canvas.toDataURL('image/png');
    var w = window.open('', '_blank');
    if (!w) return false;
    w.document.write('<!DOCTYPE html><html><head><title>Piagam Garuda Cilik</title><style>@page{size:A4 landscape;margin:0}' +
      'html,body{margin:0;height:100%}img{width:100%;height:100%;object-fit:contain}</style></head><body><img src="' + data + '" onload="setTimeout(function(){print()},300)"></body></html>');
    w.document.close();
    return true;
  }

  window.Piagam = { gambar: gambarPiagam, unduh: unduh, cetak: cetak, urlVerifikasi: urlVerifikasi };
  window.Sayap = { svg: svgSayap, gaya: GAYA_SAYAP };
})();
