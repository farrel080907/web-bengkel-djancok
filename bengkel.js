document.addEventListener('DOMContentLoaded', () => {
    // Data default awal jika localStorage masih kosong
    const defaultAntrian = [];

    // Ambil data dari localStorage atau gunakan default jika belum ada
    let daftarAntrian = JSON.parse(localStorage.getItem('bengkel_antrian')) || defaultAntrian;
    let counter = parseInt(localStorage.getItem('bengkel_counter')) || (daftarAntrian.length > 0 ? daftarAntrian.length + 1 : 1);

    // Fungsi untuk menyimpan data ke localStorage
    function saveToLocalStorage() {
        localStorage.setItem('bengkel_antrian', JSON.stringify(daftarAntrian));
        localStorage.setItem('bengkel_counter', counter);
    }
    // --- PUTAR SUARA SAMBUTAN OTOMATIS SAAT WEB DIBUKA ---
    const welcomeSound = document.getElementById('welcomeSound');
    if (welcomeSound) {
        // Berjalan otomatis atau dipicu setelah interaksi pertama pengguna di halaman
        const playWelcome = () => {
            welcomeSound.play().then(() => {
                // Hapus event listener setelah berhasil diputar sekali agar tidak berulang terus
                window.removeEventListener('click', playWelcome);
                window.removeEventListener('scroll', playWelcome);
            }).catch(error => {
                console.log("Menunggu interaksi pengguna untuk memutar suara sambutan.");
            });
        };

        window.addEventListener('click', playWelcome);
        window.addEventListener('scroll', playWelcome);
    }
    // Fungsi merender daftar antrian ke layar
    function renderAntrian() {
        const container = document.getElementById('antrianContainer');
        const totalEl = document.getElementById('totalAntrian');
        
        if (!container || !totalEl) return;
        totalEl.innerText = daftarAntrian.length;

        if (daftarAntrian.length === 0) {
            container.innerHTML = `
                <div class="border border-dashed border-gray-700 rounded-lg p-12 text-center flex flex-col items-center justify-center text-gray-500">
                    <i class="fa-solid fa-hourglass-half text-3xl mb-3 text-gray-600"></i>
                    <p class="text-sm">Belum ada antrian aktif saat ini.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        daftarAntrian.forEach((item) => {
            let badgeColor = 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
            if (item.status === 'Diproses') {
                badgeColor = 'bg-orange-500/10 text-orange-500 border-orange-500/20';
            } else if (item.status === 'Selesai') {
                badgeColor = 'bg-green-500/10 text-green-500 border-green-500/20';
            }

            const card = document.createElement('div');
            card.className = `bg-[#111827] border border-gray-800 rounded-lg p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:border-gray-700 animate-fade-in`;
            card.innerHTML = `
                <div class="flex items-center gap-4">
                    <div class="bg-orange-500/10 border border-orange-500/30 text-orange-500 font-bold px-3 py-2 rounded-lg text-lg min-w-[70px] text-center font-mono">
                        ${item.nomor}
                    </div>
                    <div>
                        <h3 class="font-semibold text-white text-base">${item.nama}</h3>
                        <p class="text-xs text-gray-400 mt-0.5">${item.kendaraan} &bull; <span class="text-gray-300 font-mono">${item.plat}</span></p>
                        <p class="text-xs text-orange-400 mt-1"><i class="fa-solid fa-wrench mr-1"></i> ${item.layanan}</p>
                    </div>
                </div>
                <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    <span class="px-2.5 py-1 rounded-full text-xs font-medium border ${badgeColor}">
                        ${item.status}
                    </span>
                    <div class="flex items-center gap-1">
                        ${item.status !== 'Selesai' ? `
                            <button onclick="window.nextStatus(${item.id})" title="Lanjut Status Servis" class="bg-gray-800 hover:bg-gray-700 text-gray-300 p-2 rounded-md transition-colors text-xs cursor-pointer">
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        ` : ''}
                        <button onclick="window.hapusAntrian(${item.id})" title="Hapus Antrian" class="bg-red-500/10 hover:bg-red-500/20 text-red-400 p-2 rounded-md transition-colors text-xs cursor-pointer">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }

    // Event listener saat form antrian disubmit (Data langsung masuk & merender ulang)
    const form = document.getElementById('antrianForm');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const nama = document.getElementById('nama').value.trim();
            const kendaraan = document.getElementById('kendaraan').value.trim();
            const plat = document.getElementById('plat').value.trim().toUpperCase();
            const layanan = document.getElementById('layanan').value;

            const nomorAntrian = 'A-' + String(counter).padStart(2, '0');
            counter++;

            const newItem = {
                id: Date.now(),
                nomor: nomorAntrian,
                nama: nama,
                kendaraan: kendaraan,
                plat: plat,
                layanan: layanan,
                status: 'Menunggu'
            };

            // Masukkan ke array dan simpan langsung
            daftarAntrian.push(newItem);
            saveToLocalStorage();
            renderAntrian(); // Langsung perbarui tampilan daftar di layar
            showSuccessModal(newItem); // Tampilkan modal & bunyikan suara

            this.reset();
        });
    }

    // Fungsi global untuk tombol aksi antrian
    window.nextStatus = function(id) {
        const item = daftarAntrian.find(a => a.id === id);
        if (item) {
            if (item.status === 'Menunggu') {
                item.status = 'Diproses';
            } else if (item.status === 'Diproses') {
                item.status = 'Selesai';
            }
            saveToLocalStorage();
            renderAntrian();
        }
    };

    window.hapusAntrian = function(id) {
        daftarAntrian = daftarAntrian.filter(a => a.id !== id);
        saveToLocalStorage();
        renderAntrian();
    };

    // Kontrol Modal Sukses + Efek Suara
    function showSuccessModal(item) {
        const modal = document.getElementById('successModal');
        if (!modal) return;
        
        // Memutar efek suara saat modal sukses muncul
        const sound = document.getElementById('successSound');
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(error => {
                console.log("Audio diblokir browser:", error);
            });
        }

        document.getElementById('modalNomor').innerText = item.nomor;
        document.getElementById('modalNama').innerText = item.nama;
        document.getElementById('modalKendaraan').innerText = `${item.kendaraan} (${item.plat})`;
        document.getElementById('modalLayanan').innerText = item.layanan;

        const waText = encodeURIComponent(`Halo Min, saya telah mendaftar antrian online dengan nomor ${item.nomor} atas nama ${item.nama} (${item.kendaraan} - ${item.plat}) untuk layanan ${item.layanan}. Mohon konfirmasinya.`);
        document.getElementById('modalWhatsAppBtn').href = `https://wa.me/6289636474858?text=${waText}`;

        modal.classList.remove('hidden');
        setTimeout(() => { modal.classList.remove('opacity-0'); }, 10);
        launchConfetti();
    }

    window.closeSuccessModal = function() {
        const modal = document.getElementById('successModal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        setTimeout(() => { modal.classList.add('hidden'); }, 300);
    };

    // Kontrol Modal CS WhatsApp
    window.openCsModal = function() {
        const modal = document.getElementById('csModal');
        if (!modal) return;
        modal.classList.remove('hidden');
        setTimeout(() => { modal.classList.remove('opacity-0'); }, 10);
    };

    window.closeCsModal = function() {
        const modal = document.getElementById('csModal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        setTimeout(() => { modal.classList.add('hidden'); }, 300);
    };

    // ===== Scroll reveal =====
    const io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('show'); io.unobserve(en.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));

    // ===== Counter angka animasi =====
    const counterIO = new IntersectionObserver((entries) => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            const el = en.target, target = +el.dataset.count, start = performance.now();
            const tick = (now) => {
                const p = Math.min((now - start) / 1500, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
            counterIO.unobserve(el);
        });
    });
    document.querySelectorAll('[data-count]').forEach(el => counterIO.observe(el));

    // ===== Preview video saat hover =====
    document.querySelectorAll('.video-card:not(.video-wide)').forEach(card => {
        const v = card.querySelector('video');
        card.addEventListener('mouseenter', () => v.play().catch(() => {}));
        card.addEventListener('mouseleave', () => { v.pause(); v.currentTime = 0; });
    });

    // ===== Modal video =====
    window.openVideoModal = function(src) {
        const modal = document.getElementById('videoModal');
        const v = document.getElementById('modalVideo');
        if (!modal || !v) return;
        v.src = src;
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.remove('opacity-0'), 10);
        v.play().catch(() => {});
    };
    window.closeVideoModal = function() {
        const modal = document.getElementById('videoModal');
        const v = document.getElementById('modalVideo');
        if (!modal) return;
        v.pause();
        modal.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 300);
    };

    // ===== Konfeti =====
    function launchConfetti() {
        const colors = ['#f97316', '#fb923c', '#facc15', '#ffffff', '#22c55e'];
        for (let i = 0; i < 40; i++) {
            const p = document.createElement('div');
            p.className = 'confetti';
            p.style.left = Math.random() * 100 + 'vw';
            p.style.background = colors[i % colors.length];
            p.style.animationDelay = Math.random() * 0.4 + 's';
            p.style.animationDuration = 1.4 + Math.random() * 1.2 + 's';
            document.body.appendChild(p);
            setTimeout(() => p.remove(), 3200);
        }
    }

    // ===== Kontrol suara hero (cinematic) =====
    window.toggleHeroSound = function() {
        const v = document.getElementById('heroVideo');
        const icon = document.querySelector('#muteBtn i');
        if (!v) return;
        v.muted = !v.muted;
        icon.className = v.muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
    };

    // ===== Parallax halus video hero saat scroll =====
    const heroVid = document.getElementById('heroVideo');
    if (heroVid && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.addEventListener('scroll', () => {
            const y = Math.min(window.scrollY, 600);
            heroVid.style.marginTop = (y * 0.25) + 'px';
        }, { passive: true });
    }

    // Inisialisasi awal render
    renderAntrian();
});